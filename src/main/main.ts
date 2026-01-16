import { app, BrowserWindow, ipcMain, dialog, shell, Menu, nativeImage } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import type {
  AISettings,
  NetworkConnection,
  BehaviorRecord,
  AnnotationData,
  IntentRecord,
  IntentListResponse,
  ExecutionStep,
  TaskResult
} from '../shared/types';
import { behaviorListToPrompt, setAISettingsGetter } from './services/behaviorPromptService';
import {
  initUnifiedTaskQueue,
  pushInferenceTask,
  pushExecutionTask
} from './services/unifiedTaskQueue';
import { getConfig, getBuildTimeConfig } from './config';

// Dynamic import for ESM modules
// Use Function constructor to bypass TypeScript's compilation of dynamic import to require()
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const importDynamic = new Function('modulePath', 'return import(modulePath)');

// Claude Agent SDK
type QueryFunction = typeof import('@anthropic-ai/claude-agent-sdk').query;
let queryFn: QueryFunction | null = null;

async function loadClaudeAgentSDK(): Promise<QueryFunction> {
  if (!queryFn) {
    const sdk = await importDynamic('@anthropic-ai/claude-agent-sdk');
    queryFn = sdk.query;
  }
  return queryFn!;
}

// electron-store instance (ESM module, lazy loaded)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let electronStore: any = null;

async function getStore(): Promise<{ get: (key: string) => AISettings; set: (key: string, value: AISettings) => void }> {
  if (!electronStore) {
    const StoreModule = await importDynamic('electron-store');
    const Store = StoreModule.default;
    electronStore = new Store({
      name: 'settings',
      defaults: {
        aiSettings: {
          baseUrl: '',
          apiKey: '',
          modelName: '',
        },
      },
    });
  }
  return electronStore;
}

// Keep a global reference of windows
const windows: BrowserWindow[] = [];

// Global behavior tracking (shared across windows)
let globalBehaviors: BehaviorRecord[] = [];
const BEHAVIOR_WINDOW_SIZE = 10;

// Network connections storage
let savedConnections: NetworkConnection[] = [];



function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    trafficLightPosition: { x: 15, y: 15 },
    vibrancy: 'sidebar',
    visualEffectState: 'active',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // Load the app
  const buildConfig = getBuildTimeConfig();
  if (buildConfig.isDevelopment()) {
    win.loadURL(`http://localhost:${buildConfig.VITE_DEV_SERVER_PORT}`);
    if (buildConfig.ENABLE_DEV_TOOLS) {
      win.webContents.openDevTools();
    }
  } else {
    win.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  windows.push(win);

  // Send window ID and initialization data to renderer
  win.webContents.on('did-finish-load', () => {
    win.webContents.send('window-id', win.id);
    // Send initialization data (homeDir and networkConnections)
    win.webContents.send('app-init', {
      homeDir: os.homedir(),
      networkConnections: savedConnections,
    });
    // Send initial behaviors state
    win.webContents.send('global-behaviors-updated', globalBehaviors);
  });

  win.on('closed', () => {
    const index = windows.indexOf(win);
    if (index > -1) {
      windows.splice(index, 1);
    }
  });

  return win;
}

// Create application menu
function createMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: '文件',
      submenu: [
        {
          label: '新建窗口',
          accelerator: 'CmdOrCtrl+N',
          click: () => createWindow(),
        },
        {
          label: '新建标签页',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('new-tab');
            }
          },
        },
        { type: 'separator' },
        {
          label: '新建文件夹',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('create-folder');
            }
          },
        },
        {
          label: '新建文件',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('create-file');
            }
          },
        },
        { type: 'separator' },
        {
          label: '连接服务器...',
          accelerator: 'CmdOrCtrl+K',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('connect-server');
            }
          },
        },
        { type: 'separator' },
        { role: 'close' },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { role: 'selectAll' },
      ],
    },
    {
      label: '显示',
      submenu: [
        {
          label: '图标视图',
          accelerator: 'CmdOrCtrl+1',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('set-view', 'icons');
            }
          },
        },
        {
          label: '列表视图',
          accelerator: 'CmdOrCtrl+2',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('set-view', 'list');
            }
          },
        },
        {
          label: '分栏视图',
          accelerator: 'CmdOrCtrl+3',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('set-view', 'columns');
            }
          },
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: '前往',
      submenu: [
        {
          label: '返回',
          accelerator: 'CmdOrCtrl+[',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-back');
            }
          },
        },
        {
          label: '前进',
          accelerator: 'CmdOrCtrl+]',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-forward');
            }
          },
        },
        { type: 'separator' },
        {
          label: '个人',
          accelerator: 'CmdOrCtrl+Shift+H',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', os.homedir());
            }
          },
        },
        {
          label: '桌面',
          accelerator: 'CmdOrCtrl+Shift+D',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Desktop'));
            }
          },
        },
        {
          label: '下载',
          accelerator: 'CmdOrCtrl+Shift+L',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Downloads'));
            }
          },
        },
        {
          label: '文稿',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Documents'));
            }
          },
        },
      ],
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { role: 'front' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

app.whenReady().then(async () => {
  // Log loaded AI settings (electron-store auto-loads from file)
  const store = await getStore();

  // Set AI settings getter for behavior prompt service
  setAISettingsGetter(async () => {
    const s = await getStore();
    return s.get('aiSettings');
  });

  // Initialize unified task queue with both inference and execution processors
  const queue = initUnifiedTaskQueue(
    // Inference processor (behavior -> prompt)
    behaviorListToPrompt,
    // Execution processor (Claude Agent) with streaming support
    async (promptContent: string, currentPath: string | undefined, onStep: (step: ExecutionStep) => void) => {
      return await invokeClaudeAgentInternal(promptContent, currentPath, onStep);
    }
  );

  // Set result callback to broadcast to windows
  queue.setResultCallback((result: TaskResult) => {
    if (result.type === 'inference') {
      // Broadcast inference result (new AI prompt)
      windows.forEach(win => {
        if (!win.isDestroyed()) {
          win.webContents.send('behavior-prompt-updated', {
            prompt: result.prompt,
            behaviors: result.behaviors
          });
        }
      });
    } else {
      // Broadcast execution completion
      windows.forEach(win => {
        if (!win.isDestroyed()) {
          win.webContents.send('execution-task-completed', {
            promptId: result.promptId,
            success: result.success,
            data: result.data,
            error: result.error,
          });
        }
      });
    }
  });

  // Set streaming callback for real-time execution updates
  queue.setStreamingCallback((promptId: string, step: ExecutionStep) => {
    windows.forEach(win => {
      if (!win.isDestroyed()) {
        win.webContents.send('claude-agent-streaming', { promptId, step });
      }
    });
  });

  const aiSettings = store.get('aiSettings');
  if (aiSettings.baseUrl) {
    console.log('AI Settings loaded:', {
      baseUrl: aiSettings.baseUrl,
      apiKey: aiSettings.apiKey ? '***' : '(empty)',
      modelName: aiSettings.modelName,
    });
  }

  createMenu();
  createWindow();

  app.on('activate', () => {
    if (windows.length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
// IPC Handlers

// Read directory
ipcMain.handle('read-directory', async (_, dirPath: string) => {
  try {
    const entries = await fs.promises.readdir(dirPath, { withFileTypes: true });
    const items = await Promise.all(
      entries.map(async (entry) => {
        const fullPath = path.join(dirPath, entry.name);
        let stats;
        try {
          stats = await fs.promises.stat(fullPath);
        } catch {
          stats = null;
        }
        return {
          name: entry.name,
          path: fullPath,
          isDirectory: entry.isDirectory(),
          isFile: entry.isFile(),
          isSymlink: entry.isSymbolicLink(),
          size: stats?.size || 0,
          modified: stats?.mtime?.toISOString() || '',
          created: stats?.birthtime?.toISOString() || '',
        };
      })
    );
    return { success: true, data: items };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Get home directory
ipcMain.handle('get-home-dir', () => {
  return os.homedir();
});

// Get path separator
ipcMain.handle('get-path-separator', () => {
  return path.sep;
});

// Join paths
ipcMain.handle('join-path', (_, ...paths: string[]) => {
  return path.join(...paths);
});

// Get parent directory
ipcMain.handle('get-parent-dir', (_, filePath: string) => {
  return path.dirname(filePath);
});

// Get file name
ipcMain.handle('get-file-name', (_, filePath: string) => {
  return path.basename(filePath);
});

// Check if path exists
ipcMain.handle('path-exists', async (_, filePath: string) => {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
});

// Create directory
ipcMain.handle('create-directory', async (_, dirPath: string) => {
  try {
    await fs.promises.mkdir(dirPath, { recursive: true });
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Create file
ipcMain.handle('create-file', async (_, filePath: string) => {
  try {
    await fs.promises.writeFile(filePath, '');
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Delete file or directory
ipcMain.handle('delete-item', async (_, itemPath: string) => {
  try {
    const stats = await fs.promises.stat(itemPath);
    if (stats.isDirectory()) {
      await fs.promises.rm(itemPath, { recursive: true });
    } else {
      await fs.promises.unlink(itemPath);
    }
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Move to trash
ipcMain.handle('move-to-trash', async (_, itemPath: string) => {
  try {
    await shell.trashItem(itemPath);
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Rename file or directory
ipcMain.handle('rename-item', async (_, oldPath: string, newPath: string) => {
  try {
    await fs.promises.rename(oldPath, newPath);
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Copy file or directory
ipcMain.handle('copy-item', async (_, srcPath: string, destPath: string) => {
  try {
    const stats = await fs.promises.stat(srcPath);
    if (stats.isDirectory()) {
      await fs.promises.cp(srcPath, destPath, { recursive: true });
    } else {
      await fs.promises.copyFile(srcPath, destPath);
    }
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Move file or directory
ipcMain.handle('move-item', async (_, srcPath: string, destPath: string) => {
  try {
    await fs.promises.rename(srcPath, destPath);
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Open file with default application
ipcMain.handle('open-file', async (_, filePath: string) => {
  try {
    await shell.openPath(filePath);
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return { success: false, error: errorMessage };
  }
});

// Show item in folder
ipcMain.handle('show-in-folder', async (_, filePath: string) => {
  shell.showItemInFolder(filePath);
  return { success: true };
});

// Show open dialog
ipcMain.handle('show-open-dialog', async (_, options: Electron.OpenDialogOptions) => {
  const result = await dialog.showOpenDialog(options);
  return result;
});

// Show save dialog
ipcMain.handle('show-save-dialog', async (_, options: Electron.SaveDialogOptions) => {
  const result = await dialog.showSaveDialog(options);
  return result;
});

// Get drives (for Windows)
ipcMain.handle('get-drives', async () => {
  if (process.platform === 'win32') {
    const { execSync } = require('child_process');
    try {
      const output = execSync('wmic logicaldisk get name').toString();
      const drives = output.split('\n')
        .map((line: string) => line.trim())
        .filter((line: string) => /^[A-Z]:$/.test(line))
        .map((drive: string) => ({ name: drive, path: drive + '\\' }));
      return drives;
    } catch {
      return [{ name: 'C:', path: 'C:\\' }];
    }
  } else {
    return [{ name: '/', path: '/' }];
  }
});

// Global behavior tracking
ipcMain.handle('record-global-behavior', async (event, behavior: BehaviorRecord) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  behavior.windowId = win?.id;

  // Add behavior to global list
  globalBehaviors.push(behavior);
  if (globalBehaviors.length > BEHAVIOR_WINDOW_SIZE) {
    globalBehaviors = globalBehaviors.slice(-BEHAVIOR_WINDOW_SIZE);
  }

  // Broadcast to all windows
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send('global-behaviors-updated', globalBehaviors);
    }
  });

  // Push inference task to unified queue
  pushInferenceTask(globalBehaviors);

  return { success: true };
});

ipcMain.handle('clear-global-behaviors', async () => {
  globalBehaviors = [];
  
  // Broadcast to all windows
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send('global-behaviors-updated', globalBehaviors);
    }
  });
  
  return { success: true };
});

ipcMain.handle('remove-global-behavior', async (_, index: number) => {
  // Validate index
  if (index < 0 || index >= globalBehaviors.length) {
    return { success: false, error: 'Invalid index' };
  }
  
  // Remove behavior at index
  globalBehaviors.splice(index, 1);
  
  // Broadcast to all windows
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send('global-behaviors-updated', globalBehaviors);
    }
  });
  
  return { success: true };
});

// Network connections management
ipcMain.handle('save-network-connection', async (_, connection: NetworkConnection) => {
  // Check if connection already exists
  const existingIndex = savedConnections.findIndex(c => c.id === connection.id);
  if (existingIndex >= 0) {
    savedConnections[existingIndex] = connection;
  } else {
    savedConnections.push(connection);
  }
  
  // Broadcast to all windows
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send('network-connections-updated', savedConnections);
    }
  });
  
  return { success: true };
});

ipcMain.handle('remove-network-connection', async (_, connectionId: string) => {
  savedConnections = savedConnections.filter(c => c.id !== connectionId);
  
  // Broadcast to all windows
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send('network-connections-updated', savedConnections);
    }
  });
  
  return { success: true };
});

ipcMain.handle('get-network-connections', () => {
  return savedConnections;
});

// AI Settings management
ipcMain.handle('save-ai-settings', async (_, settings: AISettings) => {
  try {
    const store = await getStore();
    store.set('aiSettings', settings);
    console.log('AI Settings saved:', {
      baseUrl: settings.baseUrl,
      apiKey: settings.apiKey ? '***' : '(empty)',
      modelName: settings.modelName,
    });
    return { success: true };
  } catch (error) {
    console.error('Failed to save AI settings:', error);
    return { success: false };
  }
});

ipcMain.handle('get-ai-settings', async () => {
  const store = await getStore();
  const settings = store.get('aiSettings');
  // Return null if settings are empty (not configured)
  if (!settings.baseUrl && !settings.apiKey && !settings.modelName) {
    return null;
  }
  return settings;
});

// Behavior to Prompt (Main Process version) - Legacy, now using unified queue
ipcMain.handle('push-behaviors', async (_, behaviors: BehaviorRecord[]) => {
  pushInferenceTask(behaviors);
});

// Notify other windows about file changes (for cross-window drag/drop)
ipcMain.handle('notify-file-change', async (event, changedPath: string) => {
  const sourceWindow = BrowserWindow.fromWebContents(event.sender);

  windows.forEach(win => {
    if (!win.isDestroyed() && win.id !== sourceWindow?.id) {
      win.webContents.send('files-changed', changedPath);
    }
  });

  return { success: true };
});

// Start native drag operation for files (to enable drag to Finder)
ipcMain.handle('start-drag', async (event, filePaths: string[]) => {
  try {
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window) {
      return { success: false, error: 'Window not found' };
    }

    // Create a simple icon for drag operation
    // Using a blank image since Finder will use the file's actual icon
    const icon = nativeImage.createEmpty();

    // Electron's startDrag only supports single file on most platforms
    // For multiple files, we'll drag them all but only show first file's icon
    if (filePaths.length === 1) {
      window.webContents.startDrag({
        file: filePaths[0],
        icon: icon,
      });
    } else {
      // Multiple files - use 'files' property
      window.webContents.startDrag({
        file: filePaths[0], // Primary file
        icon: icon,
      });
      // Note: Electron doesn't support dragging multiple files to Finder natively
      // We can only drag one file at a time with startDrag
    }

    return { success: true };
  } catch (error) {
    console.error('Native drag error:', error);
    return { success: false, error: String(error) };
  }
});

// 意图列表操作 - 从服务端 API 加载意图列表
ipcMain.handle('load-intents-from-api', async (_, token: string) => {
  try {
    const INTENT_LIST_ENDPOINT = 'https://api.haitai-social.com/aigc_api/v7/intent_list';
    
    const response = await fetch(INTENT_LIST_ENDPOINT, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[load-intents-from-api] API error:', response.status, errorText);
      return { 
        success: false, 
        error: `API request failed: ${response.status} ${errorText}` 
      };
    }
    
    const result = await response.json() as IntentListResponse;
    
    if (result.success && Array.isArray(result.intents)) {
      // 将 IntentRecord 转换为 Intent（id: number -> string）
      const intents = result.intents.map((intent: IntentRecord) => ({
        id: String(intent.id),
        intent_text: intent.intent_text,
      }));
      return { success: true, data: intents };
    } else {
      return { success: false, error: result.error || 'Invalid response format' };
    }
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Failed to load intents from API:', errorMessage);
    return { success: false, error: errorMessage };
  }
});

// CSV 操作 - 追加标注数据到 CSV
ipcMain.handle('append-annotation-to-csv', async (_, csvPath: string, annotation: AnnotationData) => {
  try {
    // 格式化 CSV 行: behaviors,intent_id,intent_text,label
    // 使用双引号包裹字段，处理包含逗号或换行的内容
    const escapeCsvField = (field: string): string => {
      if (field.includes(',') || field.includes('\n') || field.includes('"')) {
        return `"${field.replace(/"/g, '""')}"`;
      }
      return field;
    };
    
    const csvLine = `${escapeCsvField(annotation.behaviors)},${escapeCsvField(annotation.intent_id)},${escapeCsvField(annotation.intent_text)},${annotation.label}\n`;
    
    // 检查文件是否存在，如果不存在则创建并添加表头
    try {
      await fs.promises.access(csvPath);
    } catch {
      // 文件不存在，创建文件并添加表头
      await fs.promises.writeFile(csvPath, 'behaviors,intent_id,intent_text,label\n');
    }
    
    // 追加数据
    await fs.promises.appendFile(csvPath, csvLine, 'utf-8');
    
    return { success: true };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Failed to append annotation to CSV:', errorMessage);
    return { success: false, error: errorMessage };
  }
});

// Claude Agent SDK integration - Internal function with streaming support
async function invokeClaudeAgentInternal(
  prompt: string,
  currentPath: string | undefined,
  onStep?: (step: ExecutionStep) => void
): Promise<{ success: boolean; data?: string; error?: string }> {
  try {
    // Get AI settings from config (checks electron-store first, falls back to defaults)
    const config = await getConfig();
    const baseUrl = await config.getBaseUrl();
    const apiKey = await config.getApiKey();
    const modelName = await config.getModelName();

    console.log('Using AI settings:', {
      baseUrl,
      apiKey: apiKey ? '***' : '(empty)',
      modelName,
    });

    if (!baseUrl || !apiKey || !modelName) {
      return {
        success: false,
        error: 'Missing AI settings: BASE_URL, API_KEY, or MODEL_NAME. Please configure in AI Settings.'
      };
    }

    // Use current path if provided, otherwise fall back to home directory
    let workingDir = currentPath || os.homedir();
    try {
      const stats = await fs.promises.stat(workingDir);
      if (!stats.isDirectory()) {
        workingDir = path.dirname(workingDir);
      }
    } catch {
      workingDir = os.homedir();
    }

    console.log('Using working directory:', workingDir);

    // Load SDK dynamically (ESM module)
    const query = await loadClaudeAgentSDK();

    const messages: string[] = [];

    const queryIterator = query({
      prompt,
      options: {
        model: modelName,
        cwd: workingDir,
        permissionMode: 'bypassPermissions',
        allowDangerouslySkipPermissions: true,
        tools: ['Read', 'Write', 'WebFetch', 'Bash', 'Grep', 'Glob', 'Edit'],
        allowedTools: ['Read', 'Write', 'WebFetch', 'Bash', 'Grep', 'Glob', 'Edit'],
        env: {
          ...process.env,
          ANTHROPIC_BASE_URL: baseUrl,
          ANTHROPIC_API_KEY: '',
          ANTHROPIC_AUTH_TOKEN: apiKey,
        },
      }
    });

    // Process messages from the async generator
    let messageCount = 0;
    const truncateText = (text: string, maxLength: number = 200): string => {
      if (text.length <= maxLength) return text;
      return text.substring(0, maxLength) + '...';
    };

    for await (const message of queryIterator) {
      messageCount++;
      const messageInfo: Record<string, unknown> = {
        index: messageCount,
        type: message.type,
      };

      if ('uuid' in message) messageInfo.uuid = (message as { uuid?: string }).uuid;
      if ('session_id' in message) messageInfo.session_id = (message as { session_id?: string }).session_id;

      if (message.type === 'assistant') {
        const content = message.message.content;
        messageInfo.contentType = Array.isArray(content) ? 'array' : typeof content;

        if (Array.isArray(content)) {
          messageInfo.contentBlocks = content.length;
          for (let i = 0; i < content.length; i++) {
            const block = content[i];
            if ('text' in block && typeof block.text === 'string') {
              const text = block.text;
              messages.push(text);

              // Stream thinking/text step
              onStep?.({
                type: 'text',
                content: text,
                timestamp: Date.now(),
              });

              messageInfo[`block_${i + 1}`] = {
                type: block.type || 'text',
                length: text.length,
                preview: truncateText(text, 150),
              };
            } else if ('type' in block) {
              const blockType = (block as { type?: string }).type || 'unknown';

              // Handle tool_use blocks for streaming
              if (blockType === 'tool_use' && 'name' in block) {
                const toolBlock = block as { name?: string; input?: unknown };
                onStep?.({
                  type: 'tool_call',
                  content: JSON.stringify(toolBlock.input || {}, null, 2),
                  timestamp: Date.now(),
                  toolName: toolBlock.name,
                });
              }

              messageInfo[`block_${i + 1}`] = {
                type: blockType,
                hasText: 'text' in block,
              };
            }
          }
        } else if (typeof content === 'string') {
          messages.push(content);
          onStep?.({
            type: 'text',
            content,
            timestamp: Date.now(),
          });
          messageInfo.content = {
            length: content.length,
            preview: truncateText(content, 150),
          };
        }
        console.log(`📩 [${messageCount}] Assistant Message:`, messageInfo);
      } else if (message.type === 'result') {
        messageInfo.subtype = message.subtype;
        messageInfo.isError = message.is_error || false;
        messageInfo.duration = message.duration_ms ? `${message.duration_ms}ms` : 'N/A';
        messageInfo.apiDuration = message.duration_api_ms ? `${message.duration_api_ms}ms` : 'N/A';
        messageInfo.numTurns = message.num_turns || 0;
        messageInfo.totalCost = message.total_cost_usd ? `$${message.total_cost_usd.toFixed(6)}` : 'N/A';

        if (message.subtype === 'success') {
          if (message.result) {
            const result = typeof message.result === 'string' ? message.result : String(message.result);
            messages.push(result);
            messageInfo.result = {
              type: typeof message.result,
              length: result.length,
              preview: truncateText(result, 150),
            };
            console.log(`✅ [${messageCount}] Result (Success):`, messageInfo);
          } else {
            console.log(`⚠️  [${messageCount}] Result (Success, but empty):`, messageInfo);
          }
        } else {
          messageInfo.errorSubtype = message.subtype;
          console.error(`❌ [${messageCount}] Result (Error):`, messageInfo);
        }
      } else if (message.type === 'system') {
        const systemMessage = message as { subtype?: string; [key: string]: unknown };
        messageInfo.subtype = systemMessage.subtype || 'unknown';
        if (systemMessage.subtype === 'compact_boundary' && 'compact_metadata' in systemMessage) {
          messageInfo.compactMetadata = systemMessage.compact_metadata;
        }
        console.log(`🔧 [${messageCount}] System Message:`, messageInfo);
      } else if (message.type === 'user') {
        const userMessage = message as { content?: unknown; [key: string]: unknown };
        if (Array.isArray(userMessage.content)) {
          messageInfo.contentBlocks = userMessage.content.length;
        }

        // Handle tool_result from user messages
        if (Array.isArray(userMessage.content)) {
          for (const item of userMessage.content) {
            if (item && typeof item === 'object' && 'type' in item && item.type === 'tool_result') {
              const toolResult = item as { content?: string };
              onStep?.({
                type: 'tool_result',
                content: toolResult.content || '',
                timestamp: Date.now(),
              });
            }
          }
        }

        console.log(`👤 [${messageCount}] User Message:`, messageInfo);
      } else {
        console.log(`📨 [${messageCount}] Other Message (${message.type}):`, messageInfo);
      }
    }

    console.log(`\n📊 消息收集完成: 共收到 ${messageCount} 条消息，提取了 ${messages.length} 条文本内容\n`);

    return {
      success: true,
      data: messages.join('\n')
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('Claude Agent SDK error:', error);
    return { success: false, error: errorMessage };
  }
}

// Queue Claude Agent execution via unified task queue
ipcMain.handle('queue-claude-agent', async (_, promptId: string, promptContent: string, currentPath?: string) => {
  const taskId = pushExecutionTask(promptId, promptContent, currentPath);
  return { success: true, taskId };
});

// Legacy direct invoke (backwards compatibility - not recommended for new code)
ipcMain.handle('invoke-claude-agent', async (_, prompt: string, currentPath?: string) => {
  return await invokeClaudeAgentInternal(prompt, currentPath);
});
