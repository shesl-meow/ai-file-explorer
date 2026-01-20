import { useState, useCallback, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { FileItem } from '../types';
import { useFileStore } from '../store/useFileStore';
import {
  FolderOpen,
  Trash2,
  Edit2,
  Copy,
  Scissors,
  Clipboard,
  FolderSearch,
  FolderPlus,
  FilePlus,
  RefreshCw,
  Eye,
  EyeOff,
} from 'lucide-react';

interface ContextMenuState {
  visible: boolean;
  x: number;
  y: number;
  file: FileItem | null;
  isBlankArea?: boolean;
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

  const showContextMenu = useCallback((e: React.MouseEvent, file?: FileItem | null) => {
    e.preventDefault();
    setMenuState({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      file: file || null,
      isBlankArea: !file,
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
    if (!menuState.visible) return null;

    return (
      <ContextMenuContent
        x={menuState.x}
        y={menuState.y}
        file={menuState.file}
        isBlankArea={menuState.isBlankArea}
        onClose={hideContextMenu}
      />
    );
  };

  return { showContextMenu, hideContextMenu, ContextMenuComponent };
}

interface ContextMenuContentProps {
  x: number;
  y: number;
  file: FileItem | null;
  isBlankArea?: boolean;
  onClose: () => void;
}

function ContextMenuContent({ x, y, file, isBlankArea, onClose }: ContextMenuContentProps) {
  const { t } = useTranslation('contextMenu');
  const {
    selectedFiles,
    setRenamingItem,
    recordBehavior,
    currentPath,
    setFiles,
    navigateTo,
    setShowCreateFolderModal,
    setShowCreateFileModal,
    showHiddenFiles,
    toggleHiddenFiles,
  } = useFileStore();

  // Adjust position to stay within viewport
  const adjustedX = Math.min(x, window.innerWidth - 200);
  const adjustedY = Math.min(y, window.innerHeight - 300);

  const handleOpen = async () => {
    if (!file) return;
    if (file.isDirectory) {
      navigateTo(file.path);
    } else {
      await window.electronAPI.openFile(file.path);
    }
    onClose();
  };

  const handleShowInFinder = async () => {
    if (!file) return;
    await window.electronAPI.showInFolder(file.path);
    onClose();
  };

  const handleRename = () => {
    if (!file) return;
    setRenamingItem(file);
    onClose();
  };

  const handleDelete = async () => {
    if (!file) return;
    const filesToDelete = selectedFiles.length > 0 ? selectedFiles : [file];

    for (const f of filesToDelete) {
      const result = await window.electronAPI.moveToTrash(f.path);
      if (result.success) {
        recordBehavior('rm', [`"${f.path}"`], 'success');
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
    if (!file) return;
    clipboard = {
      files: selectedFiles.length > 0 ? [...selectedFiles] : [file],
      action: 'copy',
    };
    onClose();
  };

  const handleCut = () => {
    if (!file) return;
    clipboard = {
      files: selectedFiles.length > 0 ? [...selectedFiles] : [file],
      action: 'cut',
    };
    onClose();
  };

  const handlePaste = async () => {
    if (!clipboard) return;

    const targetDir = file?.isDirectory ? file.path : currentPath;

    for (const f of clipboard.files) {
      const destPath = await window.electronAPI.joinPath(targetDir, f.name);

      if (clipboard.action === 'copy') {
        await window.electronAPI.copyItem(f.path, destPath);
      } else {
        const result = await window.electronAPI.moveItem(f.path, destPath);
        if (result.success) {
          recordBehavior('mv', [`"${f.path}"`, `"${destPath}"`], 'success');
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

  const handleNewFolder = () => {
    setShowCreateFolderModal(true);
    onClose();
  };

  const handleNewFile = () => {
    setShowCreateFileModal(true);
    onClose();
  };

  const handleRefresh = async () => {
    const dirResult = await window.electronAPI.readDirectory(currentPath);
    if (dirResult.success && dirResult.data) {
      setFiles(dirResult.data);
    }
    onClose();
  };

  const handleToggleHiddenFiles = () => {
    toggleHiddenFiles();
    onClose();
  };

  // Blank area context menu
  if (isBlankArea) {
    return (
      <div
        className="context-menu fixed z-50 py-1 min-w-[180px]"
        style={{ left: adjustedX, top: adjustedY }}
        onClick={(e) => e.stopPropagation()}
      >
        <MenuItem
          icon={<FolderPlus size={14} />}
          label={t('createFolder')}
          shortcut="⌘⇧N"
          onClick={handleNewFolder}
        />

        <MenuItem
          icon={<FilePlus size={14} />}
          label={t('createFile')}
          shortcut="⌘⇧F"
          onClick={handleNewFile}
        />

        <div className="border-t border-black/10 my-1" />

        <MenuItem
          icon={<RefreshCw size={14} />}
          label={t('refresh')}
          shortcut="⌘R"
          onClick={handleRefresh}
        />

        <div className="border-t border-black/10 my-1" />

        <MenuItem
          icon={showHiddenFiles ? <EyeOff size={14} /> : <Eye size={14} />}
          label={showHiddenFiles ? t('hideHiddenFiles') : t('showHiddenFiles')}
          onClick={handleToggleHiddenFiles}
        />

        {clipboard && (
          <>
            <div className="border-t border-black/10 my-1" />
            <MenuItem
              icon={<Clipboard size={14} />}
              label={t('paste')}
              shortcut="⌘V"
              onClick={handlePaste}
            />
          </>
        )}
      </div>
    );
  }

  // File/folder context menu
  return (
    <div
      className="context-menu fixed z-50 py-1 min-w-[180px]"
      style={{ left: adjustedX, top: adjustedY }}
      onClick={(e) => e.stopPropagation()}
    >
      <MenuItem
        icon={<FolderOpen size={14} />}
        label={t('open')}
        onClick={handleOpen}
      />

      <MenuItem
        icon={<FolderSearch size={14} />}
        label={t('showInFinder')}
        onClick={handleShowInFinder}
      />

      <div className="border-t border-black/10 my-1" />

      <MenuItem
        icon={<Copy size={14} />}
        label={t('copy')}
        shortcut="⌘C"
        onClick={handleCopy}
      />

      <MenuItem
        icon={<Scissors size={14} />}
        label={t('cut')}
        shortcut="⌘X"
        onClick={handleCut}
      />

      {clipboard && (
        <MenuItem
          icon={<Clipboard size={14} />}
          label={t('paste')}
          shortcut="⌘V"
          onClick={handlePaste}
        />
      )}

      <div className="border-t border-black/10 my-1" />

      <MenuItem
        icon={<Edit2 size={14} />}
        label={t('rename')}
        shortcut="⏎"
        onClick={handleRename}
      />

      <MenuItem
        icon={<Trash2 size={14} />}
        label={t('moveToTrash')}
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

