// Re-export shared types
export type { AISettings, NetworkConnection, BehaviorRecord, BehaviorType } from '../../shared/types';

// File item interface
export interface FileItem {
  name: string;
  path: string;
  isDirectory: boolean;
  isFile: boolean;
  isSymlink: boolean;
  size: number;
  modified: string;
  created: string;
}

// View mode
export type ViewMode = 'icons' | 'list' | 'columns';

// Tab interface
export interface Tab {
  id: string;
  path: string;
  title: string;
}

// AI Prompt status
export type AIPromptStatus = 'init' | 'executing' | 'rejected' | 'executed';

// AI Prompt suggestion
export interface AIPrompt {
  id: string;
  content: string;
  timestamp: number;
  status: AIPromptStatus;
  result?: string;
  error?: string;
}

// Connection info for FTP/SMB
export interface ConnectionInfo {
  protocol: 'ftp' | 'smb' | 'sftp';
  host: string;
  port?: number;
  username?: string;
  password?: string;
  path?: string;
}

// Sort configuration
export interface SortConfig {
  field: 'name' | 'size' | 'modified' | 'created';
  direction: 'asc' | 'desc';
}

// Electron API types
export interface ElectronAPI {
  readDirectory: (dirPath: string) => Promise<{ success: boolean; data?: FileItem[]; error?: string }>;
  getHomeDir: () => Promise<string>;
  getPathSeparator: () => Promise<string>;
  joinPath: (...paths: string[]) => Promise<string>;
  getParentDir: (filePath: string) => Promise<string>;
  getFileName: (filePath: string) => Promise<string>;
  pathExists: (filePath: string) => Promise<boolean>;
  
  createDirectory: (dirPath: string) => Promise<{ success: boolean; error?: string }>;
  createFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  deleteItem: (itemPath: string) => Promise<{ success: boolean; error?: string }>;
  moveToTrash: (itemPath: string) => Promise<{ success: boolean; error?: string }>;
  renameItem: (oldPath: string, newPath: string) => Promise<{ success: boolean; error?: string }>;
  copyItem: (srcPath: string, destPath: string) => Promise<{ success: boolean; error?: string }>;
  moveItem: (srcPath: string, destPath: string) => Promise<{ success: boolean; error?: string }>;
  
  openFile: (filePath: string) => Promise<{ success: boolean; error?: string }>;
  showInFolder: (filePath: string) => Promise<{ success: boolean }>;
  
  showOpenDialog: (options: Electron.OpenDialogOptions) => Promise<Electron.OpenDialogReturnValue>;
  showSaveDialog: (options: Electron.SaveDialogOptions) => Promise<Electron.SaveDialogReturnValue>;
  
  getDrives: () => Promise<{ name: string; path: string }[]>;
  
  // Global behavior tracking
  recordGlobalBehavior: (behavior: BehaviorRecord) => Promise<{ success: boolean }>;
  getGlobalBehaviors: () => Promise<BehaviorRecord[]>;
  
  // Network connections
  saveNetworkConnection: (connection: NetworkConnection) => Promise<{ success: boolean }>;
  removeNetworkConnection: (connectionId: string) => Promise<{ success: boolean }>;
  getNetworkConnections: () => Promise<NetworkConnection[]>;
  
  // Cross-window communication
  notifyFileChange: (changedPath: string) => Promise<{ success: boolean }>;
  
  // Claude Agent SDK
  invokeClaudeAgent: (prompt: string) => Promise<{ success: boolean; data?: string; error?: string }>;
  
  // AI Settings
  saveAISettings: (settings: AISettings) => Promise<{ success: boolean }>;
  getAISettings: () => Promise<AISettings | null>;
  
  onNewTab: (callback: () => void) => () => void;
  onCreateFolder: (callback: () => void) => () => void;
  onCreateFile: (callback: () => void) => () => void;
  onConnectServer: (callback: () => void) => () => void;
  onSetView: (callback: (view: string) => void) => () => void;
  onNavigateBack: (callback: () => void) => () => void;
  onNavigateForward: (callback: () => void) => () => void;
  onNavigateTo: (callback: (path: string) => void) => () => void;
  onWindowId: (callback: (id: number) => void) => () => void;
  onGlobalBehaviorsUpdated: (callback: (behaviors: BehaviorRecord[]) => void) => () => void;
  onNetworkConnectionsUpdated: (callback: (connections: NetworkConnection[]) => void) => () => void;
  onFilesChanged: (callback: (changedPath: string) => void) => () => void;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
