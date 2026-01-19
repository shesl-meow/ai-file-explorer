/**
 * Broadcast Service
 *
 * Handles broadcasting messages from the main process to renderer windows.
 * Provides utilities for sending messages to all windows or specific windows.
 */

import { BrowserWindow } from 'electron';

/**
 * Broadcast a message to all windows
 */
export function broadcastToAllWindows(channel: string, data: unknown): void {
  const windows = BrowserWindow.getAllWindows();
  windows.forEach(win => {
    if (!win.isDestroyed()) {
      win.webContents.send(channel, data);
    }
  });
}

/**
 * Broadcast a message to all windows except the source window
 */
export function broadcastToOtherWindows(
  sourceWindowId: number,
  channel: string,
  data: unknown
): void {
  const windows = BrowserWindow.getAllWindows();
  windows.forEach(win => {
    if (!win.isDestroyed() && win.id !== sourceWindowId) {
      win.webContents.send(channel, data);
    }
  });
}

/**
 * Broadcast a message to a specific window
 */
export function broadcastToWindow(
  windowId: number,
  channel: string,
  data: unknown
): boolean {
  const window = BrowserWindow.fromId(windowId);
  if (window && !window.isDestroyed()) {
    window.webContents.send(channel, data);
    return true;
  }
  return false;
}
