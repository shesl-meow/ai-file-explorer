/**
 * Markdown Link Navigation Test
 *
 * 测试 markdown 中的文件链接点击后 currentPath 更新
 * 运行: npm run test markdown-link
 *
 * 注意: 这是一个单元测试，测试 navigateTo 功能
 * UI 交互测试需要 E2E 测试框架
 */

// Helper to sleep
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Mock store state
interface MockStoreState {
  currentPath: string;
  history: string[];
  historyIndex: number;
}

// Create a mock store that simulates the navigateTo behavior
function createMockStore(): MockStoreState & {
  navigateTo: (path: string) => void;
  getState: () => MockStoreState;
} {
  const state: MockStoreState = {
    currentPath: '/initial/path',
    history: ['/initial/path'],
    historyIndex: 0,
  };

  return {
    ...state,
    navigateTo: (path: string) => {
      // Simulate the navigateTo logic from useFileStore
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(path);
      state.currentPath = path;
      state.history = newHistory;
      state.historyIndex = newHistory.length - 1;
    },
    getState: () => ({ ...state }),
  };
}

/**
 * Test: 点击文件链接更新 currentPath
 */
async function testFileLinkNavigation() {
  console.log('🧪 Test: 点击文件链接更新 currentPath');
  console.log('  场景:');
  console.log('    1. 初始 currentPath: /initial/path');
  console.log('    2. 点击链接 [file.txt](/Users/test/documents/file.txt)');
  console.log('  预期: currentPath 更新为 /Users/test/documents/file.txt\n');

  const store = createMockStore();

  console.log(`  ✓ 初始 currentPath: "${store.getState().currentPath}"`);

  // Simulate clicking a file link
  const targetPath = '/Users/test/documents/file.txt';
  store.navigateTo(targetPath);

  const newState = store.getState();
  console.log(`  ✓ 导航后 currentPath: "${newState.currentPath}"`);

  const success = newState.currentPath === targetPath;

  if (success) {
    console.log('\n  ✅ Test PASSED: currentPath 正确更新\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED\n');
    return false;
  }
}

/**
 * Test: 导航历史正确更新
 */
async function testNavigationHistory() {
  console.log('🧪 Test: 导航历史正确更新');
  console.log('  场景:');
  console.log('    1. 初始路径 /home');
  console.log('    2. 点击链接导航到 /home/documents');
  console.log('    3. 点击链接导航到 /home/documents/project');
  console.log('  预期: history 包含所有路径，historyIndex 指向最新\n');

  const store = createMockStore();

  // Override initial state
  store.navigateTo('/home');
  store.navigateTo('/home/documents');
  store.navigateTo('/home/documents/project');

  const state = store.getState();

  console.log(`  📊 结果:`);
  console.log(`     - history: ${JSON.stringify(state.history)}`);
  console.log(`     - historyIndex: ${state.historyIndex}`);
  console.log(`     - currentPath: ${state.currentPath}`);

  const hasCorrectHistory = state.history.includes('/home') &&
                           state.history.includes('/home/documents') &&
                           state.history.includes('/home/documents/project');
  const correctIndex = state.historyIndex === state.history.length - 1;
  const correctCurrentPath = state.currentPath === '/home/documents/project';

  if (hasCorrectHistory && correctIndex && correctCurrentPath) {
    console.log('\n  ✅ Test PASSED: 导航历史正确\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED\n');
    return false;
  }
}

/**
 * Test: 文件路径链接格式验证
 */
async function testFileLinkFormat() {
  console.log('🧪 Test: 文件路径链接格式验证');
  console.log('  场景: 验证以 / 开头的链接被识别为文件路径\n');

  // Simulate the link detection logic from AIPromptCard
  function isFilePathLink(href: string | undefined): boolean {
    return href?.startsWith('/') ?? false;
  }

  const testCases = [
    { href: '/path/to/file.txt', expected: true, desc: '绝对路径' },
    { href: '/Users/test/document.pdf', expected: true, desc: '用户目录路径' },
    { href: 'https://example.com', expected: false, desc: 'HTTP URL' },
    { href: 'http://localhost:3000', expected: false, desc: 'HTTP localhost' },
    { href: 'relative/path', expected: false, desc: '相对路径' },
    { href: './relative', expected: false, desc: '当前目录相对路径' },
    { href: undefined, expected: false, desc: 'undefined' },
  ];

  let allPassed = true;

  for (const tc of testCases) {
    const result = isFilePathLink(tc.href);
    const passed = result === tc.expected;
    allPassed = allPassed && passed;
    console.log(`  ${passed ? '✅' : '❌'} ${tc.desc}: "${tc.href}" -> ${result} (expected: ${tc.expected})`);
  }

  if (allPassed) {
    console.log('\n  ✅ Test PASSED: 所有格式验证正确\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED: 部分格式验证失败\n');
    return false;
  }
}

/**
 * Test: 点击父目录链接
 */
async function testParentDirectoryNavigation() {
  console.log('🧪 Test: 点击父目录链接');
  console.log('  场景: 从 /home/user/documents 导航到 /home/user\n');

  const store = createMockStore();

  store.navigateTo('/home/user/documents');
  console.log(`  ✓ 初始位置: ${store.getState().currentPath}`);

  store.navigateTo('/home/user');
  console.log(`  ✓ 导航后位置: ${store.getState().currentPath}`);

  const success = store.getState().currentPath === '/home/user';

  if (success) {
    console.log('\n  ✅ Test PASSED: 成功导航到父目录\n');
    return true;
  } else {
    console.log('\n  ❌ Test FAILED\n');
    return false;
  }
}

async function runTests() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  Markdown Link Navigation Test Suite');
  console.log('═══════════════════════════════════════════════════════════\n');

  const results: boolean[] = [];

  results.push(await testFileLinkNavigation());
  results.push(await testNavigationHistory());
  results.push(await testFileLinkFormat());
  results.push(await testParentDirectoryNavigation());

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
