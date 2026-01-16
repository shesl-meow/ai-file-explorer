/**
 * Behavior Prompt Service (Main Process)
 *
 * 负责将 behaviors 转换为 AI prompts 的服务
 * 采用 Producer-Consumer 模式，确保请求串行执行并自动合并
 */

import {
  BehaviorRecord,
  AIPrompt,
  AISettings,
  Behavior2IntentRequest,
  Behavior2IntentResponse
} from '../../shared/types';
import { getBuildTimeConfig } from '../config';

// ============================================================================
// Types
// ============================================================================

export interface BehaviorPromptProcessor {
  (behaviors: BehaviorRecord[]): Promise<string>;
}

// Callback interface for when a prompt is generated
export interface PromptResultCallback {
  (data: { prompt: AIPrompt; behaviors: BehaviorRecord[] }): void;
}

// AISettings getter
export type AISettingsGetter = () => Promise<AISettings | null>;

// Global settings getter reference
let globalAISettingsGetter: AISettingsGetter | null = null;

/**
 * Set the AISettings getter function
 */
export function setAISettingsGetter(getter: AISettingsGetter): void {
  globalAISettingsGetter = getter;
}

// ============================================================================
// Behavior to Prompt Function - Network Request Implementation
// ============================================================================

export async function behaviorListToPrompt(behaviors: BehaviorRecord[]): Promise<string> {
  console.log('behaviorListToPrompt: ', behaviors);
  // Get token from aiSettings
  const aiSettings = await globalAISettingsGetter?.();
  const token = aiSettings?.behaviorApiToken;
  const useMode = aiSettings?.useMode;

  if (!token) {
    console.warn('[behaviorListToPrompt] No behaviorApiToken configured, returning placeholder');
    return 'AI助手placeholder - 请配置 Behavior2Intent API Token';
  }

  if (useMode === 'annotation') {
    console.log('[behaviorListToPrompt] Annotation mode, 标注模式下不进行意图推理');
    return '';
  }

  try {
    // Get the API endpoint from build-time configuration
    const buildConfig = getBuildTimeConfig();
    const endpoint = buildConfig.BEHAVIOR_API_ENDPOINT;

    const requestBody: Behavior2IntentRequest = { behaviors };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('[behaviorListToPrompt] API error:', response.status, errorText);
      throw new Error(`API request failed: ${response.status} ${errorText}`);
    }
    
    const result = await response.json() as Behavior2IntentResponse;
    return result.intent;
  } catch (error) {
    console.error('[behaviorListToPrompt] Network error:', error);
    throw error;
  }
}

// ============================================================================
// BehaviorPromptQueue - Core Queue Implementation
// ============================================================================

export class BehaviorPromptQueue {
  private queue: BehaviorRecord[][] = [];
  private isProcessing = false;
  private processor: BehaviorPromptProcessor;
  private onResult: PromptResultCallback | null = null;

  constructor(processor: BehaviorPromptProcessor) {
    this.processor = processor;
  }

  /**
   * Set the result callback
   */
  setResultCallback(callback: PromptResultCallback): void {
    this.onResult = callback;
  }

  /**
   * Producer: Append behaviors to the queue and trigger consumption
   */
  push(behaviors: BehaviorRecord[]): void {
    this.queue.push(behaviors);
    this.tryConsume();
  }

  /**
   * Consumer: Process the queue if not already processing
   */
  private async tryConsume(): Promise<void> {
    if (this.isProcessing) {
      return;
    }

    const allItems = this.getAndClear();
    if (allItems.length === 0) {
      return;
    }

    const latestBehaviors = allItems[allItems.length - 1];

    this.isProcessing = true;
    try {
      const promptContent = await this.processor(latestBehaviors);

      if (!promptContent) {
        console.log('[BehaviorPromptQueue] No prompt content generated');
        return;
      }
      
      if (this.onResult) {
        const newPrompt: AIPrompt = {
          id: `prompt-${Date.now()}`,
          content: promptContent,
          timestamp: Date.now(),
          status: 'init',
        };
        this.onResult({ prompt: newPrompt, behaviors: latestBehaviors });
      }
    } catch (error) {
      console.error('[BehaviorPromptQueue] Processing error:', error);
    } finally {
      this.isProcessing = false;
      if (this.queue.length > 0) {
        this.tryConsume();
      }
    }
  }

  private getAndClear(): BehaviorRecord[][] {
    const items = this.queue;
    this.queue = [];
    return items;
  }

  get processing(): boolean {
    return this.isProcessing;
  }
}

// ============================================================================
// Global Queue Instance & API
// ============================================================================

let globalQueue: BehaviorPromptQueue | null = null;

export function initBehaviorPromptQueue(
  processor: BehaviorPromptProcessor = behaviorListToPrompt
): BehaviorPromptQueue {
  if (!globalQueue) {
    globalQueue = new BehaviorPromptQueue(processor);
  }
  return globalQueue;
}

export function getBehaviorPromptQueue(): BehaviorPromptQueue | null {
  return globalQueue;
}

export function pushBehaviors(behaviors: BehaviorRecord[]): void {
  const queue = initBehaviorPromptQueue();
  queue.push(behaviors);
}

