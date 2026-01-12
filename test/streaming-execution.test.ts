/**
 * Streaming Execution Updates Test
 *
 * 测试执行 Claude Agent 时 executionSteps 流式更新
 * 运行: npm run test streaming-execution
 */

import { UnifiedTaskQueue } from '../src/main/services/unifiedTaskQueue';
import type { ExecutionStep, TaskResult } from '../src/shared/types';

// Helper to sleep
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Test: 流式执行步骤更新
 */
async function testStreamingSteps() {
  console.log('🧪 Test: 流式执行步骤更新');
  console.log('  场景: 执行一个任务，期间产生多个执行步骤');
  console.log('  预期: 每个步骤都通过 onStreaming 回调实时传递\n');

  const receivedSteps: { promptId: string; step: ExecutionStep }[] = [];
  const startTime = Date.now();

  const queue = new UnifiedTaskQueue(
    // Inference processor (not used in this test)
    async () => '',
    // Execution processor with streaming steps
    async (promptContent, currentPath, onStep) => {
      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行开始: ${promptContent}`);

      // Simulate thinking step
      onStep({
        type: 'thinking',
        content: 'Analyzing the request...',
        timestamp: Date.now(),
      });
      await sleep(200);

      // Simulate tool call step
      onStep({
        type: 'tool_call',
        content: 'Reading file at /path/to/file',
        timestamp: Date.now(),
        toolName: 'Read',
      });
      await sleep(200);

      // Simulate tool result step
      onStep({
        type: 'tool_result',
        content: 'File content: Hello World',
        timestamp: Date.now(),
        toolName: 'Read',
      });
      await sleep(200);

      // Simulate text output step
      onStep({
        type: 'text',
        content: 'Successfully completed the task.',
        timestamp: Date.now(),
      });

      console.log(`  🔧 [t=${Date.now() - startTime}ms] 执行完成`);
      return { success: true, data: 'Task completed' };
    }
  );

  // Set result callback
  queue.setResultCallback((result: TaskResult) => {
    if (result.type === 'execution') {
      console.log(`  📤 任务完成: ${result.success ? '成功' : '失败'}`);
    }
  });

  // Set streaming callback
  queue.setStreamingCallback((promptId, step) => {
    receivedSteps.push({ promptId, step });
    console.log(`  📡 收到步骤: ${step.type} - ${step.content.substring(0, 30)}...`);
  });

  // Push an execution task
  queue.pushExecutionTask('test-prompt', 'Test execution', '/test/path');

  // Wait for completion
  await sleep(2000);

  console.log(`\n  📊 结果:`);
  console.log(`     - 收到的步骤数: ${receivedSteps.length}`);
  console.log(`     - 步骤类型: ${receivedSteps.map(s => s.step.type).join(', ')}`);

  // Verify all 4 steps were received
  const hasThinking = receivedSteps.some(s => s.step.type === 'thinking');
  const hasToolCall = receivedSteps.some(s => s.step.type === 'tool_call');
  const hasToolResult = receivedSteps.some(s => s.step.type === 'tool_result');
  const hasText = receivedSteps.some(s => s.step.type === 'text');
  const allSamePromptId = receivedSteps.every(s => s.promptId === 'test-prompt');

  if (hasThinking && hasToolCall && hasToolResult && hasText && allSamePromptId && receivedSteps.length === 4) {
    console.log('\n  ✅ Test PASSED: 所有执行步骤都正确流式传递\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED');
    console.log(`     Expected: 4 steps (thinking, tool_call, tool_result, text)`);
    console.log(`     Got: ${receivedSteps.length} steps\n`);
    return false;
  }
}

/**
 * Test: 步骤包含工具名称
 */
async function testStepWithToolName() {
  console.log('🧪 Test: 步骤包含工具名称');
  console.log('  预期: tool_call 和 tool_result 步骤包含 toolName\n');

  const receivedSteps: ExecutionStep[] = [];

  const queue = new UnifiedTaskQueue(
    async () => '',
    async (promptContent, currentPath, onStep) => {
      onStep({
        type: 'tool_call',
        content: 'Executing bash command',
        timestamp: Date.now(),
        toolName: 'Bash',
      });
      await sleep(100);
      onStep({
        type: 'tool_result',
        content: 'Command output',
        timestamp: Date.now(),
        toolName: 'Bash',
      });
      return { success: true };
    }
  );

  queue.setResultCallback(() => {});
  queue.setStreamingCallback((promptId, step) => {
    receivedSteps.push(step);
  });

  queue.pushExecutionTask('test-2', 'Test', '/test');
  await sleep(500);

  const toolCallStep = receivedSteps.find(s => s.type === 'tool_call');
  const toolResultStep = receivedSteps.find(s => s.type === 'tool_result');

  console.log(`  📊 结果:`);
  console.log(`     - tool_call toolName: ${toolCallStep?.toolName}`);
  console.log(`     - tool_result toolName: ${toolResultStep?.toolName}`);

  const success = toolCallStep?.toolName === 'Bash' && toolResultStep?.toolName === 'Bash';

  if (success) {
    console.log('\n  ✅ Test PASSED: 工具名称正确传递\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED\n');
    return false;
  }
}

/**
 * Test: 多个任务的流式更新互不干扰
 */
async function testMultipleTasksStreaming() {
  console.log('🧪 Test: 多个任务的流式更新');
  console.log('  场景: 连续执行两个任务');
  console.log('  预期: 每个任务的步骤都正确关联到对应的 promptId\n');

  const receivedSteps: { promptId: string; step: ExecutionStep }[] = [];

  const queue = new UnifiedTaskQueue(
    async () => '',
    async (promptContent, currentPath, onStep) => {
      onStep({
        type: 'text',
        content: `Processing: ${promptContent}`,
        timestamp: Date.now(),
      });
      await sleep(200);
      return { success: true };
    }
  );

  queue.setResultCallback(() => {});
  queue.setStreamingCallback((promptId, step) => {
    receivedSteps.push({ promptId, step });
  });

  // Push two tasks
  queue.pushExecutionTask('prompt-1', 'Task 1', '/test');
  await sleep(50);
  queue.pushExecutionTask('prompt-2', 'Task 2', '/test');

  // Wait for both to complete
  await sleep(1000);

  console.log(`  📊 结果:`);
  console.log(`     - 收到的步骤数: ${receivedSteps.length}`);
  receivedSteps.forEach((s, i) => {
    console.log(`     ${i + 1}. promptId: ${s.promptId}, content: ${s.step.content}`);
  });

  const prompt1Steps = receivedSteps.filter(s => s.promptId === 'prompt-1');
  const prompt2Steps = receivedSteps.filter(s => s.promptId === 'prompt-2');

  const success = prompt1Steps.length === 1 &&
                  prompt2Steps.length === 1 &&
                  prompt1Steps[0].step.content.includes('Task 1') &&
                  prompt2Steps[0].step.content.includes('Task 2');

  if (success) {
    console.log('\n  ✅ Test PASSED: 每个任务的步骤正确关联\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED\n');
    return false;
  }
}

async function runTests() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  Streaming Execution Updates Test Suite');
  console.log('═══════════════════════════════════════════════════════════\n');

  const results: boolean[] = [];

  results.push(await testStreamingSteps());
  results.push(await testStepWithToolName());
  results.push(await testMultipleTasksStreaming());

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
