import { useState, useCallback, useEffect } from 'react';
import { FileItem } from '../types';
import { useFileStore } from '../store/useFileStore';
import {
  FolderOpen,
  Trash2,
  Edit2,
  Copy,
  Scissors,
  Clipboard,
  ExternalLink,
  FolderSearch,
} from 'lucide-react';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  file: FileItem | null;
}

interface ClipboardState {
  files: FileItem[];
  action: 'copy' | 'cut';
}

let clipboard: ClipboardState | null = null;

export function useContextMenu() {
  const [menuState, setMenuState] = useState<ContextMenuState>({
    visible: false,
    x: 0,
    y: 0,
    file: null,
  });

  const showContextMenu = useCallback((e: React.MouseEvent, file: FileItem) => {
    e.preventDefault();
    setMenuState({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      file,
    });
  }, []);

  const hideContextMenu = useCallback(() => {
    setMenuState(prev => ({ ...prev, visible: false }));
  }, []);

  useEffect(() => {
    const handleClickOutside = () => hideContextMenu();
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [hideContextMenu]);

  const ContextMenuComponent = () => {
    if (!menuState.visible || !menuState.file) return null;

    return (
      <ContextMenuContent
        x={menuState.x}
        y={menuState.y}
        file={menuState.file}
        onClose={hideContextMenu}
      />
    );
  };

  return { showContextMenu, hideContextMenu, ContextMenuComponent };
}

interface ContextMenuContentProps {
  x: number;
  y: number;
  file: FileItem;
  onClose: () => void;
}

function ContextMenuContent({ x, y, file, onClose }: ContextMenuContentProps) {
  const { 
    selectedFiles, 
    setRenamingItem, 
    recordBehavior, 
    currentPath, 
    setFiles,
    navigateTo 
  } = useFileStore();

  // Adjust position to stay within viewport
  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - 300);

  const handleOpen = async () => {
    if (file.isDirectory) {
      navigateTo(file.path);
    } else {
      await window.electronAPI.openFile(file.path);
    }
    onClose();
  };

  const handleShowInFinder = async () => {
    await window.electronAPI.showInFolder(file.path);
    onClose();
  };

  const handleRename = () => {
    setRenamingItem(file);
    onClose();
  };

  const handleDelete = async () => {
    const filesToDelete = selectedFiles.length > 0 ? selectedFiles : [file];
    
    for (const f of filesToDelete) {
      const result = await window.electronAPI.moveToTrash(f.path);
      if (result.success) {
        recordBehavior('delete-file', { path: f.path, fileName: f.name });
      }
    }
    
    // Refresh
    const dirResult = await window.electronAPI.readDirectory(currentPath);
    if (dirResult.success && dirResult.data) {
      setFiles(dirResult.data);
    }
    
    onClose();
  };

  const handleCopy = () => {
    clipboard = {
      files: selectedFiles.length > 0 ? [...selectedFiles] : [file],
      action: 'copy',
    };
    onClose();
  };

  const handleCut = () => {
    clipboard = {
      files: selectedFiles.length > 0 ? [...selectedFiles] : [file],
      action: 'cut',
    };
    onClose();
  };

  const handlePaste = async () => {
    if (!clipboard) return;

    const targetDir = file.isDirectory ? file.path : currentPath;

    for (const f of clipboard.files) {
      const destPath = await window.electronAPI.joinPath(targetDir, f.name);
      
      if (clipboard.action === 'copy') {
        await window.electronAPI.copyItem(f.path, destPath);
      } else {
        const result = await window.electronAPI.moveItem(f.path, destPath);
        if (result.success) {
          recordBehavior('move-file', { oldPath: f.path, newPath: destPath, fileName: f.name });
        }
      }
    }

    if (clipboard.action === 'cut') {
      clipboard = null;
    }

    // Refresh
    const dirResult = await window.electronAPI.readDirectory(currentPath);
    if (dirResult.success && dirResult.data) {
      setFiles(dirResult.data);
    }

    onClose();
  };

  return (
    <div
      className="context-menu fixed z-50 py-1 min-w-[180px]"
      style={{ left: adjustedX, top: adjustedY }}
      onClick={(e) => e.stopPropagation()}
    >
      <MenuItem
        icon={<FolderOpen size={14} />}
        label={file.isDirectory ? '打开' : '打开'}
        onClick={handleOpen}
      />
      
      <MenuItem
        icon={<FolderSearch size={14} />}
        label="在访达中显示"
        onClick={handleShowInFinder}
      />
      
      <div className="border-t border-black/10 my-1" />
      
      <MenuItem
        icon={<Copy size={14} />}
        label="复制"
        shortcut="⌘C"
        onClick={handleCopy}
      />
      
      <MenuItem
        icon={<Scissors size={14} />}
        label="剪切"
        shortcut="⌘X"
        onClick={handleCut}
      />
      
      {clipboard && (
        <MenuItem
          icon={<Clipboard size={14} />}
          label="粘贴"
          shortcut="⌘V"
          onClick={handlePaste}
        />
      )}
      
      <div className="border-t border-black/10 my-1" />
      
      <MenuItem
        icon={<Edit2 size={14} />}
        label="重命名"
        shortcut="⏎"
        onClick={handleRename}
      />
      
      <MenuItem
        icon={<Trash2 size={14} />}
        label="移到废纸篓"
        shortcut="⌘⌫"
        onClick={handleDelete}
        danger
      />
    </div>
  );
}

interface MenuItemProps {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick: () => void;
  danger?: boolean;
}

function MenuItem({ icon, label, shortcut, onClick, danger }: MenuItemProps) {
  return (
    <button
      className={`flex items-center justify-between w-full px-3 py-1.5 text-sm hover:bg-primary/10 transition-colors ${
        danger ? 'text-red-500 hover:bg-red-50' : 'text-gray-700'
      }`}
      onClick={onClick}
    >
      <div className="flex items-center gap-2">
        <span className={danger ? 'text-red-500' : 'text-gray-500'}>{icon}</span>
        {label}
      </div>
      {shortcut && (
        <span className="text-xs text-gray-400 ml-4">{shortcut}</span>
      )}
    </button>
  );
}

