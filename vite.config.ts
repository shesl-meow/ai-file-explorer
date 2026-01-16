import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  loadEnvFiles,
  getNodeEnv,
  getBuildTimeEnv,
} from './src/config/env';

// Get the current environment
const nodeEnv = getNodeEnv();

// Get the project root directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load package.json version
const packageJsonPath = path.join(__dirname, 'package.json');
const packageJsonContent = fs.readFileSync(packageJsonPath, 'utf-8');
const packageJson = JSON.parse(packageJsonContent);

// Load environment variables
const envVars = loadEnvFiles(__dirname, nodeEnv);
const buildTimeEnv = getBuildTimeEnv(envVars, packageJson.version || '0.0.0');

// Create environment variables to inject into renderer
const define = {
  // Build-time constants
  'import.meta.env.VITE_NODE_ENV': JSON.stringify(buildTimeEnv.NODE_ENV),
  'import.meta.env.VITE_BEHAVIOR_API_ENDPOINT': JSON.stringify(
    buildTimeEnv.BEHAVIOR_API_ENDPOINT
  ),
  'import.meta.env.VITE_INTENT_LIST_ENDPOINT': JSON.stringify(
    buildTimeEnv.INTENT_LIST_ENDPOINT
  ),
  'import.meta.env.VITE_APP_VERSION': JSON.stringify(buildTimeEnv.APP_VERSION),
  'import.meta.env.VITE_ENABLE_DEV_TOOLS': JSON.stringify(buildTimeEnv.ENABLE_DEV_TOOLS),
  'import.meta.env.VITE_DEBUG_MODE': JSON.stringify(buildTimeEnv.DEBUG_MODE),
  'import.meta.env.VITE_VITE_DEV_SERVER_PORT': JSON.stringify(
    buildTimeEnv.VITE_DEV_SERVER_PORT
  ),

  // Build-time defaults (for informational purposes only, users override in AI Settings)
  'import.meta.env.VITE_DEFAULT_BASE_URL': JSON.stringify(buildTimeEnv.DEFAULT_BASE_URL),
  'import.meta.env.VITE_DEFAULT_MODEL_NAME': JSON.stringify(
    buildTimeEnv.DEFAULT_MODEL_NAME
  ),
};

export default defineConfig({
  plugins: [react()],
  base: './',
  root: 'src/renderer',
  define,
  build: {
    outDir: '../../dist/renderer',
    emptyOutDir: true,
    sourcemap: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: buildTimeEnv.VITE_DEV_SERVER_PORT,
  },
});

