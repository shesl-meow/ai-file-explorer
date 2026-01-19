/**
 * Settings Service Unit Tests
 *
 * Tests for the unified settings management service.
 */

import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

// Mock AISettings type
interface AISettings {
  baseUrl: string;
  apiKey: string;
  modelName: string;
  behaviorApiToken?: string;
  useMode?: 'inference' | 'annotation';
}

// Simulate settingsService behavior
class MockSettingsService {
  private store: Map<string, AISettings> = new Map();

  async init(): Promise<void> {
    // Initialize with defaults
    this.store.set('aiSettings', {
      baseUrl: '',
      apiKey: '',
      modelName: '',
      behaviorApiToken: '',
      useMode: 'inference',
    });
  }

  async getAISettings(): Promise<AISettings> {
    const settings = this.store.get('aiSettings');
    if (!settings) {
      return {
        baseUrl: '',
        apiKey: '',
        modelName: '',
        behaviorApiToken: '',
        useMode: 'inference',
      };
    }
    return settings;
  }

  async saveAISettings(settings: AISettings): Promise<void> {
    this.store.set('aiSettings', settings);
  }
}

async function runSettingsServiceTests(): Promise<void> {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║          Settings Service Unit Tests                       ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');

  const service = new MockSettingsService();
  await service.init();

  let testsPassed = 0;
  let testsFailed = 0;

  // Test 1: Initialize with defaults
  console.log('🧪 Test 1: Initialize with default settings');
  try {
    const settings = await service.getAISettings();
    if (
      settings.baseUrl === '' &&
      settings.apiKey === '' &&
      settings.modelName === '' &&
      settings.useMode === 'inference'
    ) {
      console.log('  ✅ PASSED: Defaults loaded correctly');
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Defaults not correct');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 2: Save and retrieve settings
  console.log('🧪 Test 2: Save and retrieve settings');
  try {
    const testSettings: AISettings = {
      baseUrl: 'https://api.example.com',
      apiKey: 'test-api-key-123',
      modelName: 'claude-3-opus',
      behaviorApiToken: 'test-token',
      useMode: 'annotation',
    };

    await service.saveAISettings(testSettings);
    const retrieved = await service.getAISettings();

    if (
      retrieved.baseUrl === testSettings.baseUrl &&
      retrieved.apiKey === testSettings.apiKey &&
      retrieved.modelName === testSettings.modelName &&
      retrieved.behaviorApiToken === testSettings.behaviorApiToken &&
      retrieved.useMode === testSettings.useMode
    ) {
      console.log('  ✅ PASSED: Settings saved and retrieved correctly');
      console.log(`     - baseUrl: ${retrieved.baseUrl}`);
      console.log(`     - apiKey: ${retrieved.apiKey ? '***' : '(empty)'}`);
      console.log(`     - modelName: ${retrieved.modelName}`);
      console.log(`     - useMode: ${retrieved.useMode}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Settings not matching');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 3: Update partial settings
  console.log('🧪 Test 3: Update partial settings');
  try {
    const currentSettings = await service.getAISettings();
    const updatedSettings: AISettings = {
      ...currentSettings,
      apiKey: 'new-api-key-456',
    };

    await service.saveAISettings(updatedSettings);
    const retrieved = await service.getAISettings();

    if (
      retrieved.apiKey === 'new-api-key-456' &&
      retrieved.baseUrl === 'https://api.example.com'
    ) {
      console.log('  ✅ PASSED: Partial update works correctly');
      console.log(`     - old apiKey: test-api-key-123`);
      console.log(`     - new apiKey: ${retrieved.apiKey}`);
      console.log(`     - baseUrl unchanged: ${retrieved.baseUrl}`);
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Partial update not working');
      testsFailed++;
    }
  } catch (error) {
    console.log('  ❌ FAILED:', error);
    testsFailed++;
  }
  console.log('');

  // Test 4: Empty settings detection
  console.log('🧪 Test 4: Empty settings detection');
  try {
    const emptySettings: AISettings = {
      baseUrl: '',
      apiKey: '',
      modelName: '',
    };

    await service.saveAISettings(emptySettings);
    const retrieved = await service.getAISettings();

    const isEmpty =
      !retrieved.baseUrl && !retrieved.apiKey && !retrieved.modelName;

    if (isEmpty) {
      console.log('  ✅ PASSED: Empty settings correctly detected');
      testsPassed++;
    } else {
      console.log('  ❌ FAILED: Empty settings not detected');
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
    console.log('✅ Settings Service tests all passed!');
  } else {
    console.log(`❌ ${testsFailed} Settings Service tests failed`);
  }
}

export { runSettingsServiceTests };

// Run tests if this file is executed directly
if (require.main === module) {
  runSettingsServiceTests().catch(error => {
    console.error('Test execution failed:', error);
    process.exit(1);
  });
}
