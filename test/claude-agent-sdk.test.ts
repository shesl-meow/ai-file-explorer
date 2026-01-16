/**
 * Claude Agent SDK Test
 *
 * 测试 Claude Agent SDK 的基本调用是否成功
 * 运行: npm run test:claude-sdk
 */

import { query } from '@anthropic-ai/claude-agent-sdk';
import * as path from 'path';
import {
  loadEnvFiles,
  getNodeEnv,
  getEnvVar,
} from '../src/config/env';

// Load environment variables
const projectRoot = path.resolve(__dirname, '..');
const nodeEnv = getNodeEnv();
const envVars = loadEnvFiles(projectRoot, nodeEnv);

async function testClaudeAgentSDK() {
  console.log('🚀 开始测试 Claude Agent SDK...\n');

  // Check environment variables
  const baseUrl = getEnvVar(envVars, 'BASE_URL');
  const apiKey = getEnvVar(envVars, 'API_KEY');
  const modelName = getEnvVar(envVars, 'MODEL_NAME');

  if (!baseUrl || !apiKey || !modelName) {
    console.error('❌ 错误: 缺少环境变量');
    console.error('请确保 .env 文件中配置了以下变量:');
    console.error('  - BASE_URL');
    console.error('  - API_KEY');
    console.error('  - MODEL_NAME');
    process.exit(1);
  }

  console.log('✅ 环境变量检查通过:');
  console.log(`  - BASE_URL: ${baseUrl}`);
  console.log(`  - API_KEY: ${apiKey.slice(0, 8)}...`);
  console.log(`  - MODEL_NAME: ${modelName}\n`);

  // Set environment variables for claude-code-router compatibility
  // When using OpenAI-style API via claude-code-router:
  // - ANTHROPIC_API_KEY should be empty string
  // - ANTHROPIC_AUTH_TOKEN should contain the actual API key
  // - ANTHROPIC_BASE_URL should point to the router endpoint
  process.env.ANTHROPIC_BASE_URL = baseUrl;
  process.env.ANTHROPIC_API_KEY = '';
  process.env.ANTHROPIC_AUTH_TOKEN = apiKey;
  process.env.ANTHROPIC_MODEL = modelName;

  try {
    console.log('📡 正在调用 Claude Agent SDK...\n');

    const queryIterator = query({
      prompt: 'Hello! Please respond with a simple greeting in Chinese. Keep it brief.',
      options: {
        model: modelName,
        cwd: process.cwd(),
        permissionMode: 'bypassPermissions',
        allowDangerouslySkipPermissions: true,
        maxTurns: 1,
        // Pass environment variables to the subprocess
        env: {
          ...process.env,
          ANTHROPIC_BASE_URL: baseUrl,
          ANTHROPIC_API_KEY: '',
          ANTHROPIC_AUTH_TOKEN: apiKey,
          ANTHROPIC_MODEL: modelName,
        },
      }
    });

    const messages: string[] = [];
    
    for await (const message of queryIterator) {
      console.log(`📩 收到消息类型: ${message.type}`);
      
      if (message.type === 'assistant') {
        const content = message.message.content;
        if (Array.isArray(content)) {
          for (const block of content) {
            if ('text' in block && typeof block.text === 'string') {
              messages.push(block.text);
              console.log(`💬 Assistant: ${block.text}`);
            }
          }
        }
      } else if (message.type === 'result') {
        console.log(`📊 Result subtype: ${message.subtype}`);
        if (message.subtype === 'success' && message.result) {
          messages.push(message.result);
          console.log(`✨ Final result: ${message.result}`);
        }
      }
    }

    if (messages.length > 0) {
      console.log('\n✅ 测试成功! Claude Agent SDK 调用正常工作。');
      console.log(`📝 收到 ${messages.length} 条消息。`);
    } else {
      console.log('\n⚠️ 测试完成，但没有收到消息内容。');
    }

  } catch (error) {
    console.error('\n❌ 测试失败!');
    console.error('错误详情:', error);
    process.exit(1);
  }
}

// Run the test
testClaudeAgentSDK();

