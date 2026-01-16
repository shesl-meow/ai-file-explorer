import { useState, useRef, forwardRef, useEffect } from 'react';
import { Play, X, Loader2, Square, CheckCircle, Edit3, FileText, Check } from 'lucide-react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { AIPrompt } from '../types';
import { useFileStore } from '../store/useFileStore';

interface AIPromptCardProps {
  prompt: AIPrompt;
}

export const AIPromptCard = forwardRef<HTMLDivElement, AIPromptCardProps>(({ prompt }, ref) => {
  const { updateAIPromptStatus, removeAIPrompt, queuePromptExecution, navigateTo } = useFileStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(prompt.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync edited content when prompt content changes
  useEffect(() => {
    if (!isEditing) {
      setEditedContent(prompt.content);
    }
  }, [prompt.content, isEditing]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current && isEditing) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [editedContent, isEditing]);

  const handleAccept = async () => {
    setIsEditing(false);
    await queuePromptExecution(prompt.id, isEditing ? editedContent : undefined);
  };

  const handleSaveEdit = () => {
    const { updateAIPromptContent } = useFileStore.getState();
    updateAIPromptContent(prompt.id, editedContent);
    setIsEditing(false);
  };

  const handleStop = () => {
    updateAIPromptStatus(prompt.id, 'init');
  };

  const handleReject = () => {
    updateAIPromptStatus(prompt.id, 'rejected');
  };

  const handleDismiss = () => {
    removeAIPrompt(prompt.id);
  };

  const handleEdit = () => {
    setIsEditing(true);
    setEditedContent(prompt.content);
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setEditedContent(prompt.content);
  };

  // Handle file link click - navigate to file path
  const handleFileLinkClick = (filePath: string) => {
    navigateTo(filePath);
  };

  // Markdown content renderer with file link support
  const MarkdownContent = ({ content }: { content: string }) => (
    <div className="prose prose-sm max-w-none">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p className="ai-card-content mb-2 last:mb-0">{children}</p>
          ),
          h1: ({ children }) => (
            <h1 className="text-md font-semibold text-slate-700 mb-2 mt-2">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-base font-semibold text-slate-700 mb-2 mt-2">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-sm font-semibold text-slate-700 mb-1 mt-2">{children}</h3>
          ),
          ul: ({ children }) => (
            <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>
          ),
          li: ({ children }) => <li className="text-sm text-slate-600">{children}</li>,
          code: ({ children, className: codeClassName }) => {
            const isInline = !codeClassName;
            return isInline ? (
              <code className="bg-slate-100 text-slate-800 px-1 py-0.5 rounded text-xs font-mono">
                {children}
              </code>
            ) : (
              <code className="block bg-slate-100 text-slate-800 p-2 rounded text-xs font-mono overflow-x-auto mb-2">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="bg-slate-100 text-slate-800 p-2 rounded text-xs font-mono overflow-x-auto mb-2">
              {children}
            </pre>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-slate-300 pl-3 italic text-slate-500 mb-2">
              {children}
            </blockquote>
          ),
          a: ({ children, href }) => {
            // File path links [name](/path/to/file)
            if (href?.startsWith('/')) {
              return (
                <button
                  onClick={() => handleFileLinkClick(href)}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-100
                             hover:bg-slate-200 rounded text-xs text-slate-700
                             border border-slate-200 transition-colors"
                >
                  <FileText size={10} />
                  <span className="truncate max-w-[120px]">{children}</span>
                </button>
              );
            }
            return (
              <a href={href} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">
                {children}
              </a>
            );
          },
          strong: ({ children }) => <strong className="font-semibold text-slate-700">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          hr: () => <hr className="my-2 border-slate-200" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );

  // Render based on status
  const renderContent = () => {
    switch (prompt.status) {
      case 'init':
        return (
          <>
            {/* Content - Editable or Markdown */}
            <div className="mb-3">
              {isEditing ? (
                <textarea
                  ref={textareaRef}
                  value={editedContent}
                  onChange={(e) => setEditedContent(e.target.value)}
                  className="w-full p-2 text-xs border border-slate-200 rounded-lg resize-none
                             focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500
                             bg-white text-slate-700 min-h-[80px]"
                  placeholder="编辑提示内容..."
                  autoFocus
                />
              ) : (
                <div className="group relative cursor-pointer" onClick={handleEdit}>
                  <MarkdownContent content={prompt.content} />
                  <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Edit3 size={12} className="text-neutral-400" />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between">
              {isEditing ? (
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleSaveEdit}
                    className="ai-card-button text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                  >
                    <Check size={12} />
                    保存
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="ai-card-button text-slate-400 hover:text-slate-600 transition-colors flex items-center gap-1"
                  >
                    <X size={12} />
                    取消
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <button
                    onClick={handleAccept}
                    className="ai-card-button text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                  >
                    <Play size={12} />
                    运行
                  </button>
                  <button
                    onClick={handleReject}
                    className="ai-card-button text-slate-400 hover:text-slate-600 transition-colors flex items-center gap-1"
                  >
                    <X size={12} />
                    拒绝
                  </button>
                </div>
              )}
              <span className="ai-card-timestamp">{formatTime(prompt.timestamp)}</span>
            </div>
          </>
        );

      case 'executing':
        return (
          <>
            <div className="mb-3">
              <MarkdownContent content={prompt.content} />
            </div>
            <div className="flex items-center justify-between">
              <span className="ai-card-button text-blue-600 flex items-center gap-1 shimmer-text font-medium">
                <Loader2 size={12} className="animate-spin" />
                执行中...
              </span>
              <button
                onClick={handleStop}
                className="ai-card-button text-red-400 hover:text-red-600 transition-colors flex items-center gap-1"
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
            <div className="mb-3 opacity-60 line-through">
              <MarkdownContent content={prompt.content} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="ai-card-button text-slate-400 flex items-center gap-1">
                  <X size={12} />
                  已拒绝
                </span>
                <button
                  onClick={handleDismiss}
                  className="ai-card-button text-slate-400 hover:text-slate-600 transition-colors"
                >
                  移除
                </button>
              </div>
              <span className="ai-card-timestamp">{formatTime(prompt.timestamp)}</span>
            </div>
          </>
        );

      case 'executed':
        return (
          <>
            <div className="mb-3">
              <MarkdownContent content={prompt.content} />
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="ai-card-button text-green-500 flex items-center gap-1 font-medium">
                  <CheckCircle size={12} />
                  已执行
                </span>
                <button
                  onClick={handleDismiss}
                  className="ai-card-button text-slate-400 hover:text-slate-600 transition-colors"
                >
                  移除
                </button>
              </div>
              <span className="ai-card-timestamp">{formatTime(prompt.timestamp)}</span>
            </div>
          </>
        );
    }
  };

  // Card styles based on status
  const getCardClassName = () => {
    const baseClass = 'bg-white rounded-2xl p-4 shadow-sm border';
    switch (prompt.status) {
      case 'init':
        return `${baseClass} border-slate-100`;
      case 'executing':
        return `${baseClass} border-blue-100 bg-blue-50/50`;
      case 'rejected':
        return `${baseClass} border-slate-100 bg-slate-50`;
      case 'executed':
        return `${baseClass} border-green-100 bg-green-50/30`;
      default:
        return `${baseClass} border-slate-100`;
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
