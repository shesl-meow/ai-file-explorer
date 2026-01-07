/**
 * Shared types between main process and renderer process
 */

// AI Settings
export interface AISettings {
  baseUrl: string;
  apiKey: string;
  modelName: string;
}

// Network connection (saved)
export interface NetworkConnection {
  id: string;
  name: string;
  protocol: string;
  host: string;
  port: string;
  path: string;
}

// Behavior types for AI tracking
export type BehaviorType = 
  | 'switch-window'
  | 'select-file'
  | 'change-directory'
  | 'delete-file'
  | 'create-file'
  | 'move-file'
  | 'rename-file'
  | 'create-folder';

// Behavior record
export interface BehaviorRecord {
  type: BehaviorType;
  timestamp: number;
  details: {
    path?: string;
    oldPath?: string;
    newPath?: string;
    fileName?: string;
  };
  windowId?: number;
}

