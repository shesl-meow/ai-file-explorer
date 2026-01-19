/**
 * Menu Builder
 *
 * Constructs and manages the application menu.
 * Handles menu templates and menu events.
 */

import { Menu, BrowserWindow } from 'electron';
import * as os from 'os';
import * as path from 'path';
import { createWindow } from './windowManager';

/**
 * Build and set the application menu
 */
export function createMenu(): void {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: 'AI File Explorer',
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: '文件',
      submenu: [
        {
          label: '新建窗口',
          accelerator: 'CmdOrCtrl+N',
          click: () => createWindow(),
        },
        {
          label: '新建标签页',
          accelerator: 'CmdOrCtrl+T',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('new-tab');
            }
          },
        },
        { type: 'separator' },
        {
          label: '新建文件夹',
          accelerator: 'CmdOrCtrl+Shift+N',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('create-folder');
            }
          },
        },
        {
          label: '新建文件',
          accelerator: 'CmdOrCtrl+Shift+F',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('create-file');
            }
          },
        },
        { type: 'separator' },
        {
          label: '连接服务器...',
          accelerator: 'CmdOrCtrl+K',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('connect-server');
            }
          },
        },
        { type: 'separator' },
        { role: 'close' },
      ],
    },
    {
      label: '编辑',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'delete' },
        { role: 'selectAll' },
      ],
    },
    {
      label: '显示',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: '前往',
      submenu: [
        {
          label: '返回',
          accelerator: 'CmdOrCtrl+[',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-back');
            }
          },
        },
        {
          label: '前进',
          accelerator: 'CmdOrCtrl+]',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-forward');
            }
          },
        },
        { type: 'separator' },
        {
          label: '个人',
          accelerator: 'CmdOrCtrl+Shift+H',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', os.homedir());
            }
          },
        },
        {
          label: '桌面',
          accelerator: 'CmdOrCtrl+Shift+D',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Desktop'));
            }
          },
        },
        {
          label: '下载',
          accelerator: 'CmdOrCtrl+Shift+L',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Downloads'));
            }
          },
        },
        {
          label: '文稿',
          accelerator: 'CmdOrCtrl+Shift+O',
          click: () => {
            const focusedWindow = BrowserWindow.getFocusedWindow();
            if (focusedWindow) {
              focusedWindow.webContents.send('navigate-to', path.join(os.homedir(), 'Documents'));
            }
          },
        },
      ],
    },
    {
      label: '窗口',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { role: 'front' },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}
