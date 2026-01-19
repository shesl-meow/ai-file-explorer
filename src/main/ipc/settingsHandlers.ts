/**
 * AI Settings IPC Handlers
 *
 * Handles AI settings management:
 * - save-ai-settings, get-ai-settings
 */

import { ipcMain } from 'electron';
import type { AISettings } from '../../shared/types';
import { settingsService } from '../services/settingsService';

export function registerSettingsHandlers(): void {
  ipcMain.handle('save-ai-settings', async (_, settings: AISettings) => {
    try {
      await settingsService.saveAISettings(settings);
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
    const settings = await settingsService.getAISettings();
    // Return null if settings are empty (not configured)
    if (!settings.baseUrl && !settings.apiKey && !settings.modelName) {
      return null;
    }
    return settings;
  });
}
