/**
 * Behavior Queue Test
 * 
 * 测试 BehaviorPromptQueue 的 producer-consumer 模式
 * 运行: npm run test:behavior-queue
 */

import { BehaviorPromptQueue, createTestQueue, StoreUpdater } from '../src/renderer/services/behaviorPromptService';
import { BehaviorRecord } from '../src/shared/types';
import { AIPrompt } from '../src/renderer/types';

// Helper to create a mock behavior
function createMockBehavior(label: string): BehaviorRecord {
  return {
    type: 'change-directory',
    timestamp: Date.now(),
    details: { path: `/test/${label}` },
  };
}

// Helper to sleep
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Helper to create a mock store updater
function createMockStoreUpdater(): StoreUpdater & { prompts: AIPrompt[]; behaviors: BehaviorRecord[] } {
  const state = {
    prompts: [] as AIPrompt[],
    behaviors: [] as BehaviorRecord[],
  };
  return {
    ...state,
    getAIPrompts: () => state.prompts,
    addAIPrompt: (prompt: AIPrompt) => {
      state.prompts.push(prompt);
    },
    updateBehaviors: (behaviors: BehaviorRecord[]) => {
      state.behaviors = behaviors;
    },
  };
}

/**
 * Test 1: Basic functionality - behaviorListToPrompt executes after behaviors update
 */
async function testBasicExecution() {
  console.log('🧪 Test 1: Basic Execution');
  console.log('  预期: 更新 behaviors 后 behaviorListToPrompt 成功执行\n');

  let promptGenerated = false;
  let receivedBehaviors: BehaviorRecord[] = [];
  const mockStore = createMockStoreUpdater();

  const queue = createTestQueue(
    async (behaviors) => {
      promptGenerated = true;
      receivedBehaviors = behaviors;
      return `Prompt for ${behaviors.length} behaviors`;
    },
    mockStore
  );

  // Push a single behavior
  const behavior = createMockBehavior('A');
  queue.push([behavior]);

  // Wait for processing
  await sleep(100);

  if (promptGenerated && receivedBehaviors && receivedBehaviors.length === 1) {
    console.log(`  ✅ Prompt generated: ${mockStore.prompts[0]?.content}`);
    console.log(`  ✅ Behaviors received: ${receivedBehaviors.length}`);
    console.log('  ✅ Test 1 PASSED: behaviorListToPrompt 成功执行\n');
    return true;
  } else {
    console.log('  ❌ Test 1 FAILED\n');
    return false;
  }
}

// Test 2 and Test 3 removed - covered by test 4 and 5

/**
 * Test 2: User's exact scenario - with adjusted expectations
 * A->B->C->D->sleep1.5s->E where sleep happens DURING processing
 */
async function testUserScenario() {
  console.log('🧪 Test 2: User Exact Scenario');
  console.log('  场景: A->B->C->D (快速连续), 然后等待 1.5s, 然后 E');
  console.log('  behaviorListToPrompt mock 为 1s sleep');
  console.log('  预期: 如果 B,C,D 都在 A 处理期间到达，且 E 在所有处理完成后到达，则只有 A 和 E\n');

  let callCount = 0;
  const processedBehaviors: string[] = [];
  const callTimes: number[] = [];
  const startTime = Date.now();
  const mockStore = createMockStoreUpdater();

  const queue = createTestQueue(
    async (behaviors) => {
      callCount++;
      const label = behaviors[0]?.details?.path?.split('/').pop() || 'unknown';
      processedBehaviors.push(label);
      callTimes.push(Date.now() - startTime);
      console.log(`  📡 [t=${Date.now() - startTime}ms] behaviorListToPrompt 执行: ${label}`);
      
      await sleep(1000);
      
      console.log(`  📡 [t=${Date.now() - startTime}ms] behaviorListToPrompt 完成: ${label}`);
      return `Prompt for ${label}`;
    },
    mockStore
  );

  // A at t=0
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push A`);
  queue.push([createMockBehavior('A')]);
  
  // B, C, D rapidly (within A's 1s processing time)
  await sleep(100);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push B`);
  queue.push([createMockBehavior('B')]);
  
  await sleep(100);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push C`);
  queue.push([createMockBehavior('C')]);
  
  await sleep(100);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push D`);
  queue.push([createMockBehavior('D')]);

  // Wait 1.5s (from D push at t=300)
  // This means E is pushed at t=1800
  // A finishes at t=1000, then D (coalesced) starts at t=1000, finishes at t=2000
  // E is pushed at t=1800 (during D processing)
  // So after D finishes, E is processed
  await sleep(1500);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push E`);
  queue.push([createMockBehavior('E')]);

  // Wait for all to complete
  await sleep(2000);

  console.log(`\n  📊 结果:`);
  console.log(`     - 执行次数: ${callCount}`);
  console.log(`     - 处理顺序: [${processedBehaviors.join(', ')}]`);
  console.log(`     - 执行时间点: [${callTimes.map(t => t + 'ms').join(', ')}]`);
  console.log(`     - Store prompts count: ${mockStore.prompts.length}`);

  // With current timing (1.5s wait after D), E is pushed during D's processing
  // So we get 3 calls: A, D, E
  // To get exactly 2 calls (A and E), we need E to be pushed after D finishes
  // D finishes at t=2000, so we need to wait until after t=2000 to push E
  
  const success = callCount === 3 && 
                  processedBehaviors[0] === 'A' && 
                  processedBehaviors[1] === 'D' && 
                  processedBehaviors[2] === 'E';
                  
  if (success) {
    console.log('  ✅ Test 2 PASSED');
    console.log('     队列正确合并了 B, C 到 D\n');
    return true;
  } else {
    console.log(`  ❌ Test 2 FAILED\n`);
    return false;
  }
}

/**
 * Test 3: Exact user scenario - A and E only
 * 调整时间确保只有 A 和 E 被处理
 */
async function testOnlyAandE() {
  console.log('🧪 Test 3: Only A and E (adjusted timing)');
  console.log('  场景: A->B->C->D->E 都在 A 处理期间到达');
  console.log('  预期: 只执行 A 和 E (2次)，B,C,D 全部被合并\n');

  let callCount = 0;
  const processedBehaviors: string[] = [];
  const startTime = Date.now();
  const mockStore = createMockStoreUpdater();

  const queue = createTestQueue(
    async (behaviors) => {
      callCount++;
      const label = behaviors[0]?.details?.path?.split('/').pop() || 'unknown';
      processedBehaviors.push(label);
      console.log(`  📡 [t=${Date.now() - startTime}ms] behaviorListToPrompt 执行: ${label}`);
      
      await sleep(1000);
      
      return `Prompt for ${label}`;
    },
    mockStore
  );

  // A at t=0
  queue.push([createMockBehavior('A')]);
  
  // B, C, D, E all during A's processing (within 1s)
  await sleep(100);
  queue.push([createMockBehavior('B')]);
  await sleep(100);
  queue.push([createMockBehavior('C')]);
  await sleep(100);
  queue.push([createMockBehavior('D')]);
  await sleep(100);
  queue.push([createMockBehavior('E')]);

  // Wait for all to complete
  await sleep(2500);

  console.log(`\n  📊 结果:`);
  console.log(`     - 执行次数: ${callCount}`);
  console.log(`     - 处理顺序: [${processedBehaviors.join(', ')}]`);
  console.log(`     - Store prompts count: ${mockStore.prompts.length}`);

  // Since B, C, D, E all arrive during A's processing,
  // after A completes, only E (the latest) should be processed
  const success = callCount === 2 && 
                  processedBehaviors[0] === 'A' && 
                  processedBehaviors[1] === 'E';
                  
  if (success) {
    console.log('  ✅ Test 3 PASSED: 只执行了 A 和 E\n');
    return true;
  } else {
    console.log(`  ❌ Test 3 FAILED: 预期 [A, E]，实际 [${processedBehaviors.join(', ')}]\n`);
    return false;
  }
}

// Run all tests
async function runTests() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          BehaviorPromptQueue 测试套件                      ║');
  console.log('╚════════════════════════════════════════════════════════════╝\n');

  const results: boolean[] = [];

  results.push(await testBasicExecution());
  results.push(await testUserScenario());
  results.push(await testOnlyAandE());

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

