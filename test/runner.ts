#!/usr/bin/env node

/**
 * Test Runner
 *
 * 通用测试运行器，支持独立运行指定测试用例
 *
 * 使用方法:
 *   npm run test                    # 运行所有测试
 *   npm run test claude-sdk        # 运行 claude-agent-sdk.test.ts
 *   npm run test ai-settings       # 运行 ai-settings-persistence.test.ts
 *   npm run test behavior-queue    # 运行 behavior-queue.test.ts
 *   npm run test behavior2intent   # 运行 behavior2intent-api.test.ts
 *   npm run test annotation-csv    # 运行 annotation-csv.test.ts
 *   npm run test clear-behaviors   # 运行 clear-behaviors.test.ts
 *   npm run test record-behavior-trigger  # 运行 record-behavior-trigger.test.ts
 *
 * 直接运行:
 *   npx tsx test/runner.ts claude-sdk
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawn } from 'child_process';
import { loadEnvFiles, getNodeEnv } from '../src/config/env';

// Load environment variables from .env file
const projectRoot = path.resolve(__dirname, '..');
const nodeEnv = getNodeEnv();
const envVars = loadEnvFiles(projectRoot, nodeEnv);

// Merge loaded env vars into process.env
Object.assign(process.env, envVars);

// 测试文件映射
const testFiles: Record<string, string> = {
  'claude-sdk': 'claude-agent-sdk.test.ts',
  'ai-settings': 'ai-settings-persistence.test.ts',
  'behavior-queue': 'behavior-queue.test.ts',
  'behavior2intent': 'behavior2intent-api.test.ts',
  'annotation-csv': 'annotation-csv.test.ts',
  'clear-behaviors': 'clear-behaviors.test.ts',
  'record-behavior-trigger': 'record-behavior-trigger.test.ts',
  'unified-task-queue': 'unified-task-queue.test.ts',
  'streaming-execution': 'streaming-execution.test.ts',
  'markdown-link': 'markdown-link-navigation.test.ts',
};

function getAllTestNames(): string[] {
  return Object.keys(testFiles);
}

function runTest(testName: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const testFile = testFiles[testName];
    if (!testFile) {
      reject(new Error(`未知的测试名称: ${testName}`));
      return;
    }

    const testPath = path.join(__dirname, testFile);

    // 检查测试文件是否存在
    if (!fs.existsSync(testPath)) {
      reject(new Error(`测试文件不存在: ${testPath}`));
      return;
    }

    console.log(`🚀 运行测试: ${testName} (${testFile})`);
    console.log('─'.repeat(50));

    const child = spawn('npx', ['tsx', testPath], {
      stdio: 'inherit',
      cwd: process.cwd(),
      env: process.env,
    });

    child.on('close', (code) => {
      console.log('─'.repeat(50));
      if (code === 0) {
        console.log(`✅ ${testName} 测试通过`);
        resolve();
      } else {
        console.log(`❌ ${testName} 测试失败 (退出码: ${code})`);
        reject(new Error(`测试失败: ${testName}`));
      }
    });

    child.on('error', (error) => {
      console.log(`❌ ${testName} 测试执行错误: ${error.message}`);
      reject(error);
    });
  });
}

async function runAllTests(): Promise<void> {
  const testNames = getAllTestNames();
  console.log(`🎯 运行所有测试用例 (${testNames.length} 个)\n`);

  let passed = 0;
  let failed = 0;

  for (const testName of testNames) {
    try {
      await runTest(testName);
      passed++;
    } catch (error) {
      failed++;
      // 继续运行其他测试
    }
    console.log(''); // 空行分隔
  }

  console.log('📊 测试结果汇总:');
  console.log(`   通过: ${passed}`);
  console.log(`   失败: ${failed}`);
  console.log(`   总数: ${passed + failed}`);

  if (failed > 0) {
    process.exit(1);
  }
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    // 运行所有测试
    await runAllTests();
  } else if (args.length === 1) {
    const testName = args[0];

    if (testName === '--help' || testName === '-h') {
      console.log('使用方法:');
      console.log('  npm run test                    # 运行所有测试');
      console.log('  npm run test <test-name>        # 运行指定测试');
      console.log('');
      console.log('可用的测试名称:');
      getAllTestNames().forEach(name => {
        console.log(`  - ${name}`);
      });
      return;
    }

    // 运行指定测试
    await runTest(testName);
  } else {
    console.error('❌ 参数错误。使用 --help 查看帮助信息。');
    process.exit(1);
  }
}

// 如果直接运行此文件
if (require.main === module) {
  main().catch((error) => {
    console.error('❌ 测试运行器执行失败:', error.message);
    process.exit(1);
  });
}
