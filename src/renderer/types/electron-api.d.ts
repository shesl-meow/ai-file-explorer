/**
 * Electron API Type Definitions
 *
 * Defines the shape of the electronAPI object exposed via contextBridge.
 * This provides type safety for all IPC communications with the main process.
 */

import type {
  ElectronAPI,
  BehaviorRecord,
  NetworkConnection,
  AISettings,
  AnnotationData,
  AIPrompt,
  ExecutionStep,
} from '../types';

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};
