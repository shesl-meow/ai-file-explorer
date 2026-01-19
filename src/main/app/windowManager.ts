/**
 * Window Manager
 *
 * Manages application windows:
 * - Window creation
 * - Window lifecycle
 * - Window state management
 */

import { BrowserWindow } from 'electron';
import * as path from 'path';
import * as os from 'os';
import { getBuildTimeConfig } from '../config';
import { getSavedConnections } from '../ipc';
import { getGlobalBehaviors } from '../ipc';

// Keep a global reference of windows
const windows: BrowserWindow[] = [];

/**
 * Create a new application window
 */
export function createWindow(): BrowserWindow {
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
      preload: path.join(__dirname, '../preload.js'),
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
    win.loadFile(path.join(__dirname, '../../renderer/index.html'));
  }

  windows.push(win);

  // Send window ID and initialization data to renderer
  win.webContents.on('did-finish-load', () => {
    win.webContents.send('window-id', win.id);
    // Send initialization data (homeDir and networkConnections)
    win.webContents.send('app-init', {
      homeDir: os.homedir(),
      networkConnections: getSavedConnections(),
    });
    // Send initial behaviors state
    win.webContents.send('global-behaviors-updated', getGlobalBehaviors());
  });

  win.on('closed', () => {
    const index = windows.indexOf(win);
    if (index > -1) {
      windows.splice(index, 1);
    }
  });

  return win;
}

/**
 * Get all application windows
 */
export function getWindows(): BrowserWindow[] {
  return windows;
}

/**
 * Get the focused/active window
 */
export function getActiveWindow(): BrowserWindow | null {
  return BrowserWindow.getFocusedWindow() || (windows.length > 0 ? windows[0] : null);
}

/**
 * Close all windows
 */
export function closeAllWindows(): void {
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.close();
    }
  });
}
