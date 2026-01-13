import { contextBridge, ipcRenderer, IpcRendererEvent } from 'electron';
import type { ElectronAPI, BehaviorRecord, NetworkConnection, AISettings, AnnotationData, AIPrompt, ExecutionStep } from '../shared/types';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  readDirectory: (dirPath: string) => ipcRenderer.invoke('read-directory', dirPath),
  getHomeDir: () => ipcRenderer.invoke('get-home-dir'),
  getPathSeparator: () => ipcRenderer.invoke('get-path-separator'),
  joinPath: (...paths: string[]) => ipcRenderer.invoke('join-path', ...paths),
  getParentDir: (filePath: string) => ipcRenderer.invoke('get-parent-dir', filePath),
  getFileName: (filePath: string) => ipcRenderer.invoke('get-file-name', filePath),
  pathExists: (filePath: string) => ipcRenderer.invoke('path-exists', filePath),
  
  // File management
  createDirectory: (dirPath: string) => ipcRenderer.invoke('create-directory', dirPath),
  createFile: (filePath: string) => ipcRenderer.invoke('create-file', filePath),
  deleteItem: (itemPath: string) => ipcRenderer.invoke('delete-item', itemPath),
  moveToTrash: (itemPath: string) => ipcRenderer.invoke('move-to-trash', itemPath),
  renameItem: (oldPath: string, newPath: string) => ipcRenderer.invoke('rename-item', oldPath, newPath),
  copyItem: (srcPath: string, destPath: string) => ipcRenderer.invoke('copy-item', srcPath, destPath),
  moveItem: (srcPath: string, destPath: string) => ipcRenderer.invoke('move-item', srcPath, destPath),
  
  // File actions
  openFile: (filePath: string) => ipcRenderer.invoke('open-file', filePath),
  showInFolder: (filePath: string) => ipcRenderer.invoke('show-in-folder', filePath),
  
  // Dialogs
  showOpenDialog: (options: Electron.OpenDialogOptions) => ipcRenderer.invoke('show-open-dialog', options),
  showSaveDialog: (options: Electron.SaveDialogOptions) => ipcRenderer.invoke('show-save-dialog', options),
  
  // System
  getDrives: () => ipcRenderer.invoke('get-drives'),
  
  // Global behavior tracking
  recordGlobalBehavior: (behavior: BehaviorRecord) => ipcRenderer.invoke('record-global-behavior', behavior),
  clearGlobalBehaviors: () => ipcRenderer.invoke('clear-global-behaviors'),
  removeGlobalBehavior: (index: number) => ipcRenderer.invoke('remove-global-behavior', index),
  
  // Network connections
  saveNetworkConnection: (connection: NetworkConnection) => ipcRenderer.invoke('save-network-connection', connection),
  removeNetworkConnection: (connectionId: string) => ipcRenderer.invoke('remove-network-connection', connectionId),
  getNetworkConnections: () => ipcRenderer.invoke('get-network-connections'),
  
  // Cross-window communication
  notifyFileChange: (changedPath: string) => ipcRenderer.invoke('notify-file-change', changedPath),

  // Native drag support
  startDrag: (filePaths: string[]) => ipcRenderer.invoke('start-drag', filePaths),

  // Claude Agent SDK
  invokeClaudeAgent: (prompt: string, currentPath?: string) => ipcRenderer.invoke('invoke-claude-agent', prompt, currentPath),
  
  // AI Settings
  saveAISettings: (settings: AISettings) => ipcRenderer.invoke('save-ai-settings', settings),
  getAISettings: () => ipcRenderer.invoke('get-ai-settings'),
  
  // 意图列表操作 (标注功能)
  loadIntentsFromApi: (token: string) => ipcRenderer.invoke('load-intents-from-api', token),
  appendAnnotationToCsv: (csvPath: string, annotation: AnnotationData) => 
    ipcRenderer.invoke('append-annotation-to-csv', csvPath, annotation),
  
  // Behavior to Prompt (Main Process version)
  pushBehaviors: (behaviors: BehaviorRecord[]) => ipcRenderer.invoke('push-behaviors', behaviors),
  onBehaviorPromptUpdated: (callback: (data: { prompt: AIPrompt }) => void) => {
    const handler = (_: IpcRendererEvent, data: { prompt: AIPrompt }) => callback(data);
    ipcRenderer.on('behavior-prompt-updated', handler);
    return () => ipcRenderer.removeListener('behavior-prompt-updated', handler);
  },

  // Unified Task Queue - Queued Claude Agent execution
  queueClaudeAgent: (promptId: string, promptContent: string, currentPath?: string) =>
    ipcRenderer.invoke('queue-claude-agent', promptId, promptContent, currentPath),

  // Streaming execution updates
  onClaudeAgentStreaming: (callback: (data: { promptId: string; step: ExecutionStep }) => void) => {
    const handler = (_: IpcRendererEvent, data: { promptId: string; step: ExecutionStep }) => callback(data);
    ipcRenderer.on('claude-agent-streaming', handler);
    return () => ipcRenderer.removeListener('claude-agent-streaming', handler);
  },

  // Execution task completion
  onExecutionTaskCompleted: (callback: (data: { promptId: string; success: boolean; data?: string; error?: string }) => void) => {
    const handler = (_: IpcRendererEvent, data: { promptId: string; success: boolean; data?: string; error?: string }) => callback(data);
    ipcRenderer.on('execution-task-completed', handler);
    return () => ipcRenderer.removeListener('execution-task-completed', handler);
  },

  // Event listeners
  onNewTab: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('new-tab', handler);
    return () => ipcRenderer.removeListener('new-tab', handler);
  },
  onCreateFolder: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('create-folder', handler);
    return () => ipcRenderer.removeListener('create-folder', handler);
  },
  onCreateFile: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('create-file', handler);
    return () => ipcRenderer.removeListener('create-file', handler);
  },
  onConnectServer: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('connect-server', handler);
    return () => ipcRenderer.removeListener('connect-server', handler);
  },
  onSetView: (callback: (view: string) => void) => {
    const handler = (_: IpcRendererEvent, view: string) => callback(view);
    ipcRenderer.on('set-view', handler);
    return () => ipcRenderer.removeListener('set-view', handler);
  },
  onNavigateBack: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('navigate-back', handler);
    return () => ipcRenderer.removeListener('navigate-back', handler);
  },
  onNavigateForward: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on('navigate-forward', handler);
    return () => ipcRenderer.removeListener('navigate-forward', handler);
  },
  onNavigateTo: (callback: (path: string) => void) => {
    const handler = (_: IpcRendererEvent, path: string) => callback(path);
    ipcRenderer.on('navigate-to', handler);
    return () => ipcRenderer.removeListener('navigate-to', handler);
  },
  onWindowId: (callback: (id: number) => void) => {
    const handler = (_: IpcRendererEvent, id: number) => callback(id);
    ipcRenderer.on('window-id', handler);
    return () => ipcRenderer.removeListener('window-id', handler);
  },
  onAppInit: (callback: (data: { homeDir: string; networkConnections: NetworkConnection[] }) => void) => {
    const handler = (_: IpcRendererEvent, data: { homeDir: string; networkConnections: NetworkConnection[] }) => callback(data);
    ipcRenderer.on('app-init', handler);
    return () => ipcRenderer.removeListener('app-init', handler);
  },
  onGlobalBehaviorsUpdated: (callback: (behaviors: BehaviorRecord[]) => void) => {
    const handler = (_: IpcRendererEvent, behaviors: BehaviorRecord[]) => callback(behaviors);
    ipcRenderer.on('global-behaviors-updated', handler);
    return () => ipcRenderer.removeListener('global-behaviors-updated', handler);
  },
  onNetworkConnectionsUpdated: (callback: (connections: NetworkConnection[]) => void) => {
    const handler = (_: IpcRendererEvent, connections: NetworkConnection[]) => callback(connections);
    ipcRenderer.on('network-connections-updated', handler);
    return () => ipcRenderer.removeListener('network-connections-updated', handler);
  },
  onFilesChanged: (callback: (changedPath: string) => void) => {
    const handler = (_: IpcRendererEvent, changedPath: string) => callback(changedPath);
    ipcRenderer.on('files-changed', handler);
    return () => ipcRenderer.removeListener('files-changed', handler);
  },
} as ElectronAPI);
