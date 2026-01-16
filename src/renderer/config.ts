/**
 * Renderer Process Configuration Accessor
 *
 * Provides safe access to build-time constants only.
 * NO secrets or API keys are exposed here.
 *
 * Usage:
 *   import { getConfig, isDevelopment } from '@/renderer/config';
 *   const endpoint = getConfig().BEHAVIOR_API_ENDPOINT;
 *   if (isDevelopment()) { ... }
 */

import type { RendererEnv } from '../config/env.types';

/**
 * Get renderer-safe environment configuration
 * Only contains build-time constants, no secrets.
 */
export function getConfig(): RendererEnv {
  const nodeEnv = (import.meta.env.VITE_NODE_ENV || 'development') as 'development' | 'production' | 'test';

  return {
    NODE_ENV: nodeEnv,
    BEHAVIOR_API_ENDPOINT: import.meta.env.VITE_BEHAVIOR_API_ENDPOINT || 'https://api.haitai-social.com/aigc_api/v7/behavior2intent',
    INTENT_LIST_ENDPOINT: import.meta.env.VITE_INTENT_LIST_ENDPOINT || 'https://api.haitai-social.com/aigc_api/v7/intent_list',
    APP_VERSION: import.meta.env.VITE_APP_VERSION || '0.0.0',
    ENABLE_DEV_TOOLS: import.meta.env.VITE_ENABLE_DEV_TOOLS === 'true',
    DEBUG_MODE: import.meta.env.VITE_DEBUG_MODE === 'true',
    VITE_DEV_SERVER_PORT: parseInt(import.meta.env.VITE_VITE_DEV_SERVER_PORT || '5173', 10),

    isDevelopment: () => nodeEnv === 'development',
    isProduction: () => nodeEnv === 'production',
    isTest: () => nodeEnv === 'test',
  };
}

/**
 * Helper function: check if in development environment
 */
export function isDevelopment(): boolean {
  return getConfig().isDevelopment();
}

/**
 * Helper function: check if in production environment
 */
export function isProduction(): boolean {
  return getConfig().isProduction();
}

/**
 * Helper function: check if in test environment
 */
export function isTest(): boolean {
  return getConfig().isTest();
}

/**
 * Debug logger that only logs in DEBUG_MODE
 */
export function debugLog(...args: any[]): void {
  if (getConfig().DEBUG_MODE) {
    console.log('[DEBUG]', ...args);
  }
}

// Export singleton instance for convenience
export const config = getConfig();
