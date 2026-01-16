import { useEffect, useState } from 'react';
import { useFileStore } from '../store/useFileStore';
import { 
  Home, 
  Monitor, 
  Download, 
  FileText, 
  Image, 
  Music, 
  Film, 
  HardDrive,
  ChevronDown,
  ChevronRight,
  Server,
  Plus,
  X
} from 'lucide-react';

interface QuickAccessItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

export function Sidebar() {
  const {
    navigateTo,
    currentPath,
    setShowConnectModal,
    networkConnections,
    removeNetworkConnection,
    recordBehavior
  } = useFileStore();
  const [homeDir, setHomeDir] = useState('');
  const [drives, setDrives] = useState<{ name: string; path: string }[]>([]);
  const [expandedSections, setExpandedSections] = useState({
    favorites: true,
    locations: true,
    network: true,
  });
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const home = await window.electronAPI.getHomeDir();
      setHomeDir(home);
      
      const driveList = await window.electronAPI.getDrives();
      setDrives(driveList);
    };
    init();
  }, []);

  const favorites: QuickAccessItem[] = [
    { name: '个人', path: homeDir, icon: <Home size={16} /> },
    { name: '桌面', path: `${homeDir}/Desktop`, icon: <Monitor size={16} /> },
    { name: '下载', path: `${homeDir}/Downloads`, icon: <Download size={16} /> },
    { name: '文稿', path: `${homeDir}/Documents`, icon: <FileText size={16} /> },
    { name: '图片', path: `${homeDir}/Pictures`, icon: <Image size={16} /> },
    { name: '音乐', path: `${homeDir}/Music`, icon: <Music size={16} /> },
    { name: '影片', path: `${homeDir}/Movies`, icon: <Film size={16} /> },
  ];

  const toggleSection = (section: 'favorites' | 'locations' | 'network') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const isActive = (path: string) => currentPath === path;

  const handleRemoveConnection = async (e: React.MouseEvent, connectionId: string) => {
    e.stopPropagation();
    await removeNetworkConnection(connectionId);
  };

  // Drag and drop handlers
  const handleDragOver = (e: React.DragEvent, targetPath: string) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    setDragOverPath(targetPath);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOverPath(null);
  };

  const handleDrop = async (e: React.DragEvent, targetPath: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverPath(null);

    try {
      // Try text/plain for cross-window support
      const data = e.dataTransfer.getData('text/plain');
      if (!data) return;

      const draggedFiles = JSON.parse(data);
      if (!Array.isArray(draggedFiles)) return;

      // Move files to the target path
      for (const file of draggedFiles) {
        const destPath = await window.electronAPI.joinPath(targetPath, file.name);

        // Don't drop on itself
        if (file.path === destPath) {
          recordBehavior('mv', [`"${file.path}"`, `"${destPath}"`], 'success');
          continue;
        }

        const result = await window.electronAPI.moveItem(file.path, destPath);
        if (result.success) {
          recordBehavior('mv', [`"${file.path}"`, `"${destPath}"`], 'success');
        }
      }

      // Notify other windows
      await window.electronAPI.notifyFileChange(targetPath);
      await window.electronAPI.notifyFileChange(currentPath);
    } catch (error) {
      console.error('Drop handling error:', error);
    }
  };

  return (
    <div className="sidebar w-[200px] flex-shrink-0 border-r border-slate-200 overflow-y-auto">
      {/* Favorites section */}
      <div className="py-3">
        <button
          onClick={() => toggleSection('favorites')}
          className="sidebar-section-title flex items-center gap-1 px-3 py-1.5 w-full text-left hover:bg-finder-hover transition-colors"
        >
          {expandedSections.favorites ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          收藏
        </button>
        
        {expandedSections.favorites && (
          <div className="mt-1 space-y-1 px-2">
            {favorites.map((item) => (
              <button
                key={item.path}
                onClick={() => navigateTo(item.path)}
                onDragOver={(e) => handleDragOver(e, item.path)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, item.path)}
                className={`sidebar-item flex items-center gap-3 px-3 py-2.5 w-full text-left rounded-xl transition-all duration-200 ${
                  isActive(item.path)
                    ? 'bg-white text-blue-600 shadow-sm border border-slate-100'
                    : dragOverPath === item.path
                    ? 'bg-blue-100 text-slate-700'
                    : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-800'
                }`}
              >
                <span className={`w-4 h-4 flex items-center justify-center ${isActive(item.path) ? 'text-blue-500' : 'text-slate-400'}`}>
                  {item.icon}
                </span>
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Locations section */}
      <div className="py-3 border-t border-slate-200">
        <button
          onClick={() => toggleSection('locations')}
          className="sidebar-section-title flex items-center gap-1 px-3 py-1.5 w-full text-left hover:bg-finder-hover transition-colors"
        >
          {expandedSections.locations ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          位置
        </button>

        {expandedSections.locations && (
          <div className="mt-1 space-y-1 px-2">
            {drives.map((drive) => (
              <button
                key={drive.path}
                onClick={() => navigateTo(drive.path)}
                onDragOver={(e) => handleDragOver(e, drive.path)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, drive.path)}
                className={`sidebar-item flex items-center gap-3 px-3 py-2.5 w-full text-left rounded-xl transition-all duration-200 ${
                  isActive(drive.path)
                    ? 'bg-white text-blue-600 shadow-sm border border-slate-100'
                    : dragOverPath === drive.path
                    ? 'bg-blue-100 text-slate-700'
                    : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-800'
                }`}
              >
                <span className={`w-4 h-4 flex items-center justify-center ${isActive(drive.path) ? 'text-blue-500' : 'text-slate-400'}`}>
                  <HardDrive size={16} />
                </span>
                {drive.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Network section */}
      <div className="py-3 border-t border-slate-200">
        <button
          onClick={() => toggleSection('network')}
          className="sidebar-section-title flex items-center gap-1 px-3 py-1.5 w-full text-left hover:bg-finder-hover transition-colors"
        >
          {expandedSections.network ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          网络
        </button>

        {expandedSections.network && (
          <div className="mt-1 space-y-1 px-2">
            {/* Connect to server button */}
            <button
              onClick={() => setShowConnectModal(true)}
              className="sidebar-item flex items-center gap-3 px-3 py-2 w-full text-left text-slate-400 hover:text-slate-600 hover:bg-finder-hover transition-all duration-200 rounded-lg"
            >
              <span className="text-lg">+</span>
              连接服务器...
            </button>

            {/* Saved network connections */}
            {networkConnections.map((connection) => (
              <div
                key={connection.id}
                className="sidebar-item group flex items-center justify-between px-3 py-2.5 w-full text-left text-slate-500 hover:bg-slate-200/50 hover:text-slate-800 transition-all duration-200 cursor-pointer rounded-xl"
                onClick={() => {
                  // TODO: Implement actual connection
                  console.log('Connect to:', connection);
                }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <span className="text-slate-400 flex-shrink-0 w-4 h-4">
                    <Server size={16} />
                  </span>
                  <span className="truncate font-medium">{connection.name}</span>
                </div>
                <button
                  onClick={(e) => handleRemoveConnection(e, connection.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-slate-400/20 rounded transition-all"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
