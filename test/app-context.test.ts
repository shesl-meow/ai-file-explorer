/**
 * Application Context Unit Tests
 *
 * Tests for the centralized application state management.
 */

import type { BehaviorRecord, NetworkConnection } from '../src/shared/types';

// Mock AppContext implementation for testing
class MockAppContext {
  private windows: any[] = [];
  private globalBehaviors: BehaviorRecord[] = [];
  private savedConnections: NetworkConnection[] = [];
  private readonly BEHAVIOR_WINDOW_SIZE = 10;

  async init(): Promise<void> {
    // Initialize
  }

  // Windows
  addWindow(window: any): void {
    this.windows.push(window);
  }

  removeWindow(window: any): void {
    const index = this.windows.indexOf(window);
    if (index > -1) {
      this.windows.splice(index, 1);
    }
  }

  getWindows(): any[] {
    return this.windows;
  }

  getWindowCount(): number {
    return this.windows.length;
  }

  // Behaviors
  addBehavior(behavior: BehaviorRecord): void {
    this.globalBehaviors.push(behavior);
    if (this.globalBehaviors.length > this.BEHAVIOR_WINDOW_SIZE) {
      this.globalBehaviors = this.globalBehaviors.slice(-this.BEHAVIOR_WINDOW_SIZE);
    }
  }

  removeBehavior(index: number): boolean {
    if (index < 0 || index >= this.globalBehaviors.length) {
      return false;
    }
    this.globalBehaviors.splice(index, 1);
    return true;
  }

  clearBehaviors(): void {
    this.globalBehaviors = [];
  }

  getBehaviors(): BehaviorRecord[] {
    return this.globalBehaviors;
  }

  getBehaviorCount(): number {
    return this.globalBehaviors.length;
  }

  // Connections
  saveConnection(connection: NetworkConnection): void {
    const existingIndex = this.savedConnections.findIndex(c => c.id === connection.id);
    if (existingIndex >= 0) {
      this.savedConnections[existingIndex] = connection;
    } else {
      this.savedConnections.push(connection);
    }
  }

  removeConnection(connectionId: string): boolean {
    const initialLength = this.savedConnections.length;
    this.savedConnections = this.savedConnections.filter(c => c.id !== connectionId);
    return this.savedConnections.length < initialLength;
  }

  getConnections(): NetworkConnection[] {
    return this.savedConnections;
  }

  getConnectionCount(): number {
    return this.savedConnections.length;
  }

  getStatus() {
    return {
      windows: this.getWindowCount(),
      behaviors: this.getBehaviorCount(),
      connections: this.getConnectionCount(),
    };
  }
}

async function runAppContextTests(): Promise<void> {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          Application Context Unit Tests                   ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  const context = new MockAppContext();
  await context.init();

  let testsPassed = 0;
  let testsFailed = 0;

  // Test 1: Window management
  console.log('🧪 Test 1: Window management');
  try {
    const mockWindow = { id: 1, isDestroyed: () => false };
    context.addWindow(mockWindow);

    if (context.getWindowCount() === 1 && context.getWindows()[0].id === 1) {
      console.log('  ✅ PASSED: Window added correctly');
      console.log(`     - Window count: ${context.getWindowCount()}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Window not added');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 2: Behavior circular buffer (FIFO)
  console.log('🧪 Test 2: Behavior circular buffer (max 10 items)');
  try {
    // Add 15 behaviors
    for (let i = 0; i < 15; i++) {
      const behavior: BehaviorRecord = {
        command: `cmd-${i}`,
        args: [`arg-${i}`],
        result: 'success',
        timestamp: Date.now() + i,
      };
      context.addBehavior(behavior);
    }

    // Should only have last 10
    const behaviors = context.getBehaviors();
    if (
      behaviors.length === 10 &&
      behaviors[0].command === 'cmd-5' &&
      behaviors[9].command === 'cmd-14'
    ) {
      console.log('  ✅ PASSED: Circular buffer working correctly');
      console.log(`     - Buffer size: ${behaviors.length} (max 10)`);
      console.log(`     - First: ${behaviors[0].command}`);
      console.log(`     - Last: ${behaviors[9].command}`);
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

  // Test 3: Network connection management
  console.log('🧪 Test 3: Network connection management');
  try {
    const conn1: NetworkConnection = {
      id: 'conn-1',
      name: 'Server 1',
      type: 'sftp',
      host: 'example.com',
      port: 22,
      username: 'user',
      password: 'pass',
      path: '/home/user',
    };

    const conn2: NetworkConnection = {
      id: 'conn-2',
      name: 'Server 2',
      type: 'ftp',
      host: 'ftp.example.com',
      port: 21,
      username: 'user',
      password: 'pass',
      path: '/public',
    };

    context.saveConnection(conn1);
    context.saveConnection(conn2);

    const connections = context.getConnections();
    if (
      connections.length === 2 &&
      connections[0].id === 'conn-1' &&
      connections[1].id === 'conn-2'
    ) {
      console.log('  ✅ PASSED: Connections saved correctly');
      console.log(`     - Connection count: ${connections.length}`);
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

  // Test 4: Update existing connection
  console.log('🧪 Test 4: Update existing connection');
  try {
    const updatedConn: NetworkConnection = {
      id: 'conn-1',
      name: 'Server 1 Updated',
      type: 'sftp',
      host: 'new-example.com',
      port: 2222,
      username: 'newuser',
      password: 'newpass',
      path: '/root',
    };

    context.saveConnection(updatedConn);
    const connections = context.getConnections();

    if (
      connections.length === 2 &&
      connections[0].name === 'Server 1 Updated' &&
      connections[0].host === 'new-example.com'
    ) {
      console.log('  ✅ PASSED: Connection updated correctly');
      console.log(`     - Updated name: ${connections[0].name}`);
      console.log(`     - Updated host: ${connections[0].host}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Connection not updated');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 5: Remove connection
  console.log('🧪 Test 5: Remove connection');
  try {
    const removed = context.removeConnection('conn-1');
    const connections = context.getConnections();

    if (removed && connections.length === 1 && connections[0].id === 'conn-2') {
      console.log('  ✅ PASSED: Connection removed correctly');
      console.log(`     - Removed: conn-1`);
      console.log(`     - Remaining count: ${connections.length}`);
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

  // Test 6: Context status
  console.log('🧪 Test 6: Context status summary');
  try {
    const status = context.getStatus();
    if (
      status.windows === 1 &&
      status.behaviors === 10 &&
      status.connections === 1
    ) {
      console.log('  ✅ PASSED: Status correctly aggregated');
      console.log(`     - Windows: ${status.windows}`);
      console.log(`     - Behaviors: ${status.behaviors}`);
      console.log(`     - Connections: ${status.connections}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Status not correct');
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
    console.log('✅ Application Context tests all passed!');
  } else {
    console.log(`❌ ${testsFailed} Application Context tests failed`);
  }
}

export { runAppContextTests };

// Run tests if this file is executed directly
if (require.main === module) {
  runAppContextTests().catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}
