/**
 * Behavior2Intent API Test
 *
 * 测试 inferIntentFromBehaviors 函数的网络请求功能
 * 运行: npm run test:behavior2intent
 */

import * as path from 'path';
import { BehaviorRecord } from '../src/shared/types';
import { inferIntentFromBehaviors, setSettingsProvider } from '../src/main/services/intentInferenceService';
import {
  loadEnvFiles,
  getNodeEnv,
  getEnvVar,
  getBuildTimeEnv,
} from '../src/config/env';

// Load environment variables
const projectRoot = path.resolve(__dirname, '..');
const nodeEnv = getNodeEnv();
const envVars = loadEnvFiles(projectRoot, nodeEnv);

// ============================================================================
// Constants
// ============================================================================

const buildConfig = getBuildTimeEnv(envVars, require('../package.json').version);
const BEHAVIOR2INTENT_ENDPOINT = buildConfig.BEHAVIOR_API_ENDPOINT;

// ============================================================================
// Helpers
// ============================================================================

function createMockBehavior(label: string): BehaviorRecord {
  return {
    command: 'cd',
    args: [`/test/${label}`],
    result: 'success',
    timestamp: Date.now(),
  };
}

// ============================================================================
// Mock fetch for testing
// ============================================================================
// ... (rest of the file remains similar but using the imported inferIntentFromBehaviors)


type FetchFn = typeof globalThis.fetch;

function createMockFetch(mockResponse: any, statusCode = 200): FetchFn {
  return async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    // Verify the request is correct
    const url = typeof input === 'string' ? input : input.toString();
    console.log(`  📡 Mock fetch called: ${url}`);
    console.log(`  📡 Method: ${init?.method}`);
    console.log(`  📡 Headers:`, init?.headers);
    // Parse body to verify it's an object with behaviors
    if (init?.body) {
      try {
        const body = JSON.parse(init.body as string);
        console.log(`  📡 Body (parsed):`, body);
      } catch (e) {
        console.log(`  📡 Body (raw):`, init.body);
      }
    }
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const responseText = typeof mockResponse === 'string' ? mockResponse : JSON.stringify(mockResponse);
    
    return {
      ok: statusCode >= 200 && statusCode < 300,
      status: statusCode,
      statusText: statusCode === 200 ? 'OK' : 'Error',
      text: async () => responseText,
      json: async () => typeof mockResponse === 'string' ? JSON.parse(mockResponse) : mockResponse,
      headers: new Headers({ 'Content-Type': 'application/json' }),
      redirected: false,
      type: 'basic',
      url: url,
      clone: () => ({} as Response),
      body: null,
      bodyUsed: false,
      arrayBuffer: async () => new ArrayBuffer(0),
      blob: async () => new Blob(),
      formData: async () => new FormData(),
    } as Response;
  };
}

// ============================================================================
// Tests
// ============================================================================

/**
 * Test 1: Mock network - successful request
 */
async function testMockSuccessfulRequest(): Promise<boolean> {
  console.log('🧪 Test 1: Mock Network - Successful Request');
  console.log('  预期: 使用 mock fetch 成功获取响应\n');
  
  const originalFetch = globalThis.fetch;
  const mockIntent = '根据您的操作，建议您整理文件夹结构';
  const mockResponse = { intent: mockIntent, success: true };
  
  try {
    // Replace global fetch with mock
    globalThis.fetch = createMockFetch(mockResponse);
    
    const token = 'test-token-123';
    setSettingsProvider(async () => ({
      baseUrl: '', apiKey: '', modelName: '', behaviorApiToken: token, useMode: 'inference'
    }));

    const behaviors = [createMockBehavior('A'), createMockBehavior('B')];
    const result = await inferIntentFromBehaviors(behaviors);
    
    if (result === mockIntent) {
      console.log(`  ✅ Intent received: "${result}"`);
      console.log('  ✅ Test 1 PASSED\n');
      return true;
    } else {
      console.log(`  ❌ Unexpected response: "${result}"`);
      console.log('  ❌ Test 1 FAILED\n');
      return false;
    }
  } catch (error) {
    console.log(`  ❌ Error: ${error}`);
    console.log('  ❌ Test 1 FAILED\n');
    return false;
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/**
 * Test 2: Mock network - API error handling
 */
async function testMockApiError(): Promise<boolean> {
  console.log('🧪 Test 2: Mock Network - API Error Handling');
  console.log('  预期: API 返回错误时正确抛出异常\n');
  
  const originalFetch = globalThis.fetch;
  
  try {
    globalThis.fetch = createMockFetch('Unauthorized', 401);
    
    const token = 'invalid-token';
    setSettingsProvider(async () => ({
      baseUrl: '', apiKey: '', modelName: '', behaviorApiToken: token, useMode: 'inference'
    }));

    const behaviors = [createMockBehavior('A')];
    
    try {
      await inferIntentFromBehaviors(behaviors);
      console.log('  ❌ Expected error to be thrown');
      console.log('  ❌ Test 2 FAILED\n');
      return false;
    } catch (error) {
      if (error instanceof Error && error.message.includes('401')) {
        console.log(`  ✅ Correct error thrown: ${error.message}`);
        console.log('  ✅ Test 2 PASSED\n');
        return true;
      } else {
        console.log(`  ❌ Unexpected error: ${error}`);
        console.log('  ❌ Test 2 FAILED\n');
        return false;
      }
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/**
 * Test 3: No token - should return placeholder
 */
async function testNoToken(): Promise<boolean> {
  console.log('🧪 Test 3: No Token - Placeholder Response');
  console.log('  预期: 没有 token 时返回 placeholder\n');

  setSettingsProvider(async () => null);

  const behaviors = [createMockBehavior('A')];
  const result = await inferIntentFromBehaviors(behaviors);
  
  if (result.includes('placeholder')) {
    console.log(`  ✅ Placeholder returned: "${result}"`);
    console.log('  ✅ Test 3 PASSED\n');
    return true;
  } else {
    console.log(`  ❌ Unexpected response: "${result}"`);
    console.log('  ❌ Test 3 FAILED\n');
    return false;
  }
}

/**
 * Test 4: Mock network - verify request format
 */
async function testRequestFormat(): Promise<boolean> {
  console.log('🧪 Test 4: Mock Network - Verify Request Format');
  console.log('  预期: 请求格式正确（POST、正确的 headers 和 body）\n');
  
  const originalFetch = globalThis.fetch;
  
  interface CapturedRequest {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    body?: string;
  }
  
  let capturedRequest: CapturedRequest | null = null;
  
  try {
    globalThis.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const headersObj: Record<string, string> = {};
      if (init?.headers) {
        const h = init.headers as Record<string, string>;
        Object.keys(h).forEach(key => {
          headersObj[key] = h[key];
        });
      }
      
      capturedRequest = {
        url: typeof input === 'string' ? input : input.toString(),
        method: init?.method,
        headers: headersObj,
        body: init?.body as string | undefined,
      };
      
      return {
        ok: true,
        status: 200,
        text: async () => '{"intent": "success"}',
        json: async () => ({ intent: 'success' }),
      } as Response;
    };
    
    const behaviors = [createMockBehavior('test')];
    const token = 'my-secret-token';
    setSettingsProvider(async () => ({
      baseUrl: '', apiKey: '', modelName: '', behaviorApiToken: token, useMode: 'inference'
    }));

    await inferIntentFromBehaviors(behaviors);
    
    if (!capturedRequest) {
      console.log('  ❌ No request captured');
      console.log('  ❌ Test 4 FAILED\n');
      return false;
    }
    
    const req = capturedRequest as CapturedRequest;
    const headers = req.headers || {};
    const isCorrectUrl = req.url === BEHAVIOR2INTENT_ENDPOINT;
    const isPost = req.method === 'POST';
    const hasCorrectAuth = headers['Authorization'] === `Bearer ${token}`;
    const hasContentType = headers['Content-Type'] === 'application/json';
    const hasCorrectBody = req.body === JSON.stringify({ behaviors });
    
    console.log(`  📋 URL correct: ${isCorrectUrl}`);
    console.log(`  📋 Method POST: ${isPost}`);
    console.log(`  📋 Authorization header: ${hasCorrectAuth}`);
    console.log(`  📋 Content-Type header: ${hasContentType}`);
    console.log(`  📋 Body format (wrapped): ${hasCorrectBody}`);
    
    if (isCorrectUrl && isPost && hasCorrectAuth && hasContentType && hasCorrectBody) {
      console.log('  ✅ Test 4 PASSED\n');
      return true;
    } else {
      console.log('  ❌ Test 4 FAILED\n');
      return false;
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
}

/**
 * Test 5: Real network request (optional - needs valid token)
 * This test only runs if BEHAVIOR_API_TOKEN environment variable is set
 */
async function testRealNetworkRequest(): Promise<boolean> {
  const token = process.env.BEHAVIOR_API_TOKEN;
  
  if (!token) {
    console.log('🧪 Test 5: Real Network Request - SKIPPED');
    console.log('  ⚠️  Set BEHAVIOR_API_TOKEN environment variable to run this test\n');
    return true; // Skip but don't fail
  }
  
  console.log('🧪 Test 5: Real Network Request');
  console.log('  预期: 真实网络请求成功返回响应\n');
  
  try {
    setSettingsProvider(async () => ({
      baseUrl: '', apiKey: '', modelName: '', behaviorApiToken: token, useMode: 'inference'
    }));

    const behaviors = [
      createMockBehavior('Documents'),
      createMockBehavior('Downloads'),
    ];
    
    const result = await inferIntentFromBehaviors(behaviors);
    
    console.log(`  ✅ Real API response: "${result.substring(0, 100)}..."`);
    console.log('  ✅ Test 5 PASSED\n');
    return true;
  } catch (error) {
    console.log(`  ❌ Real API error: ${error}`);
    console.log('  ❌ Test 5 FAILED\n');
    return false;
  }
}

// ============================================================================
// Run Tests
// ============================================================================

async function runTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          Behavior2Intent API 测试套件                      ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  const results: boolean[] = [];

  results.push(await testMockSuccessfulRequest());
  results.push(await testMockApiError());
  results.push(await testNoToken());
  results.push(await testRequestFormat());
  results.push(await testRealNetworkRequest());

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

