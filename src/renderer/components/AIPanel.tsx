import { useState } from 'react';
import { useFileStore } from '../store/useFileStore';
import { Button } from '@heroui/react';
import { Sparkles, Check, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function AIPanel() {
  const { aiPrompts, behaviors, removeAIPrompt } = useFileStore();
  const [loadingPromptId, setLoadingPromptId] = useState<string | null>(null);

  const handleAccept = async (promptId: string) => {
    console.log('handleAccept: ', promptId);
    const prompt = aiPrompts.find(p => p.id === promptId);
    if (!prompt) return;
    
    setLoadingPromptId(promptId);
    
    try {
      // Call Claude Agent SDK via IPC
      const result = await window.electronAPI.invokeClaudeAgent(prompt.content);
      
      if (result.success) {
        console.log('Claude response:', result.data);
        // Remove the prompt after successful execution
        removeAIPrompt(promptId);
      } else {
        console.error('Claude Agent error:', result.error);
      }
    } catch (error) {
      console.error('Failed to invoke Claude Agent:', error);
    } finally {
      setLoadingPromptId(null);
    }
  };

  const handleReject = (promptId: string) => {
    // Placeholder - AI reject action
    console.log('Rejected prompt:', promptId);
  };

  return (
    <div className="ai-panel w-[280px] flex-shrink-0 flex flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-finder-border">
        <div className="relative">
          <Sparkles size={20} className="text-primary sparkle" />
          <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full" />
        </div>
        <span className="font-medium text-sm">AI 助手</span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <AnimatePresence mode="popLayout">
          {aiPrompts.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center h-full text-center text-gray-400 px-4"
            >
              <Sparkles size={32} className="mb-3 opacity-50" />
              <p className="text-sm">
                AI 助手正在观察您的操作...
              </p>
              <p className="text-xs mt-2 opacity-75">
                基于您的行为模式提供智能建议
              </p>
            </motion.div>
          ) : (
            aiPrompts.map((prompt) => (
              <motion.div
                key={prompt.id}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="bg-white rounded-xl p-3 shadow-sm border border-finder-border"
              >
                <div className="flex items-start gap-2 mb-3">
                  <Sparkles size={14} className="text-primary mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {prompt.content}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    color="primary"
                    variant="flat"
                    onPress={() => handleAccept(prompt.id)}
                    isDisabled={loadingPromptId !== null}
                    className="flex-1 min-w-0"
                  >
                    {loadingPromptId === prompt.id ? (
                      <Loader2 size={14} className="flex-shrink-0 mr-1 animate-spin" style={{ display: 'flex' }} />
                    ) : (
                      <Check size={14} className="flex-shrink-0 mr-1" style={{ display: 'flex' }} />
                    )}
                    <span>{loadingPromptId === prompt.id ? '执行中...' : '接受'}</span>
                  </Button>
                  <Button
                    size="sm"
                    color="default"
                    variant="flat"
                    onPress={() => handleReject(prompt.id)}
                    isDisabled={loadingPromptId !== null}
                    className="flex-1 min-w-0"
                  >
                    <X size={14} className="flex-shrink-0 mr-1" style={{ display: 'flex' }} />
                    <span>拒绝</span>
                  </Button>
                </div>
                
                <div className="text-xs text-gray-400 mt-2 text-right">
                  {formatTime(prompt.timestamp)}
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Footer info */}
      <div className="px-4 py-3 border-t border-finder-border bg-gray-50/50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>行为追踪</span>
          <span className="font-mono bg-white px-2 py-0.5 rounded">
            {behaviors.length}/10
          </span>
        </div>
      </div>
    </div>
  );
}

function formatTime(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
