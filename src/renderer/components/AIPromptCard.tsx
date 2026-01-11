import { useRef, forwardRef } from 'react';
import { Play, X, Loader2, Square, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AIPrompt } from '../types';
import { useFileStore } from '../store/useFileStore';

interface AIPromptCardProps {
  prompt: AIPrompt;
}

export const AIPromptCard = forwardRef<HTMLDivElement, AIPromptCardProps>(({ prompt }, ref) => {
  const { updateAIPromptStatus, removeAIPrompt, currentPath } = useFileStore();
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleAccept = async () => {
    console.log('handleAccept: ', prompt.id);
    
    // Create abort controller for cancellation
    abortControllerRef.current = new AbortController();
    
    // Update status to executing
    updateAIPromptStatus(prompt.id, 'executing');
    
    try {
      // Call Claude Agent SDK via IPC with current path
      const result = await window.electronAPI.invokeClaudeAgent(prompt.content, currentPath);
      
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

  // Markdown content renderer component
  const MarkdownContent = ({ 
    content, 
    className = '',
    textColor = 'text-gray-700',
    headingColor = 'text-gray-900'
  }: { 
    content: string; 
    className?: string;
    textColor?: string;
    headingColor?: string;
  }) => {
    const isGreen = className.includes('prose-green');
    const isRed = className.includes('prose-red');
    const baseTextColor = isGreen ? 'text-green-600' : isRed ? 'text-red-600' : textColor;
    const baseHeadingColor = isGreen ? 'text-green-800' : isRed ? 'text-red-800' : headingColor;
    
    return (
      <div className={`prose prose-sm max-w-none ${className}`}>
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            p: ({ children }) => <p className={`text-xs ${baseTextColor} leading-relaxed mb-2 last:mb-0`}>{children}</p>,
            h1: ({ children }) => <h1 className={`text-base font-semibold ${baseHeadingColor} mb-2 mt-2`}>{children}</h1>,
            h2: ({ children }) => <h2 className={`text-sm font-semibold ${baseHeadingColor} mb-2 mt-2`}>{children}</h2>,
            h3: ({ children }) => <h3 className={`text-xs font-semibold ${baseHeadingColor} mb-1 mt-2`}>{children}</h3>,
            ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
            ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
            li: ({ children }) => <li className={`text-xs ${baseTextColor}`}>{children}</li>,
            code: ({ children, className: codeClassName }) => {
              const isInline = !codeClassName;
              const codeBg = isGreen ? 'bg-green-100' : isRed ? 'bg-red-100' : 'bg-gray-100';
              const codeText = isGreen ? 'text-green-800' : isRed ? 'text-red-800' : 'text-gray-800';
              return isInline ? (
                <code className={`${codeBg} ${codeText} px-1 py-0.5 rounded text-xs font-mono`}>{children}</code>
              ) : (
                <code className={`block ${codeBg} ${codeText} p-2 rounded text-xs font-mono overflow-x-auto mb-2`}>{children}</code>
              );
            },
            pre: ({ children }) => {
              const preBg = isGreen ? 'bg-green-100' : isRed ? 'bg-red-100' : 'bg-gray-100';
              const preText = isGreen ? 'text-green-800' : isRed ? 'text-red-800' : 'text-gray-800';
              return <pre className={`${preBg} ${preText} p-2 rounded text-xs font-mono overflow-x-auto mb-2`}>{children}</pre>;
            },
            blockquote: ({ children }) => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              const textColor = isGreen ? 'text-green-700' : isRed ? 'text-red-700' : 'text-gray-600';
              return <blockquote className={`border-l-4 ${borderColor} pl-3 italic ${textColor} mb-2`}>{children}</blockquote>;
            },
            a: ({ children, href }) => <a href={href} className="text-primary hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>,
            strong: ({ children }) => <strong className={`font-semibold ${baseHeadingColor}`}>{children}</strong>,
            em: ({ children }) => <em className="italic">{children}</em>,
            hr: () => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              return <hr className={`my-2 ${borderColor}`} />;
            },
            table: ({ children }) => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              return <div className="overflow-x-auto mb-2"><table className={`min-w-full border-collapse border ${borderColor}`}>{children}</table></div>;
            },
            thead: ({ children }) => {
              const bgColor = isGreen ? 'bg-green-100' : isRed ? 'bg-red-100' : 'bg-gray-100';
              return <thead className={bgColor}>{children}</thead>;
            },
            tbody: ({ children }) => <tbody>{children}</tbody>,
            tr: ({ children }) => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              return <tr className={`border-b ${borderColor}`}>{children}</tr>;
            },
            th: ({ children }) => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              return <th className={`border ${borderColor} px-2 py-1 text-left text-xs font-semibold ${baseHeadingColor}`}>{children}</th>;
            },
            td: ({ children }) => {
              const borderColor = isGreen ? 'border-green-300' : isRed ? 'border-red-300' : 'border-gray-300';
              return <td className={`border ${borderColor} px-2 py-1 text-xs ${baseTextColor}`}>{children}</td>;
            },
          }}
        >
          {content}
        </ReactMarkdown>
      </div>
    );
  };

  // Render based on status
  const renderContent = () => {
    switch (prompt.status) {
      case 'init':
        return (
          <>
            <div className="mb-3">
              <MarkdownContent content={prompt.content} />
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleAccept}
                  className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1"
                >
                  <Play size={12} />
                  运行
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
            <div className="mb-3">
              <MarkdownContent content={prompt.content} />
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
            <div className="mb-3 opacity-60 line-through">
              <MarkdownContent content={prompt.content} textColor="text-gray-500" headingColor="text-gray-500" />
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
            <div className="mb-3">
              <MarkdownContent content={prompt.content} />
            </div>
            
            {/* Execution result */}
            {prompt.result && (
              <div className="mt-2 p-2 bg-green-50 rounded-lg border border-green-100">
                <p className="text-xs text-green-700 font-medium mb-1">执行结果:</p>
                <div className="text-xs text-green-600 break-words max-h-32 overflow-y-auto">
                  <MarkdownContent content={prompt.result} className="prose-green" />
                </div>
              </div>
            )}
            
            {/* Error message */}
            {prompt.error && (
              <div className="mt-2 p-2 bg-red-50 rounded-lg border border-red-100">
                <p className="text-xs text-red-700 font-medium mb-1">执行错误:</p>
                <div className="text-xs text-red-600 break-words max-h-32 overflow-y-auto">
                  <MarkdownContent content={prompt.error} className="prose-red" />
                </div>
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

