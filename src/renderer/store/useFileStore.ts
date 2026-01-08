import { create } from 'zustand';
import { FileItem, Tab, ViewMode, BehaviorRecord, BehaviorType, AIPrompt, AIPromptStatus, SortConfig, NetworkConnection, AISettings } from '../types';
import { pushBehaviors, connectQueueToStore } from '../services/behaviorPromptService';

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
    
    // Push to queue (producer pattern - fire and forget)
    // The consumer will handle prompt generation and state updates
    pushBehaviors(behaviors);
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

// Connect the behavior prompt queue to the store
// This allows the consumer to update state directly without callbacks
connectQueueToStore({
  getAIPrompts: () => useFileStore.getState().aiPrompts,
  addAIPrompt: (prompt) => useFileStore.getState().addAIPrompt(prompt),
  updateBehaviors: (behaviors) => useFileStore.setState({ behaviors }),
});
