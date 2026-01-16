/**
 * Environment Configuration Loader
 *
 * Loads and validates environment variables from .env and .env.[environment] files.
 * Provides helper functions to access environment variables with type safety.
 */

import * as fs from 'fs';
import * as path from 'path';
import type {
  NodeEnv,
  BuildTimeEnv,
  BuildTimeDefaults,
  RawEnvironmentVariables,
} from './env.types';

/**
 * Load .env files and return merged environment variables
 * Priority: .env.[NODE_ENV].local > .env.[NODE_ENV] > .env.local > .env
 *
 * @param baseDir - Project root directory
 * @param nodeEnv - Node environment (development, production, test)
 * @returns Merged environment variables
 */
export function loadEnvFiles(baseDir: string, nodeEnv: NodeEnv): RawEnvironmentVariables {
  const envVars: RawEnvironmentVariables = {};

  // Files to load in order (earliest = lowest priority)
  const envFiles = [
    path.join(baseDir, '.env'),
    path.join(baseDir, '.env.local'),
    path.join(baseDir, `.env.${nodeEnv}`),
    path.join(baseDir, `.env.${nodeEnv}.local`),
  ];

  for (const filePath of envFiles) {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      const parsed = parseEnvFile(content);
      Object.assign(envVars, parsed);
    }
  }

  // Process.env takes highest priority
  Object.assign(envVars, process.env);

  return envVars;
}

/**
 * Parse .env file content
 * Handles comments and simple key=value pairs
 */
function parseEnvFile(content: string): RawEnvironmentVariables {
  const envVars: RawEnvironmentVariables = {};

  content.split('\n').forEach((line) => {
    // Remove comments and trim
    const trimmed = line.split('#')[0].trim();
    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }

    const [key, ...valueParts] = trimmed.split('=');
    if (key && key.trim()) {
      const k = key.trim();
      const v = valueParts.join('=').trim();
      // Remove quotes if present
      envVars[k] = v.startsWith('"') && v.endsWith('"')
        ? v.slice(1, -1)
        : v.startsWith("'") && v.endsWith("'")
        ? v.slice(1, -1)
        : v;
    }
  });

  return envVars;
}

/**
 * Get current Node environment
 */
export function getNodeEnv(): NodeEnv {
  const env = process.env.NODE_ENV || 'development';
  if (env !== 'development' && env !== 'production' && env !== 'test') {
    console.warn(`Invalid NODE_ENV: ${env}, defaulting to development`);
    return 'development';
  }
  return env as NodeEnv;
}

/**
 * Get an environment variable with a default
 */
export function getEnvVar(
  envVars: RawEnvironmentVariables,
  key: string,
  defaultValue: string = ''
): string {
  return envVars[key] ?? defaultValue;
}

/**
 * Get an environment variable and parse as boolean
 */
export function getBooleanEnv(
  envVars: RawEnvironmentVariables,
  key: string,
  defaultValue: boolean = false
): boolean {
  const value = envVars[key];
  if (value === undefined) {
    return defaultValue;
  }
  return value === 'true' || value === '1' || value === 'yes';
}

/**
 * Get an environment variable and parse as number
 */
export function getNumberEnv(
  envVars: RawEnvironmentVariables,
  key: string,
  defaultValue: number = 0
): number {
  const value = envVars[key];
  if (value === undefined) {
    return defaultValue;
  }
  const num = parseInt(value, 10);
  return isNaN(num) ? defaultValue : num;
}

/**
 * Extract build-time environment variables from raw env vars
 * These are constants bundled at build time and should not change at runtime.
 * Includes both build-time constants and defaults for runtime settings.
 */
export function getBuildTimeEnv(
  envVars: RawEnvironmentVariables,
  appVersion: string
): BuildTimeEnv {
  const nodeEnv = getNodeEnv();
  const isDev = nodeEnv === 'development';

  return {
    NODE_ENV: nodeEnv,
    BEHAVIOR_API_ENDPOINT: getEnvVar(
      envVars,
      'BEHAVIOR_API_ENDPOINT',
      'https://api.haitai-social.com/aigc_api/v7/behavior2intent'
    ),
    INTENT_LIST_ENDPOINT: getEnvVar(
      envVars,
      'INTENT_LIST_ENDPOINT',
      'https://api.haitai-social.com/aigc_api/v7/intent_list'
    ),
    APP_VERSION: appVersion,
    ENABLE_DEV_TOOLS: getBooleanEnv(envVars, 'ENABLE_DEV_TOOLS', isDev),
    DEBUG_MODE: getBooleanEnv(envVars, 'DEBUG_MODE', isDev),
    VITE_DEV_SERVER_PORT: getNumberEnv(envVars, 'VITE_DEV_SERVER_PORT', 5173),
    DEFAULT_BASE_URL: getEnvVar(
      envVars,
      'DEFAULT_BASE_URL',
      isDev
        ? 'https://ark.cn-beijing.volces.com/api/coding'
        : 'https://api.production.example.com'
    ),
    DEFAULT_MODEL_NAME: getEnvVar(
      envVars,
      'DEFAULT_MODEL_NAME',
      isDev ? 'ark-code-latest' : 'claude-opus-4-5'
    ),
    DEFAULT_BEHAVIOR_API_TOKEN: getEnvVar(
      envVars,
      'DEFAULT_BEHAVIOR_API_TOKEN',
      ''
    ),
  };
}

/**
 * Extract runtime secrets from raw env vars
 * These are sensitive values that should never be bundled in the renderer.
 * Only available in the main process.
 */
export function getRuntimeSecrets(envVars: RawEnvironmentVariables): {
  apiKey?: string;
  behaviorApiToken?: string;
} {
  return {
    apiKey: envVars.API_KEY,
    behaviorApiToken: envVars.BEHAVIOR_API_TOKEN,
  };
}

/**
 * Validate required environment variables
 * Logs warnings for missing critical variables but doesn't fail.
 */
export function validateEnvironment(envVars: RawEnvironmentVariables, _nodeEnv?: NodeEnv): void {
  const warnings: string[] = [];

  // API_KEY is optional at build time (can be set via AI Settings)
  // but warn if not set for convenience
  if (!envVars.API_KEY) {
    warnings.push('API_KEY not set in environment (can be configured via AI Settings)');
  }

  if (warnings.length > 0) {
    console.warn('⚠️  Environment warnings:');
    warnings.forEach((warning) => console.warn(`  - ${warning}`));
  }
}
