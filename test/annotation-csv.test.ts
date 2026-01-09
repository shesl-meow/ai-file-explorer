/**
 * Annotation CSV Test
 * 
 * 测试 CSV 读写功能
 * 运行: npm run test:annotation-csv
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import type { AnnotationData } from '../src/shared/types';

// ============================================================================
// Constants
// ============================================================================

const TEST_DIR = path.join(os.tmpdir(), 'ai-file-explorer-test');
const INTENTS_CSV_PATH = path.join(TEST_DIR, 'intents.csv');
const ANNOTATIONS_CSV_PATH = path.join(TEST_DIR, 'annotations.csv');

// ============================================================================
// CSV Helpers (复制自 main.ts 的逻辑)
// ============================================================================

function escapeCsvField(field: string): string {
  if (field.includes(',') || field.includes('\n') || field.includes('"')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

async function loadIntentsFromCsv(csvPath: string): Promise<{ success: boolean; data?: string[]; error?: string }> {
  try {
    await fs.promises.access(csvPath);
    const content = await fs.promises.readFile(csvPath, 'utf-8');
    const lines = content.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
    return { success: true, data: lines };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
}

async function appendAnnotationToCsv(csvPath: string, annotation: AnnotationData): Promise<{ success: boolean; error?: string }> {
  try {
    const csvLine = `${escapeCsvField(annotation.behaviors)},${escapeCsvField(annotation.intent)},${annotation.label}\n`;
    
    try {
      await fs.promises.access(csvPath);
    } catch {
      await fs.promises.writeFile(csvPath, 'behaviors,intent,label\n');
    }
    
    await fs.promises.appendFile(csvPath, csvLine, 'utf-8');
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
}

// ============================================================================
// Setup/Teardown
// ============================================================================

async function setup() {
  // 创建测试目录
  await fs.promises.mkdir(TEST_DIR, { recursive: true });
  
  // 创建测试意图 CSV 文件
  const intents = [
    '整理文件夹',
    '删除重复文件',
    '备份重要文档',
    '清理下载目录',
    '搜索特定文件',
  ];
  await fs.promises.writeFile(INTENTS_CSV_PATH, intents.join('\n'), 'utf-8');
  
  // 清理之前的标注文件（如果存在）
  try {
    await fs.promises.unlink(ANNOTATIONS_CSV_PATH);
  } catch {
    // 忽略不存在的文件
  }
}

async function teardown() {
  // 清理测试文件
  try {
    await fs.promises.rm(TEST_DIR, { recursive: true });
  } catch {
    // 忽略错误
  }
}

// ============================================================================
// Tests
// ============================================================================

/**
 * Test 1: 从 CSV 加载意图内容
 */
async function testLoadIntentsFromCsv(): Promise<boolean> {
  console.log('🧪 Test 1: 从 CSV 加载意图内容');
  console.log('  预期: 成功加载 5 个意图内容\n');
  
  try {
    const result = await loadIntentsFromCsv(INTENTS_CSV_PATH);
    
    if (!result.success || !result.data) {
      console.log(`  ❌ 加载失败: ${result.error}`);
      console.log('  ❌ Test 1 FAILED\n');
      return false;
    }
    
    console.log(`  ✅ 成功加载 ${result.data.length} 个意图`);
    console.log('  📋 意图列表:');
    result.data.forEach((intent, i) => console.log(`     ${i + 1}. ${intent}`));
    
    if (result.data.length === 5) {
      console.log('  ✅ Test 1 PASSED\n');
      return true;
    } else {
      console.log('  ❌ 意图数量不匹配');
      console.log('  ❌ Test 1 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 1 FAILED\n');
    return false;
  }
}

/**
 * Test 2: 写入标注数据到 CSV
 */
async function testAppendAnnotationToCsv(): Promise<boolean> {
  console.log('🧪 Test 2: 写入标注数据到 CSV');
  console.log('  预期: 成功写入标注数据并验证格式\n');
  
  try {
    // 准备测试数据
    const behaviors = JSON.stringify([
      { type: 'change-directory', timestamp: 1234567890, details: { path: '/test/path' } },
      { type: 'select-file', timestamp: 1234567891, details: { fileName: 'test.txt' } },
    ]);
    
    const annotations: AnnotationData[] = [
      { behaviors, intent: '整理文件夹', label: 1 },
      { behaviors, intent: '删除重复文件', label: 0 },
      { behaviors, intent: '包含逗号,和"引号"的意图', label: 1 },
    ];
    
    // 写入数据
    for (const annotation of annotations) {
      const result = await appendAnnotationToCsv(ANNOTATIONS_CSV_PATH, annotation);
      if (!result.success) {
        console.log(`  ❌ 写入失败: ${result.error}`);
        console.log('  ❌ Test 2 FAILED\n');
        return false;
      }
    }
    
    console.log(`  ✅ 成功写入 ${annotations.length} 条标注数据`);
    
    // 读取并验证
    const content = await fs.promises.readFile(ANNOTATIONS_CSV_PATH, 'utf-8');
    const lines = content.split('\n').filter(line => line.length > 0);
    
    console.log('  📋 CSV 内容:');
    lines.forEach((line, i) => console.log(`     ${i}: ${line.substring(0, 80)}${line.length > 80 ? '...' : ''}`));
    
    // 验证格式
    if (lines[0] !== 'behaviors,intent,label') {
      console.log('  ❌ CSV 表头不正确');
      console.log('  ❌ Test 2 FAILED\n');
      return false;
    }
    
    if (lines.length !== 4) { // 1 表头 + 3 数据行
      console.log(`  ❌ 数据行数不正确: ${lines.length}`);
      console.log('  ❌ Test 2 FAILED\n');
      return false;
    }
    
    console.log('  ✅ Test 2 PASSED\n');
    return true;
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 2 FAILED\n');
    return false;
  }
}

/**
 * Test 3: 处理不存在的 CSV 文件
 */
async function testNonExistentCsv(): Promise<boolean> {
  console.log('🧪 Test 3: 处理不存在的 CSV 文件');
  console.log('  预期: 加载不存在的文件返回错误\n');
  
  try {
    const result = await loadIntentsFromCsv('/non/existent/path.csv');
    
    if (!result.success) {
      console.log(`  ✅ 正确返回错误: ${result.error}`);
      console.log('  ✅ Test 3 PASSED\n');
      return true;
    } else {
      console.log('  ❌ 应该返回错误');
      console.log('  ❌ Test 3 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Unexpected error: ${error}`);
    console.log('  ❌ Test 3 FAILED\n');
    return false;
  }
}

/**
 * Test 4: CSV 字段转义
 */
async function testCsvEscape(): Promise<boolean> {
  console.log('🧪 Test 4: CSV 字段转义');
  console.log('  预期: 特殊字符正确转义\n');
  
  try {
    const testCases = [
      { input: 'simple text', expected: 'simple text' },
      { input: 'text,with,commas', expected: '"text,with,commas"' },
      { input: 'text"with"quotes', expected: '"text""with""quotes"' },
      { input: 'text\nwith\nnewlines', expected: '"text\nwith\nnewlines"' },
      { input: 'mixed,content"and\nnewline', expected: '"mixed,content""and\nnewline"' },
    ];
    
    let allPassed = true;
    
    for (const { input, expected } of testCases) {
      const result = escapeCsvField(input);
      const passed = result === expected;
      console.log(`  ${passed ? '✅' : '❌'} "${input.replace(/\n/g, '\\n')}" => "${result.replace(/\n/g, '\\n')}"`);
      if (!passed) {
        console.log(`     Expected: "${expected.replace(/\n/g, '\\n')}"`);
        allPassed = false;
      }
    }
    
    if (allPassed) {
      console.log('  ✅ Test 4 PASSED\n');
      return true;
    } else {
      console.log('  ❌ Test 4 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 4 FAILED\n');
    return false;
  }
}

// ============================================================================
// Run Tests
// ============================================================================

async function runTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║           Annotation CSV 测试套件                          ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  await setup();

  const results: boolean[] = [];

  results.push(await testLoadIntentsFromCsv());
  results.push(await testAppendAnnotationToCsv());
  results.push(await testNonExistentCsv());
  results.push(await testCsvEscape());

  await teardown();

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log(`║  测试结果: ${passed}/${total} 通过                                      ║`);
  console.log('╚════════════════════════════════════════════════════════════╝');

  if (passed === total) {
    console.log('\n✅ 所有测试通过！');
    process.exit(0);
  } else {
    console.log('\n❌ 部分测试失败');
    process.exit(1);
  }
}

runTests().catch(console.error);

