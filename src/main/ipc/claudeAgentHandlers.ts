/**
 * Claude Agent IPC Handlers
 *
 * Handles Claude Agent execution:
 * - queue-claude-agent (queued execution via unified task queue)
 * - invoke-claude-agent (direct execution, legacy)
 */

import { ipcMain } from 'electron';
import { pushExecutionTask } from '../services/unifiedTaskQueue';
import { claudeAgentService } from '../services/claudeAgentService';

export function registerClaudeAgentHandlers(): void {
  // Queue Claude Agent execution via unified task queue
  ipcMain.handle('queue-claude-agent', async (_, promptId: string, promptContent: string, currentPath?: string) => {
    const taskId = pushExecutionTask(promptId, promptContent, currentPath);
    return { success: true, taskId };
  });

  // Legacy direct invoke (backwards compatibility - not recommended for new code)
  ipcMain.handle('invoke-claude-agent', async (_, prompt: string, currentPath?: string) => {
    return await claudeAgentService.invoke(prompt, currentPath);
  });
}
