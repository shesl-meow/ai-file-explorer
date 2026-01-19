/**
 * Configuration Accessor
 *
 * Provides access to:
 * - Build-time constants (from generated/build-config.ts)
 * - Runtime settings (from settingsService, with fallback to build-time defaults)
 *
 * Usage:
 *   import { getConfig, getBuildTimeConfig } from './config';
 *   const config = await getConfig();
 *   const apiKey = await config.getApiKey();  // From electron-store or default
 *
 *   const buildConfig = getBuildTimeConfig(); // Synchronous, build-time only
 *   if (buildConfig.isDevelopment()) { ... }
 */

import type { EnvironmentConfig } from '../config/env.types';
import { BUILD_TIME_ENV, isDevelopment, isProduction, isTest } from './generated/build-config';
import { settingsService } from './services/settingsService';

/**
 * Get the full environment configuration
 * This is the main entry point for accessing configuration.
 */
export async function getConfig(): Promise<EnvironmentConfig> {
  const runtimeSettings = await settingsService.getAISettings();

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

    // Async getters for runtime settings (check settingsService first, fall back to defaults)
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
 * Synchronous getters for build-time constants only
 * Use these when you don't need runtime settings and want synchronous access.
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
