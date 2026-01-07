/**
 * Behavior Prompt Service
 * 
 * 负责将 behaviors 转换为 AI prompts 的服务
 * 采用 Producer-Consumer 模式，确保请求串行执行并自动合并
 */

import { BehaviorRecord, AIPrompt } from '../types';

// ============================================================================
// Types
// ============================================================================

export interface BehaviorPromptProcessor {
  (behaviors: BehaviorRecord[]): Promise<string>;
}

// Store updater interface - will be injected to avoid circular dependency
export interface StoreUpdater {
  getAIPrompts: () => AIPrompt[];
  addAIPrompt: (prompt: AIPrompt) => void;
  updateBehaviors: (behaviors: BehaviorRecord[]) => void;
}

// ============================================================================
// Behavior to Prompt Function (placeholder - will be replaced with network request)
// ============================================================================

export async function behaviorListToPrompt(_behaviors: BehaviorRecord[]): Promise<string> {
  // Simulate network latency (will be replaced with actual API call)
  await new Promise((resolve) => setTimeout(resolve, 5000));
  return 'AI助手placeholder';
}

// ============================================================================
// BehaviorPromptQueue - Core Queue Implementation
// ============================================================================

/**
 * BehaviorPromptQueue - Producer-Consumer pattern for behavior-to-prompt conversion
 * 
 * This queue ensures:
 * 1. Only one behaviorListToPrompt request executes at a time
 * 2. When multiple behaviors are queued during execution, only the latest one is processed
 * 3. No behaviors are lost - the most recent state is always processed
 */
export class BehaviorPromptQueue {
  private queue: BehaviorRecord[][] = [];
  private isProcessing = false;
  private processor: BehaviorPromptProcessor;
  private storeUpdater: StoreUpdater | null = null;

  constructor(processor: BehaviorPromptProcessor) {
    this.processor = processor;
  }

  /**
   * Set the store updater (called once when store is ready)
   */
  setStoreUpdater(updater: StoreUpdater): void {
    this.storeUpdater = updater;
  }

  /**
   * Producer: Append behaviors to the queue and trigger consumption
   * This is fire-and-forget - producer doesn't wait for processing
   */
  push(behaviors: BehaviorRecord[]): void {
    this.queue.push(behaviors);
    this.tryConsume();
  }

  /**
   * Consumer: Process the queue if not already processing
   */
  private async tryConsume(): Promise<void> {
    // If already processing, the current processor will handle remaining items
    if (this.isProcessing) {
      return;
    }

    // Get and clear all items, use the last one (most recent state)
    const allItems = this.getAndClear();
    if (allItems.length === 0) {
      return;
    }

    // Use the last item (most recent behaviors)
    const latestBehaviors = allItems[allItems.length - 1];

    this.isProcessing = true;
    try {
      const prompt = await this.processor(latestBehaviors);
      
      // Update store directly via injected updater
      if (this.storeUpdater) {
        const newPrompt: AIPrompt = {
          id: `prompt-${Date.now()}`,
          content: prompt,
          timestamp: Date.now(),
          status: 'init',
        };
        this.storeUpdater.addAIPrompt(newPrompt);
        this.storeUpdater.updateBehaviors(latestBehaviors);
      }
    } finally {
      this.isProcessing = false;
      // Check if more items were added during processing
      if (this.queue.length > 0) {
        this.tryConsume();
      }
    }
  }

  /**
   * Get all items and clear the queue atomically
   */
  private getAndClear(): BehaviorRecord[][] {
    const items = this.queue;
    this.queue = [];
    return items;
  }

  /**
   * Check if currently processing
   */
  get processing(): boolean {
    return this.isProcessing;
  }

  /**
   * Get current queue length
   */
  get queueLength(): number {
    return this.queue.length;
  }
}

// ============================================================================
// Global Queue Instance & API
// ============================================================================

// Singleton queue instance
let globalQueue: BehaviorPromptQueue | null = null;

/**
 * Initialize the global behavior prompt queue
 * Should be called once when the app starts
 */
export function initBehaviorPromptQueue(
  processor: BehaviorPromptProcessor = behaviorListToPrompt
): BehaviorPromptQueue {
  if (!globalQueue) {
    globalQueue = new BehaviorPromptQueue(processor);
  }
  return globalQueue;
}

/**
 * Get the global queue instance
 */
export function getBehaviorPromptQueue(): BehaviorPromptQueue | null {
  return globalQueue;
}

/**
 * Connect the queue to the store
 * This should be called after the store is created
 */
export function connectQueueToStore(updater: StoreUpdater): void {
  const queue = initBehaviorPromptQueue();
  queue.setStoreUpdater(updater);
}

/**
 * Push behaviors to the queue (Producer API)
 * This is the main entry point for producing behavior updates
 */
export function pushBehaviors(behaviors: BehaviorRecord[]): void {
  const queue = initBehaviorPromptQueue();
  queue.push(behaviors);
}

/**
 * Reset the global queue (for testing)
 */
export function resetBehaviorPromptQueue(): void {
  globalQueue = null;
}

// ============================================================================
// Testing Utilities
// ============================================================================

/**
 * Create an isolated queue instance for testing
 * This doesn't affect the global queue
 */
export function createTestQueue(
  processor: BehaviorPromptProcessor,
  storeUpdater?: StoreUpdater
): BehaviorPromptQueue {
  const queue = new BehaviorPromptQueue(processor);
  if (storeUpdater) {
    queue.setStoreUpdater(storeUpdater);
  }
  return queue;
}

