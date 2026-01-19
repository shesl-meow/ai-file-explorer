/**
 * File System IPC Handlers
 *
 * Handles all file system operations:
 * - read-directory, create-directory, create-file
 * - delete-item, rename-item, copy-item, move-item
 * - open-file, show-in-folder
 * - show-open-dialog, show-save-dialog
 */

import { ipcMain, dialog, shell } from 'electron';
import * as path from 'path';
import * as fs from 'fs';

export function registerFileSystemHandlers(): void {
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
}
