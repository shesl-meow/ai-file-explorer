import { useEffect } from 'react';
import { useFileStore } from '../store/useFileStore';
import { IconView } from './views/IconView';
import { ListView } from './views/ListView';
import { ColumnView } from './views/ColumnView';
import { FolderOpen } from 'lucide-react';

export function FileView() {
  const {
    currentPath,
    viewMode,
    files,
    setFiles,
    loading,
    setLoading,
    error,
    setError,
    showHiddenFiles,
    sortConfig,
  } = useFileStore();

  // Load files when path changes
  useEffect(() => {
    const loadFiles = async () => {
      if (!currentPath) return;

      setLoading(true);
      setError(null);

      try {
        const result = await window.electronAPI.readDirectory(currentPath);
        if (result.success && result.data) {
          setFiles(result.data);
        } else {
          setError(result.error || '无法读取目录');
        }
      } catch (err) {
        setError('加载文件时发生错误');
      } finally {
        setLoading(false);
      }
    };

    loadFiles();
  }, [currentPath]);

  // Filter and sort files
  const getProcessedFiles = () => {
    let processed = [...files];

    // Filter hidden files
    if (!showHiddenFiles) {
      processed = processed.filter(f => !f.name.startsWith('.'));
    }

    // Sort files
    processed.sort((a, b) => {
      // Directories first
      if (a.isDirectory !== b.isDirectory) {
        return a.isDirectory ? -1 : 1;
      }

      let comparison = 0;
      switch (sortConfig.field) {
        case 'name':
          comparison = a.name.localeCompare(b.name, 'zh-CN');
          break;
        case 'size':
          comparison = a.size - b.size;
          break;
        case 'modified':
          comparison = new Date(a.modified).getTime() - new Date(b.modified).getTime();
          break;
        case 'created':
          comparison = new Date(a.created).getTime() - new Date(b.created).getTime();
          break;
      }

      return sortConfig.direction === 'asc' ? comparison : -comparison;
    });

    return processed;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="loading-spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="empty-state">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  const processedFiles = getProcessedFiles();

  if (processedFiles.length === 0) {
    return (
      <div className="empty-state">
        <FolderOpen size={48} className="text-gray-300 mb-2" />
        <p>此文件夹为空</p>
      </div>
    );
  }

  switch (viewMode) {
    case 'icons':
      return <IconView files={processedFiles} />;
    case 'list':
      return <ListView files={processedFiles} />;
    case 'columns':
      return <ColumnView files={processedFiles} />;
    default:
      return <ListView files={processedFiles} />;
  }
}

