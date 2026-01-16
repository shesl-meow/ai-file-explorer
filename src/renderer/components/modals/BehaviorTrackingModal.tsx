import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { History, X, Clock } from 'lucide-react';

export function BehaviorTrackingModal() {
  const { showBehaviorTrackingModal, setShowBehaviorTrackingModal, behaviors, clearBehaviors, removeBehavior } = useFileStore();

  const handleClear = async () => {
    await clearBehaviors();
  };

  const handleClose = () => {
    setShowBehaviorTrackingModal(false);
  };

  const formatBehavior = (behavior: any) => {
    return `${behavior.command} ${behavior.args.join(' ')}`;
  };

  return (
    <Modal
      isOpen={showBehaviorTrackingModal}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      portalContainer={document.body}
      hideCloseButton
      classNames={{
        wrapper: "modal-wrapper-fix",
        backdrop: "modal-backdrop-fix",
        base: "modal-base-fix modal-base-fix-md",
      }}
    >
      <ModalContent>
        {() => (
          <>
            <div className="modal-header-fix">
              <div className="modal-icon-wrapper">
                <History size={40} className="text-blue-500 drop-shadow-sm" />
              </div>
              <h2 className="modal-title">行为追踪</h2>
              <p className="modal-description">
                查看最近执行的操作记录 ({behaviors.length}/10)
              </p>
            </div>
            <div className="modal-body-fix">
              {behaviors.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-slate-400">
                  <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center mb-4">
                    <History size={32} className="opacity-40" />
                  </div>
                  <p className="text-sm font-medium text-slate-500">暂无行为记录</p>
                  <p className="text-xs text-slate-400 mt-1">执行操作后，记录将显示在这里</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {behaviors.map((behavior, index) => (
                    <div
                      key={index}
                      className="group relative p-4 bg-gradient-to-br from-slate-50 to-white rounded-xl border border-slate-100 hover:border-slate-200 hover:shadow-sm transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="px-2.5 py-1 bg-blue-50 rounded-md border border-blue-100">
                            <code className="text-xs font-mono text-blue-700 font-semibold">
                              $ {formatBehavior(behavior)}
                            </code>
                          </div>
                        </div>
                        {behavior.result && (
                          <div className="mt-2 p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                            <pre className="text-xs text-slate-600 whitespace-pre-wrap break-words leading-relaxed font-mono">
                              {behavior.result}
                            </pre>
                          </div>
                        )}
                        <div className="flex items-center gap-1.5 mt-2.5 text-xs text-slate-400">
                          <Clock size={12} />
                          <span>{new Date(behavior.timestamp).toLocaleString('zh-CN')}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => removeBehavior(index)}
                        className="absolute top-3 right-3 p-2 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-100"
                        title="删除行为"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer-fix">
              <button 
                className="modal-btn modal-btn-secondary"
                onClick={handleClear}
                disabled={behaviors.length === 0}
              >
                清空
              </button>
              <div className="modal-btn-divider" />
              <button 
                className="modal-btn modal-btn-primary"
                onClick={handleClose}
              >
                关闭
              </button>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
