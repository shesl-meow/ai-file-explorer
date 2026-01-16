/**
 * Environment Variable Types
 *
 * Defines types for:
 * - Build-time constants (bundled at compile time)
 * - Build-time defaults (fallback values for runtime settings)
 * - Runtime settings (user-configurable via AI Settings modal)
 */

/**
 * Node environment type
 */
export type NodeEnv = 'development' | 'production' | 'test';

/**
 * Build-time environment configuration
 * Includes both constants and defaults bundled at compile time.
 * Safe to use in both main and renderer processes.
 */
export interface BuildTimeEnv {
  // Node environment
  NODE_ENV: NodeEnv;

  // Endpoints (don't change at runtime)
  BEHAVIOR_API_ENDPOINT: string;
  INTENT_LIST_ENDPOINT: string;

  // Build-time configuration
  APP_VERSION: string;
  ENABLE_DEV_TOOLS: boolean;
  DEBUG_MODE: boolean;
  VITE_DEV_SERVER_PORT: number;

  // Default values for runtime settings (can be overridden by user via AI Settings modal)
  DEFAULT_BASE_URL: string;
  DEFAULT_MODEL_NAME: string;
  DEFAULT_BEHAVIOR_API_TOKEN: string;
}

/**
 * Runtime settings
 * These are user-configurable via the AI Settings modal and stored in electron-store.
 * Available only in the main process (never in renderer for security).
 */
export interface RuntimeSettings {
  // Claude API endpoint URL
  baseUrl?: string;

  // Claude API key
  apiKey?: string;

  // Model name to use
  modelName?: string;

  // Behavior2Intent API token
  behaviorApiToken?: string;

  // Use mode: 'inference' (AI suggestions) or 'annotation' (manual labeling)
  useMode?: 'inference' | 'annotation';
}

/**
 * Full environment configuration
 * Combines build-time environment variables and runtime settings accessors.
 */
export interface EnvironmentConfig extends BuildTimeEnv {
  // Config getters (async, check runtime settings first)
  getBaseUrl(): Promise<string>;
  getApiKey(): Promise<string>;
  getModelName(): Promise<string>;
  getBehaviorApiToken(): Promise<string>;
  getUseMode(): Promise<'inference' | 'annotation'>;

  // Helper methods
  isDevelopment(): boolean;
  isProduction(): boolean;
  isTest(): boolean;
}

/**
 * Renderer-safe environment (subset of EnvironmentConfig)
 * Only contains build-time constants, no secrets or defaults.
 * Safe to bundle in the renderer.
 */
export interface RendererEnv {
  // Build-time constants (safe to bundle)
  NODE_ENV: NodeEnv;
  BEHAVIOR_API_ENDPOINT: string;
  INTENT_LIST_ENDPOINT: string;
  APP_VERSION: string;
  ENABLE_DEV_TOOLS: boolean;
  DEBUG_MODE: boolean;
  VITE_DEV_SERVER_PORT: number;

  // Helper methods
  isDevelopment(): boolean;
  isProduction(): boolean;
  isTest(): boolean;
}

/**
 * Raw environment variables from .env files
 * Includes all possible environment variables.
 */
export interface RawEnvironmentVariables {
  // Node environment
  NODE_ENV?: string;

  // Build-time endpoints
  BEHAVIOR_API_ENDPOINT?: string;
  INTENT_LIST_ENDPOINT?: string;

  // Build-time defaults
  DEFAULT_BASE_URL?: string;
  DEFAULT_MODEL_NAME?: string;
  DEFAULT_BEHAVIOR_API_TOKEN?: string;

  // Runtime secrets (main process only)
  API_KEY?: string;
  BASE_URL?: string;
  MODEL_NAME?: string;
  BEHAVIOR_API_TOKEN?: string;

  // Build configuration
  APP_VERSION?: string;
  ENABLE_DEV_TOOLS?: string;
  DEBUG_MODE?: string;
  VITE_DEV_SERVER_PORT?: string;

  // Other variables (passed through)
  [key: string]: string | undefined;
}
