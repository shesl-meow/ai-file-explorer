import { useEffect } from 'react';
import { useFileStore } from './store/useFileStore';
import { Sidebar } from './components/Sidebar';
import { TabBar } from './components/TabBar';
import { Toolbar } from './components/Toolbar';
import { FileView } from './components/FileView';
import { AIPanel } from './components/AIPanel';
import { ConnectModal } from './components/modals/ConnectModal';
import { CreateFolderModal } from './components/modals/CreateFolderModal';
import { CreateFileModal } from './components/modals/CreateFileModal';
import { ViewMode, BehaviorRecord, NetworkConnection } from './types';

export default function App() {
  const {
    tabs,
    addTab,
    navigateTo,
    setViewMode,
    navigateBack,
    navigateForward,
    setShowConnectModal,
    setShowCreateFolderModal,
    setShowCreateFileModal,
    setBehaviors,
    setNetworkConnections,
    setWindowId,
    currentPath,
    refreshCurrentDirectory,
  } = useFileStore();

  // Initialize app
  useEffect(() => {
    const init = async () => {
      const homeDir = await window.electronAPI.getHomeDir();
      const initialTab = {
        id: `tab-${Date.now()}`,
        path: homeDir,
        title: '个人',
      };
      addTab(initialTab);
      navigateTo(homeDir);
      
      // Load initial data
      const behaviors = await window.electronAPI.getGlobalBehaviors();
      setBehaviors(behaviors);
      
      const connections = await window.electronAPI.getNetworkConnections();
      setNetworkConnections(connections);
    };
    init();
  }, []);

  // Set up IPC listeners
  useEffect(() => {
    const unsubNewTab = window.electronAPI.onNewTab(async () => {
      const homeDir = await window.electronAPI.getHomeDir();
      const newTab = {
        id: `tab-${Date.now()}`,
        path: homeDir,
        title: '个人',
      };
      addTab(newTab);
    });

    const unsubCreateFolder = window.electronAPI.onCreateFolder(() => {
      setShowCreateFolderModal(true);
    });

    const unsubCreateFile = window.electronAPI.onCreateFile(() => {
      setShowCreateFileModal(true);
    });

    const unsubConnectServer = window.electronAPI.onConnectServer(() => {
      setShowConnectModal(true);
    });

    const unsubSetView = window.electronAPI.onSetView((view) => {
      setViewMode(view as ViewMode);
    });

    const unsubNavigateBack = window.electronAPI.onNavigateBack(() => {
      navigateBack();
    });

    const unsubNavigateForward = window.electronAPI.onNavigateForward(() => {
      navigateForward();
    });

    const unsubNavigateTo = window.electronAPI.onNavigateTo((path) => {
      navigateTo(path);
    });

    // Window ID listener
    const unsubWindowId = window.electronAPI.onWindowId((id) => {
      setWindowId(id);
    });

    // Global behaviors listener (shared across windows)
    const unsubGlobalBehaviors = window.electronAPI.onGlobalBehaviorsUpdated((behaviors) => {
      setBehaviors(behaviors as BehaviorRecord[]);
    });

    // Network connections listener
    const unsubNetworkConnections = window.electronAPI.onNetworkConnectionsUpdated((connections) => {
      setNetworkConnections(connections as NetworkConnection[]);
    });

    // Files changed listener (for cross-window updates)
    const unsubFilesChanged = window.electronAPI.onFilesChanged((changedPath) => {
      // Refresh if the changed path is the current directory or its parent
      if (currentPath === changedPath || currentPath.startsWith(changedPath + '/')) {
        refreshCurrentDirectory();
      }
    });

    return () => {
      unsubNewTab();
      unsubCreateFolder();
      unsubCreateFile();
      unsubConnectServer();
      unsubSetView();
      unsubNavigateBack();
      unsubNavigateForward();
      unsubNavigateTo();
      unsubWindowId();
      unsubGlobalBehaviors();
      unsubNetworkConnections();
      unsubFilesChanged();
    };
  }, [currentPath]);

  if (tabs.length === 0) {
    return (
      <div className="flex items-center justify-center h-screen bg-background">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      {/* Title bar drag area */}
      <div className="titlebar-drag h-[38px] flex-shrink-0" />
      
      {/* Tab bar */}
      <TabBar />
      
      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar />
        
        {/* File browser area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <Toolbar />
          
          {/* File view */}
          <div className="flex-1 overflow-hidden">
            <FileView />
          </div>
        </div>
        
        {/* AI Panel */}
        <AIPanel />
      </div>
      
      {/* Modals */}
      <ConnectModal />
      <CreateFolderModal />
      <CreateFileModal />
    </div>
  );
}
