/**
 * AI Settings Persistence Test (using electron-store)
 * 
 * 这个测试需要在 Electron 环境中运行
 * 运行方式: npm run test:ai-settings
 * 
 * 由于 electron-store 需要 Electron app API，此测试模拟其核心逻辑
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import type { AISettings } from '../src/shared/types';

// electron-store 的存储路径模拟（实际路径由 Electron app.getPath('userData') 决定）
// macOS: ~/Library/Application Support/AI File Explorer/
// Windows: %APPDATA%/AI File Explorer/
// Linux: ~/.config/AI File Explorer/
function getExpectedStorePath(): string {
  const appName = 'AI File Explorer';
  switch (process.platform) {
    case 'darwin':
      return path.join(os.homedir(), 'Library', 'Application Support', appName, 'settings.json');
    case 'win32':
      return path.join(process.env.APPDATA || '', appName, 'settings.json');
    default:
      return path.join(os.homedir(), '.config', appName, 'settings.json');
  }
}

async function testElectronStoreSimulation() {
  console.log('🚀 开始测试 electron-store 核心逻辑...\n');

  // 模拟 electron-store 的行为（使用临时目录）
  const testDir = path.join(os.tmpdir(), 'electron-store-test-' + Date.now());
  const testSettingsPath = path.join(testDir, 'settings.json');

  console.log(`📁 测试文件路径: ${testSettingsPath}`);
  console.log(`📍 实际 electron-store 路径应该在: ${getExpectedStorePath()}\n`);

  // 确保测试目录存在
  fs.mkdirSync(testDir, { recursive: true });

  // Test data
  const testSettings: AISettings = {
    baseUrl: 'https://api.example.com/v1',
    apiKey: 'test-api-key-12345',
    modelName: 'claude-3-opus-20240229',
  };

  const storeData = { aiSettings: testSettings };

  // Test 1: 模拟写入
  console.log('📝 测试 1: 模拟 store.set() 写入...');
  try {
    fs.writeFileSync(testSettingsPath, JSON.stringify(storeData, null, '\t'), 'utf-8');
    console.log('✅ 写入成功!\n');
  } catch (error) {
    console.error('❌ 写入失败:', error);
    process.exit(1);
  }

  // Test 2: 验证文件格式（electron-store 使用 tab 缩进）
  console.log('📝 测试 2: 验证文件格式...');
  const fileContent = fs.readFileSync(testSettingsPath, 'utf-8');
  if (!fileContent.includes('\t')) {
    console.error('❌ 文件格式错误: electron-store 使用 tab 缩进');
    process.exit(1);
  }
  console.log('✅ 文件格式正确!\n');

  // Test 3: 模拟读取
  console.log('📝 测试 3: 模拟 store.get() 读取...');
  try {
    const loadedData = JSON.parse(fs.readFileSync(testSettingsPath, 'utf-8'));
    const loadedSettings = loadedData.aiSettings as AISettings;

    if (loadedSettings.baseUrl !== testSettings.baseUrl ||
        loadedSettings.apiKey !== testSettings.apiKey ||
        loadedSettings.modelName !== testSettings.modelName) {
      console.error('❌ 读取的数据不匹配!');
      process.exit(1);
    }

    console.log('   ✓ baseUrl:', loadedSettings.baseUrl);
    console.log('   ✓ apiKey:', loadedSettings.apiKey);
    console.log('   ✓ modelName:', loadedSettings.modelName);
    console.log('✅ 读取验证通过!\n');
  } catch (error) {
    console.error('❌ 读取失败:', error);
    process.exit(1);
  }

  // Test 4: 模拟更新
  console.log('📝 测试 4: 模拟更新设置...');
  const updatedSettings: AISettings = {
    baseUrl: 'https://new-api.example.com/v2',
    apiKey: 'new-api-key-67890',
    modelName: 'claude-3-sonnet-20240229',
  };

  try {
    const storeData = JSON.parse(fs.readFileSync(testSettingsPath, 'utf-8'));
    storeData.aiSettings = updatedSettings;
    fs.writeFileSync(testSettingsPath, JSON.stringify(storeData, null, '\t'), 'utf-8');

    const reloadedData = JSON.parse(fs.readFileSync(testSettingsPath, 'utf-8'));
    if (reloadedData.aiSettings.baseUrl !== updatedSettings.baseUrl) {
      console.error('❌ 更新后数据不匹配!');
      process.exit(1);
    }
    console.log('   ✓ 更新后 baseUrl:', reloadedData.aiSettings.baseUrl);
    console.log('✅ 更新验证通过!\n');
  } catch (error) {
    console.error('❌ 更新失败:', error);
    process.exit(1);
  }

  // Cleanup
  try {
    fs.unlinkSync(testSettingsPath);
    fs.rmdirSync(testDir);
    console.log('🧹 测试文件已清理\n');
  } catch {
    // Ignore cleanup errors
  }

  console.log('━'.repeat(50));
  console.log('🎉 所有模拟测试通过!');
  console.log('');
  console.log('💡 要测试真实的 electron-store 行为:');
  console.log('   1. 运行应用: npm run dev');
  console.log('   2. 打开 AI 设置面板，保存设置');
  console.log('   3. 重启应用，验证设置是否保留');
  console.log('━'.repeat(50));
}

// Run the test
testElectronStoreSimulation();
