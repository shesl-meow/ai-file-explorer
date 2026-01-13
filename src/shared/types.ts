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
  annotationCsvPath?: string;  // 标注数据输出 CSV 文件路径
}

// 意图记录（用于前端显示，从 IntentRecord 转换而来）
export interface Intent {
  id: string;  // 从 IntentRecord.id 转换而来（number -> string）
  intent_text: string;
}

// 标注数据类型
export interface AnnotationData {
  behaviors: string;  // 行为序列 JSON 字符串
  intent_id: string;  // 意图 ID
  intent_text: string;  // 意图内容
  label: number;  // 1 = 正例, 0 = 负例
}

// 意图标注状态
export interface IntentAnnotation {
  id: string;  // 意图 ID
  intent_text: string;  // 意图内容文本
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

// ============================================================================
// Behavior2Intent API Types (matching Python schemas.py)
// ============================================================================

// Behavior command types (对应 bash 命令)
export type BehaviorCommand = 
  | 'switch-window'  // 没有对应的 bash 命令，保留原样
  | 'ls'             // select-directory -> ls
  | 'stat'           // select-directory -> stat
  | 'file'           // select-file -> file
  | 'cd'             // change-directory -> cd
  | 'open'           // open-file -> open
  | 'rm'             // delete-file/delete-directory -> rm
  | 'touch'          // create-file -> touch
  | 'mv'             // move-file/rename-file -> mv
  | 'mkdir';         // create-folder -> mkdir

// Behavior record
export interface BehaviorRecord {
  command: BehaviorCommand;
  args: string[];  // 字符串数组类型
  result: string;  // 字符串类型
  timestamp: number;       // 时间戳（毫秒）
  windowId?: number;
}

// Behavior2Intent API Request
export interface Behavior2IntentRequest {
  behaviors: BehaviorRecord[];  // 行为记录列表，至少1条
}

// Behavior2Intent API Response
export interface Behavior2IntentResponse {
  intent: string;  // 生成的意图文本
  success: boolean;
  error?: string;
}

// Prompt pair
export interface PromptPair {
  system_prompt: string;
  user_prompt: string;
}

// Intent record (from API)
export interface IntentRecord {
  id: number;  // 意图ID
  intent_text: string;  // 意图文本标识
  user_prompt_template: string;  // 用户提示词模板
  system_prompt_template: string;  // 系统提示词模板
}

// Intent list API Response
export interface IntentListResponse {
  intents: IntentRecord[];  // 意图记录列表
  success: boolean;
  error?: string;
}

// AI Prompt status
export type AIPromptStatus = 'init' | 'executing' | 'rejected' | 'executed';

// Execution step type - for displaying Claude Agent's thinking process
export interface ExecutionStep {
  type: 'thinking' | 'tool_call' | 'tool_result' | 'text';
  content: string;
  timestamp: number;
  toolName?: string;  // Tool name (e.g., Read, Write, Bash, etc.)
}

// AI Prompt suggestion
export interface AIPrompt {
  id: string;
  content: string;           // Editable prompt content
  timestamp: number;
  status: AIPromptStatus;
  error?: string;
  executionSteps?: ExecutionStep[];  // Streaming execution steps
}

// ============================================================================
// Unified Task Queue Types
// ============================================================================

export type TaskType = 'inference' | 'execution';
export type TaskStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'dropped';

export interface InferenceTask {
  id: string;
  type: 'inference';
  behaviors: BehaviorRecord[];
  timestamp: number;
  status: TaskStatus;
}

export interface ExecutionTask {
  id: string;
  type: 'execution';
  promptId: string;
  promptContent: string;
  currentPath?: string;
  timestamp: number;
  status: TaskStatus;
}

export type Task = InferenceTask | ExecutionTask;

export interface InferenceTaskResult {
  type: 'inference';
  taskId: string;
  prompt: AIPrompt;
  behaviors: BehaviorRecord[];
}

export interface ExecutionTaskResult {
  type: 'execution';
  taskId: string;
  promptId: string;
  success: boolean;
  data?: string;
  error?: string;
}

export type TaskResult = InferenceTaskResult | ExecutionTaskResult;

export interface QueueStatus {
  isProcessing: boolean;
  currentTaskType: TaskType | null;
  pendingInferenceCount: number;
  pendingExecutionCount: number;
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
  clearGlobalBehaviors: () => Promise<{ success: boolean }>;
  removeGlobalBehavior: (index: number) => Promise<{ success: boolean; error?: string }>;
  
  // Network connections
  saveNetworkConnection: (connection: NetworkConnection) => Promise<{ success: boolean }>;
  removeNetworkConnection: (connectionId: string) => Promise<{ success: boolean }>;
  getNetworkConnections: () => Promise<NetworkConnection[]>;
  
  // Cross-window communication
  notifyFileChange: (changedPath: string) => Promise<{ success: boolean }>;

  // Native drag support
  startDrag: (filePaths: string[]) => Promise<{ success: boolean; error?: string }>;

  // Claude Agent SDK
  invokeClaudeAgent: (prompt: string, currentPath?: string) => Promise<{ success: boolean; data?: string; error?: string }>;
  
  // AI Settings
  saveAISettings: (settings: AISettings) => Promise<{ success: boolean }>;
  getAISettings: () => Promise<AISettings | null>;
  
  // 意图列表操作 (标注功能)
  loadIntentsFromApi: (token: string) => Promise<{ success: boolean; data?: Intent[]; error?: string }>;
  appendAnnotationToCsv: (csvPath: string, annotation: AnnotationData) => Promise<{ success: boolean; error?: string }>;
  
  // Behavior to Prompt (Main Process version)
  pushBehaviors: (behaviors: BehaviorRecord[]) => Promise<void>;
  onBehaviorPromptUpdated: (callback: (data: { prompt: AIPrompt }) => void) => () => void;

  // Unified Task Queue - Queued Claude Agent execution
  queueClaudeAgent: (promptId: string, promptContent: string, currentPath?: string) =>
    Promise<{ success: boolean; taskId?: string }>;

  // Streaming execution updates
  onClaudeAgentStreaming: (callback: (data: {
    promptId: string;
    step: ExecutionStep
  }) => void) => () => void;

  // Execution task completion
  onExecutionTaskCompleted: (callback: (data: {
    promptId: string;
    success: boolean;
    data?: string;
    error?: string
  }) => void) => () => void;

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

