import { useEffect } from 'react';
import { useFileStore } from '../store/useFileStore';
import { Sparkles, Settings } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { AISettingsModal } from './modals/AISettingsModal';
import { AIPromptCard } from './AIPromptCard';

export function AIPanel() {
  const { aiPrompts, behaviors, setShowAISettingsModal, loadAISettings } = useFileStore();

  // Load AI settings on mount
  useEffect(() => {
    loadAISettings();
  }, [loadAISettings]);

  return (
    <div className="ai-panel w-[280px] flex-shrink-0 flex flex-col">
      {/* AI Settings Modal */}
      <AISettingsModal />
      
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-finder-border">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Sparkles size={20} className="text-primary sparkle" />
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full" />
          </div>
          <span className="font-medium text-sm">AI 助手</span>
        </div>
        <button
          onClick={() => setShowAISettingsModal(true)}
          className="p-1.5 rounded-md hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          title="AI 设置"
        >
          <Settings size={16} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        <AnimatePresence mode="popLayout">
          {aiPrompts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 px-4">
              <Sparkles size={32} className="mb-3 opacity-50" />
              <p className="text-sm">
                AI 助手正在观察您的操作...
              </p>
              <p className="text-xs mt-2 opacity-75">
                基于您的行为模式提供智能建议
              </p>
            </div>
          ) : (
            aiPrompts.map((prompt) => (
              <AIPromptCard key={prompt.id} prompt={prompt} />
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
