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
          <Tooltip content="后退" delay={500}>
            <Button
              isIconOnly
              isDisabled={!canNavigateBack()}
              onPress={navigateBack}
              className="min-w-8"
            >
              <ChevronLeft size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="前进" delay={500}>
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
          <Tooltip content="新建文件夹" delay={500}>
            <Button
              isIconOnly
              onPress={() => setShowCreateFolderModal(true)}
              className="min-w-8"
            >
              <FolderPlus size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="新建文件" delay={500}>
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
        <Tooltip content="刷新" delay={500}>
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
        <Tooltip content={showHiddenFiles ? '隐藏隐藏文件' : '显示隐藏文件'} delay={500}>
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
          <Tooltip content="图标视图" delay={500}>
            <Button
              isIconOnly
              color={viewMode === 'icons' ? 'primary' : 'default'}
              variant={viewMode === 'icons' ? 'solid' : 'flat'}
              onPress={() => setViewMode('icons')}
              className="min-w-8"
            >
              <LayoutGrid size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="列表视图" delay={500}>
            <Button
              isIconOnly
              color={viewMode === 'list' ? 'primary' : 'default'}
              variant={viewMode === 'list' ? 'solid' : 'flat'}
              onPress={() => setViewMode('list')}
              className="min-w-8"
            >
              <List size={16} />
            </Button>
          </Tooltip>
          <Tooltip content="分栏视图" delay={500}>
            <Button
              isIconOnly
              color={viewMode === 'columns' ? 'primary' : 'default'}
              variant={viewMode === 'columns' ? 'solid' : 'flat'}
              onPress={() => setViewMode('columns')}
              className="min-w-8"
            >
              <Columns size={16} />
            </Button>
          </Tooltip>
        </ButtonGroup>
      </div>
    </div>
  );
}

