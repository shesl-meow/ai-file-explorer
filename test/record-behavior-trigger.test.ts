/**
 * Record Behavior Trigger Test
 * 
 * 测试 recordBehavior 是否触发 behaviorListToPrompt
 * 运行: npm run test:record-behavior-trigger
 */

import { BehaviorRecord } from '../src/shared/types';
import { BehaviorPromptQueue, behaviorListToPrompt } from '../src/main/services/behaviorPromptService';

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

/**
 * Test: recordBehavior triggers behaviorListToPrompt
 * 
 * 模拟 addGlobalBehavior 的行为：
 * 1. 添加 behavior 到 globalBehaviors
 * 2. 调用 pushBehaviors 触发 prompt 生成
 * 3. 验证 behaviorListToPrompt 被调用
 */
async function testRecordBehaviorTriggersPrompt() {
  console.log('🧪 Test: Record Behavior Triggers Prompt');
  console.log('  场景: recordBehavior 后，需要 assert behaviorListToPrompt 调用次数\n');

  let behaviorListToPromptCallCount: number = 0;
  let receivedBehaviors: BehaviorRecord[] = [];
  const globalBehaviors: BehaviorRecord[] = [];
  const BEHAVIOR_WINDOW_SIZE = 10;

  // 创建 mock 的 behaviorListToPrompt 函数
  const mockBehaviorListToPrompt = async (behaviors: BehaviorRecord[]): Promise<string> => {
    behaviorListToPromptCallCount++;
    receivedBehaviors = behaviors;
    console.log(`  📡 behaviorListToPrompt 被调用 (第 ${behaviorListToPromptCallCount} 次)`);
    console.log(`  📡 接收到的 behaviors 数量: ${behaviors.length}`);
    
    // 模拟实际的 behaviorListToPrompt 行为（简化版）
    return `Prompt for ${behaviors.length} behaviors`;
  };

  // 创建 BehaviorPromptQueue，使用 mock 的 processor
  const queue = new BehaviorPromptQueue(mockBehaviorListToPrompt);

  // 模拟 addGlobalBehavior 函数
  function addGlobalBehavior(behavior: BehaviorRecord) {
    globalBehaviors.push(behavior);
    if (globalBehaviors.length > BEHAVIOR_WINDOW_SIZE) {
      globalBehaviors.splice(0, globalBehaviors.length - BEHAVIOR_WINDOW_SIZE);
    }

    // 触发 behaviorListToPrompt（模拟 pushBehaviors 调用）
    queue.push([...globalBehaviors]);
  }

  // 测试步骤 1: 记录第一个 behavior
  console.log('  ⏱️ Step 1: 记录第一个 behavior');
  addGlobalBehavior(createMockBehavior('A'));
  await sleep(100);

  const count1: number = behaviorListToPromptCallCount;
  if (count1 !== 1) {
    console.log(`  ❌ 第一次 recordBehavior 后，behaviorListToPrompt 应该被调用 1 次，实际 ${count1} 次`);
    return false;
  }
  const length1: number = receivedBehaviors.length;
  if (length1 !== 1) {
    console.log(`  ❌ 第一次 recordBehavior 后，behaviors 长度应该为 1，实际 ${length1}`);
    return false;
  }
  console.log('  ✅ Step 1 PASSED: 第一次 recordBehavior 触发了 behaviorListToPrompt');

  // 测试步骤 2: 记录第二个 behavior
  console.log('  ⏱️ Step 2: 记录第二个 behavior');
  addGlobalBehavior(createMockBehavior('B'));
  await sleep(100);

  const count2: number = behaviorListToPromptCallCount;
  if (count2 !== 2) {
    console.log(`  ❌ 第二次 recordBehavior 后，behaviorListToPrompt 应该被调用 2 次，实际 ${count2} 次`);
    return false;
  }
  const length2: number = receivedBehaviors.length;
  if (length2 !== 2) {
    console.log(`  ❌ 第二次 recordBehavior 后，behaviors 长度应该为 2，实际 ${length2}`);
    return false;
  }
  console.log('  ✅ Step 2 PASSED: 第二次 recordBehavior 触发了 behaviorListToPrompt');

  // 测试步骤 3: 记录第三个 behavior
  console.log('  ⏱️ Step 3: 记录第三个 behavior');
  addGlobalBehavior(createMockBehavior('C'));
  await sleep(100);

  if (behaviorListToPromptCallCount !== 3) {
    console.log(`  ❌ 第三次 recordBehavior 后，behaviorListToPrompt 应该被调用 3 次，实际 ${behaviorListToPromptCallCount} 次`);
    return false;
  }
  if (receivedBehaviors.length !== 3) {
    console.log(`  ❌ 第三次 recordBehavior 后，behaviors 长度应该为 3，实际 ${receivedBehaviors.length}`);
    return false;
  }
  console.log('  ✅ Step 3 PASSED: 第三次 recordBehavior 触发了 behaviorListToPrompt');

  console.log(`\n  📊 最终结果:`);
  console.log(`     - behaviorListToPrompt 调用次数: ${behaviorListToPromptCallCount}`);
  console.log(`     - 最终 behaviors 长度: ${receivedBehaviors.length}`);

  const success = behaviorListToPromptCallCount === 3 && receivedBehaviors.length === 3;
  
  if (success) {
    console.log('  ✅ Test PASSED: recordBehavior 正确触发了 behaviorListToPrompt\n');
    return true;
  } else {
    console.log('  ❌ Test FAILED\n');
    return false;
  }
}

/**
 * Test: Multiple rapid recordBehavior calls
 * 
 * 测试快速连续调用 recordBehavior 时，behaviorListToPrompt 的调用情况
 */
async function testMultipleRapidRecordBehavior() {
  console.log('🧪 Test: Multiple Rapid Record Behavior');
  console.log('  场景: 快速连续调用 recordBehavior，验证 behaviorListToPrompt 调用次数\n');

  let behaviorListToPromptCallCount = 0;
  const globalBehaviors: BehaviorRecord[] = [];
  const BEHAVIOR_WINDOW_SIZE = 10;

  // 创建 mock 的 behaviorListToPrompt 函数
  const mockBehaviorListToPrompt = async (behaviors: BehaviorRecord[]): Promise<string> => {
    behaviorListToPromptCallCount++;
    console.log(`  📡 behaviorListToPrompt 被调用 (第 ${behaviorListToPromptCallCount} 次)，behaviors 数量: ${behaviors.length}`);
    // 模拟处理时间
    await sleep(50);
    return `Prompt for ${behaviors.length} behaviors`;
  };

  // 创建 BehaviorPromptQueue
  const queue = new BehaviorPromptQueue(mockBehaviorListToPrompt);

  // 模拟 addGlobalBehavior 函数
  function addGlobalBehavior(behavior: BehaviorRecord) {
    globalBehaviors.push(behavior);
    if (globalBehaviors.length > BEHAVIOR_WINDOW_SIZE) {
      globalBehaviors.splice(0, globalBehaviors.length - BEHAVIOR_WINDOW_SIZE);
    }
    queue.push([...globalBehaviors]);
  }

  // 快速连续调用 recordBehavior
  console.log('  ⏱️ 快速连续调用 5 次 recordBehavior');
  addGlobalBehavior(createMockBehavior('A'));
  addGlobalBehavior(createMockBehavior('B'));
  addGlobalBehavior(createMockBehavior('C'));
  addGlobalBehavior(createMockBehavior('D'));
  addGlobalBehavior(createMockBehavior('E'));

  // 等待所有处理完成
  await sleep(500);

  console.log(`\n  📊 结果:`);
  console.log(`     - behaviorListToPrompt 调用次数: ${behaviorListToPromptCallCount}`);
  console.log(`     - 最终 behaviors 长度: ${globalBehaviors.length}`);

  // 由于队列的合并机制，可能不是每次都会调用
  // 但至少应该被调用一次
  const success = behaviorListToPromptCallCount >= 1 && globalBehaviors.length === 5;
  
  if (success) {
    console.log('  ✅ Test PASSED: 快速连续调用 recordBehavior 正常工作\n');
    return true;
  } else {
    console.log(`  ❌ Test FAILED: behaviorListToPrompt 调用次数 ${behaviorListToPromptCallCount}，behaviors 长度 ${globalBehaviors.length}\n`);
    return false;
  }
}

async function runTests() {
  const results: boolean[] = [];
  results.push(await testRecordBehaviorTriggersPrompt());
  results.push(await testMultipleRapidRecordBehavior());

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

