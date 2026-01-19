/**
 * IPC Handlers Unit Tests
 *
 * Tests for behavior and network connection IPC handlers.
 */

import type { BehaviorRecord, NetworkConnection } from '../src/shared/types';

// Mock behavior handler state
let globalBehaviors: BehaviorRecord[] = [];
const BEHAVIOR_WINDOW_SIZE = 10;

function recordBehavior(behavior: BehaviorRecord): void {
  globalBehaviors.push(behavior);
  if (globalBehaviors.length > BEHAVIOR_WINDOW_SIZE) {
    globalBehaviors = globalBehaviors.slice(-BEHAVIOR_WINDOW_SIZE);
  }
}

function clearBehaviors(): void {
  globalBehaviors = [];
}

function removeBehavior(index: number): boolean {
  if (index < 0 || index >= globalBehaviors.length) {
    return false;
  }
  globalBehaviors.splice(index, 1);
  return true;
}

function getGlobalBehaviors(): BehaviorRecord[] {
  return globalBehaviors;
}

// Mock network handler state
let savedConnections: NetworkConnection[] = [];

function saveConnection(connection: NetworkConnection): void {
  const existingIndex = savedConnections.findIndex(c => c.id === connection.id);
  if (existingIndex >= 0) {
    savedConnections[existingIndex] = connection;
  } else {
    savedConnections.push(connection);
  }
}

function removeConnection(connectionId: string): void {
  savedConnections = savedConnections.filter(c => c.id !== connectionId);
}

function getNetworkConnections(): NetworkConnection[] {
  return savedConnections;
}

async function runIPCHandlersTests(): Promise<void> {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          IPC Handlers Unit Tests                          ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  let testsPassed = 0;
  let testsFailed = 0;

  // ============================================================================
  // BEHAVIOR HANDLERS TESTS
  // ============================================================================

  console.log('📋 BEHAVIOR HANDLERS');
  console.log('');

  // Test 1: Record single behavior
  console.log('🧪 Test 1: Record single behavior');
  try {
    clearBehaviors();
    const behavior: BehaviorRecord = {
      command: 'cd',
      args: ['/home/user'],
      result: 'success',
      timestamp: Date.now(),
    };

    recordBehavior(behavior);
    const behaviors = getGlobalBehaviors();

    if (behaviors.length === 1 && behaviors[0].command === 'cd') {
      console.log('  ✅ PASSED: Behavior recorded');
      console.log(`     - Command: ${behaviors[0].command}`);
      console.log(`     - Args: ${behaviors[0].args.join(', ')}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Behavior not recorded');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 2: Record multiple behaviors (circular buffer)
  console.log('🧪 Test 2: Record 12 behaviors (circular buffer, max 10)');
  try {
    clearBehaviors();

    for (let i = 0; i < 12; i++) {
      const behavior: BehaviorRecord = {
        command: `cmd-${i}`,
        args: [`arg-${i}`],
        result: i % 2 === 0 ? 'success' : 'error',
        timestamp: Date.now() + i,
      };
      recordBehavior(behavior);
    }

    const behaviors = getGlobalBehaviors();
    if (
      behaviors.length === 10 &&
      behaviors[0].command === 'cmd-2' &&
      behaviors[9].command === 'cmd-11'
    ) {
      console.log('  ✅ PASSED: Circular buffer working');
      console.log(`     - Total behaviors: ${behaviors.length} (max 10)`);
      console.log(`     - First (kept): cmd-2 (was cmd-0)`);
      console.log(`     - Last (kept): cmd-11 (just added)`);
      console.log(`     - Dropped: cmd-0, cmd-1`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Circular buffer not working');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 3: Remove behavior by index
  console.log('🧪 Test 3: Remove behavior by index');
  try {
    const initialCount = getGlobalBehaviors().length;
    const removed = removeBehavior(5);

    if (removed && getGlobalBehaviors().length === initialCount - 1) {
      console.log('  ✅ PASSED: Behavior removed by index');
      console.log(`     - Initial count: ${initialCount}`);
      console.log(`     - After removal: ${getGlobalBehaviors().length}`);
      console.log(`     - Removed index: 5`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Behavior not removed');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 4: Remove invalid index
  console.log('🧪 Test 4: Remove invalid index (should fail gracefully)');
  try {
    const removed1 = removeBehavior(-1);
    const removed2 = removeBehavior(999);

    if (!removed1 && !removed2) {
      console.log('  ✅ PASSED: Invalid indices rejected correctly');
      console.log(`     - Index -1: rejected ✓`);
      console.log(`     - Index 999: rejected ✓`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Invalid indices not rejected');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 5: Clear all behaviors
  console.log('🧪 Test 5: Clear all behaviors');
  try {
    clearBehaviors();
    const behaviors = getGlobalBehaviors();

    if (behaviors.length === 0) {
      console.log('  ✅ PASSED: All behaviors cleared');
      console.log(`     - Behavior count: ${behaviors.length}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Behaviors not cleared');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // ============================================================================
  // NETWORK HANDLERS TESTS
  // ============================================================================

  console.log('📋 NETWORK HANDLERS');
  console.log('');

  // Test 6: Save single connection
  console.log('🧪 Test 6: Save single network connection');
  try {
    savedConnections = [];

    const connection: NetworkConnection = {
      id: 'conn-1',
      name: 'Production Server',
      type: 'sftp',
      host: 'prod.example.com',
      port: 22,
      username: 'admin',
      password: 'secret',
      path: '/var/www',
    };

    saveConnection(connection);
    const connections = getNetworkConnections();

    if (connections.length === 1 && connections[0].id === 'conn-1') {
      console.log('  ✅ PASSED: Connection saved');
      console.log(`     - Name: ${connections[0].name}`);
      console.log(`     - Type: ${connections[0].type}`);
      console.log(`     - Host: ${connections[0].host}:${connections[0].port}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Connection not saved');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 7: Save multiple connections
  console.log('🧪 Test 7: Save multiple network connections');
  try {
    const conn2: NetworkConnection = {
      id: 'conn-2',
      name: 'Dev Server',
      type: 'ftp',
      host: 'dev.example.com',
      port: 21,
      username: 'dev',
      password: 'devpass',
      path: '/home/dev',
    };

    saveConnection(conn2);
    const connections = getNetworkConnections();

    if (connections.length === 2) {
      console.log('  ✅ PASSED: Multiple connections saved');
      console.log(`     - Count: ${connections.length}`);
      console.log(`     - Conn 1: ${connections[0].name}`);
      console.log(`     - Conn 2: ${connections[1].name}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Connections not saved');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 8: Update existing connection
  console.log('🧪 Test 8: Update existing connection');
  try {
    const updated: NetworkConnection = {
      id: 'conn-1',
      name: 'Production Server (Updated)',
      type: 'sftp',
      host: 'new-prod.example.com',
      port: 2222,
      username: 'newadmin',
      password: 'newsecret',
      path: '/app/www',
    };

    saveConnection(updated);
    const connections = getNetworkConnections();

    if (
      connections.length === 2 &&
      connections[0].host === 'new-prod.example.com' &&
      connections[0].name === 'Production Server (Updated)'
    ) {
      console.log('  ✅ PASSED: Connection updated (not duplicated)');
      console.log(`     - Total count: ${connections.length} (unchanged)`);
      console.log(`     - Updated host: ${connections[0].host}`);
      console.log(`     - Updated port: ${connections[0].port}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Connection not updated correctly');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 9: Remove connection
  console.log('🧪 Test 9: Remove network connection');
  try {
    removeConnection('conn-1');
    const connections = getNetworkConnections();

    if (connections.length === 1 && connections[0].id === 'conn-2') {
      console.log('  ✅ PASSED: Connection removed');
      console.log(`     - Removed: conn-1`);
      console.log(`     - Remaining count: ${connections.length}`);
      console.log(`     - Remaining: ${connections[0].name}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Connection not removed');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 10: Remove non-existent connection
  console.log('🧪 Test 10: Remove non-existent connection');
  try {
    const initialCount = getNetworkConnections().length;
    removeConnection('conn-999');
    const finalCount = getNetworkConnections().length;

    if (initialCount === finalCount) {
      console.log('  ✅ PASSED: Non-existent removal handled');
      console.log(`     - Count unchanged: ${finalCount}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Count changed unexpectedly');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Summary
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  📊 测试结果: ${testsPassed}/${testsPassed + testsFailed} 通过`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');

  if (testsFailed === 0) {
    console.log('✅ IPC Handlers tests all passed!');
  } else {
    console.log(`❌ ${testsFailed} IPC Handlers tests failed`);
  }
}

export { runIPCHandlersTests };

// Run tests if this file is executed directly
if (require.main === module) {
  runIPCHandlersTests().catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}
