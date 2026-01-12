/**
 * Unified Task Queue Test
 *
 * 测试 UnifiedTaskQueue 的调度逻辑
 * 运行: npm run test unified-task-queue
 *
 * 核心逻辑:
 * - 推理任务 (inference): 只处理最新的，旧的被 drop
 * - 执行任务 (execution): FIFO 队列，全部必须执行
 * - 优先级: 执行任务 > 推理任务
 * - 单线程: 同一时间只能处理一个任务
 */

import { UnifiedTaskQueue } from '../src/main/services/unifiedTaskQueue';
import type { BehaviorRecord, ExecutionStep, TaskResult } from '../src/shared/types';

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

// Test execution log
interface ExecutionLog {
  type: 'inference' | 'execution';
  label: string;
  timestamp: number;
}

/**
 * Test 1: A(推理)->B(执行)->C(执行)->D(推理)->E(推理)
 * 预期: ABCE 执行, D 被 drop
 */
async function testCase1() {
  console.log('🧪 Test 1: A(推理)->B(执行)->C(执行)->D(推理)->E(推理)');
  console.log('  预期: A,B,C,E 执行, D 被 drop\n');

  const executionLog: ExecutionLog[] = [];
  const startTime = Date.now();

  // Create queue with 1s processing time
  const queue = new UnifiedTaskQueue(
    // Inference processor
    async (behaviors) => {
      const label = behaviors[0]?.args[0]?.split('/').pop() || 'unknown';
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务开始: ${label}`);
      await sleep(1000); // 1s processing
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务完成: ${label}`);
      executionLog.push({ type: 'inference', label, timestamp: Date.now() - startTime });
      return `Intent for ${label}`;
    },
    // Execution processor
    async (promptContent, currentPath, onStep) => {
      const label = promptContent;
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务开始: ${label}`);
      await sleep(1000); // 1s processing
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务完成: ${label}`);
      executionLog.push({ type: 'execution', label, timestamp: Date.now() - startTime });
      return { success: true, data: `Result for ${label}` };
    }
  );

  queue.setResultCallback((result: TaskResult) => {
    // Ignore results for this test
  });

  // Push tasks rapidly
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push A(推理)`);
  queue.pushInferenceTask([createMockBehavior('A')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push B(执行)`);
  queue.pushExecutionTask('B', 'B');

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push C(执行)`);
  queue.pushExecutionTask('C', 'C');

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push D(推理)`);
  queue.pushInferenceTask([createMockBehavior('D')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push E(推理)`);
  queue.pushInferenceTask([createMockBehavior('E')]);

  // Wait for all to complete (4 tasks * 1s each = 4s, plus some buffer)
  await sleep(5000);

  console.log(`\n  📊 执行日志:`);
  executionLog.forEach((log, i) => {
    console.log(`     ${i + 1}. ${log.type === 'inference' ? '推理' : '执行'}: ${log.label} @ ${log.timestamp}ms`);
  });

  // Verify: A, B, C, E executed in some order (D should be dropped)
  const labels = executionLog.map(l => l.label);
  const expectedLabels = ['A', 'B', 'C', 'E'];
  const hasAllExpected = expectedLabels.every(l => labels.includes(l));
  const hasNoD = !labels.includes('D');
  const correctCount = executionLog.length === 4;

  if (hasAllExpected && hasNoD && correctCount) {
    console.log('  ✅ Test 1 PASSED: A,B,C,E 执行, D 被 drop\n');
    return true;
  } else {
    console.log(`  ❌ Test 1 FAILED`);
    console.log(`     Expected: A,B,C,E (4 items, no D)`);
    console.log(`     Got: ${labels.join(',')} (${executionLog.length} items)\n`);
    return false;
  }
}

/**
 * Test 2: A(推理)->B(执行)->sleep1.5s->C(推理)->D(推理)->E(推理)->sleep1s->F(推理)
 * 预期: A,B,E,F 执行, C,D 被 drop
 */
async function testCase2() {
  console.log('🧪 Test 2: A(推理)->B(执行)->sleep1.5s->C(推理)->D(推理)->E(推理)->sleep1s->F(推理)');
  console.log('  预期: A,B,E,F 执行, C,D 被 drop\n');

  const executionLog: ExecutionLog[] = [];
  const startTime = Date.now();

  const queue = new UnifiedTaskQueue(
    async (behaviors) => {
      const label = behaviors[0]?.args[0]?.split('/').pop() || 'unknown';
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务开始: ${label}`);
      await sleep(1000);
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务完成: ${label}`);
      executionLog.push({ type: 'inference', label, timestamp: Date.now() - startTime });
      return `Intent for ${label}`;
    },
    async (promptContent, currentPath, onStep) => {
      const label = promptContent;
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务开始: ${label}`);
      await sleep(1000);
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务完成: ${label}`);
      executionLog.push({ type: 'execution', label, timestamp: Date.now() - startTime });
      return { success: true, data: `Result for ${label}` };
    }
  );

  queue.setResultCallback((result: TaskResult) => {});

  // A(推理) at t=0
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push A(推理)`);
  queue.pushInferenceTask([createMockBehavior('A')]);

  await sleep(50);
  // B(执行) at t=50
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push B(执行)`);
  queue.pushExecutionTask('B', 'B');

  // sleep 1.5s (so A is done at t=1000, B starts, and C,D,E arrive during B)
  await sleep(1500);

  // C,D,E at t=1550~
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push C(推理)`);
  queue.pushInferenceTask([createMockBehavior('C')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push D(推理)`);
  queue.pushInferenceTask([createMockBehavior('D')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push E(推理)`);
  queue.pushInferenceTask([createMockBehavior('E')]);

  // sleep 1s
  await sleep(1000);

  // F(推理) at t=2650~
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push F(推理)`);
  queue.pushInferenceTask([createMockBehavior('F')]);

  // Wait for all to complete
  await sleep(5000);

  console.log(`\n  📊 执行日志:`);
  executionLog.forEach((log, i) => {
    console.log(`     ${i + 1}. ${log.type === 'inference' ? '推理' : '执行'}: ${log.label} @ ${log.timestamp}ms`);
  });

  // Verify: A, B, E, F executed (C, D dropped)
  const labels = executionLog.map(l => l.label);
  const hasA = labels.includes('A');
  const hasB = labels.includes('B');
  const hasE = labels.includes('E');
  const hasF = labels.includes('F');
  const noCD = !labels.includes('C') && !labels.includes('D');
  const correctCount = executionLog.length === 4;

  if (hasA && hasB && hasE && hasF && noCD && correctCount) {
    console.log('  ✅ Test 2 PASSED: A,B,E,F 执行, C,D 被 drop\n');
    return true;
  } else {
    console.log(`  ❌ Test 2 FAILED`);
    console.log(`     Expected: A,B,E,F (4 items, no C,D)`);
    console.log(`     Got: ${labels.join(',')} (${executionLog.length} items)\n`);
    return false;
  }
}

/**
 * Test 3: A(执行)->B(推理)->C(推理)->D(执行)
 * 预期: A,D,C 按顺序执行, B 被 drop
 */
async function testCase3() {
  console.log('🧪 Test 3: A(执行)->B(推理)->C(推理)->D(执行)');
  console.log('  预期: A,D,C 按顺序执行, B 被 drop\n');

  const executionLog: ExecutionLog[] = [];
  const startTime = Date.now();

  const queue = new UnifiedTaskQueue(
    async (behaviors) => {
      const label = behaviors[0]?.args[0]?.split('/').pop() || 'unknown';
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务开始: ${label}`);
      await sleep(1000);
      console.log(`  📡 [t=${Date.now() - startTime}ms] 推理任务完成: ${label}`);
      executionLog.push({ type: 'inference', label, timestamp: Date.now() - startTime });
      return `Intent for ${label}`;
    },
    async (promptContent, currentPath, onStep) => {
      const label = promptContent;
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务开始: ${label}`);
      await sleep(1000);
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行任务完成: ${label}`);
      executionLog.push({ type: 'execution', label, timestamp: Date.now() - startTime });
      return { success: true, data: `Result for ${label}` };
    }
  );

  queue.setResultCallback((result: TaskResult) => {});

  // Push tasks rapidly
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push A(执行)`);
  queue.pushExecutionTask('A', 'A');

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push B(推理)`);
  queue.pushInferenceTask([createMockBehavior('B')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push C(推理)`);
  queue.pushInferenceTask([createMockBehavior('C')]);

  await sleep(50);
  console.log(`  ⏱️ [t=${Date.now() - startTime}ms] Push D(执行)`);
  queue.pushExecutionTask('D', 'D');

  // Wait for all to complete
  await sleep(4000);

  console.log(`\n  📊 执行日志:`);
  executionLog.forEach((log, i) => {
    console.log(`     ${i + 1}. ${log.type === 'inference' ? '推理' : '执行'}: ${log.label} @ ${log.timestamp}ms`);
  });

  // Verify: A, D, C executed in that order (B dropped)
  // Priority: execution tasks first, then latest inference
  const labels = executionLog.map(l => l.label);
  const hasA = labels[0] === 'A';
  const hasD = labels[1] === 'D';
  const hasC = labels[2] === 'C';
  const noB = !labels.includes('B');
  const correctCount = executionLog.length === 3;

  if (hasA && hasD && hasC && noB && correctCount) {
    console.log('  ✅ Test 3 PASSED: A,D,C 按顺序执行, B 被 drop\n');
    return true;
  } else {
    console.log(`  ❌ Test 3 FAILED`);
    console.log(`     Expected: A,D,C in order (3 items, no B)`);
    console.log(`     Got: ${labels.join(',')} (${executionLog.length} items)\n`);
    return false;
  }
}

/**
 * Test 4: 验证执行任务 FIFO
 * A(执行)->B(执行)->C(执行)->D(执行)->E(执行)
 * 预期: A,B,C,D,E 按顺序执行
 */
async function testExecutionFIFO() {
  console.log('🧪 Test 4: 执行任务 FIFO 验证');
  console.log('  场景: A(执行)->B(执行)->C(执行)->D(执行)->E(执行)');
  console.log('  预期: A,B,C,D,E 按顺序执行\n');

  const executionLog: ExecutionLog[] = [];
  const startTime = Date.now();

  const queue = new UnifiedTaskQueue(
    async (behaviors) => { return ''; },
    async (promptContent, currentPath, onStep) => {
      const label = promptContent;
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行: ${label}`);
      await sleep(200); // Shorter delay for this test
      executionLog.push({ type: 'execution', label, timestamp: Date.now() - startTime });
      return { success: true };
    }
  );

  queue.setResultCallback((result: TaskResult) => {});

  // Push all execution tasks
  for (const label of ['A', 'B', 'C', 'D', 'E']) {
    queue.pushExecutionTask(label, label);
    await sleep(10);
  }

  await sleep(2000);

  console.log(`\n  📊 执行顺序: ${executionLog.map(l => l.label).join(' -> ')}`);

  const labels = executionLog.map(l => l.label);
  const isOrdered = labels.join('') === 'ABCDE';

  if (isOrdered && labels.length === 5) {
    console.log('  ✅ Test 4 PASSED: FIFO 顺序正确\n');
    return true;
  } else {
    console.log(`  ❌ Test 4 FAILED: 顺序不正确\n`);
    return false;
  }
}

async function runTests() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  Unified Task Queue Test Suite');
  console.log('═══════════════════════════════════════════════════════════\n');

  const results: boolean[] = [];

  results.push(await testCase1());
  results.push(await testCase2());
  results.push(await testCase3());
  results.push(await testExecutionFIFO());

  const passed = results.filter(r => r).length;
  const total = results.length;

  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  📊 测试结果: ${passed}/${total} 通过`);
  console.log('═══════════════════════════════════════════════════════════');

  if (passed === total) {
    console.log('\n✅ 所有测试通过！');
    process.exit(0);
  } else {
    console.log('\n❌ 部分测试失败');
    process.exit(1);
  }
}

runTests().catch(console.error);
