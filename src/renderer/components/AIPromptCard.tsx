import { useRef, forwardRef } from 'react';
import { Sparkles, Check, X, Loader2, Square, Ban, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { AIPrompt } from '../types';
import { useFileStore } from '../store/useFileStore';

interface AIPromptCardProps {
  prompt: AIPrompt;
}

export const AIPromptCard = forwardRef<HTMLDivElement, AIPromptCardProps>(({ prompt }, ref) => {
  const { updateAIPromptStatus, removeAIPrompt } = useFileStore();
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleAccept = async () => {
    console.log('handleAccept: ', prompt.id);
    
    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();
    
    // Update status to executing
    updateAIPromptStatus(prompt.id, 'executing');
    
    try {
      // Call Claude Agent SDK via IPC
      const result = await window.electronAPI.invokeClaudeAgent(prompt.content);
      
      // Check if aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }
      
      if (result.success) {
        console.log('Claude response:', result.data);
        updateAIPromptStatus(prompt.id, 'executed', result.data);
      } else {
        console.error('Claude Agent error:', result.error);
        updateAIPromptStatus(prompt.id, 'executed', undefined, result.error);
      }
    } catch (error) {
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }
      console.error('Failed to invoke Claude Agent:', error);
      updateAIPromptStatus(prompt.id, 'executed', undefined, String(error));
    } finally {
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    console.log('Stopping execution:', prompt.id);
    abortControllerRef.current?.abort();
    updateAIPromptStatus(prompt.id, 'init');
  };

  const handleReject = () => {
    console.log('Rejected prompt:', prompt.id);
    updateAIPromptStatus(prompt.id, 'rejected');
  };

  const handleDismiss = () => {
    removeAIPrompt(prompt.id);
  };

  // Render based on status
  const renderContent = () => {
    switch (prompt.status) {
      case 'init':
        return (
          <>
            <div className="flex items-start gap-2 mb-3">
              <Sparkles size={14} className="text-primary mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700 leading-relaxed">
                {prompt.content}
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleAccept}
                  className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                >
                  <Check size={12} />
                  接受
                </button>
                <button
                  onClick={handleReject}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors flex items-center gap-1"
                >
                  <X size={12} />
                  拒绝
                </button>
              </div>
              <span className="text-xs text-gray-400">
                {formatTime(prompt.timestamp)}
              </span>
            </div>
          </>
        );

      case 'executing':
        return (
          <>
            <div className="flex items-start gap-2 mb-3">
              <Loader2 size={14} className="text-primary mt-0.5 flex-shrink-0 animate-spin" />
              <p className="text-sm text-gray-700 leading-relaxed">
                {prompt.content}
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-primary flex items-center gap-1 animate-pulse">
                <Loader2 size={12} className="animate-spin" />
                执行中...
              </span>
              <button
                onClick={handleStop}
                className="text-xs text-red-400 hover:text-red-600 transition-colors flex items-center gap-1"
              >
                <Square size={12} />
                停止
              </button>
            </div>
          </>
        );

      case 'rejected':
        return (
          <>
            <div className="flex items-start gap-2 mb-3 opacity-60">
              <Ban size={14} className="text-gray-400 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-500 leading-relaxed line-through">
                {prompt.content}
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 flex items-center gap-1">
                  <X size={12} />
                  已拒绝
                </span>
                <button
                  onClick={handleDismiss}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  移除
                </button>
              </div>
              <span className="text-xs text-gray-400">
                {formatTime(prompt.timestamp)}
              </span>
            </div>
          </>
        );

      case 'executed':
        return (
          <>
            <div className="flex items-start gap-2 mb-3">
              <CheckCircle size={14} className="text-green-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700 leading-relaxed">
                {prompt.content}
              </p>
            </div>
            
            {/* Execution result */}
            {prompt.result && (
              <div className="mt-2 p-2 bg-green-50 rounded-lg border border-green-100">
                <p className="text-xs text-green-700 font-medium mb-1">执行结果:</p>
                <p className="text-xs text-green-600 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                  {prompt.result}
                </p>
              </div>
            )}
            
            {/* Error message */}
            {prompt.error && (
              <div className="mt-2 p-2 bg-red-50 rounded-lg border border-red-100">
                <p className="text-xs text-red-700 font-medium mb-1">执行错误:</p>
                <p className="text-xs text-red-600 whitespace-pre-wrap break-words max-h-32 overflow-y-auto">
                  {prompt.error}
                </p>
              </div>
            )}
            
            <div className="flex items-center justify-between mt-2">
              <div className="flex items-center gap-3">
                <span className="text-xs text-green-500 flex items-center gap-1">
                  <CheckCircle size={12} />
                  已执行
                </span>
                <button
                  onClick={handleDismiss}
                  className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  移除
                </button>
              </div>
              <span className="text-xs text-gray-400">
                {formatTime(prompt.timestamp)}
              </span>
            </div>
          </>
        );
    }
  };

  // Different card styles based on status
  const getCardClassName = () => {
    const baseClass = "bg-white rounded-xl p-3 shadow-sm border";
    switch (prompt.status) {
      case 'init':
        return `${baseClass} border-finder-border`;
      case 'executing':
        return `${baseClass} border-primary/30 bg-primary/5`;
      case 'rejected':
        return `${baseClass} border-gray-200 bg-gray-50`;
      case 'executed':
        return `${baseClass} border-green-200 bg-green-50/30`;
      default:
        return `${baseClass} border-finder-border`;
    }
  };

  return (
    <motion.div
      ref={ref}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={getCardClassName()}
    >
      {renderContent()}
    </motion.div>
  );
});

AIPromptCard.displayName = 'AIPromptCard';

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

