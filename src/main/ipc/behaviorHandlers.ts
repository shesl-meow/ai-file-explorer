/**
 * Behavior Tracking IPC Handlers
 *
 * Handles global behavior tracking:
 * - record-global-behavior, clear-global-behaviors, remove-global-behavior
 * - Integrates with unified task queue for intent inference
 */

import { ipcMain, BrowserWindow } from 'electron';
import type { BehaviorRecord } from '../../shared/types';
import { pushInferenceTask } from '../services/unifiedTaskQueue';
import { broadcastToAllWindows } from '../services/broadcastService';

// Global behavior tracking (shared across windows)
let globalBehaviors: BehaviorRecord[] = [];
const BEHAVIOR_WINDOW_SIZE = 10;

export function registerBehaviorHandlers(): void {
  ipcMain.handle('record-global-behavior', async (event, behavior: BehaviorRecord) => {
    const win = BrowserWindow.fromWebContents(event.sender);
    behavior.windowId = win?.id;

    // Add behavior to global list
    globalBehaviors.push(behavior);
    if (globalBehaviors.length > BEHAVIOR_WINDOW_SIZE) {
      globalBehaviors = globalBehaviors.slice(-BEHAVIOR_WINDOW_SIZE);
    }

    // Broadcast to all windows
    broadcastToAllWindows('global-behaviors-updated', globalBehaviors);

    // Push inference task to unified queue
    pushInferenceTask(globalBehaviors);

    return { success: true };
  });

  ipcMain.handle('clear-global-behaviors', async () => {
    globalBehaviors = [];

    // Broadcast to all windows
    broadcastToAllWindows('global-behaviors-updated', globalBehaviors);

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
    broadcastToAllWindows('global-behaviors-updated', globalBehaviors);

    return { success: true };
  });
}

export function getGlobalBehaviors(): BehaviorRecord[] {
  return globalBehaviors;
}
