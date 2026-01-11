import { create } from 'zustand';
import { FileItem, Tab, ViewMode, BehaviorRecord, BehaviorType, AIPrompt, AIPromptStatus, SortConfig, NetworkConnection, AISettings, IntentAnnotation, AnnotationData, Intent } from '../types';

interface FileStore {
  // Current state
  currentPath: string;
  files: FileItem[];
  selectedFiles: FileItem[];
  loading: boolean;
  error: string | null;
  windowId: number | null;
  
  // View settings
  viewMode: ViewMode;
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
  renamingItem: FileItem | null;
  
  // Actions
  setCurrentPath: (path: string) => void;
  setFiles: (files: FileItem[]) => void;
  setSelectedFiles: (files: FileItem[]) => void;
  toggleFileSelection: (file: FileItem, multi?: boolean) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setWindowId: (id: number) => void;
  
  setViewMode: (mode: ViewMode) => void;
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
  
  recordBehavior: (type: BehaviorType, details: BehaviorRecord['details']) => Promise<void>;
  setBehaviors: (behaviors: BehaviorRecord[]) => Promise<void>;
  addAIPrompt: (prompt: AIPrompt) => void;
  removeAIPrompt: (promptId: string) => void;
  updateAIPromptStatus: (promptId: string, status: AIPromptStatus, result?: string, error?: string) => void;
  
  // Network connections
  setNetworkConnections: (connections: NetworkConnection[]) => void;
  addNetworkConnection: (connection: NetworkConnection) => Promise<void>;
  removeNetworkConnection: (connectionId: string) => Promise<void>;
  
  setShowConnectModal: (show: boolean) => void;
  setShowCreateFolderModal: (show: boolean) => void;
  setShowCreateFileModal: (show: boolean) => void;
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

  // File operations with cross-window notification
  refreshCurrentDirectory: () => Promise<void>;
}

export const useFileStore = create<FileStore>((set, get) => ({
  // Initial state
  currentPath: '',
  files: [],
  selectedFiles: [],
  loading: false,
  error: null,
  windowId: null,
  
  viewMode: 'list',
  showHiddenFiles: false,
  sortConfig: { field: 'name', direction: 'asc' },
  
  tabs: [],
  activeTabId: '',
  
  history: [],
  historyIndex: -1,
  
  behaviors: [],
  aiPrompts: [],
  
  networkConnections: [],
  
  aiSettings: null,
  showAISettingsModal: false,
  
  intentsList: [],
  intentAnnotations: [],
  annotationLoading: false,
  
  showConnectModal: false,
  showCreateFolderModal: false,
  showCreateFileModal: false,
  renamingItem: null,
  
  // Actions
  setCurrentPath: (path) => set({ currentPath: path }),
  setFiles: (files) => set({ files }),
  setSelectedFiles: (files) => set({ selectedFiles: files }),
  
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
  
  setViewMode: (mode) => set({ viewMode: mode }),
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
    recordBehavior('change-directory', { path });
    
    // Remove any forward history
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(path);
    
    set({
      currentPath: path,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      selectedFiles: [],
    });
  },
  
  navigateBack: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      set({
        currentPath: history[newIndex],
        historyIndex: newIndex,
        selectedFiles: [],
      });
    }
  },
  
  navigateForward: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      set({
        currentPath: history[newIndex],
        historyIndex: newIndex,
        selectedFiles: [],
      });
    }
  },
  
  canNavigateBack: () => get().historyIndex > 0,
  canNavigateForward: () => get().historyIndex < get().history.length - 1,
  
  recordBehavior: async (type, details) => {
    console.log('recordBehavior: ', type, details);
    const newBehavior: BehaviorRecord = {
      type,
      timestamp: Date.now(),
      details,
    };
    
    // Record to global behavior tracking (shared across windows)
    await window.electronAPI.recordGlobalBehavior(newBehavior);
  },
  
  setBehaviors: async (behaviors) => {
    // Update behaviors state immediately
    set({ behaviors });
    
    // Push to queue in main process (producer pattern - fire and forget)
    // The main process consumer will handle prompt generation and notify via IPC
    window.electronAPI.pushBehaviors(behaviors);
  },
  
  addAIPrompt: (prompt) => set((state) => ({
    aiPrompts: [...state.aiPrompts.slice(-50), prompt],
  })),
  
  removeAIPrompt: (promptId) => set((state) => ({
    aiPrompts: state.aiPrompts.filter(p => p.id !== promptId),
  })),
  
  updateAIPromptStatus: (promptId, status, result, error) => set((state) => ({
    aiPrompts: state.aiPrompts.map(p => 
      p.id === promptId 
        ? { ...p, status, result, error }
        : p
    ),
  })),
  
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
    
    // 将行为序列转换为 JSON 字符串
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
  
  clearBehaviors: () => {
    set({ behaviors: [] });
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
window.electronAPI.onBehaviorPromptUpdated(({ prompt, behaviors }) => {
  const { addAIPrompt } = useFileStore.getState();
  addAIPrompt(prompt);
  useFileStore.setState({ behaviors });
});
