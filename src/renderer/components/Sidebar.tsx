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
    <div className="sidebar w-[200px] flex-shrink-0 border-r border-finder-border overflow-y-auto">
      {/* Favorites section */}
      <div className="py-2">
        <button
          onClick={() => toggleSection('favorites')}
          className="flex items-center gap-1 px-3 py-1 w-full text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hover:bg-finder-hover transition-colors"
        >
          {expandedSections.favorites ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          收藏
        </button>
        
        {expandedSections.favorites && (
          <div className="mt-1">
            {favorites.map((item) => (
              <button
                key={item.path}
                onClick={() => navigateTo(item.path)}
                onDragOver={(e) => handleDragOver(e, item.path)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, item.path)}
                className={`flex items-center gap-2 px-4 py-1.5 w-full text-left text-sm transition-colors ${
                  isActive(item.path)
                    ? 'bg-finder-selected text-primary'
                    : dragOverPath === item.path
                    ? 'bg-blue-100'
                    : 'text-gray-700 hover:bg-finder-hover'
                }`}
              >
                <span className={isActive(item.path) ? 'text-primary' : 'text-gray-500'}>
                  {item.icon}
                </span>
                {item.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Locations section */}
      <div className="py-2 border-t border-finder-border">
        <button
          onClick={() => toggleSection('locations')}
          className="flex items-center gap-1 px-3 py-1 w-full text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hover:bg-finder-hover transition-colors"
        >
          {expandedSections.locations ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          位置
        </button>
        
        {expandedSections.locations && (
          <div className="mt-1">
            {drives.map((drive) => (
              <button
                key={drive.path}
                onClick={() => navigateTo(drive.path)}
                onDragOver={(e) => handleDragOver(e, drive.path)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, drive.path)}
                className={`flex items-center gap-2 px-4 py-1.5 w-full text-left text-sm transition-colors ${
                  isActive(drive.path)
                    ? 'bg-finder-selected text-primary'
                    : dragOverPath === drive.path
                    ? 'bg-blue-100'
                    : 'text-gray-700 hover:bg-finder-hover'
                }`}
              >
                <span className={isActive(drive.path) ? 'text-primary' : 'text-gray-500'}>
                  <HardDrive size={16} />
                </span>
                {drive.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Network section */}
      <div className="py-2 border-t border-finder-border">
        <button
          onClick={() => toggleSection('network')}
          className="flex items-center gap-1 px-3 py-1 w-full text-left text-xs font-semibold text-gray-500 uppercase tracking-wider hover:bg-finder-hover transition-colors"
        >
          {expandedSections.network ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          网络
        </button>
        
        {expandedSections.network && (
          <div className="mt-1">
            {/* Connect to server button */}
            <button
              onClick={() => setShowConnectModal(true)}
              className="flex items-center gap-2 px-4 py-1.5 w-full text-left text-sm text-gray-700 hover:bg-finder-hover transition-colors"
            >
              <span className="text-gray-500">
                <Plus size={16} />
              </span>
              连接服务器...
            </button>
            
            {/* Saved network connections */}
            {networkConnections.map((connection) => (
              <div
                key={connection.id}
                className="group flex items-center justify-between px-4 py-1.5 w-full text-left text-sm text-gray-700 hover:bg-finder-hover transition-colors cursor-pointer"
                onClick={() => {
                  // TODO: Implement actual connection
                  console.log('Connect to:', connection);
                }}
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-gray-500 flex-shrink-0">
                    <Server size={16} />
                  </span>
                  <span className="truncate">{connection.name}</span>
                </div>
                <button
                  onClick={(e) => handleRemoveConnection(e, connection.id)}
                  className="opacity-0 group-hover:opacity-100 p-0.5 hover:bg-black/10 rounded transition-opacity"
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
