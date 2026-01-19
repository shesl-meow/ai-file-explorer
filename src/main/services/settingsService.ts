/**
 * Unified Settings Service
 *
 * Manages application settings persistence using electron-store.
 * Consolidates the two separate electron-store instances into a single,
 * unified interface.
 */

import type { AISettings } from '../../shared/types';

// Dynamic import for ESM compatibility
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const importDynamic = new Function('modulePath', 'return import(modulePath)');

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let electronStore: any = null;

interface StoreInstance {
  get(key: string): AISettings;
  set(key: string, value: AISettings): void;
}

async function getStoreInstance(): Promise<StoreInstance> {
  if (!electronStore) {
    const StoreModule = await importDynamic('electron-store');
    const Store = StoreModule.default;
    electronStore = new Store({
      name: 'settings',
      defaults: {
        aiSettings: {
          baseUrl: '',
          apiKey: '',
          modelName: '',
          behaviorApiToken: '',
          useMode: 'inference',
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
    // Return null if settings are empty (not configured)
    if (!settings.baseUrl && !settings.apiKey && !settings.modelName) {
      return {
        baseUrl: '',
        apiKey: '',
        modelName: '',
        behaviorApiToken: '',
        useMode: 'inference',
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
