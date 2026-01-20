import 'react-i18next';
import type commonZhCN from '../locales/zh-CN/common.json';
import type sidebarZhCN from '../locales/zh-CN/sidebar.json';
import type contextMenuZhCN from '../locales/zh-CN/contextMenu.json';
import type toolbarZhCN from '../locales/zh-CN/toolbar.json';
import type aiZhCN from '../locales/zh-CN/ai.json';
import type modalsZhCN from '../locales/zh-CN/modals.json';
import type filePreviewZhCN from '../locales/zh-CN/filePreview.json';

declare module 'react-i18next' {
  interface CustomTypeOptions {
    defaultNS: 'common';
    resources: {
      common: typeof commonZhCN;
      sidebar: typeof sidebarZhCN;
      contextMenu: typeof contextMenuZhCN;
      toolbar: typeof toolbarZhCN;
      ai: typeof aiZhCN;
      modals: typeof modalsZhCN;
      filePreview: typeof filePreviewZhCN;
    };
  }
}
