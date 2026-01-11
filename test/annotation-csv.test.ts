/**
 * Annotation CSV Test
 * 
 * 测试标注功能（从 API 加载意图列表，写入 CSV）
 * 运行: npm run test:annotation-csv
 */

import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import type { 
  AnnotationData, 
  Intent,
  IntentRecord,
  IntentListResponse
} from '../src/shared/types';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env') });

// ============================================================================
// Constants
// ============================================================================

const TEST_DIR = path.join(os.tmpdir(), 'ai-file-explorer-test');
const ANNOTATIONS_CSV_PATH = path.join(TEST_DIR, 'annotations.csv');
const INTENT_LIST_ENDPOINT = 'https://api.haitai-social.com/aigc_api/v7/intent_list';

// ============================================================================
// CSV Helpers (复制自 main.ts 的逻辑)
// ============================================================================

function escapeCsvField(field: string): string {
  if (field.includes(',') || field.includes('\n') || field.includes('"')) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

// Mock fetch function type
type FetchFn = (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;

function createMockFetch(mockResponse: any, statusCode = 200): FetchFn {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    return {
      ok: statusCode >= 200 && statusCode < 300,
      status: statusCode,
      statusText: statusCode === 200 ? 'OK' : 'Error',
      text: async () => JSON.stringify(mockResponse),
      json: async () => mockResponse,
      headers: new Headers(),
      body: null,
      bodyUsed: false,
      redirected: false,
      type: 'default' as ResponseType,
      url: typeof input === 'string' ? input : input.toString(),
      clone: function() { return this; },
      arrayBuffer: async () => new ArrayBuffer(0),
      blob: async () => new Blob(),
      formData: async () => new FormData(),
    } as Response;
  };
}

async function loadIntentsFromApi(token: string, mockFetch?: FetchFn): Promise<{ success: boolean; data?: Intent[]; error?: string }> {
  try {
    const originalFetch = globalThis.fetch;
    if (mockFetch) {
      globalThis.fetch = mockFetch;
    }
    
    const response = await fetch(INTENT_LIST_ENDPOINT, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (mockFetch) {
      globalThis.fetch = originalFetch;
    }
    
    if (!response.ok) {
      const errorText = await response.text();
      return { 
        success: false, 
        error: `API request failed: ${response.status} ${errorText}` 
      };
    }
    
    const result = await response.json() as IntentListResponse;
    
    if (result.success && Array.isArray(result.intents)) {
      // 将 IntentRecord 转换为 Intent（id: number -> string）
      const intents: Intent[] = result.intents.map((intent: IntentRecord) => ({
        id: String(intent.id),
        intent_text: intent.intent_text,
      }));
      return { success: true, data: intents };
    } else {
      return { success: false, error: result.error || 'Invalid response format' };
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
}

async function appendAnnotationToCsv(csvPath: string, annotation: AnnotationData): Promise<{ success: boolean; error?: string }> {
  try {
    const csvLine = `${escapeCsvField(annotation.behaviors)},${escapeCsvField(annotation.intent_id)},${escapeCsvField(annotation.intent_text)},${annotation.label}\n`;
    
    try {
      await fs.promises.access(csvPath);
    } catch {
      await fs.promises.writeFile(csvPath, 'behaviors,intent_id,intent_text,label\n');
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
 * Test 1: 从 API 加载意图列表
 */
async function testLoadIntentsFromApi(): Promise<boolean> {
  console.log('🧪 Test 1: 从 API 加载意图列表');
  console.log('  预期: 成功加载意图列表（使用 mock fetch）\n');
  
  const mockIntents: IntentRecord[] = [
    { id: 1, intent_text: '整理文件夹', user_prompt_template: '', system_prompt_template: '' },
    { id: 2, intent_text: '删除重复文件', user_prompt_template: '', system_prompt_template: '' },
    { id: 3, intent_text: '备份重要文档', user_prompt_template: '', system_prompt_template: '' },
    { id: 4, intent_text: '清理下载目录', user_prompt_template: '', system_prompt_template: '' },
    { id: 5, intent_text: '搜索特定文件', user_prompt_template: '', system_prompt_template: '' },
  ];
  
  const mockResponse: IntentListResponse = {
    intents: mockIntents,
    success: true,
  };
  
  try {
    const mockFetch = createMockFetch(mockResponse);
    const result = await loadIntentsFromApi('test-token', mockFetch);
    
    if (!result.success || !result.data) {
      console.log(`  ❌ 加载失败: ${result.error}`);
      console.log('  ❌ Test 1 FAILED\n');
      return false;
    }
    
    console.log(`  ✅ 成功加载 ${result.data.length} 个意图`);
    console.log('  📋 意图列表:');
    result.data.forEach((intent, i) => console.log(`     ${i + 1}. [${intent.id}] ${intent.intent_text}`));
    
    // 验证数据结构
    const hasCorrectStructure = result.data.every(intent => 
      typeof intent.id === 'string' && typeof intent.intent_text === 'string'
    );
    
    if (result.data.length === 5 && hasCorrectStructure) {
      console.log('  ✅ Test 1 PASSED\n');
      return true;
    } else {
      console.log('  ❌ 意图数量或结构不匹配');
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
      { behaviors, intent_id: '1', intent_text: '整理文件夹', label: 1 },
      { behaviors, intent_id: '2', intent_text: '删除重复文件', label: 0 },
      { behaviors, intent_id: '3', intent_text: '包含逗号,和"引号"的意图', label: 1 },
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
    if (lines[0] !== 'behaviors,intent_id,intent_text,label') {
      console.log('  ❌ CSV 表头不正确');
      console.log(`  ❌ 实际表头: ${lines[0]}`);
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
 * Test 3: API 错误处理
 */
async function testApiError(): Promise<boolean> {
  console.log('🧪 Test 3: API 错误处理');
  console.log('  预期: API 错误时返回错误信息\n');
  
  const mockResponse = {
    error: 'Unauthorized',
    success: false,
  };
  
  try {
    const mockFetch = createMockFetch(mockResponse, 401);
    const result = await loadIntentsFromApi('invalid-token', mockFetch);
    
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
 * Test 4: 真实 API 调用（不 mock）
 */
async function testLoadIntentsFromApiReal(): Promise<boolean> {
  console.log('🧪 Test 4: 真实 API 调用（不 mock）');
  console.log('  预期: 成功从真实 API 加载意图列表\n');
  
  // 从环境变量读取 token，如果没有则跳过测试
  const token = process.env.BEHAVIOR_API_TOKEN;
  if (!token) {
    console.log('  ⚠️  未设置 BEHAVIOR_API_TOKEN 环境变量，跳过真实 API 测试');
    console.log('  💡 提示: 设置 BEHAVIOR_API_TOKEN 环境变量以运行真实 API 测试');
    console.log('  ⏭️  Test 4 SKIPPED\n');
    return true; // 跳过测试不算失败
  }
  
  try {
    // 不使用 mock fetch，直接调用真实 API
    const result = await loadIntentsFromApi(token);
    
    if (!result.success || !result.data) {
      console.log(`  ❌ API 调用失败: ${result.error}`);
      console.log('  ❌ Test 4 FAILED\n');
      return false;
    }
    
    console.log(`  ✅ 成功从真实 API 加载 ${result.data.length} 个意图`);
    console.log('  📋 意图列表（前 5 个）:');
    result.data.slice(0, 5).forEach((intent, i) => {
      console.log(`     ${i + 1}. [${intent.id}] ${intent.intent_text}`);
    });
    if (result.data.length > 5) {
      console.log(`     ... 还有 ${result.data.length - 5} 个意图`);
    }
    
    // 验证数据结构（id 可以是字符串或数字）
    const hasCorrectStructure = result.data.every(intent => {
      const idIsValid = (typeof intent.id === 'string' || typeof intent.id === 'number') &&
        String(intent.id).length > 0;
      const textIsValid = typeof intent.intent_text === 'string' &&
        intent.intent_text.length > 0;
      const isValid = idIsValid && textIsValid;
      if (!isValid) {
        console.log(`  ⚠️  无效的意图数据:`, intent);
      }
      return isValid;
    });
    
    if (result.data.length > 0 && hasCorrectStructure) {
      console.log('  ✅ Test 4 PASSED\n');
      return true;
    } else {
      console.log(`  ❌ 验证失败: 数据长度=${result.data.length}, 结构正确=${hasCorrectStructure}`);
      if (result.data.length > 0) {
        console.log(`  📋 第一个意图示例:`, JSON.stringify(result.data[0], null, 2));
      }
      console.log('  ❌ Test 4 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 4 FAILED\n');
    return false;
  }
}

/**
 * Test 5: CSV 字段转义
 */
async function testCsvEscape(): Promise<boolean> {
  console.log('🧪 Test 5: CSV 字段转义');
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
      console.log('  ✅ Test 5 PASSED\n');
      return true;
    } else {
      console.log('  ❌ Test 5 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 5 FAILED\n');
    return false;
  }
}

// ============================================================================
// Run Tests
// ============================================================================

async function runTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║           标注功能测试套件 (API + CSV)                       ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  await setup();

  const results: boolean[] = [];

  results.push(await testLoadIntentsFromApi());
  results.push(await testAppendAnnotationToCsv());
  results.push(await testApiError());
  results.push(await testLoadIntentsFromApiReal());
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

