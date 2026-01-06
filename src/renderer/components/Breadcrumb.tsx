import { useEffect, useState } from 'react';
import { useFileStore } from '../store/useFileStore';
import { ChevronRight, Home } from 'lucide-react';

interface PathSegment {
  name: string;
  path: string;
}

export function Breadcrumb() {
  const { currentPath, navigateTo } = useFileStore();
  const [segments, setSegments] = useState<PathSegment[]>([]);
  const [homeDir, setHomeDir] = useState('');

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

  // Show only last 4 segments for brevity
  const visibleSegments = segments.slice(-4);
  const hasMoreSegments = segments.length > 4;

  return (
    <div className="breadcrumb flex items-center gap-0.5 ml-2">
      {/* Home button */}
      <button
        onClick={() => navigateTo(homeDir)}
        className="breadcrumb-item flex items-center gap-1 text-gray-500 hover:text-gray-700"
      >
        <Home size={14} />
      </button>

      {hasMoreSegments && (
        <>
          <ChevronRight size={12} className="text-gray-400" />
          <span className="text-gray-400">...</span>
        </>
      )}

      {visibleSegments.map((segment, index) => (
        <div key={segment.path} className="flex items-center">
          <ChevronRight size={12} className="text-gray-400" />
          <button
            onClick={() => navigateTo(segment.path)}
            className={`breadcrumb-item ${
              index === visibleSegments.length - 1
                ? 'text-gray-900 font-medium'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {getDisplayName(segment)}
          </button>
        </div>
      ))}
    </div>
  );
}

