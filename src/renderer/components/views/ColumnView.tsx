import { useState, useEffect } from 'react';
import { FileItem } from '../../types';
import { FileIcon } from '../FileIcon';
import { useFileStore } from '../../store/useFileStore';
import { useContextMenu } from '../ContextMenu';
import { ChevronRight, FileText, Calendar, HardDrive } from 'lucide-react';
import { formatFileSize, formatFullDateTime } from '../../utils/format';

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
    navigateTo,
    showHiddenFiles,
    recordBehavior,
  } = useFileStore();
  const { showContextMenu, ContextMenuComponent } = useContextMenu();
  const [columns, setColumns] = useState<Column[]>([]);
  const [previewFile, setPreviewFile] = useState<FileItem | null>(null);

  // Initialize columns based on current path
  useEffect(() => {
    setColumns([{
      path: currentPath,
      files: files,
      selectedFile: null,
    }]);
    setPreviewFile(null);
  }, [currentPath, files]);

  const handleFileClick = async (file: FileItem, columnIndex: number) => {
    // Update selected files in store
    setSelectedFiles([file]);

    // Record behavior
    if (file.isDirectory) {
      recordBehavior('cd', [file.path], 'success');
    } else {
      // When selecting a file in a parent column, also record cd to that directory
      if (columnIndex < columns.length - 1) {
        recordBehavior('cd', [columns[columnIndex].path], 'success');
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
      recordBehavior('file', [file.path], metaStr);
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
      // Show file preview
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

  // Get the last selected file from any column for preview
  const getPreviewFile = (): FileItem | null => {
    if (previewFile) return previewFile;
    
    // Find the last selected file from columns
    for (let i = columns.length - 1; i >= 0; i--) {
      if (columns[i].selectedFile && !columns[i].selectedFile!.isDirectory) {
        return columns[i].selectedFile;
      }
    }
    return null;
  };

  const displayPreviewFile = getPreviewFile();

  return (
    <>
      <div className="flex h-full">
        {/* File columns */}
        <div className="column-view flex flex-1">
          {columns.map((column, columnIndex) => (
            <div key={column.path} className="column flex flex-col">
              <div className="flex-1 overflow-y-auto">
                {column.files.map((file) => (
                  <div
                    key={file.path}
                    className={`file-item flex items-center justify-between px-3 py-1.5 cursor-pointer ${
                      isSelected(file, column) ? 'selected' : ''
                    }`}
                    onClick={() => handleFileClick(file, columnIndex)}
                    onDoubleClick={() => handleDoubleClick(file)}
                    onContextMenu={(e) => handleRightClick(e, file)}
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
        <div className="preview-panel w-72 flex-shrink-0 flex flex-col">
          {displayPreviewFile ? (
            <div className="flex-1 p-5 overflow-y-auto">
              <div className="flex flex-col items-center mb-6">
                <div className="w-20 h-20 flex items-center justify-center mb-3">
                  <FileIcon file={displayPreviewFile} size={56} />
                </div>
                <h3 className="text-base font-medium text-center break-all leading-tight">
                  {displayPreviewFile.name}
                </h3>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <FileText size={16} className="text-gray-500 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-gray-500">类型</div>
                    <div className="text-sm text-gray-700 truncate">
                      {displayPreviewFile.isDirectory ? '文件夹' :
                       displayPreviewFile.name.split('.').pop()?.toUpperCase() || '文件'}
                    </div>
                  </div>
                </div>

                {!displayPreviewFile.isDirectory && (
                  <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                    <HardDrive size={16} className="text-gray-500 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-gray-500">大小</div>
                      <div className="text-sm text-gray-700">
                        {formatFileSize(displayPreviewFile.size)}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar size={16} className="text-gray-500 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-gray-500">修改时间</div>
                    <div className="text-sm text-gray-700">
                      {formatFullDateTime(displayPreviewFile.modified)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  <Calendar size={16} className="text-gray-500 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-gray-500">创建时间</div>
                    <div className="text-sm text-gray-700">
                      {formatFullDateTime(displayPreviewFile.created)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-400">
              <div className="text-center px-4">
                <FileText size={40} className="mx-auto mb-2 opacity-50" />
                <p className="text-sm">选择文件查看详情</p>
              </div>
            </div>
          )}
        </div>
      </div>
      <ContextMenuComponent />
    </>
  );
}
