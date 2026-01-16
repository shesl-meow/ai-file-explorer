/**
 * Vite Environment Types Extension
 *
 * Extends Vite's ImportMetaEnv with custom environment variables.
 * These are injected at build time and available as import.meta.env.*
 */

interface ImportMetaEnv {
  // Build-time constants
  readonly VITE_NODE_ENV: 'development' | 'production' | 'test';
  readonly VITE_BEHAVIOR_API_ENDPOINT: string;
  readonly VITE_INTENT_LIST_ENDPOINT: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_ENABLE_DEV_TOOLS: 'true' | 'false';
  readonly VITE_DEBUG_MODE: 'true' | 'false';
  readonly VITE_VITE_DEV_SERVER_PORT: string;

  // Build-time defaults (for informational purposes)
  readonly VITE_DEFAULT_BASE_URL: string;
  readonly VITE_DEFAULT_MODEL_NAME: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
