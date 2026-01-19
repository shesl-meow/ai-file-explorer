/**
 * IPC Handlers Registry
 *
 * Centralized registration of all IPC handlers.
 * Import and register each handler module in sequence.
 */

import { registerFileSystemHandlers } from './fileSystemHandlers';
import { registerPathHandlers } from './pathHandlers';
import { registerBehaviorHandlers } from './behaviorHandlers';
import { registerNetworkHandlers } from './networkHandlers';
import { registerSettingsHandlers } from './settingsHandlers';
import { registerAnnotationHandlers } from './annotationHandlers';
import { registerClaudeAgentHandlers } from './claudeAgentHandlers';
import { registerSystemHandlers } from './systemHandlers';

/**
 * Register all IPC handlers
 * Call this once during application initialization
 */
export function registerAllHandlers(): void {
  registerFileSystemHandlers();
  registerPathHandlers();
  registerBehaviorHandlers();
  registerNetworkHandlers();
  registerSettingsHandlers();
  registerAnnotationHandlers();
  registerClaudeAgentHandlers();
  registerSystemHandlers();
}

// Export handler state accessors
export { getGlobalBehaviors } from './behaviorHandlers';
export { getSavedConnections } from './networkHandlers';
