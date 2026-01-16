import { useFileStore } from '../store/useFileStore';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RefreshCw,
  Search
} from 'lucide-react';
import { Breadcrumb } from './Breadcrumb';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AIPrompt } from '../types';

export function Toolbar() {
  const {
    viewMode,
    setViewMode,
    navigateBack,
    navigateForward,
    canNavigateBack,
    canNavigateForward,
    showHiddenFiles,
    toggleHiddenFiles,
    setShowCreateFolderModal,
    setShowCreateFileModal,
    currentPath,
    setFiles,
    setLoading,
    addAIPrompt,
    queuePromptExecution,
    setFocusPromptId,
  } = useFileStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);

  const handleRefresh = async () => {
    if (!currentPath) return;
    setLoading(true);
    const result = await window.electronAPI.readDirectory(currentPath);
    if (result.success && result.data) {
      setFiles(result.data);
    }
    setLoading(false);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const query = searchQuery.trim();
    if (!query) return;

    // 创建新的 AI Prompt
    const prompt: AIPrompt = {
      id: `prompt-${Date.now()}`,
      content: `搜索文件在哪里: ${query}`,
      timestamp: Date.now(),
      status: 'init',
    };

    // 添加 prompt
    addAIPrompt(prompt);

    // 将 AIPanel focus 到这个新的 prompt
    setFocusPromptId(prompt.id);

    // 自动触发执行
    await queuePromptExecution(prompt.id);

    // 清空搜索框并收缩
    setSearchQuery('');
    setIsSearchExpanded(false);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    // 防止回车键事件冒泡到文件视图
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const form = (e.target as HTMLInputElement).closest('form');
      if (form) {
        form.dispatchEvent(new Event('submit', { bubbles: true }));
      }
    }
  };

  return (
    <div className="h-14 border-b border-slate-100 flex items-center justify-between px-6 bg-white/80 backdrop-blur-md sticky top-0 z-10">
      {/* Navigation buttons */}
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-3">
          <button
            disabled={!canNavigateBack()}
            onClick={navigateBack}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            disabled={!canNavigateForward()}
            onClick={navigateForward}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        {/* Breadcrumb */}
        <Breadcrumb />
      </div>

      {/* Right side tools */}
      <div className="flex items-center gap-3">
        {/* Search input */}
        <form onSubmit={handleSearch} className="flex items-center">
          <AnimatePresence mode="wait">
            {isSearchExpanded ? (
              <motion.div
                key="search-input"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 'auto', opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="relative"
              >
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 pointer-events-none z-10"
                />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onBlur={() => {
                    if (!searchQuery.trim()) {
                      setIsSearchExpanded(false);
                    }
                  }}
                  onKeyDown={handleSearchKeyDown}
                  placeholder="Search..."
                  className="pl-9 pr-4 py-1.5 w-64 text-sm border border-slate-200 rounded-lg
                           focus:outline-none focus:border-blue-400
                           bg-white text-slate-700 placeholder-slate-400"
                />
              </motion.div>
            ) : (
              <motion.button
                key="search-button"
                type="button"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                onClick={() => setIsSearchExpanded(true)}
                className="p-2 hover:bg-slate-100 rounded-xl text-slate-500"
                title="搜索"
              >
                <Search size={16} />
              </motion.button>
            )}
          </AnimatePresence>
        </form>
        
        <button
          onClick={toggleHiddenFiles}
          className="p-2 hover:bg-slate-100 rounded-xl text-slate-500"
          title={showHiddenFiles ? '隐藏隐藏文件' : '显示隐藏文件'}
        >
          {showHiddenFiles ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
        <button
          onClick={handleRefresh}
          className="p-2 hover:bg-slate-100 rounded-xl text-slate-500"
          title="刷新"
        >
          <RefreshCw size={16} />
        </button>
      </div>
    </div>
  );
}

