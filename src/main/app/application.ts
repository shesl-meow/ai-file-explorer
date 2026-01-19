/**
 * Application Lifecycle Manager
 *
 * Manages the application startup, shutdown, and event handling.
 * Coordinates initialization of services and IPC handlers.
 */

import { app } from 'electron';
import { createWindow, getWindows } from './windowManager';
import { createMenu } from './menuBuilder';
import { registerAllHandlers } from '../ipc';
import { settingsService } from '../services/settingsService';
import { initUnifiedTaskQueue } from '../services/unifiedTaskQueue';
import { inferIntentFromBehaviors, setSettingsProvider } from '../services/intentInferenceService';
import { claudeAgentService } from '../services/claudeAgentService';
import { broadcastToAllWindows } from '../services/broadcastService';
import type { ExecutionStep } from '../../shared/types';

class Application {
  static async start(): Promise<void> {
    // Initialize services on app ready
    app.whenReady().then(async () => {
      await this.initialize();
      createMenu();
      createWindow();

      app.on('activate', () => {
        if (getWindows().length === 0) {
          createWindow();
        }
      });
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });
  }

  private static async initialize(): Promise<void> {
    // Initialize settings service
    await settingsService.init();

    // Set AI settings provider for intent inference service
    setSettingsProvider(async () => {
      return await settingsService.getAISettings();
    });

    // Initialize unified task queue with both inference and execution processors
    const taskQueue = initUnifiedTaskQueue(
      // Inference processor (behavior -> intent)
      inferIntentFromBehaviors,
      // Execution processor (Claude Agent) with streaming support
      async (promptContent: string, currentPath: string | undefined, onStep: (step: ExecutionStep) => void) => {
        return await claudeAgentService.invoke(promptContent, currentPath, onStep);
      }
    );

    // Set result callback to broadcast to windows
    taskQueue.setResultCallback((result) => {
      if (result.type === 'inference') {
        // Broadcast inference result (new AI prompt)
        broadcastToAllWindows('behavior-prompt-updated', {
          prompt: result.prompt,
          behaviors: result.behaviors
        });
      } else {
        // Broadcast execution completion
        broadcastToAllWindows('execution-task-completed', {
          promptId: result.promptId,
          success: result.success,
          data: result.data,
          error: result.error,
        });
      }
    });

    // Set streaming callback for real-time execution updates
    taskQueue.setStreamingCallback((promptId: string, step: ExecutionStep) => {
      broadcastToAllWindows('claude-agent-streaming', { promptId, step });
    });

    // Register all IPC handlers
    registerAllHandlers();

    // Log initialization
    const aiSettings = await settingsService.getAISettings();
    if (aiSettings.baseUrl) {
      console.log('AI Settings loaded:', {
        baseUrl: aiSettings.baseUrl,
        apiKey: aiSettings.apiKey ? '***' : '(empty)',
        modelName: aiSettings.modelName,
      });
    }
  }
}

export { Application };
