import { useFileStore } from '../store/useFileStore';
import { Button, ButtonGroup, Tooltip } from '@heroui/react';
import { 
  ChevronLeft, 
  ChevronRight, 
  LayoutGrid, 
  List, 
  Columns, 
  FolderPlus,
  FilePlus,
  Eye,
  EyeOff,
  RefreshCw
} from 'lucide-react';
import { Breadcrumb } from './Breadcrumb';

// macOS 风格的 Tooltip 样式配置
const tooltipProps = {
  delay: 400,
  closeDelay: 0,
  classNames: {
    base: "before:bg-transparent",
    content: [
      "py-1.5 px-2.5 rounded-lg",
      "text-xs font-medium",
      "bg-zinc-800/95 text-white",
      "shadow-lg shadow-black/20",
      "backdrop-blur-md",
      "border border-white/10",
    ].join(" "),
  },
  motionProps: {
    variants: {
      exit: {
        opacity: 0,
        scale: 0.95,
        transition: { duration: 0.1, ease: "easeIn" }
      },
      enter: {
        opacity: 1,
        scale: 1,
        transition: { duration: 0.15, ease: "easeOut" }
      },
    },
  },
};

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
  } = useFileStore();

  const handleRefresh = async () => {
    if (!currentPath) return;
    setLoading(true);
    const result = await window.electronAPI.readDirectory(currentPath);
    if (result.success && result.data) {
      setFiles(result.data);
    }
    setLoading(false);
  };

  return (
    <div className="flex items-center justify-between px-3 py-2 border-b border-black/5 bg-background/50">
      {/* Navigation buttons */}
      <div className="flex items-center gap-2">
        <ButtonGroup size="sm" variant="flat">
          <Tooltip content="后退" {...tooltipProps}>
            <Button
              isIconOnly
              isDisabled={!canNavigateBack()}
              onPress={navigateBack}
              className="min-w-8"
            >
              <ChevronLeft size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="前进" {...tooltipProps}>
            <Button
              isIconOnly
              isDisabled={!canNavigateForward()}
              onPress={navigateForward}
              className="min-w-8"
            >
              <ChevronRight size={16} />
            </Button>
          </Tooltip>
        </ButtonGroup>

        {/* Breadcrumb */}
        <Breadcrumb />
      </div>

      {/* Right side tools */}
      <div className="flex items-center gap-2">
        {/* Create buttons */}
        <ButtonGroup size="sm" variant="flat">
          <Tooltip content="新建文件夹" {...tooltipProps}>
            <Button
              isIconOnly
              onPress={() => setShowCreateFolderModal(true)}
              className="min-w-8"
            >
              <FolderPlus size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="新建文件" {...tooltipProps}>
            <Button
              isIconOnly
              onPress={() => setShowCreateFileModal(true)}
              className="min-w-8"
            >
              <FilePlus size={16} />
            </Button>
          </Tooltip>
        </ButtonGroup>

        {/* Refresh button */}
        <Tooltip content="刷新" {...tooltipProps}>
          <Button
            isIconOnly
            size="sm"
            variant="flat"
            onPress={handleRefresh}
            className="min-w-8"
          >
            <RefreshCw size={16} />
          </Button>
        </Tooltip>

        {/* Hidden files toggle */}
        <Tooltip content={showHiddenFiles ? '隐藏隐藏文件' : '显示隐藏文件'} {...tooltipProps}>
          <Button
            isIconOnly
            size="sm"
            variant={showHiddenFiles ? 'solid' : 'flat'}
            color={showHiddenFiles ? 'primary' : 'default'}
            onPress={toggleHiddenFiles}
            className="min-w-8"
          >
            {showHiddenFiles ? <Eye size={16} /> : <EyeOff size={16} />}
          </Button>
        </Tooltip>

        {/* View mode buttons */}
        <ButtonGroup size="sm" variant="flat">
          <Tooltip content="图标视图" {...tooltipProps}>
            <Button
              isIconOnly
              variant="flat"
              onPress={() => setViewMode('icons')}
              className={`min-w-8 ${
                viewMode === 'icons'
                  ? 'text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <LayoutGrid size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="列表视图" {...tooltipProps}>
            <Button
              isIconOnly
              variant="flat"
              onPress={() => setViewMode('list')}
              className={`min-w-8 ${
                viewMode === 'list'
                  ? 'text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <List size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="分栏视图" {...tooltipProps}>
            <Button
              isIconOnly
              variant="flat"
              onPress={() => setViewMode('columns')}
              className={`min-w-8 ${
                viewMode === 'columns'
                  ? 'text-gray-900'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Columns size={16} />
            </Button>
          </Tooltip>
        </ButtonGroup>
      </div>
    </div>
  );
}

