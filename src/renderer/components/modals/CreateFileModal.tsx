import { useState } from 'react';
import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { FilePlus } from 'lucide-react';

export function CreateFileModal() {
  const { 
    showCreateFileModal, 
    setShowCreateFileModal, 
    currentPath,
    setFiles,
    recordBehavior,
  } = useFileStore();
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!fileName.trim()) {
      setError('请输入文件名称');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const newPath = await window.electronAPI.joinPath(currentPath, fileName.trim());
      
      // Check if already exists
      const exists = await window.electronAPI.pathExists(newPath);
      if (exists) {
        setError('该名称的文件或文件夹已存在');
        setLoading(false);
        return;
      }

      const result = await window.electronAPI.createFile(newPath);
      
      if (result.success) {
        recordBehavior('touch', [newPath], 'success');
        
        // Refresh files
        const dirResult = await window.electronAPI.readDirectory(currentPath);
        if (dirResult.success && dirResult.data) {
          setFiles(dirResult.data);
        }
        
        // Notify other windows
        await window.electronAPI.notifyFileChange(currentPath);
        
        handleClose();
      } else {
        setError(result.error || '创建文件失败');
      }
    } catch (err) {
      setError('创建文件时发生错误');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowCreateFileModal(false);
    setFileName('');
    setError('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
      handleCreate();
    }
  };

  return (
    <Modal 
      isOpen={showCreateFileModal} 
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
              <div className="modal-icon-wrapper">
                <FilePlus size={40} className="text-slate-400 drop-shadow-sm" />
              </div>
              <h2 className="modal-title">新建文件</h2>
              <p className="modal-description">为您的文件输入一个名称以保持组织有序。</p>
            </div>
            <div className="modal-body-fix">
              <div className="modal-input-fix">
                <input
                  type="text"
                  placeholder="未命名文件.txt"
                  value={fileName}
                  onChange={(e) => {
                    setFileName(e.target.value);
                    setError('');
                  }}
                  onKeyDown={handleKeyDown}
                  autoFocus
                  className="modal-input-centered"
                />
                {error && (
                  <p className="text-red-500 text-xs mt-2 text-center">{error}</p>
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
              <div className="modal-btn-divider" />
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
