/**
 * System and Cross-Window IPC Handlers
 *
 * Handles system operations:
 * - start-drag (native drag support)
 * - notify-file-change (cross-window notifications)
 */

import { ipcMain, BrowserWindow, nativeImage } from 'electron';
import { broadcastToOtherWindows } from '../services/broadcastService';

export function registerSystemHandlers(): void {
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

  // Notify other windows about file changes (for cross-window drag/drop)
  ipcMain.handle('notify-file-change', async (event, changedPath: string) => {
    const sourceWindow = BrowserWindow.fromWebContents(event.sender);

    broadcastToOtherWindows(sourceWindow?.id || -1, 'files-changed', changedPath);

    return { success: true };
  });
}
