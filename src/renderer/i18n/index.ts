import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Import translation files
import zhCNCommon from '../locales/zh-CN/common.json';
import zhCNSidebar from '../locales/zh-CN/sidebar.json';
import zhCNContextMenu from '../locales/zh-CN/contextMenu.json';
import zhCNToolbar from '../locales/zh-CN/toolbar.json';
import zhCNAI from '../locales/zh-CN/ai.json';
import zhCNModals from '../locales/zh-CN/modals.json';
import zhCNFilePreview from '../locales/zh-CN/filePreview.json';

import enUSCommon from '../locales/en-US/common.json';
import enUSSidebar from '../locales/en-US/sidebar.json';
import enUSContextMenu from '../locales/en-US/contextMenu.json';
import enUSToolbar from '../locales/en-US/toolbar.json';
import enUSAI from '../locales/en-US/ai.json';
import enUSModals from '../locales/en-US/modals.json';
import enUSFilePreview from '../locales/en-US/filePreview.json';

// Define resources
const resources = {
  'zh-CN': {
    common: zhCNCommon,
    sidebar: zhCNSidebar,
    contextMenu: zhCNContextMenu,
    toolbar: zhCNToolbar,
    ai: zhCNAI,
    modals: zhCNModals,
    filePreview: zhCNFilePreview,
  },
  'en-US': {
    common: enUSCommon,
    sidebar: enUSSidebar,
    contextMenu: enUSContextMenu,
    toolbar: enUSToolbar,
    ai: enUSAI,
    modals: enUSModals,
    filePreview: enUSFilePreview,
  },
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    ns: 'common',
    defaultNS: 'common',
    lng: 'zh-CN',
    fallbackLng: 'en-US',
    interpolation: {
      escapeValue: false, // React already protects from xss
    },
    react: {
      useSuspense: false,
    },
  });

export default i18n;
