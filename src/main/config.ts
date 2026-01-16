/**
 * Main Process Configuration Accessor
 *
 * Provides access to:
 * - Build-time constants (imported from generated/build-config.ts)
 * - Runtime settings (from electron-store, with fallback to build-time defaults)
 *
 * Usage:
 *   import { getConfig } from './config';
 *   const config = await getConfig();
 *   const apiKey = await config.getApiKey();      // From electron-store or env
 *   const endpoint = config.BEHAVIOR_API_ENDPOINT; // Build-time constant
 */

import type { EnvironmentConfig, RuntimeSettings } from '../config/env.types';
import { BUILD_TIME_ENV, isDevelopment, isProduction, isTest } from './generated/build-config';

// Lazy-loaded electron-store instance
let store: any = null;

async function getStore(): Promise<any> {
  if (!store) {
    // Dynamic import for ESM compatibility
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const importDynamic = new Function('modulePath', 'return import(modulePath)');
    const StoreModule = await importDynamic('electron-store');
    const Store = StoreModule.default;
    store = new Store({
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
  return store;
}

/**
 * Get runtime settings from electron-store
 */
async function getRuntimeSettings(): Promise<RuntimeSettings> {
  const store = await getStore();
  return store.get('aiSettings') || {};
}

/**
 * Get the full environment configuration
 * This is the main entry point for accessing configuration.
 */
export async function getConfig(): Promise<EnvironmentConfig> {
  const runtimeSettings = await getRuntimeSettings();

  return {
    // Build-time constants and defaults
    NODE_ENV: BUILD_TIME_ENV.NODE_ENV,
    BEHAVIOR_API_ENDPOINT: BUILD_TIME_ENV.BEHAVIOR_API_ENDPOINT,
    INTENT_LIST_ENDPOINT: BUILD_TIME_ENV.INTENT_LIST_ENDPOINT,
    APP_VERSION: BUILD_TIME_ENV.APP_VERSION,
    ENABLE_DEV_TOOLS: BUILD_TIME_ENV.ENABLE_DEV_TOOLS,
    DEBUG_MODE: BUILD_TIME_ENV.DEBUG_MODE,
    VITE_DEV_SERVER_PORT: BUILD_TIME_ENV.VITE_DEV_SERVER_PORT,
    DEFAULT_BASE_URL: BUILD_TIME_ENV.DEFAULT_BASE_URL,
    DEFAULT_MODEL_NAME: BUILD_TIME_ENV.DEFAULT_MODEL_NAME,
    DEFAULT_BEHAVIOR_API_TOKEN: BUILD_TIME_ENV.DEFAULT_BEHAVIOR_API_TOKEN,

    // Async getters for runtime settings (check electron-store first, fall back to defaults)
    async getBaseUrl(): Promise<string> {
      return runtimeSettings.baseUrl || BUILD_TIME_ENV.DEFAULT_BASE_URL;
    },

    async getApiKey(): Promise<string> {
      return runtimeSettings.apiKey || '';
    },

    async getModelName(): Promise<string> {
      return runtimeSettings.modelName || BUILD_TIME_ENV.DEFAULT_MODEL_NAME;
    },

    async getBehaviorApiToken(): Promise<string> {
      return runtimeSettings.behaviorApiToken || BUILD_TIME_ENV.DEFAULT_BEHAVIOR_API_TOKEN;
    },

    async getUseMode(): Promise<'inference' | 'annotation'> {
      return (runtimeSettings.useMode as 'inference' | 'annotation') || 'inference';
    },

    // Helper methods
    isDevelopment,
    isProduction,
    isTest,
  };
}

/**
 * Synchronous getters for build-time constants
 * Use these when you don't need runtime settings.
 */
export function getBuildTimeConfig() {
  return {
    NODE_ENV: BUILD_TIME_ENV.NODE_ENV,
    BEHAVIOR_API_ENDPOINT: BUILD_TIME_ENV.BEHAVIOR_API_ENDPOINT,
    INTENT_LIST_ENDPOINT: BUILD_TIME_ENV.INTENT_LIST_ENDPOINT,
    APP_VERSION: BUILD_TIME_ENV.APP_VERSION,
    ENABLE_DEV_TOOLS: BUILD_TIME_ENV.ENABLE_DEV_TOOLS,
    DEBUG_MODE: BUILD_TIME_ENV.DEBUG_MODE,
    VITE_DEV_SERVER_PORT: BUILD_TIME_ENV.VITE_DEV_SERVER_PORT,

    isDevelopment,
    isProduction,
    isTest,
  };
}

// Export helper functions
export { isDevelopment, isProduction, isTest };
