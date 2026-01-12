import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent, ModalHeader, ModalBody, ModalFooter, Button } from '@heroui/react';
import { History, Trash2, Copy, Check, X } from 'lucide-react';
import { useState } from 'react';

export function BehaviorTrackingModal() {
  const { showBehaviorTrackingModal, setShowBehaviorTrackingModal, behaviors, clearBehaviors, removeBehavior } = useFileStore();
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const handleCopy = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(index);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClear = async () => {
    await clearBehaviors();
  };

  const formatBehavior = (behavior: any) => {
    return `${behavior.command} ${behavior.args.join(' ')}`;
  };

  return (
    <Modal
      isOpen={showBehaviorTrackingModal}
      onOpenChange={setShowBehaviorTrackingModal}
      size="md"
      hideCloseButton
      className="modal-base-fix modal-base-fix-md"
    >
      <ModalContent className="modal-wrapper-fix">
        <ModalHeader className="modal-header-fix">
          <div className="flex items-center gap-2">
            <History size={16} />
            行为追踪 ({behaviors.length}/10)
          </div>
        </ModalHeader>
        <ModalBody className="modal-body-fix">
          {behaviors.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-neutral-400">
              <History size={32} className="mb-2 opacity-50" />
              <p className="text-sm">暂无行为记录</p>
            </div>
          ) : (
            <div className="space-y-2">
              {behaviors.map((behavior, index) => (
                <div
                  key={index}
                  className="p-3 bg-neutral-50 rounded-lg border border-neutral-100 hover:bg-neutral-100 transition-colors group"
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-mono text-neutral-600 break-all mb-1">
                        $ {formatBehavior(behavior)}
                      </div>
                      {behavior.result && (
                        <div className="text-xs text-neutral-500 whitespace-pre-wrap break-words mb-1">
                          {behavior.result}
                        </div>
                      )}
                      <div className="text-[10px] text-neutral-300">
                        {new Date(behavior.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex gap-1 flex-shrink-0 mt-0.5">
                      <button
                        onClick={() => handleCopy(formatBehavior(behavior), index)}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity text-neutral-400 hover:text-neutral-600 hover:bg-white"
                        title="复制命令"
                      >
                        {copiedId === index ? (
                          <Check size={14} className="text-green-500" />
                        ) : (
                          <Copy size={14} />
                        )}
                      </button>
                      <button
                        onClick={() => removeBehavior(index)}
                        className="p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity text-neutral-400 hover:text-red-500 hover:bg-red-50"
                        title="删除行为"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ModalBody>
        <ModalFooter className="modal-footer-fix">
          <Button
            isDisabled={behaviors.length === 0}
            onPress={handleClear}
            className="modal-btn modal-btn-secondary"
            startContent={<Trash2 size={14} />}
          >
            清空
          </Button>
          <Button
            onPress={() => setShowBehaviorTrackingModal(false)}
            className="modal-btn modal-btn-primary"
          >
            关闭
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
