import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useFileStore } from '../../store/useFileStore';
import { Modal, ModalContent } from '@heroui/react';
import { Settings, Eye, EyeOff } from 'lucide-react';
import { UseMode, Language } from '../../types';

export function AISettingsModal() {
  const { i18n } = useTranslation();
  const { showAISettingsModal, setShowAISettingsModal, aiSettings, saveAISettings, loadAISettings, loadIntentsFromApi } = useFileStore();
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [modelName, setModelName] = useState('');
  const [behaviorApiToken, setBehaviorApiToken] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [showBehaviorToken, setShowBehaviorToken] = useState(false);
  const [saving, setSaving] = useState(false);

  // 使用模式相关状态
  const [useMode, setUseMode] = useState<UseMode>('inference');
  const [annotationCsvPath, setAnnotationCsvPath] = useState('');

  // 语言相关状态
  const [language, setLanguage] = useState<Language>('zh-CN');

  // Check if running in production mode
  const isProduction = import.meta.env.VITE_NODE_ENV === 'production';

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
      // In production mode, always use 'inference' mode
      setUseMode(isProduction ? 'inference' : (aiSettings.useMode || 'inference'));
      setAnnotationCsvPath(aiSettings.annotationCsvPath || '');
      setLanguage(aiSettings.language || 'zh-CN');
    }
  }, [showAISettingsModal, aiSettings, isProduction]);

  const handleSave = async () => {
    setSaving(true);
    try {
      // Use new values if provided, otherwise fall back to existing settings
      const finalBaseUrl = baseUrl || aiSettings?.baseUrl || '';
      const finalApiKey = apiKey || aiSettings?.apiKey || '';
      const finalModelName = modelName || aiSettings?.modelName || '';

      // Validate required fields before saving
      if (!finalBaseUrl || !finalApiKey || !finalModelName) {
        console.error('Missing required settings: baseUrl, apiKey, or modelName');
        return;
      }

      const newSettings = {
        baseUrl: finalBaseUrl,
        apiKey: finalApiKey,
        modelName: finalModelName,
        behaviorApiToken: behaviorApiToken || aiSettings?.behaviorApiToken || '',
        useMode: useMode,
        annotationCsvPath: annotationCsvPath || aiSettings?.annotationCsvPath || '',
        language: language,
      };

      await saveAISettings(newSettings);

      // 如果语言改变，切换 i18n 语言
      if (language !== aiSettings?.language) {
        await i18n.changeLanguage(language);
      }

      // 如果是标注模式，加载意图列表
      if (useMode === 'annotation' && newSettings.behaviorApiToken) {
        await loadIntentsFromApi(newSettings.behaviorApiToken);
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
    setAnnotationCsvPath('');
    setLanguage('zh-CN');
  };

  const handleClose = () => {
    setShowAISettingsModal(false);
    resetForm();
  };

  // Use saved settings as placeholders
  const baseUrlPlaceholder = aiSettings?.baseUrl || '例如: https://api.anthropic.com';
  const apiKeyPlaceholder = aiSettings?.apiKey ? '••••••••' : '输入您的 API 密钥';
  const modelNamePlaceholder = aiSettings?.modelName || '例如: claude-sonnet-4-20250514';
  const behaviorApiTokenPlaceholder = aiSettings?.behaviorApiToken ? '••••••••' : '输入 Behavior2Intent API Token';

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
              <div className="modal-icon-wrapper">
                <Settings size={40} className="text-blue-500 drop-shadow-sm" />
              </div>
              <h2 className="modal-title">AI 设置</h2>
              <p className="modal-description">配置 AI API 和模型设置以启用智能功能。</p>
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
                <p className="text-xs text-slate-400 mt-1">AI API 的基础地址</p>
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showApiKey ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1">您的 API 密钥将安全保存在本地</p>
              </div>

              <div className="modal-input-fix">
                <label>MODEL NAME {aiSettings?.modelName && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                <input
                  type="text"
                  placeholder={modelNamePlaceholder}
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                />
                <p className="text-xs text-slate-400 mt-1">要使用的模型名称</p>
              </div>

              {/* Behavior2Intent API Token - 仅在非生产模式下显示 */}
              {!isProduction && (
                <div className="modal-input-fix">
                  <label>Behavior2Intent API Token {aiSettings?.behaviorApiToken && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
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
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showBehaviorToken ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">用于 behavior2intent API 的 Bearer Token</p>
                </div>
              )}

              {/* 语言选择 */}
              <div className="modal-input-fix">
                <label className="flex items-center gap-2">语言 / Language</label>
                <div className="flex gap-2 mt-2 bg-slate-50 rounded-lg p-1 border border-slate-100">
                  <button
                    type="button"
                    onClick={() => setLanguage('zh-CN')}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                      language === 'zh-CN'
                        ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-800 hover:bg-white/50'
                    }`}
                  >
                    中文
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanguage('en-US')}
                    className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                      language === 'en-US'
                        ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                        : 'text-slate-600 hover:text-slate-800 hover:bg-white/50'
                    }`}
                  >
                    English
                  </button>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  {language === 'zh-CN'
                    ? '当前语言: 中文简体'
                    : 'Current language: English'}
                </p>
              </div>

              {/* 使用模式选择 - 仅在非生产模式下显示 */}
              {!isProduction && (
                <>
                  <div className="modal-input-fix">
                    <label className="flex items-center gap-2">使用模式</label>
                    <div className="flex gap-2 mt-2 bg-slate-50 rounded-lg p-1 border border-slate-100">
                      <button
                        type="button"
                        onClick={() => setUseMode('inference')}
                        className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                          useMode === 'inference'
                            ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                            : 'text-slate-600 hover:text-slate-800 hover:bg-white/50'
                        }`}
                      >
                        推理
                      </button>
                      <button
                        type="button"
                        onClick={() => setUseMode('annotation')}
                        className={`flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                          useMode === 'annotation'
                            ? 'bg-white text-slate-800 shadow-sm ring-1 ring-slate-200'
                            : 'text-slate-600 hover:text-slate-800 hover:bg-white/50'
                        }`}
                      >
                        标注
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 mt-2">
                      {useMode === 'inference'
                        ? '推理模式: 调用 behavior2intent API 进行意图推理'
                        : '标注模式: 手动标注行为序列对应的意图'}
                    </p>
                  </div>

                  {/* 标注模式配置 */}
                  {useMode === 'annotation' && (
                    <div className="modal-input-fix">
                      <label>标注数据输出 CSV 路径 {aiSettings?.annotationCsvPath && <span className="text-green-500 text-xs ml-1">已配置</span>}</label>
                      <input
                        type="text"
                        placeholder={aiSettings?.annotationCsvPath || '例如: /path/to/annotations.csv'}
                        value={annotationCsvPath}
                        onChange={(e) => setAnnotationCsvPath(e.target.value)}
                      />
                      <p className="text-xs text-slate-400 mt-1">标注完成后数据将追加写入此文件。意图列表将从服务端 API 自动加载。</p>
                    </div>
                  )}
                </>
              )}

              <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                <p className="font-semibold mb-1.5 text-slate-700">提示</p>
                <p className="leading-relaxed">这些设置将用于调用 Claude Agent SDK。保存后，新的设置将立即生效。</p>
                {aiSettings?.baseUrl && (
                  <p className="mt-2 text-green-600 font-medium">✓ 当前已有保存的配置</p>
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
              <div className="modal-btn-divider" />
              <button
                className="modal-btn modal-btn-primary"
                onClick={handleSave}
                disabled={saving || (
                  (!baseUrl && !aiSettings?.baseUrl) ||
                  (!apiKey && !aiSettings?.apiKey) ||
                  (!modelName && !aiSettings?.modelName)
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

