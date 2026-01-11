/**
 * Clear Behaviors Test
 * 
 * 测试 clearBehaviors 功能
 * 运行: npm run test:clear-behaviors
 */

import { BehaviorRecord } from '../src/shared/types';

// 模拟 main 进程中的 globalBehaviors 管理
class GlobalBehaviorsManager {
  private behaviors: BehaviorRecord[] = [];
  private readonly BEHAVIOR_WINDOW_SIZE = 10;
  private listeners: Array<(behaviors: BehaviorRecord[]) => void> = [];

  addBehavior(behavior: BehaviorRecord): void {
    this.behaviors.push(behavior);
    if (this.behaviors.length > this.BEHAVIOR_WINDOW_SIZE) {
      this.behaviors = this.behaviors.slice(-this.BEHAVIOR_WINDOW_SIZE);
    }
    this.notifyListeners();
  }

  clearBehaviors(): void {
    this.behaviors = [];
    this.notifyListeners();
  }

  getBehaviors(): BehaviorRecord[] {
    return [...this.behaviors];
  }

  onBehaviorsUpdated(callback: (behaviors: BehaviorRecord[]) => void): () => void {
    this.listeners.push(callback);
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.getBehaviors()));
  }
}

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
 * Test: Clear behaviors and then append, assert length is 1
 */
async function testClearThenAppend() {
  console.log('🧪 Test: Clear Then Append');
  console.log('  场景: 先 clear，然后再 append，assert 长度为 1\n');

  const manager = new GlobalBehaviorsManager();
  let receivedBehaviors: BehaviorRecord[] = [];

  // 监听 behaviors 更新
  const unsubscribe = manager.onBehaviorsUpdated((behaviors) => {
    receivedBehaviors = behaviors;
    console.log(`  📡 Behaviors updated: length = ${behaviors.length}`);
  });

  // 1. 添加一些 behaviors
  console.log('  ⏱️ Step 1: 添加 3 个 behaviors');
  manager.addBehavior(createMockBehavior('A'));
  await sleep(10);
  manager.addBehavior(createMockBehavior('B'));
  await sleep(10);
  manager.addBehavior(createMockBehavior('C'));
  await sleep(10);

  const behaviorsAfterAdd = manager.getBehaviors();
  console.log(`  📊 添加后 behaviors 长度: ${behaviorsAfterAdd.length}`);
  
  if (behaviorsAfterAdd.length !== 3) {
    console.log(`  ❌ 添加后长度不正确，期望 3，实际 ${behaviorsAfterAdd.length}`);
    unsubscribe();
    return false;
  }

  // 2. Clear behaviors
  console.log('  ⏱️ Step 2: 清空 behaviors');
  manager.clearBehaviors();
  await sleep(10);

  const behaviorsAfterClear = manager.getBehaviors();
  console.log(`  📊 清空后 behaviors 长度: ${behaviorsAfterClear.length}`);
  
  if (behaviorsAfterClear.length !== 0) {
    console.log(`  ❌ 清空后长度不正确，期望 0，实际 ${behaviorsAfterClear.length}`);
    unsubscribe();
    return false;
  }

  // 3. Append 一个新的 behavior
  console.log('  ⏱️ Step 3: 添加一个新的 behavior');
  manager.addBehavior(createMockBehavior('D'));
  await sleep(10);

  const behaviorsAfterAppend = manager.getBehaviors();
  console.log(`  📊 追加后 behaviors 长度: ${behaviorsAfterAppend.length}`);

  // 4. Assert 长度为 1
  const success = behaviorsAfterAppend.length === 1;
  
  if (success) {
    console.log('  ✅ Test PASSED: 清空后追加，长度为 1\n');
    unsubscribe();
    return true;
  } else {
    console.log(`  ❌ Test FAILED: 期望长度为 1，实际 ${behaviorsAfterAppend.length}\n`);
    unsubscribe();
    return false;
  }
}

/**
 * Test: Multiple clear and append operations
 */
async function testMultipleClearAppend() {
  console.log('🧪 Test: Multiple Clear and Append');
  console.log('  场景: 多次 clear 和 append 操作\n');

  const manager = new GlobalBehaviorsManager();

  // 添加一些 behaviors
  manager.addBehavior(createMockBehavior('A'));
  manager.addBehavior(createMockBehavior('B'));
  await sleep(10);

  // Clear
  manager.clearBehaviors();
  await sleep(10);

  // Append
  manager.addBehavior(createMockBehavior('C'));
  await sleep(10);

  // Clear again
  manager.clearBehaviors();
  await sleep(10);

  // Append again
  manager.addBehavior(createMockBehavior('D'));
  await sleep(10);

  const finalBehaviors = manager.getBehaviors();
  const success = finalBehaviors.length === 1 && finalBehaviors[0].args[0] === '/test/D';

  if (success) {
    console.log('  ✅ Test PASSED: 多次 clear 和 append 操作正常\n');
    return true;
  } else {
    console.log(`  ❌ Test FAILED: 最终长度应为 1，实际 ${finalBehaviors.length}\n`);
    return false;
  }
}

async function runTests() {
  const results: boolean[] = [];
  results.push(await testClearThenAppend());
  results.push(await testMultipleClearAppend());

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

