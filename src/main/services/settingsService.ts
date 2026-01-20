/**
 * Unified Settings Service
 *
 * Manages application settings persistence using electron-store.
 * Consolidates the two separate electron-store instances into a single,
 * unified interface.
 */

import { app } from 'electron';
import type { AISettings, Language } from '../../shared/types';

// Dynamic import for ESM compatibility
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const importDynamic = new Function('modulePath', 'return import(modulePath)');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let electronStore: any = null;

interface StoreInstance {
  get(key: string): AISettings;
  set(key: string, value: AISettings): void;
}

/**
 * Detect system language
 * Returns 'en-US' for English systems, 'zh-CN' as fallback for other languages
 */
function detectSystemLanguage(): Language {
  const locale = app.getLocale();
  if (locale.startsWith('en')) {
    return 'en-US';
  }
  return 'zh-CN'; // Default to Chinese for non-English systems
}

async function getStoreInstance(): Promise<StoreInstance> {
  if (!electronStore) {
    const StoreModule = await importDynamic('electron-store');
    const Store = StoreModule.default;
    const defaultLanguage = detectSystemLanguage();

    electronStore = new Store({
      name: 'settings',
      defaults: {
        aiSettings: {
          baseUrl: '',
          apiKey: '',
          modelName: '',
          behaviorApiToken: '',
          useMode: 'inference',
          language: defaultLanguage,
        },
      },
    });
  }
  return electronStore;
}

class SettingsService {
  /**
   * Initialize the settings service
   */
  async init(): Promise<void> {
    await getStoreInstance();
  }

  /**
   * Get AI settings from electron-store
   */
  async getAISettings(): Promise<AISettings> {
    const store = await getStoreInstance();
    const settings = store.get('aiSettings');

    // Ensure language is set (for backward compatibility)
    if (!settings.language) {
      settings.language = detectSystemLanguage();
      await this.saveAISettings(settings);
    }

    // Return default if settings are empty (not configured)
    if (!settings.baseUrl && !settings.apiKey && !settings.modelName) {
      return {
        baseUrl: '',
        apiKey: '',
        modelName: '',
        behaviorApiToken: '',
        useMode: 'inference',
        language: settings.language || detectSystemLanguage(),
      };
    }
    return settings;
  }

  /**
   * Save AI settings to electron-store
   */
  async saveAISettings(settings: AISettings): Promise<void> {
    const store = await getStoreInstance();
    store.set('aiSettings', settings);
  }
}

export const settingsService = new SettingsService();
