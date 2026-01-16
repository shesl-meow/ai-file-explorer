import { useEffect, useState, useRef, useCallback } from 'react';
import { useFileStore } from '../store/useFileStore';
import { Sparkles, Settings, Tag, Send, Loader2, Trash2, ChevronLeft, ChevronRight, Terminal, FileIcon, Code2, FileJson, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { AISettingsModal } from './modals/AISettingsModal';
import { BehaviorTrackingModal } from './modals/BehaviorTrackingModal';
import { AIPromptCard } from './AIPromptCard';
import { AnnotationCard } from './AnnotationCard';
import type { ExecutionStep } from '../types';

const MIN_WIDTH = 280;
const MAX_WIDTH = 600;
const DEFAULT_WIDTH = 360;
const STORAGE_KEY = 'ai-panel-width';

// Get file type icon and color
function getFileTypeInfo(filePath: string): { icon: typeof FileIcon; color: string; label: string } {
  const ext = filePath.split('.').pop()?.toLowerCase() || '';

  // Code files
  if (['ts', 'tsx', 'js', 'jsx'].includes(ext)) {
    return { icon: Code2, color: '#42A5F5', label: ext.toUpperCase() };
  }

  // JSON files
  if (['json'].includes(ext)) {
    return { icon: FileJson, color: '#42A5F5', label: 'JSON' };
  }

  // Text/document files
  if (['md', 'txt', 'doc', 'docx'].includes(ext)) {
    return { icon: FileText, color: '#FF7043', label: ext.toUpperCase() };
  }

  // Default
  return { icon: FileIcon, color: '#9E9E9E', label: ext.toUpperCase() };
}

// Extract file path from tool_call JSON
function extractFilePathFromToolCall(content: string): string | null {
  try {
    const toolData = JSON.parse(content);
    return toolData.file_path || null;
  } catch {
    return null;
  }
}

// Get filename from path
function getFileName(filePath: string): string {
  return filePath.split('/').pop() || filePath;
}

// Get directory path from file path
function getDirectoryPath(filePath: string): string {
  const parts = filePath.split('/');
  return parts.slice(0, -1).join('/');
}

// Execution step display component
function ExecutionStepDisplay({ step, isExecuting = false }: { step: ExecutionStep; isExecuting?: boolean }) {
  const { navigateTo, setPreviewFile } = useFileStore();

  // 思考过程忽略
  if (step.type === 'thinking') {
    return null;
  }

  if (step.type === 'tool_call') {
    // 检查是否是文件操作（有 file_path）
    const filePath = extractFilePathFromToolCall(step.content);
    const isBashOperation = !filePath && step.toolName === 'Bash';

    // 文件操作：显示卡片
    if (filePath) {
      const fileName = getFileName(filePath);
      const directoryPath = getDirectoryPath(filePath);
      const fileTypeInfo = getFileTypeInfo(filePath);
      const FileTypeIcon = fileTypeInfo.icon;

      const handleFileClick = async () => {
        // 先导航到文件所在的目录
        navigateTo(directoryPath);

        // 使用延迟来确保文件列表已加载，然后找到文件并设置预览
        setTimeout(() => {
          const { files } = useFileStore.getState();
          const fileItem = files.find(f => f.path === filePath);
          if (fileItem) {
            setPreviewFile(fileItem);
          }
        }, 100);
      };

      return (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mb-2"
        >
          <button
            onClick={handleFileClick}
            className="w-full flex items-center gap-2 px-3 py-2 bg-white rounded-lg border border-slate-100 hover:bg-slate-50 transition-colors"
          >
            <FileTypeIcon size={16} style={{ color: fileTypeInfo.color }} />
            <span className="text-sm font-medium text-slate-600 flex-1 text-left truncate">{fileName}</span>
          </button>
        </motion.div>
      );
    }

    // Bash 操作：显示命令行
    if (isBashOperation) {
      let command = step.content.trim();
      let description = '';

      try {
        const toolData = JSON.parse(step.content);
        command = (toolData.command || step.content).trim();
        description = (toolData.description || '').trim();
      } catch {
        // 不是 JSON，直接使用 content
      }

      return (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mb-2"
        >
          <div className={`text-sm font-mono break-words whitespace-pre-wrap ${isExecuting ? 'shimmer-text' : 'text-slate-500'}`}>
            $ {command}
          </div>
          {description && (
            <div className="text-sm text-slate-400 mt-1">
              {description}
            </div>
          )}
        </motion.div>
      );
    }

    // 其他工具操作：显示命令行（默认行为）
    let command = step.content.trim();
    let description = '';

    try {
      const toolData = JSON.parse(step.content);
      command = (toolData.command || step.content).trim();
      description = (toolData.description || '').trim();
    } catch {
      // 不是 JSON，直接使用 content
    }

    return (
      <motion.div
        initial={{ opacity: 0, height: 0 }}
        animate={{ opacity: 1, height: 'auto' }}
        className="mb-2"
      >
        <div className={`text-sm font-mono break-words whitespace-pre-wrap ${isExecuting ? 'shimmer-text' : 'text-slate-500'}`}>
          $ {command}
        </div>
        {description && (
          <div className="text-sm text-slate-400 mt-1">
            {description}
          </div>
        )}
      </motion.div>
    );
  }

  // tool_result 和 text，直接显示文字，不需要背景
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="mb-2"
    >
      <div className="text-sm text-slate-600 break-words whitespace-pre-wrap leading-relaxed">
        {step.content.trim()}
      </div>
    </motion.div>
  );
}

export function AIPanel() {
  const {
    aiPrompts,
    behaviors,
    setShowAISettingsModal,
    setShowBehaviorTrackingModal,
    loadAISettings,
    aiSettings,
    intentAnnotations,
    annotationLoading,
    setIntentAnnotation,
    submitAnnotations,
    loadIntentsFromApi,
    focusPromptId,
    setFocusPromptId,
  } = useFileStore();

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, parseInt(saved, 10))) : DEFAULT_WIDTH;
  });
  const [isResizing, setIsResizing] = useState(false);
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<'left' | 'right'>('right');
  const panelRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number>(0);
  const startWidthRef = useRef<number>(0);

  const isAnnotationMode = aiSettings?.useMode === 'annotation';

  // Check if any prompt is currently executing
  const hasExecutingPrompt = aiPrompts.some(p => p.status === 'executing');

  // Load AI settings on mount
  useEffect(() => {
    loadAISettings();
  }, [loadAISettings]);

  // Save width to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, width.toString());
  }, [width]);

  // Auto-navigate to latest prompt only if already viewing the last one
  useEffect(() => {
    if (aiPrompts.length > 0) {
      // Only auto-navigate if user is already at the last prompt
      setCurrentPromptIndex(prev => {
        if (prev === aiPrompts.length - 2) {
          setSlideDirection('right');
          return aiPrompts.length - 1;
        }
        return prev;
      });
    }
  }, [aiPrompts.length]);

  // Handle resize drag
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    startXRef.current = e.clientX;
    startWidthRef.current = width;
  }, [width]);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = startXRef.current - e.clientX;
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

  // Load intents when switching to annotation mode
  useEffect(() => {
    if (isAnnotationMode && aiSettings?.behaviorApiToken && intentAnnotations.length === 0) {
      loadIntentsFromApi(aiSettings.behaviorApiToken);
    }
  }, [isAnnotationMode, aiSettings?.behaviorApiToken, intentAnnotations.length, loadIntentsFromApi]);

  // Auto-focus to prompt when focusPromptId changes
  useEffect(() => {
    if (focusPromptId && aiPrompts.length > 0) {
      const promptIndex = aiPrompts.findIndex(p => p.id === focusPromptId);
      if (promptIndex !== -1) {
        // Determine slide direction
        if (promptIndex > currentPromptIndex) {
          setSlideDirection('right');
        } else if (promptIndex < currentPromptIndex) {
          setSlideDirection('left');
        }
        setCurrentPromptIndex(promptIndex);
        // Clear the focus ID after navigation
        setFocusPromptId(null);
      }
    }
  }, [focusPromptId, aiPrompts, currentPromptIndex, setFocusPromptId]);

  // Submit annotations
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

  // Navigate to previous prompt
  const handlePrevPrompt = () => {
    if (currentPromptIndex > 0) {
      setSlideDirection('left');
      setCurrentPromptIndex(currentPromptIndex - 1);
    }
  };

  // Navigate to next prompt
  const handleNextPrompt = () => {
    if (currentPromptIndex < aiPrompts.length - 1) {
      setSlideDirection('right');
      setCurrentPromptIndex(currentPromptIndex + 1);
    }
  };

  // Count annotated items
  const annotatedCount = intentAnnotations.filter(item => item.label !== null).length;

  // Current prompt to display
  const currentPrompt = aiPrompts[currentPromptIndex];

  // Slide animation variants
  const slideVariants = {
    enter: (direction: 'left' | 'right') => ({
      x: direction === 'right' ? '100%' : '-100%',
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (direction: 'left' | 'right') => ({
      x: direction === 'right' ? '-100%' : '100%',
      opacity: 0,
    }),
  };

  // Render inference mode content with horizontal slider
  const renderInferenceContent = () => (
    <div className="flex flex-col h-full overflow-hidden">
      {aiPrompts.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center text-slate-400 px-4">
          <Sparkles size={24} className="mb-3 opacity-50" />
          <p className="text-sm">
            AI 助手正在观察您的操作...
          </p>
          <p className="text-sm mt-2 opacity-75">
            基于您的行为模式提供智能建议
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence initial={false} mode="popLayout" custom={slideDirection}>
            {currentPrompt && (
              <motion.div
                key={currentPrompt.id}
                custom={slideDirection}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  x: { type: 'spring', stiffness: 300, damping: 30 },
                  opacity: { duration: 0.2 },
                }}
                className="absolute inset-0 overflow-y-auto"
              >
                {/* Prompt Card */}
                <div className="p-3">
                  <AIPromptCard prompt={currentPrompt} />
                </div>

                {/* Execution Steps - Outside the card, part of the sliding content */}
                {currentPrompt.executionSteps && currentPrompt.executionSteps.length > 0 && (
                  <div className="px-3 pb-3">
                    <div className="ai-section-label mb-2 flex items-center gap-1">
                      <Terminal size={10} />
                      执行过程 ({currentPrompt.executionSteps.length})
                    </div>
                    <div className="space-y-3">
                      {(() => {
                        // 找到最后一个 tool_call 的索引
                        let lastToolCallIdx = -1;
                        for (let i = currentPrompt.executionSteps!.length - 1; i >= 0; i--) {
                          if (currentPrompt.executionSteps![i].type === 'tool_call') {
                            lastToolCallIdx = i;
                            break;
                          }
                        }
                        return currentPrompt.executionSteps.map((step, idx) => {
                          const isExecuting = currentPrompt.status === 'executing' && step.type === 'tool_call' && idx === lastToolCallIdx;
                          return <ExecutionStepDisplay key={idx} step={step} isExecuting={isExecuting} />;
                        });
                      })()}
                    </div>
                  </div>
                )}

                {/* Error display */}
                {currentPrompt.status === 'executed' && currentPrompt.error && (
                  <div className="px-3 pb-3">
                    <div className="bg-red-50 rounded-lg p-3 border border-red-100">
                      <div className="text-[10px] text-red-600 font-medium mb-1">执行失败</div>
                      <div className="text-xs text-red-700 whitespace-pre-wrap break-words">
                        {currentPrompt.error}
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );

  // Render annotation mode content
  const renderAnnotationContent = () => (
    <>
      {annotationLoading ? (
        <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 px-4">
          <Loader2 size={24} className="mb-3 animate-spin text-primary" />
          <p className="text-sm">加载意图列表...</p>
        </div>
      ) : intentAnnotations.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-full text-center text-slate-400 px-4">
          <Tag size={24} className="mb-3 opacity-50" />
          <p className="text-sm">暂无意图内容</p>
          <p className="text-sm mt-2 opacity-75">
            请确保已配置 Behavior2Intent API Token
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

      {/* Submit button */}
      {intentAnnotations.length > 0 && (
        <div className="mt-4 sticky bottom-0 backdrop-blur-sm pt-2 pb-1">
          {submitError && (
            <p className="text-sm text-red-500 mb-2 text-center">{submitError}</p>
          )}
          <button
            onClick={handleSubmitAnnotations}
            disabled={submitting || annotatedCount === 0 || behaviors.length === 0}
            className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
              submitting || annotatedCount === 0 || behaviors.length === 0
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200'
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
            <p className="text-sm text-slate-400 mt-1 text-center">需要先有行为记录才能提交</p>
          )}
        </div>
      )}
    </>
  );

  return (
    <div
      className="ai-panel flex-shrink-0 flex flex-col relative bg-slate-50"
      style={{ width: `${width}px` }}
      ref={panelRef}
    >
      {/* Resizer */}
      <div
        className={`absolute left-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-primary/50 transition-colors z-10 ${
          isResizing ? 'bg-primary' : ''
        }`}
        onMouseDown={handleMouseDown}
      />

      {/* Modals */}
      <AISettingsModal />
      <BehaviorTrackingModal />

      {/* Header */}
      <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between bg-white">
        <div className="flex items-center gap-2">
          <div className={`bg-blue-600 p-1.5 rounded-lg shadow-lg shadow-blue-200 ${!isAnnotationMode && hasExecutingPrompt ? 'text-pulse' : ''}`}>
            {isAnnotationMode ? (
              <Tag size={14} className="text-white" />
            ) : (
              <Sparkles size={14} className="text-white" />
            )}
          </div>
          <span className={`ai-panel-title ${!isAnnotationMode && hasExecutingPrompt ? 'text-pulse' : ''}`}>
            {isAnnotationMode ? '数据标注' : 'AI Copilot'}
          </span>

        </div>
        <div className="flex items-center gap-2">
          {!isAnnotationMode && aiPrompts.length > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={handlePrevPrompt}
                disabled={currentPromptIndex <= 0}
                className={`p-1 rounded transition-colors ${
                  currentPromptIndex <= 0
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                }`}
              >
                <ChevronLeft size={14} />
              </button>
              <span className="ai-badge min-w-[32px] text-center">
                {currentPromptIndex + 1}/{aiPrompts.length}
              </span>
              <button
                onClick={handleNextPrompt}
                disabled={currentPromptIndex >= aiPrompts.length - 1}
                className={`p-1 rounded transition-colors ${
                  currentPromptIndex >= aiPrompts.length - 1
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                }`}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
          <button
            onClick={() => setShowAISettingsModal(true)}
            className="p-1.5 text-slate-400 hover:text-slate-600 transition-colors"
            title="AI 设置"
          >
            <Settings size={16} />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {isAnnotationMode ? (
          <div className="h-full overflow-y-auto p-3 space-y-3">
            {renderAnnotationContent()}
          </div>
        ) : (
          renderInferenceContent()
        )}
      </div>

      {/* Footer info */}
      {isAnnotationMode && (
        <div className="p-4 bg-white border-t border-slate-200">
          <div className="mb-3 flex justify-between items-center px-1">
            <button
              onClick={() => setShowBehaviorTrackingModal(true)}
              className="label-mini hover:text-blue-600 transition-colors cursor-pointer"
            >
              行为追踪
            </button>
            <span className="text-xs font-mono text-blue-600 font-bold">{behaviors.length}/10</span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden mb-4">
            <div className="bg-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${(behaviors.length / 10) * 100}%` }}></div>
          </div>
          <div className="flex justify-between items-center px-1">
            <span className="label-mini">已标注</span>
            <span className="text-xs font-mono text-blue-600 font-bold">{annotatedCount}/{intentAnnotations.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
