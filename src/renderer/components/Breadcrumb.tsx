import { useEffect, useState } from 'react';
import { useFileStore } from '../store/useFileStore';
import { ChevronRight, Home } from 'lucide-react';

interface PathSegment {
  name: string;
  path: string;
}

export function Breadcrumb() {
  const { currentPath, navigateTo, recordBehavior, refreshCurrentDirectory } = useFileStore();
  const [segments, setSegments] = useState<PathSegment[]>([]);
  const [homeDir, setHomeDir] = useState('');
  const [dragOverPath, setDragOverPath] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      const home = await window.electronAPI.getHomeDir();
      setHomeDir(home);
    };
    init();
  }, []);

  useEffect(() => {
    const parseSegments = async () => {
      if (!currentPath) return;

      const separator = await window.electronAPI.getPathSeparator();
      const parts = currentPath.split(separator).filter(Boolean);
      
      let accumPath = separator === '/' ? '' : '';
      const newSegments: PathSegment[] = [];

      for (const part of parts) {
        accumPath = accumPath + separator + part;
        newSegments.push({
          name: part,
          path: accumPath,
        });
      }

      setSegments(newSegments);
    };

    parseSegments();
  }, [currentPath]);

  const getDisplayName = (segment: PathSegment): string => {
    if (segment.path === homeDir) return '个人';
    if (segment.path === `${homeDir}/Desktop`) return '桌面';
    if (segment.path === `${homeDir}/Downloads`) return '下载';
    if (segment.path === `${homeDir}/Documents`) return '文稿';
    if (segment.path === `${homeDir}/Pictures`) return '图片';
    if (segment.path === `${homeDir}/Music`) return '音乐';
    if (segment.path === `${homeDir}/Movies`) return '影片';
    return segment.name;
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

      // Refresh and notify other windows
      await refreshCurrentDirectory();
      await window.electronAPI.notifyFileChange(targetPath);
      await window.electronAPI.notifyFileChange(currentPath);
    } catch (error) {
      console.error('Drop handling error:', error);
    }
  };

  // Show only last 4 segments for brevity
  const visibleSegments = segments.slice(-4);
  const hasMoreSegments = segments.length > 4;

  return (
    <div className="breadcrumb-text flex items-center gap-2">
      {hasMoreSegments && (
        <>
          <span className="text-slate-400">...</span>
          <span className="text-slate-300">/</span>
        </>
      )}

      {visibleSegments.map((segment, index) => (
        <div key={segment.path} className="flex items-center gap-2">
          {index > 0 && <span className="text-slate-300">/</span>}
          <button
            onClick={() => navigateTo(segment.path)}
            onDragOver={(e) => handleDragOver(e, segment.path)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, segment.path)}
            className={`transition-colors ${
              dragOverPath === segment.path
                ? 'bg-blue-100 text-slate-700'
                : index === visibleSegments.length - 1
                ? 'text-slate-700 font-semibold'
                : 'text-slate-400'
            }`}
          >
            {getDisplayName(segment)}
          </button>
        </div>
      ))}
    </div>
  );
}

