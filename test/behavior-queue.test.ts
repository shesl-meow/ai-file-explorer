/**
 * Behavior Queue Test
 * 
 * 测试 BehaviorPromptQueue 的 producer-consumer 模式
 * 运行: npm run test:behavior-queue
 */

import { BehaviorPromptQueue } from '../src/main/services/behaviorPromptService';
import { BehaviorRecord, AIPrompt } from '../src/shared/types';

// Helper to create a mock behavior
function createMockBehavior(label: string): BehaviorRecord {
  return {
    command: 'cd',
    args: [`/test/${label}`],
    result: 'success',
    timestamp: Date.now(),
  };
}

// Helper to sleep
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Mock Store for testing
interface MockStore {
  prompts: AIPrompt[];
  behaviors: BehaviorRecord[];
}

function createMockStore(): MockStore {
  return {
    prompts: [],
    behaviors: [],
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
  const mockStore = createMockStore();

  const queue = new BehaviorPromptQueue(async (behaviors) => {
    promptGenerated = true;
    receivedBehaviors = behaviors;
    return `Prompt for ${behaviors.length} behaviors`;
  });

  queue.setResultCallback(({ prompt, behaviors }) => {
    mockStore.prompts.push(prompt);
    mockStore.behaviors = behaviors;
  });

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

/**
 * Test 2: User's exact scenario
 * A->B->C->D->sleep1.5s->E where sleep happens DURING processing
 */
async function testUserScenario() {
  console.log('🧪 Test 2: User Exact Scenario');
  console.log('  场景: A->B->C->D (快速连续), 然后等待 1.5s, 然后 E');
  console.log('  预期: 如果 B,C,D 都在 A 处理期间到达，且 E 在所有处理完成后到达，则只有 A 和 E\n');

  let callCount = 0;
  const processedBehaviors: string[] = [];
  const startTime = Date.now();
  const mockStore = createMockStore();

  const queue = new BehaviorPromptQueue(async (behaviors) => {
    callCount++;
    const args = behaviors[0]?.args;
    const label = args && args.length > 0 ? args[0].split('/').pop() || 'unknown' : 'unknown';
    processedBehaviors.push(label);
    console.log(`  📡 [t=${Date.now() - startTime}ms] Processor 执行: ${label}`);
    
    await sleep(1000);
    
    console.log(`  📡 [t=${Date.now() - startTime}ms] Processor 完成: ${label}`);
    return `Prompt for ${label}`;
  });

  queue.setResultCallback(({ prompt }) => {
    mockStore.prompts.push(prompt);
  });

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
  await sleep(1500);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push E`);
  queue.push([createMockBehavior('E')]);

  // Wait for all to complete
  await sleep(2000);

  console.log(`\n  📊 结果:`);
  console.log(`     - 执行次数: ${callCount}`);
  console.log(`     - 处理顺序: [${processedBehaviors.join(', ')}]`);
  console.log(`     - Store prompts count: ${mockStore.prompts.length}`);

  // Expected: A starts at 0, finishes at 1000. D (coalesced B,C,D) starts at 1000, finishes at 2000.
  // E is pushed at 1800 (during D processing), starts at 2000, finishes at 3000.
  // So we expect A, D, E.
  const success = callCount === 3 && 
                  processedBehaviors[0] === 'A' && 
                  processedBehaviors[1] === 'D' && 
                  processedBehaviors[2] === 'E';
                  
  if (success) {
    console.log('  ✅ Test 2 PASSED');
    return true;
  } else {
    console.log(`  ❌ Test 2 FAILED\n`);
    return false;
  }
}

/**
 * Test 3: Only A and E
 */
async function testOnlyAandE() {
  console.log('🧪 Test 3: Only A and E');
  console.log('  场景: A->B->C->D->E 都在 A 处理期间到达');
  console.log('  预期: 只执行 A 和 E (2次)，B,C,D 全部被合并\n');

  let callCount = 0;
  const processedBehaviors: string[] = [];
  const startTime = Date.now();
  const mockStore = createMockStore();

  const queue = new BehaviorPromptQueue(async (behaviors) => {
    callCount++;
    const args = behaviors[0]?.args;
    const label = args && args.length > 0 ? args[0].split('/').pop() || 'unknown' : 'unknown';
    processedBehaviors.push(label);
    console.log(`  📡 [t=${Date.now() - startTime}ms] Processor 执行: ${label}`);
    await sleep(1000);
    return `Prompt for ${label}`;
  });

  queue.setResultCallback(({ prompt }) => {
    mockStore.prompts.push(prompt);
  });

  queue.push([createMockBehavior('A')]);
  await sleep(100);
  queue.push([createMockBehavior('B')]);
  await sleep(100);
  queue.push([createMockBehavior('C')]);
  await sleep(100);
  queue.push([createMockBehavior('D')]);
  await sleep(100);
  queue.push([createMockBehavior('E')]);

  await sleep(2500);

  console.log(`\n  📊 结果:`);
  console.log(`     - 执行次数: ${callCount}`);
  console.log(`     - 处理顺序: [${processedBehaviors.join(', ')}]`);

  const success = callCount === 2 && 
                  processedBehaviors[0] === 'A' && 
                  processedBehaviors[1] === 'E';
                  
  if (success) {
    console.log('  ✅ Test 3 PASSED\n');
    return true;
  } else {
    console.log(`  ❌ Test 3 FAILED\n`);
    return false;
  }
}

async function runTests() {
  const results: boolean[] = [];
  results.push(await testBasicExecution());
  results.push(await testUserScenario());
  results.push(await testOnlyAandE());

  const passed = results.filter(r => r).length;
  const total = results.length;

  if (passed === total) {
    console.log('\n✅ 所有测试通过！');
    process.exit(0);
  } else {
    console.log('\n❌ 部分测试失败');
    process.exit(1);
  }
}

runTests().catch(console.error);
