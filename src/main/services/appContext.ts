/**
 * Application Context
 *
 * Centralized management of global application state and services.
 * Provides a single source of truth for:
 * - Application windows
 * - Global behavior tracking
 * - Network connections
 * - Service instances
 */

import { BrowserWindow } from 'electron';
import type { BehaviorRecord, NetworkConnection } from '../../shared/types';
import { settingsService } from './settingsService';
import { claudeAgentService } from './claudeAgentService';

class AppContext {
  // Global state
  private windows: BrowserWindow[] = [];
  private globalBehaviors: BehaviorRecord[] = [];
  private savedConnections: NetworkConnection[] = [];

  // Constants
  private readonly BEHAVIOR_WINDOW_SIZE = 10;

  // Service instances
  settingsService = settingsService;
  claudeAgentService = claudeAgentService;

  /**
   * Initialize the application context
   */
  async init(): Promise<void> {
    await this.settingsService.init();
  }

  // ============================================================================
  // Window Management
  // ============================================================================

  addWindow(window: BrowserWindow): void {
    this.windows.push(window);
  }

  removeWindow(window: BrowserWindow): void {
    const index = this.windows.indexOf(window);
    if (index > -1) {
      this.windows.splice(index, 1);
    }
  }

  getWindows(): BrowserWindow[] {
    return this.windows;
  }

  getWindowCount(): number {
    return this.windows.length;
  }

  // ============================================================================
  // Behavior Management
  // ============================================================================

  addBehavior(behavior: BehaviorRecord): void {
    this.globalBehaviors.push(behavior);
    if (this.globalBehaviors.length > this.BEHAVIOR_WINDOW_SIZE) {
      this.globalBehaviors = this.globalBehaviors.slice(-this.BEHAVIOR_WINDOW_SIZE);
    }
  }

  removeBehavior(index: number): boolean {
    if (index < 0 || index >= this.globalBehaviors.length) {
      return false;
    }
    this.globalBehaviors.splice(index, 1);
    return true;
  }

  clearBehaviors(): void {
    this.globalBehaviors = [];
  }

  getBehaviors(): BehaviorRecord[] {
    return this.globalBehaviors;
  }

  getBehaviorCount(): number {
    return this.globalBehaviors.length;
  }

  // ============================================================================
  // Network Connection Management
  // ============================================================================

  saveConnection(connection: NetworkConnection): void {
    const existingIndex = this.savedConnections.findIndex(c => c.id === connection.id);
    if (existingIndex >= 0) {
      this.savedConnections[existingIndex] = connection;
    } else {
      this.savedConnections.push(connection);
    }
  }

  removeConnection(connectionId: string): boolean {
    const initialLength = this.savedConnections.length;
    this.savedConnections = this.savedConnections.filter(c => c.id !== connectionId);
    return this.savedConnections.length < initialLength;
  }

  getConnections(): NetworkConnection[] {
    return this.savedConnections;
  }

  getConnectionCount(): number {
    return this.savedConnections.length;
  }

  // ============================================================================
  // State Summary
  // ============================================================================

  getStatus(): {
    windows: number;
    behaviors: number;
    connections: number;
  } {
    return {
      windows: this.getWindowCount(),
      behaviors: this.getBehaviorCount(),
      connections: this.getConnectionCount(),
    };
  }
}

// Global singleton instance
let appContextInstance: AppContext | null = null;

/**
 * Get or create the global application context
 */
export function getAppContext(): AppContext {
  if (!appContextInstance) {
    appContextInstance = new AppContext();
  }
  return appContextInstance;
}

/**
 * Initialize the global application context (call once at startup)
 */
export async function initAppContext(): Promise<AppContext> {
  const context = getAppContext();
  await context.init();
  return context;
}

export { AppContext };
