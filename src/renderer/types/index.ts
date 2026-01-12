// Re-export shared types
export type {
  AISettings,
  NetworkConnection,
  BehaviorRecord,
  BehaviorCommand,
  FileItem,
  ElectronAPI,
  AIPrompt,
  AIPromptStatus,
  UseMode,
  AnnotationData,
  IntentAnnotation,
  Intent,
  ExecutionStep
} from '../../shared/types';

// View mode
export type ViewMode = 'icons' | 'list' | 'columns';

// Tab interface
export interface Tab {
  id: string;
  path: string;
  title: string;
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

// Global type declaration for Window.electronAPI
import type { ElectronAPI } from '../../shared/types';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
