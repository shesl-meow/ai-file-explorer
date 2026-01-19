import { create } from 'zustand';
import { FileItem, Tab, BehaviorRecord, BehaviorCommand, AIPrompt, AIPromptStatus, SortConfig, NetworkConnection, AISettings, IntentAnnotation, AnnotationData, Intent, ExecutionStep } from '../types';


interface FileStore {
  // Current state
  currentPath: string;
  files: FileItem[];
  selectedFiles: FileItem[];
  previewFile: FileItem | null;
  loading: boolean;
  error: string | null;
  windowId: number | null;
  
  // View settings
  showHiddenFiles: boolean;
  sortConfig: SortConfig;
  
  // Tabs
  tabs: Tab[];
  activeTabId: string;
  
  // Navigation history
  history: string[];
  historyIndex: number;
  
  // AI Behavior tracking (shared across windows)
  behaviors: BehaviorRecord[];
  aiPrompts: AIPrompt[];
  focusPromptId: string | null;  // ID of prompt to focus on in AIPanel
  isInferenceProcessing: boolean;  // Whether an inference task is being processed

  // Network connections
  networkConnections: NetworkConnection[];
  
  // AI Settings
  aiSettings: AISettings | null;
  showAISettingsModal: boolean;
  
  // 标注功能
  intentsList: Intent[];  // 从 API 加载的意图列表
  intentAnnotations: IntentAnnotation[];  // 当前标注状态
  annotationLoading: boolean;  // 标注加载状态
  
  // Modals
  showConnectModal: boolean;
  showCreateFolderModal: boolean;
  showCreateFileModal: boolean;
  showBehaviorTrackingModal: boolean;
  renamingItem: FileItem | null;
  
  // Actions
  setCurrentPath: (path: string) => void;
  setFiles: (files: FileItem[]) => void;
  setSelectedFiles: (files: FileItem[]) => void;
  setPreviewFile: (file: FileItem | null) => void;
  toggleFileSelection: (file: FileItem, multi?: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setWindowId: (id: number) => void;

  toggleHiddenFiles: () => void;
  setSortConfig: (config: SortConfig) => void;
  
  addTab: (tab: Tab) => void;
  removeTab: (tabId: string) => void; 
  setActiveTab: (tabId: string) => void;
  updateTab: (tabId: string, updates: Partial<Tab>) => void;
  
  navigateTo: (path: string) => void;
  navigateBack: () => void;
  navigateForward: () => void;
  canNavigateBack: () => boolean;
  canNavigateForward: () => boolean;
  
  recordBehavior: (command: BehaviorCommand, args: string[], result: string) => Promise<void>;
  addAIPrompt: (prompt: AIPrompt) => void;
  removeAIPrompt: (promptId: string) => void;
  updateAIPromptStatus: (promptId: string, status: AIPromptStatus, error?: string) => void;
  updateAIPromptContent: (promptId: string, content: string) => void;
  addAIPromptExecutionStep: (promptId: string, step: ExecutionStep) => void;
  queuePromptExecution: (promptId: string, editedContent?: string) => Promise<void>;
  setFocusPromptId: (promptId: string | null) => void;  // Set prompt to focus on in AIPanel
  setInferenceProcessing: (processing: boolean) => void;  // Set inference processing state

  // Network connections
  setNetworkConnections: (connections: NetworkConnection[]) => void;
  addNetworkConnection: (connection: NetworkConnection) => Promise<void>;
  removeNetworkConnection: (connectionId: string) => Promise<void>;
  
  setShowConnectModal: (show: boolean) => void;
  setShowCreateFolderModal: (show: boolean) => void;
  setShowCreateFileModal: (show: boolean) => void;
  setShowBehaviorTrackingModal: (show: boolean) => void;
  setRenamingItem: (item: FileItem | null) => void;
  
  // AI Settings
  setAISettings: (settings: AISettings | null) => void;
  setShowAISettingsModal: (show: boolean) => void;
  saveAISettings: (settings: AISettings) => Promise<void>;
  loadAISettings: () => Promise<void>;
  
  // 标注功能
  loadIntentsFromApi: (token: string) => Promise<void>;
  setIntentAnnotation: (id: string, label: number | null) => void;
  submitAnnotations: () => Promise<{ success: boolean; error?: string }>;
  clearAnnotations: () => void;
  clearBehaviors: () => void;  // 清空行为追踪
  removeBehavior: (index: number) => Promise<void>;  // 删除单个行为

  // File operations with cross-window notification
  refreshCurrentDirectory: () => Promise<void>;
}

export const useFileStore = create<FileStore>((set, get) => ({
  // Initial state
  currentPath: '',
  files: [],
  selectedFiles: [],
  previewFile: null,
  loading: false,
  error: null,
  windowId: null,

  showHiddenFiles: false,
  sortConfig: { field: 'name', direction: 'asc' },
  
  tabs: [],
  activeTabId: '',
  
  history: [],
  historyIndex: -1,
  
  behaviors: [],
  aiPrompts: [],
  focusPromptId: null,
  isInferenceProcessing: false,

  networkConnections: [],
  
  aiSettings: null,
  showAISettingsModal: false,
  
  intentsList: [],
  intentAnnotations: [],
  annotationLoading: false,
  
  showConnectModal: false,
  showCreateFolderModal: false,
  showCreateFileModal: false,
  showBehaviorTrackingModal: false,
  renamingItem: null,
  
  // Actions
  setCurrentPath: (path) => set({ currentPath: path }),
  setFiles: (files) => set({ files }),
  setSelectedFiles: (files) => set({ selectedFiles: files }),
  setPreviewFile: (file) => {
    if (file) {
      // When setting a preview file, also select it
      set({ previewFile: file, selectedFiles: [file] });
    } else {
      // When clearing preview, only clear preview, don't clear selection
      set({ previewFile: null });
    }
  },
  
  toggleFileSelection: (file, multi = false) => {
    const { selectedFiles } = get();
    
    if (multi) {
      const isSelected = selectedFiles.some(f => f.path === file.path);
      if (isSelected) {
        set({ selectedFiles: selectedFiles.filter(f => f.path !== file.path) });
      } else {
        set({ selectedFiles: [...selectedFiles, file] });
      }
    } else {
      set({ selectedFiles: [file] });
    }
  },
  
  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setWindowId: (id) => set({ windowId: id }),

  toggleHiddenFiles: () => set((state) => ({ showHiddenFiles: !state.showHiddenFiles })),
  setSortConfig: (config) => set({ sortConfig: config }),
  
  addTab: (tab) => set((state) => ({
    tabs: [...state.tabs, tab],
    activeTabId: tab.id,
  })),
  
  removeTab: (tabId) => set((state) => {
    const newTabs = state.tabs.filter(t => t.id !== tabId);
    let newActiveId = state.activeTabId;
    
    if (state.activeTabId === tabId && newTabs.length > 0) {
      const index = state.tabs.findIndex(t => t.id === tabId);
      newActiveId = newTabs[Math.min(index, newTabs.length - 1)].id;
    }
    
    return { tabs: newTabs, activeTabId: newActiveId };
  }),
  
  setActiveTab: (tabId) => {
    set({ activeTabId: tabId });
  },
  
  updateTab: (tabId, updates) => set((state) => ({
    tabs: state.tabs.map(t => t.id === tabId ? { ...t, ...updates } : t),
  })),
  
  navigateTo: (path) => {
    const { history, historyIndex, recordBehavior } = get();
    recordBehavior('cd', [`"${path}"`], 'success');

    // Remove any forward history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(path);

    set({
      currentPath: path,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      selectedFiles: [],
      previewFile: null,
    });
  },
  
  navigateBack: () => {
    const { history, historyIndex, recordBehavior } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const targetPath = history[newIndex];
      recordBehavior('cd', [`"${targetPath}"`], 'success');
      set({
        currentPath: targetPath,
        historyIndex: newIndex,
        selectedFiles: [],
        previewFile: null,
      });
    }
  },

  navigateForward: () => {
    const { history, historyIndex, recordBehavior } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const targetPath = history[newIndex];
      recordBehavior('cd', [`"${targetPath}"`], 'success');
      set({
        currentPath: targetPath,
        historyIndex: newIndex,
        selectedFiles: [],
        previewFile: null,
      });
    }
  },
  
  canNavigateBack: () => get().historyIndex > 0,
  canNavigateForward: () => get().historyIndex < get().history.length - 1,
  
  recordBehavior: async (command, args, result) => {
    console.log('recordBehavior: ', command, args, result);
    const newBehavior: BehaviorRecord = {
      command,
      args,
      result,
      timestamp: Date.now(),
    };

    // Set inference processing flag
    set({ isInferenceProcessing: true });

    // Record to global behavior tracking (shared across windows)
    await window.electronAPI.recordGlobalBehavior(newBehavior);
  },
  
  
  addAIPrompt: (prompt) => set((state) => ({
    aiPrompts: [...state.aiPrompts.slice(-50), prompt],
  })),
  
  removeAIPrompt: (promptId) => set((state) => ({
    aiPrompts: state.aiPrompts.filter(p => p.id !== promptId),
  })),
  
  updateAIPromptStatus: (promptId, status, error) => set((state) => ({
    aiPrompts: state.aiPrompts.map(p =>
      p.id === promptId
        ? { ...p, status, error }
        : p
    ),
  })),

  updateAIPromptContent: (promptId, content) => set((state) => ({
    aiPrompts: state.aiPrompts.map(p =>
      p.id === promptId
        ? { ...p, content }
        : p
    ),
  })),

  addAIPromptExecutionStep: (promptId, step) => set((state) => ({
    aiPrompts: state.aiPrompts.map(p =>
      p.id === promptId
        ? { ...p, executionSteps: [...(p.executionSteps || []), step] }
        : p
    ),
  })),

  queuePromptExecution: async (promptId, editedContent) => {
    const { aiPrompts, currentPath, updateAIPromptContent } = get();
    const prompt = aiPrompts.find(p => p.id === promptId);

    if (!prompt) {
      console.error('Prompt not found:', promptId);
      return;
    }

    // If edited content provided, update the prompt first
    const contentToRun = editedContent ?? prompt.content;
    if (editedContent) {
      updateAIPromptContent(promptId, editedContent);
    }

    // Update status to executing and clear previous execution steps
    set((state) => ({
      aiPrompts: state.aiPrompts.map(p =>
        p.id === promptId
          ? { ...p, status: 'executing' as AIPromptStatus, executionSteps: [], error: undefined }
          : p
      ),
    }));

    // Queue the execution (result will come via IPC event)
    await window.electronAPI.queueClaudeAgent(promptId, contentToRun, currentPath);
  },

  setFocusPromptId: (promptId) => set({ focusPromptId: promptId }),

  setInferenceProcessing: (processing) => set({ isInferenceProcessing: processing }),

  // Network connections
  setNetworkConnections: (connections) => set({ networkConnections: connections }),
  
  addNetworkConnection: async (connection) => {
    await window.electronAPI.saveNetworkConnection(connection);
  },
  
  removeNetworkConnection: async (connectionId) => {
    await window.electronAPI.removeNetworkConnection(connectionId);
  },
  
  setShowConnectModal: (show) => set({ showConnectModal: show }),
  setShowCreateFolderModal: (show) => set({ showCreateFolderModal: show }),
  setShowCreateFileModal: (show) => set({ showCreateFileModal: show }),
  setShowBehaviorTrackingModal: (show) => set({ showBehaviorTrackingModal: show }),
  setRenamingItem: (item) => set({ renamingItem: item }),
  
  // AI Settings
  setAISettings: (settings) => set({ aiSettings: settings }),
  setShowAISettingsModal: (show) => set({ showAISettingsModal: show }),
  
  saveAISettings: async (settings) => {
    await window.electronAPI.saveAISettings(settings);
    set({ aiSettings: settings });
  },
  
  loadAISettings: async () => {
    const settings = await window.electronAPI.getAISettings();
    set({ aiSettings: settings });
  },
  
  // 标注功能
  loadIntentsFromApi: async (token: string) => {
    set({ annotationLoading: true });
    try {
      const result = await window.electronAPI.loadIntentsFromApi(token);
      if (result.success && result.data) {
        const intents = result.data;
        set({
          intentsList: intents,
          intentAnnotations: intents.map(intent => ({ 
            id: intent.id, 
            intent_text: intent.intent_text, 
            label: null 
          })),
        });
      } else {
        console.error('Failed to load intents:', result.error);
      }
    } catch (error) {
      console.error('Error loading intents:', error);
    } finally {
      set({ annotationLoading: false });
    }
  },
  
  setIntentAnnotation: (id: string, label: number | null) => {
    set((state) => ({
      intentAnnotations: state.intentAnnotations.map(item =>
        item.id === id ? { ...item, label } : item
      ),
    }));
  },
  
  submitAnnotations: async () => {
    const { aiSettings, behaviors, intentAnnotations, clearAnnotations } = get();
    
    if (!aiSettings?.annotationCsvPath) {
      return { success: false, error: '未配置标注数据输出路径' };
    }
    
    // 过滤出已标注的意图
    const annotatedIntents = intentAnnotations.filter(item => item.label !== null);
    
    if (annotatedIntents.length === 0) {
      return { success: false, error: '没有已标注的数据' };
    }
    
    // 将行为序列转换为 JSON 字符串（behaviors 从 main 进程同步）
    const behaviorsJson = JSON.stringify(behaviors);
    
    try {
      // 逐条写入标注数据
      for (const item of annotatedIntents) {
        const annotation: AnnotationData = {
          behaviors: behaviorsJson,
          intent_id: item.id,
          intent_text: item.intent_text,
          label: item.label!,
        };
        
        const result = await window.electronAPI.appendAnnotationToCsv(
          aiSettings.annotationCsvPath,
          annotation
        );
        
        if (!result.success) {
          return { success: false, error: result.error };
        }
      }
      
      // 清空标注状态
      clearAnnotations();
      
      return { success: true };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, error: errorMessage };
    }
  },
  
  clearAnnotations: () => {
    set((state) => ({
      intentAnnotations: state.intentsList.map(intent => ({ 
        id: intent.id, 
        intent_text: intent.intent_text, 
        label: null 
      })),
      // 不清空 behaviors，保留行为追踪
      // behaviors: [],
      aiPrompts: [],
    }));
  },
  
  clearBehaviors: async () => {
    // Clear behaviors in main process, which will broadcast update to all windows
    await window.electronAPI.clearGlobalBehaviors();
  },

  removeBehavior: async (index) => {
    // Remove behavior in main process, which will broadcast update to all windows
    await window.electronAPI.removeGlobalBehavior(index);
  },
  
  refreshCurrentDirectory: async () => {
    const { currentPath, setFiles, setLoading } = get();
    if (!currentPath) return;
    
    setLoading(true);
    const result = await window.electronAPI.readDirectory(currentPath);
    if (result.success && result.data) {
      setFiles(result.data);
    }
    setLoading(false);
  },
}));

// Listen for behavior prompt updates from the main process
window.electronAPI.onBehaviorPromptUpdated(({ prompt }) => {
  const { addAIPrompt, setInferenceProcessing } = useFileStore.getState();
  addAIPrompt(prompt);
  setInferenceProcessing(false);  // Inference completed
  // Note: behaviors are now synced from main process via global-behaviors-updated
});

// Listen for global behaviors updates from the main process
window.electronAPI.onGlobalBehaviorsUpdated((behaviors) => {
  useFileStore.setState({ behaviors });
});

// Listen for Claude Agent streaming updates
window.electronAPI.onClaudeAgentStreaming(({ promptId, step }) => {
  const { addAIPromptExecutionStep } = useFileStore.getState();
  addAIPromptExecutionStep(promptId, step);
});

// Listen for execution task completion
window.electronAPI.onExecutionTaskCompleted(({ promptId, error }) => {
  const { updateAIPromptStatus } = useFileStore.getState();
  updateAIPromptStatus(promptId, 'executed', error);
});
