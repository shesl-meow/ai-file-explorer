import { FileItem } from '../../types';
import { FileIcon } from '../FileIcon';
import { FilePreviewPanel } from '../FilePreviewPanel';
import { useFileStore } from '../../store/useFileStore';
import { useContextMenu } from '../ContextMenu';
import { formatFileSize, formatDate } from '../../utils/format';
import { useEffect } from 'react';

interface ListViewProps {
  files: FileItem[];
}

export function ListView({ files }: ListViewProps) {
  const {
    selectedFiles,
    toggleFileSelection,
    setSelectedFiles,
    setPreviewFile,
    navigateTo,
    renamingItem,
    setRenamingItem,
    sortConfig,
    setSortConfig,
    currentPath,
    recordBehavior,
    refreshCurrentDirectory,
    previewFile,
  } = useFileStore();
  const { showContextMenu, ContextMenuComponent } = useContextMenu();

  const handleDoubleClick = async (file: FileItem) => {
    if (file.isDirectory) {
      navigateTo(file.path);
    } else {
      await window.electronAPI.openFile(file.path);
      recordBehavior('open', [file.path], 'success');
    }
  };

  const handleClick = async (e: React.MouseEvent, file: FileItem) => {
    const isMultiSelect = e.metaKey || e.ctrlKey;
    const isCurrentlySelected = isSelected(file);
    
    // If file is already selected and not multi-select mode, deselect it
    if (isCurrentlySelected && !isMultiSelect && selectedFiles.length === 1) {
      setSelectedFiles([]);
      setPreviewFile(null);
      return;
    }
    
    toggleFileSelection(file, isMultiSelect);

    // Set preview file (only for non-directories)
    if (!file.isDirectory) {
      setPreviewFile(file);
    } else {
      // For directories, clear preview but keep selection
      setPreviewFile(null);
    }

    // Record behavior
    if (file.isDirectory) {
      // ls command - need to get directory contents
      const dirResult = await window.electronAPI.readDirectory(file.path);
      const contentsStr = (dirResult.success && dirResult.data)
        ? dirResult.data.map(f => [
            f.name,
            f.isDirectory ? 'directory' : 'file',
            f.size.toString(),
            f.modified || '',
            f.created || ''
          ].join('\t')).join('\n')
        : (dirResult.error || 'failed');
      recordBehavior('ls', [`"${file.path}"`], contentsStr);
    } else {
      // file command - include file meta info as string
      const metaStr = [
        file.name,
        file.isDirectory ? 'directory' : 'file',
        file.size.toString(),
        file.modified || '',
        file.created || '',
        file.isSymlink ? 'symlink' : 'regular'
      ].join('\t');
      recordBehavior('file', [`"${file.path}"`], metaStr);
    }
  };

  const handleRightClick = (e: React.MouseEvent, file: FileItem) => {
    e.preventDefault();
    if (!selectedFiles.some(f => f.path === file.path)) {
      toggleFileSelection(file, false);
    }
    showContextMenu(e, file);
  };

  const handleSort = (field: 'name' | 'size' | 'modified') => {
    if (sortConfig.field === field) {
      setSortConfig({
        field,
        direction: sortConfig.direction === 'asc' ? 'desc' : 'asc',
      });
    } else {
      setSortConfig({ field, direction: 'asc' });
    }
  };

  const isSelected = (file: FileItem) => selectedFiles.some(f => f.path === file.path);

  const SortIndicator = ({ field }: { field: string }) => {
    if (sortConfig.field !== field) return null;
    return <span className="ml-1">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>;
  };

  // Drag and drop handlers
  const handleDragStart = async (e: React.DragEvent, file: FileItem) => {
    const filesToDrag = selectedFiles.length > 0 && selectedFiles.some(f => f.path === file.path)
      ? selectedFiles
      : [file];

    // Use text/plain for cross-window compatibility
    e.dataTransfer.setData('text/plain', JSON.stringify(filesToDrag));

    // Start native drag operation for Finder integration
    const filePaths = filesToDrag.map(f => f.path);
    await window.electronAPI.startDrag(filePaths);

    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, targetFile?: FileItem) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      // Try text/plain for cross-window support
      const data = e.dataTransfer.getData('text/plain');
      if (!data) return;

      const draggedFiles: FileItem[] = JSON.parse(data);

      // Determine destination path
      let destinationPath = currentPath;
      if (targetFile && targetFile.isDirectory) {
        destinationPath = targetFile.path;
      }

      // Don't drop on itself
      if (draggedFiles.some(f => f.path === destinationPath)) {
        return;
      }

      // Move files
      for (const file of draggedFiles) {
        const destPath = await window.electronAPI.joinPath(destinationPath, file.name);

        // If dragged back to original location, still record the mv behavior
        if (file.path === destPath) {
          recordBehavior('mv', [`"${file.path}"`, `"${destPath}"`], 'success');
        } else {
          const result = await window.electronAPI.moveItem(file.path, destPath);
          if (result.success) {
            recordBehavior('mv', [`"${file.path}"`, `"${destPath}"`], 'success');
          }
        }
      }

      // Refresh and notify other windows
      await refreshCurrentDirectory();
      await window.electronAPI.notifyFileChange(currentPath);
      if (targetFile?.isDirectory) {
        await window.electronAPI.notifyFileChange(targetFile.path);
      }
    } catch (error) {
      console.error('Drop handling error:', error);
    }
  };

  const handleBlankAreaContextMenu = (e: React.MouseEvent) => {
    // Only show blank area menu if clicking on the container itself, not on a file row
    if ((e.target as HTMLElement).closest('[data-file-row]')) {
      return;
    }
    showContextMenu(e, null);
  };

  // Handle keyboard events for rename
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle Enter key if not already renaming and a file is selected
      if (e.key === 'Enter' && !renamingItem && selectedFiles.length === 1) {
        e.preventDefault();
        setRenamingItem(selectedFiles[0]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedFiles, renamingItem, setRenamingItem]);

  return (
    <>
      <div className="flex h-full bg-white">
        <div
          className="flex-1 overflow-y-auto"
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e)}
          onContextMenu={handleBlankAreaContextMenu}
        >
          {/* Header */}
          <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-slate-100 sticky top-0 bg-white/95 backdrop-blur z-10">
            <button
              className="file-list-header col-span-6 text-left pl-9 hover:text-slate-600"
              onClick={() => handleSort('name')}
            >
              名称
              <SortIndicator field="name" />
            </button>
            <button
              className="file-list-header col-span-3 text-left hover:text-slate-600"
              onClick={() => handleSort('modified')}
            >
              修改日期
              <SortIndicator field="modified" />
            </button>
            <button
              className="file-list-header col-span-3 text-right hover:text-slate-600"
              onClick={() => handleSort('size')}
            >
              大小
              <SortIndicator field="size" />
            </button>
          </div>

          {/* File list */}
          <div className="pb-10">
            {files.map((file) => (
              <div
                key={file.path}
                data-file-row
                draggable
                className={`group grid grid-cols-12 gap-4 px-4 py-3 items-center cursor-pointer border-b border-slate-100 last:border-0 transition-colors ${
                  isSelected(file) ? 'bg-blue-50/50' : 'hover:bg-blue-50/50'
                }`}
                onClick={(e) => handleClick(e, file)}
                onDoubleClick={() => handleDoubleClick(file)}
                onContextMenu={(e) => handleRightClick(e, file)}
                onDragStart={(e) => handleDragStart(e, file)}
                onDragOver={handleDragOver}
                onDrop={(e) => handleDrop(e, file)}
              >
                <div className="col-span-6 flex items-center gap-3">
                  <FileIcon file={file} size={24} />
                  {renamingItem?.path === file.path ? (
                    <RenameInput file={file} onComplete={() => setRenamingItem(null)} />
                  ) : (
                    <span className="file-list-name truncate">{file.name}</span>
                  )}
                </div>
                <span className="file-list-meta col-span-3">
                  {formatDate(file.modified)}
                </span>
                <span className="file-list-meta col-span-3 text-right">
                  {file.isDirectory ? '--' : formatFileSize(file.size)}
                </span>
              </div>
            ))}
          </div>
        </div>
        {/* File preview panel */}
        <FilePreviewPanel file={previewFile} />
      </div>
      <ContextMenuComponent />
    </>
  );
}

interface RenameInputProps {
  file: FileItem;
  onComplete: () => void;
}

function RenameInput({ file, onComplete }: RenameInputProps) {
  const { recordBehavior, currentPath, setFiles } = useFileStore();

  const handleRename = async (newName: string) => {
    if (newName && newName !== file.name) {
      const newPath = await window.electronAPI.joinPath(
        await window.electronAPI.getParentDir(file.path),
        newName
      );
      const result = await window.electronAPI.renameItem(file.path, newPath);
      if (result.success) {
        recordBehavior('mv', [`"${file.path}"`, `"${newPath}"`], 'success');
        const dirResult = await window.electronAPI.readDirectory(currentPath);
        if (dirResult.success && dirResult.data) {
          setFiles(dirResult.data);
        }
        await window.electronAPI.notifyFileChange(currentPath);
      }
    }
    onComplete();
  };

  return (
    <input
      type="text"
      defaultValue={file.name}
      className="rename-input text-sm flex-1"
      autoFocus
      onBlur={(e) => handleRename(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          handleRename((e.target as HTMLInputElement).value);
        } else if (e.key === 'Escape') {
          onComplete();
        }
      }}
      onClick={(e) => e.stopPropagation()}
    />
  );
}
