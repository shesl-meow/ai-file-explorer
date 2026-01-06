import { useFileStore } from '../store/useFileStore';
import { X, Plus } from 'lucide-react';

export function TabBar() {
  const { tabs, activeTabId, setActiveTab, removeTab, addTab } = useFileStore();

  const handleNewTab = async () => {
    const homeDir = await window.electronAPI.getHomeDir();
    const newTab = {
      id: `tab-${Date.now()}`,
      path: homeDir,
      title: '个人',
    };
    addTab(newTab);
  };

  if (tabs.length <= 1) {
    return null; // Don't show tab bar for single tab
  }

  return (
    <div className="tab-bar flex items-center h-[36px] px-2 border-b border-black/5 titlebar-drag">
      <div className="flex items-center gap-1 titlebar-no-drag">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`group flex items-center gap-2 px-3 py-1.5 rounded-md cursor-pointer transition-colors ${
              activeTabId === tab.id
                ? 'bg-white shadow-sm'
                : 'hover:bg-black/5'
            }`}
          >
            <span className="text-sm truncate max-w-[120px]">{tab.title}</span>
            {tabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeTab(tab.id);
                }}
                className="opacity-0 group-hover:opacity-100 hover:bg-black/10 rounded p-0.5 transition-opacity"
              >
                <X size={12} />
              </button>
            )}
          </div>
        ))}
        
        <button
          onClick={handleNewTab}
          className="p-1.5 rounded-md hover:bg-black/5 transition-colors"
          title="新建标签页"
        >
          <Plus size={14} />
        </button>
      </div>
    </div>
  );
}

