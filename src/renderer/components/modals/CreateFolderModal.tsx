import { useState } from 'react';
import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { FolderPlus } from 'lucide-react';

export function CreateFolderModal() {
  const { 
    showCreateFolderModal, 
    setShowCreateFolderModal, 
    currentPath,
    setFiles,
    recordBehavior,
  } = useFileStore();
  const [folderName, setFolderName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!folderName.trim()) {
      setError('请输入文件夹名称');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const newPath = await window.electronAPI.joinPath(currentPath, folderName.trim());
      
      // Check if already exists
      const exists = await window.electronAPI.pathExists(newPath);
      if (exists) {
        setError('该名称的文件或文件夹已存在');
        setLoading(false);
        return;
      }

      const result = await window.electronAPI.createDirectory(newPath);
      
      if (result.success) {
        await recordBehavior('create-folder', { path: newPath, fileName: folderName.trim() });
        
        // Refresh files
        const dirResult = await window.electronAPI.readDirectory(currentPath);
        if (dirResult.success && dirResult.data) {
          setFiles(dirResult.data);
        }
        
        // Notify other windows
        await window.electronAPI.notifyFileChange(currentPath);
        
        handleClose();
      } else {
        setError(result.error || '创建文件夹失败');
      }
    } catch (err) {
      setError('创建文件夹时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowCreateFolderModal(false);
    setFolderName('');
    setError('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
      handleCreate();
    }
  };

  return (
    <Modal 
      isOpen={showCreateFolderModal} 
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      portalContainer={document.body}
      hideCloseButton
      classNames={{
        wrapper: "modal-wrapper-fix",
        backdrop: "modal-backdrop-fix",
        base: "modal-base-fix",
      }}
    >
      <ModalContent>
        {() => (
          <>
            <div className="modal-header-fix">
              <FolderPlus size={20} className="text-[#006FEE]" />
              新建文件夹
            </div>
            <div className="modal-body-fix">
              <div className="modal-input-fix">
                <label>文件夹名称</label>
                <input
                  type="text"
                  placeholder="未命名文件夹"
                  value={folderName}
                  onChange={(e) => {
                    setFolderName(e.target.value);
                    setError('');
                  }}
                  onKeyDown={handleKeyDown}
                  autoFocus
                />
                {error && (
                  <p className="text-red-500 text-xs mt-1">{error}</p>
                )}
              </div>
            </div>
            <div className="modal-footer-fix">
              <button 
                className="modal-btn modal-btn-secondary"
                onClick={handleClose}
              >
                取消
              </button>
              <button 
                className="modal-btn modal-btn-primary"
                onClick={handleCreate}
                disabled={loading}
              >
                {loading ? '创建中...' : '创建'}
              </button>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
