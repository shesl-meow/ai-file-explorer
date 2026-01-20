import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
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
} from 'lucide-react';

interface QuickAccessItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

export function Sidebar() {
  const { t } = useTranslation('sidebar');
  const {
    navigateTo,
    currentPath,
    recordBehavior
  } = useFileStore();
  const [homeDir, setHomeDir] = useState('');
  const [drives, setDrives] = useState<{ name: string; path: string }[]>([]);
  const [expandedSections, setExpandedSections] = useState({
    favorites: true,
    locations: true,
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

  const favorites: QuickAccessItem[] = homeDir ? [
    { name: t('home'), path: homeDir, icon: <Home size={16} /> },
    { name: t('desktop'), path: `${homeDir}/Desktop`, icon: <Monitor size={16} /> },
    { name: t('downloads'), path: `${homeDir}/Downloads`, icon: <Download size={16} /> },
    { name: t('documents'), path: `${homeDir}/Documents`, icon: <FileText size={16} /> },
    { name: t('pictures'), path: `${homeDir}/Pictures`, icon: <Image size={16} /> },
    { name: t('music'), path: `${homeDir}/Music`, icon: <Music size={16} /> },
    { name: t('movies'), path: `${homeDir}/Movies`, icon: <Film size={16} /> },
  ] : [];

  const toggleSection = (section: 'favorites' | 'locations') => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const isActive = (path: string) => currentPath === path;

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
          {t('favorites_header')}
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
          {t('locations_header')}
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

    </div>
  );
}
