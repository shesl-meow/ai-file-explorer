import { useState, useEffect } from 'react';
import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { Settings, Eye, EyeOff, FileText } from 'lucide-react';
import { UseMode } from '../../types';

export function AISettingsModal() {
  const { showAISettingsModal, setShowAISettingsModal, aiSettings, saveAISettings, loadAISettings, loadIntentsFromCsv } = useFileStore();
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('');
  const [behaviorApiToken, setBehaviorApiToken] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showBehaviorToken, setShowBehaviorToken] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // 使用模式相关状态
  const [useMode, setUseMode] = useState<UseMode>('inference');
  const [intentsCsvPath, setIntentsCsvPath] = useState('');
  const [annotationCsvPath, setAnnotationCsvPath] = useState('');

  // Load settings when modal opens
  useEffect(() => {
    if (showAISettingsModal) {
      // Always load fresh settings from storage when modal opens
      loadAISettings();
    }
  }, [showAISettingsModal, loadAISettings]);

  // Update form values when aiSettings changes
  useEffect(() => {
    if (showAISettingsModal && aiSettings) {
      setBaseUrl(aiSettings.baseUrl || '');
      setApiKey(aiSettings.apiKey || '');
      setModelName(aiSettings.modelName || '');
      setBehaviorApiToken(aiSettings.behaviorApiToken || '');
      setUseMode(aiSettings.useMode || 'inference');
      setIntentsCsvPath(aiSettings.intentsCsvPath || '');
      setAnnotationCsvPath(aiSettings.annotationCsvPath || '');
    }
  }, [showAISettingsModal, aiSettings]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const newSettings = {
        baseUrl: baseUrl || aiSettings?.baseUrl || '',
        apiKey: apiKey || aiSettings?.apiKey || '',
        modelName: modelName || aiSettings?.modelName || '',
        behaviorApiToken: behaviorApiToken || aiSettings?.behaviorApiToken || '',
        useMode: useMode,
        intentsCsvPath: intentsCsvPath || aiSettings?.intentsCsvPath || '',
        annotationCsvPath: annotationCsvPath || aiSettings?.annotationCsvPath || '',
      };
      
      await saveAISettings(newSettings);
      
      // 如果是标注模式，加载意图列表
      if (useMode === 'annotation' && newSettings.intentsCsvPath) {
        await loadIntentsFromCsv(newSettings.intentsCsvPath);
      }
      
      handleClose();
    } catch (error) {
      console.error('Failed to save AI settings:', error);
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setBaseUrl('');
    setApiKey('');
    setModelName('');
    setBehaviorApiToken('');
    setShowApiKey(false);
    setShowBehaviorToken(false);
    setUseMode('inference');
    setIntentsCsvPath('');
    setAnnotationCsvPath('');
  };

  const handleClose = () => {
    setShowAISettingsModal(false);
    resetForm();
  };

  // Use saved settings as placeholders
  const baseUrlPlaceholder = aiSettings?.baseUrl || '例如: https://api.anthropic.com';
  const apiKeyPlaceholder = aiSettings?.apiKey ? '••••••••' : '输入您的 API 密钥';
  const modelNamePlaceholder = aiSettings?.modelName || '例如: claude-sonnet-4-20250514';
  const behaviorApiTokenPlaceholder = aiSettings?.behaviorApiToken ? '••••••••' : '输入 Behavior API Token';

  return (
    <Modal
      isOpen={showAISettingsModal}
      onOpenChange={(open) => {
        if (!open) handleClose();
      }}
      portalContainer={document.body}
      hideCloseButton
      classNames={{
        wrapper: "modal-wrapper-fix",
        backdrop: "modal-backdrop-fix",
        base: "modal-base-fix modal-base-fix-md",
      }}
    >
      <ModalContent>
        {() => (
          <>
            <div className="modal-header-fix">
              <Settings size={20} className="text-[#006FEE]" />
              AI 设置
            </div>
            <div className="modal-body-fix space-y-4">
              <div className="modal-input-fix">
                <label>Base URL (Anthropic Style) {aiSettings?.baseUrl && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                <input
                  type="text"
                  placeholder={baseUrlPlaceholder}
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">AI API 的基础地址</p>
              </div>

              <div className="modal-input-fix">
                <label>API KEY (Authropic Style) {aiSettings?.apiKey && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                <div className="relative">
                  <input
                    type={showApiKey ? "text" : "password"}
                    placeholder={apiKeyPlaceholder}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">您的 API 密钥将安全保存在本地</p>
              </div>

              <div className="modal-input-fix">
                <label>MODEL NAME {aiSettings?.modelName && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                <input
                  type="text"
                  placeholder={modelNamePlaceholder}
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                />
                <p className="text-xs text-gray-400 mt-1">要使用的模型名称</p>
              </div>

              <div className="modal-input-fix">
                <label>Behavior API Token {aiSettings?.behaviorApiToken && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                <div className="relative">
                  <input
                    type={showBehaviorToken ? "text" : "password"}
                    placeholder={behaviorApiTokenPlaceholder}
                    value={behaviorApiToken}
                    onChange={(e) => setBehaviorApiToken(e.target.value)}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBehaviorToken(!showBehaviorToken)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showBehaviorToken ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">用于 behavior2intent API 的 Bearer Token</p>
              </div>

              {/* 使用模式选择 */}
              <div className="modal-input-fix">
                <label className="flex items-center gap-2">使用模式</label>
                <div className="flex gap-2 mt-2 bg-gray-50 rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setUseMode('inference')}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                      useMode === 'inference'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    推理
                  </button>
                  <button
                    type="button"
                    onClick={() => setUseMode('annotation')}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                      useMode === 'annotation'
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-600 hover:text-gray-900'
                    }`}
                  >
                    标注
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1">
                  {useMode === 'inference' 
                    ? '推理模式: 调用 behavior2intent API 进行意图推理' 
                    : '标注模式: 手动标注行为序列对应的意图'}
                </p>
              </div>

              {/* 标注模式配置 */}
              {useMode === 'annotation' && (
                <>
                  <div className="modal-input-fix">
                    <label>意图内容 CSV 路径 {aiSettings?.intentsCsvPath && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                    <input
                      type="text"
                      placeholder={aiSettings?.intentsCsvPath || '例如: /path/to/intents.csv'}
                      value={intentsCsvPath}
                      onChange={(e) => setIntentsCsvPath(e.target.value)}
                    />
                    <p className="text-xs text-gray-400 mt-1">每行一个意图内容的 CSV 文件路径</p>
                  </div>

                  <div className="modal-input-fix">
                    <label>标注数据输出 CSV 路径 {aiSettings?.annotationCsvPath && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                    <input
                      type="text"
                      placeholder={aiSettings?.annotationCsvPath || '例如: /path/to/annotations.csv'}
                      value={annotationCsvPath}
                      onChange={(e) => setAnnotationCsvPath(e.target.value)}
                    />
                    <p className="text-xs text-gray-400 mt-1">标注完成后数据将追加写入此文件</p>
                  </div>
                </>
              )}

              <div className="text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                <p className="font-medium mb-1">提示:</p>
                <p>这些设置将用于调用 Claude Agent SDK。保存后，新的设置将立即生效。</p>
                {aiSettings?.baseUrl && (
                  <p className="mt-1 text-green-600">✓ 当前已有保存的配置</p>
                )}
              </div>
            </div>
            <div className="modal-footer-fix">
              <button 
                className="modal-btn modal-btn-secondary"
                onClick={handleClose}
              >
                取消
              </button>
              <button 
                className="modal-btn modal-btn-primary"
                onClick={handleSave}
                disabled={saving || (
                  !baseUrl && !aiSettings?.baseUrl ||
                  !apiKey && !aiSettings?.apiKey ||
                  !modelName && !aiSettings?.modelName
                )}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}

