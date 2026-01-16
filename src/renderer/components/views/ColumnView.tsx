import { useState, useEffect } from 'react';
import { FileItem } from '../../types';
import { FileIcon } from '../FileIcon';
import { FilePreviewPanel } from '../FilePreviewPanel';
import { useFileStore } from '../../store/useFileStore';
import { useContextMenu } from '../ContextMenu';
import { ChevronRight } from 'lucide-react';

interface ColumnViewProps {
  files: FileItem[];
}

interface Column {
  path: string;
  files: FileItem[];
  selectedFile: FileItem | null;
}

export function ColumnView({ files }: ColumnViewProps) {
  const {
    currentPath,
    selectedFiles,
    setSelectedFiles,
    setPreviewFile,
    navigateTo,
    showHiddenFiles,
    recordBehavior,
    previewFile,
    refreshCurrentDirectory,
  } = useFileStore();
  const { showContextMenu, ContextMenuComponent } = useContextMenu();
  const [columns, setColumns] = useState<Column[]>([]);

  // Initialize columns based on current path
  useEffect(() => {
    setColumns([{
      path: currentPath,
      files: files,
      selectedFile: null,
    }]);
    setPreviewFile(null);
  }, [currentPath]);

  const handleFileClick = async (file: FileItem, columnIndex: number) => {
    // Update selected files in store
    setSelectedFiles([file]);

    // Record behavior
    if (file.isDirectory) {
      recordBehavior('cd', [`"${file.path}"`], 'success');
    } else {
      // When selecting a file in a parent column, also record cd to that directory
      if (columnIndex < columns.length - 1) {
        recordBehavior('cd', [`"${columns[columnIndex].path}"`], 'success');
      }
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

    // Update columns - remove any columns after the clicked one
    const newColumns = columns.slice(0, columnIndex + 1);
    newColumns[columnIndex] = {
      ...newColumns[columnIndex],
      selectedFile: file,
    };

    if (file.isDirectory) {
      // Load the directory contents
      const result = await window.electronAPI.readDirectory(file.path);
      if (result.success && result.data) {
        let filtered = result.data;
        if (!showHiddenFiles) {
          filtered = filtered.filter((f: FileItem) => !f.name.startsWith('.'));
        }
        // Sort files
        filtered.sort((a: FileItem, b: FileItem) => {
          if (a.isDirectory !== b.isDirectory) {
            return a.isDirectory ? -1 : 1;
          }
          return a.name.localeCompare(b.name, 'zh-CN');
        });

        newColumns.push({
          path: file.path,
          files: filtered,
          selectedFile: null,
        });
      }
      setPreviewFile(null);
    } else {
      setPreviewFile(file);
    }

    setColumns(newColumns);
  };

  const handleDoubleClick = async (file: FileItem) => {
    if (file.isDirectory) {
      navigateTo(file.path);
    } else {
      await window.electronAPI.openFile(file.path);
      recordBehavior('open', [file.path], 'success');
    }
  };

  const handleRightClick = (e: React.MouseEvent, file: FileItem) => {
    e.preventDefault();
    if (!selectedFiles.some(f => f.path === file.path)) {
      setSelectedFiles([file]);
    }
    showContextMenu(e, file);
  };

  const isSelected = (file: FileItem, column: Column) => {
    return column.selectedFile?.path === file.path;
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

  const handleDrop = async (e: React.DragEvent, targetFile?: FileItem, targetPath?: string) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      // Try text/plain for cross-window support
      const data = e.dataTransfer.getData('text/plain');
      if (!data) return;

      const draggedFiles: FileItem[] = JSON.parse(data);

      // Determine destination path
      // Priority: targetPath (from column) > targetFile.path (from file item) > currentPath
      let destinationPath = currentPath;
      if (targetPath) {
        destinationPath = targetPath;
      } else if (targetFile && targetFile.isDirectory) {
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

      // Refresh current directory and notify other windows
      await refreshCurrentDirectory();
      await window.electronAPI.notifyFileChange(destinationPath);
      // Also notify the source directory if different
      if (draggedFiles.length > 0) {
        const sourceDir = await window.electronAPI.getParentDir(draggedFiles[0].path);
        if (sourceDir !== destinationPath) {
          await window.electronAPI.notifyFileChange(sourceDir);
        }
      }
    } catch (error) {
      console.error('Drop handling error:', error);
    }
  };

  const handleBlankAreaContextMenu = (e: React.MouseEvent, columnPath: string) => {
    // Only show blank area menu if clicking on the column container itself, not on a file item
    if ((e.target as HTMLElement).closest('.file-item')) {
      return;
    }
    e.preventDefault();
    showContextMenu(e, null);
  };

  return (
    <>
      <div className="flex h-full">
        {/* File columns */}
        <div className="column-view flex flex-1">
          {columns.map((column, columnIndex) => (
            <div key={column.path} className="column flex flex-col">
              <div
                className="flex-1 overflow-y-auto"
                onDragOver={handleDragOver}
                onDrop={(e) => {
                  e.stopPropagation();
                  handleDrop(e, undefined, column.path);
                }}
                onContextMenu={(e) => handleBlankAreaContextMenu(e, column.path)}
              >
                {column.files.map((file) => (
                  <div
                    key={file.path}
                    draggable
                    className={`file-item flex items-center justify-between px-3 py-1.5 cursor-pointer ${
                      isSelected(file, column) ? 'selected' : ''
                    }`}
                    onClick={() => handleFileClick(file, columnIndex)}
                    onDoubleClick={() => handleDoubleClick(file)}
                    onContextMenu={(e) => handleRightClick(e, file)}
                    onDragStart={(e) => handleDragStart(e, file)}
                    onDragOver={handleDragOver}
                    onDrop={(e) => {
                      e.stopPropagation();
                      handleDrop(e, file);
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <FileIcon file={file} size={18} />
                      <span className="text-sm truncate">{file.name}</span>
                    </div>
                    {file.isDirectory && (
                      <ChevronRight size={14} className="text-gray-400 flex-shrink-0" />
                    )}
                  </div>
                ))}
                {column.files.length === 0 && (
                  <div className="p-4 text-center text-sm text-gray-400">
                    空文件夹
                  </div>
                )}
              </div>
            </div>
          ))}
          {/* Empty column for visual consistency */}
          <div className="column border-r-0 flex-1 min-w-[100px]" />
        </div>

        {/* File preview panel */}
        <FilePreviewPanel file={previewFile} />
      </div>
      <ContextMenuComponent />
    </>
  );
}
