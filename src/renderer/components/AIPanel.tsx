import { useEffect, useState, useRef, useCallback } from 'react';
import { useFileStore } from '../store/useFileStore';
import { Sparkles, Settings, Tag, Send, Loader2, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { AISettingsModal } from './modals/AISettingsModal';
import { AIPromptCard } from './AIPromptCard';
import { AnnotationCard } from './AnnotationCard';

const MIN_WIDTH = 200;
const MAX_WIDTH = 600;
const DEFAULT_WIDTH = 280;
const STORAGE_KEY = 'ai-panel-width';

export function AIPanel() {
  const { 
    aiPrompts, 
    behaviors, 
    setShowAISettingsModal, 
    loadAISettings,
    aiSettings,
    intentAnnotations,
    annotationLoading,
    setIntentAnnotation,
    submitAnnotations,
    loadIntentsFromApi,
    clearBehaviors,
  } = useFileStore();
  
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, parseInt(saved, 10))) : DEFAULT_WIDTH;
  });
  const [isResizing, setIsResizing] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number>(0);
  const startWidthRef = useRef<number>(0);
  
  const isAnnotationMode = aiSettings?.useMode === 'annotation';

  // Load AI settings on mount
  useEffect(() => {
    loadAISettings();
  }, [loadAISettings]);

  // 保存宽度到 localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, width.toString());
  }, [width]);

  // 处理拖动调整宽度
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  }, [width]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = startXRef.current - e.clientX; // 向左拖动时 diff 为正
      const newWidth = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, startWidthRef.current + diff));
      setWidth(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing]);
  
  // 当切换到标注模式时，加载意图列表
  useEffect(() => {
    if (isAnnotationMode && aiSettings?.behaviorApiToken && intentAnnotations.length === 0) {
      loadIntentsFromApi(aiSettings.behaviorApiToken);
    }
  }, [isAnnotationMode, aiSettings?.behaviorApiToken, intentAnnotations.length, loadIntentsFromApi]);
  
  // 提交标注数据
  const handleSubmitAnnotations = async () => {
    setSubmitting(true);
    setSubmitError(null);
    
    try {
      const result = await submitAnnotations();
      if (!result.success) {
        setSubmitError(result.error || '提交失败');
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : '未知错误');
    } finally {
      setSubmitting(false);
    }
  };
  
  // 统计已标注数量
  const annotatedCount = intentAnnotations.filter(item => item.label !== null).length;

  // 渲染推理模式内容
  const renderInferenceContent = () => (
    <>
      <AnimatePresence mode="popLayout">
        {aiPrompts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 px-4">
            <Sparkles size={24} className="mb-3 opacity-50" />
            <p className="text-xs">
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
    </>
  );
  
  // 渲染标注模式内容
  const renderAnnotationContent = () => (
    <>
      {annotationLoading ? (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 px-4">
          <Loader2 size={24} className="mb-3 animate-spin text-primary" />
          <p className="text-xs">加载意图列表...</p>
        </div>
      ) : intentAnnotations.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-400 px-4">
          <Tag size={24} className="mb-3 opacity-50" />
          <p className="text-xs">暂无意图内容</p>
          <p className="text-xs mt-2 opacity-75">
            请确保已配置 Behavior API Token
          </p>
        </div>
      ) : (
        <AnimatePresence mode="popLayout">
          {intentAnnotations.map((annotation) => (
            <AnnotationCard
              key={annotation.id}
              annotation={annotation}
              onLabelChange={setIntentAnnotation}
            />
          ))}
        </AnimatePresence>
      )}
      
      {/* 提交按钮 */}
      {intentAnnotations.length > 0 && (
        <div className="mt-4 sticky bottom-0 backdrop-blur-sm pt-2 pb-1">
          {submitError && (
            <p className="text-xs text-red-500 mb-2 text-center">{submitError}</p>
          )}
          <button
            onClick={handleSubmitAnnotations}
            disabled={submitting || annotatedCount === 0 || behaviors.length === 0}
            className={`w-full py-2.5 px-4 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              submitting || annotatedCount === 0 || behaviors.length === 0
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                : 'bg-primary text-white hover:bg-primary/90 shadow-sm hover:shadow-md'
            }`}
          >
            {submitting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                提交中...
              </>
            ) : (
              <>
                <Send size={14} />
                提交标注 ({annotatedCount}/{intentAnnotations.length})
              </>
            )}
          </button>
          {behaviors.length === 0 && (
            <p className="text-xs text-gray-400 mt-1 text-center">需要先有行为记录才能提交</p>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="ai-panel flex-shrink-0 flex flex-col relative" style={{ width: `${width}px` }} ref={panelRef}>
      {/* Resizer */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-primary/50 transition-colors z-10 ${
          isResizing ? 'bg-primary' : ''
        }`}
        onMouseDown={handleMouseDown}
      />
      
      {/* AI Settings Modal */}
      <AISettingsModal />
      
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-finder-border">
        <div className="flex items-center gap-2">
          <div className="relative">
            {isAnnotationMode ? (
              <Tag size={16} className="text-amber-500" />
            ) : (
              <Sparkles size={16} className="text-primary sparkle" />
            )}
            <div className={`absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full ${
              isAnnotationMode ? 'bg-amber-400' : 'bg-green-400'
            }`} />
          </div>
          <span className="font-medium text-xs">
            {isAnnotationMode ? '数据标注' : 'AI 助手'}
          </span>
        </div>
        <button
          onClick={() => setShowAISettingsModal(true)}
          className="p-1 rounded-md hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
          title="AI 设置"
        >
          <Settings size={14} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {isAnnotationMode ? renderAnnotationContent() : renderInferenceContent()}
      </div>

      {/* Footer info */}
      <div className="px-4 py-3 border-t border-finder-border bg-gray-50/50">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center gap-2">
            <span>行为追踪</span>
            {isAnnotationMode && behaviors.length > 0 && (
              <button
                onClick={clearBehaviors}
                className="p-0.5 rounded hover:bg-gray-200 transition-colors text-gray-400 hover:text-gray-600"
                title="清空行为追踪"
              >
                <Trash2 size={12} />
              </button>
            )}
          </div>
          <span className="font-mono bg-white px-2 py-0.5 rounded">
            {behaviors.length}/10
          </span>
        </div>
        {isAnnotationMode && (
          <div className="flex items-center justify-between text-xs text-gray-500 mt-1">
            <span>已标注</span>
            <span className="font-mono bg-white px-2 py-0.5 rounded">
              {annotatedCount}/{intentAnnotations.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
