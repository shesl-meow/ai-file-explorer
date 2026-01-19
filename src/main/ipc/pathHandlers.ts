/**
 * Path Utility IPC Handlers
 *
 * Handles path operations:
 * - get-home-dir, get-path-separator
 * - join-path, get-parent-dir, get-file-name
 * - path-exists, get-drives
 */

import { ipcMain } from 'electron';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

export function registerPathHandlers(): void {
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
}
