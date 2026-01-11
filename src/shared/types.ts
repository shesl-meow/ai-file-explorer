/**
 * Shared types between main process and renderer process
 */

// File item interface (used in IPC communication)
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

// 使用模式类型
export type UseMode = 'inference' | 'annotation';

// AI Settings
export interface AISettings {
  baseUrl: string;
  apiKey: string;
  modelName: string;
  behaviorApiToken: string;  // Token for behavior2intent API
  useMode: UseMode;  // 使用模式：推理 or 标注
  intentsCsvPath?: string;  // 意图内容 CSV 文件路径
  annotationCsvPath?: string;  // 标注数据输出 CSV 文件路径
}

// 标注数据类型
export interface AnnotationData {
  behaviors: string;  // 行为序列 JSON 字符串
  intent: string;  // 意图内容
  label: number;  // 1 = 正例, 0 = 负例
}

// 意图标注状态
export interface IntentAnnotation {
  intent: string;
  label: number | null;  // null = 未标注, 1 = 正例, 0 = 负例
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
  | 'select-directory'
  | 'select-file'
  | 'change-directory'
  | 'open-file'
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
  
  showOpenDialog: (options: Electron.OpenDialogOptions) => Promise<{ canceled: boolean; filePaths: string[] }>;
  showSaveDialog: (options: Electron.SaveDialogOptions) => Promise<{ canceled: boolean; filePath?: string }>;
  
  getDrives: () => Promise<{ name: string; path: string }[]>;
  
  // Global behavior tracking
  recordGlobalBehavior: (behavior: BehaviorRecord) => Promise<{ success: boolean }>;
  
  // Network connections
  saveNetworkConnection: (connection: NetworkConnection) => Promise<{ success: boolean }>;
  removeNetworkConnection: (connectionId: string) => Promise<{ success: boolean }>;
  getNetworkConnections: () => Promise<NetworkConnection[]>;
  
  // Cross-window communication
  notifyFileChange: (changedPath: string) => Promise<{ success: boolean }>;
  
  // Claude Agent SDK
  invokeClaudeAgent: (prompt: string, currentPath?: string) => Promise<{ success: boolean; data?: string; error?: string }>;
  
  // AI Settings
  saveAISettings: (settings: AISettings) => Promise<{ success: boolean }>;
  getAISettings: () => Promise<AISettings | null>;
  
  // CSV 操作 (标注功能)
  loadIntentsFromCsv: (csvPath: string) => Promise<{ success: boolean; data?: string[]; error?: string }>;
  appendAnnotationToCsv: (csvPath: string, annotation: AnnotationData) => Promise<{ success: boolean; error?: string }>;
  
  // Behavior to Prompt (Main Process version)
  pushBehaviors: (behaviors: BehaviorRecord[]) => Promise<void>;
  onBehaviorPromptUpdated: (callback: (data: { prompt: AIPrompt; behaviors: BehaviorRecord[] }) => void) => () => void;

  onNewTab: (callback: () => void) => () => void;
  onCreateFolder: (callback: () => void) => () => void;
  onCreateFile: (callback: () => void) => () => void;
  onConnectServer: (callback: () => void) => () => void;
  onSetView: (callback: (view: string) => void) => () => void;
  onNavigateBack: (callback: () => void) => () => void;
  onNavigateForward: (callback: () => void) => () => void;
  onNavigateTo: (callback: (path: string) => void) => () => void;
  onWindowId: (callback: (id: number) => void) => () => void;
  onAppInit: (callback: (data: { homeDir: string; networkConnections: NetworkConnection[] }) => void) => () => void;
  onGlobalBehaviorsUpdated: (callback: (behaviors: BehaviorRecord[]) => void) => () => void;
  onNetworkConnectionsUpdated: (callback: (connections: NetworkConnection[]) => void) => () => void;
  onFilesChanged: (callback: (changedPath: string) => void) => () => void;
}

