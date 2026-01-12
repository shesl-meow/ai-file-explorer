/**
 * Unified Task Queue
 *
 * Core logic:
 * 1. Only ONE task can be processing at a time (single-threaded)
 * 2. Execution tasks are FIFO - all must run in order, never dropped
 * 3. Inference tasks can be dropped - only the latest one matters
 * 4. Priority: When processing completes:
 *    a. If there are pending execution tasks, run the first one
 *    b. If no pending executions, run only the LATEST inference (drop older ones)
 *
 * Test case verification:
 * 1. A(inf)->B(exec)->C(exec)->D(inf)->E(inf): A,B,C,E execute, D dropped
 * 2. A(inf)->B(exec)->1.5s->C(inf)->D(inf)->E(inf)->1s->F(inf): A,B,E,F execute, C,D dropped
 * 3. A(exec)->B(inf)->C(inf)->D(exec): A,D,C execute in order, B dropped
 */

import {
  Task,
  TaskType,
  InferenceTask,
  ExecutionTask,
  TaskResult,
  InferenceTaskResult,
  ExecutionTaskResult,
  BehaviorRecord,
  AIPrompt,
  ExecutionStep,
} from '../../shared/types';

// ============================================================================
// Types
// ============================================================================

export interface TaskResultCallback {
  (result: TaskResult): void;
}

export interface StreamingCallback {
  (promptId: string, step: ExecutionStep): void;
}

export interface ExecutionProcessor {
  (
    promptContent: string,
    currentPath: string | undefined,
    onStep: (step: ExecutionStep) => void
  ): Promise<{ success: boolean; data?: string; error?: string }>;
}

export interface InferenceProcessor {
  (behaviors: BehaviorRecord[]): Promise<string>;
}

// ============================================================================
// UnifiedTaskQueue Class
// ============================================================================

export class UnifiedTaskQueue {
  // Pending tasks
  private pendingInferenceTasks: InferenceTask[] = [];
  private pendingExecutionTasks: ExecutionTask[] = [];

  // Processing state
  private isProcessing = false;
  private currentTask: Task | null = null;

  // Callbacks
  private onResult: TaskResultCallback | null = null;
  private onStreaming: StreamingCallback | null = null;

  // Processors
  private inferenceProcessor: InferenceProcessor;
  private executionProcessor: ExecutionProcessor;

  constructor(
    inferenceProcessor: InferenceProcessor,
    executionProcessor: ExecutionProcessor
  ) {
    this.inferenceProcessor = inferenceProcessor;
    this.executionProcessor = executionProcessor;
  }

  /**
   * Set the result callback
   */
  setResultCallback(callback: TaskResultCallback): void {
    this.onResult = callback;
  }

  /**
   * Set the streaming callback
   */
  setStreamingCallback(callback: StreamingCallback): void {
    this.onStreaming = callback;
  }

  /**
   * Generate unique task ID
   */
  private generateTaskId(type: TaskType): string {
    return `${type}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  }

  /**
   * Push an inference task (behavior-to-intent)
   * New inference tasks replace older pending ones when processed
   */
  pushInferenceTask(behaviors: BehaviorRecord[]): string {
    const task: InferenceTask = {
      id: this.generateTaskId('inference'),
      type: 'inference',
      behaviors,
      timestamp: Date.now(),
      status: 'pending',
    };

    // Add to pending (will only use latest when processing)
    this.pendingInferenceTasks.push(task);

    console.log(
      `[UnifiedTaskQueue] Inference task queued: ${task.id}, pending: ${this.pendingInferenceTasks.length}`
    );

    this.tryProcessNext();
    return task.id;
  }

  /**
   * Push an execution task (Claude Agent)
   * Execution tasks are FIFO, never dropped
   */
  pushExecutionTask(
    promptId: string,
    promptContent: string,
    currentPath?: string
  ): string {
    const task: ExecutionTask = {
      id: this.generateTaskId('execution'),
      type: 'execution',
      promptId,
      promptContent,
      currentPath,
      timestamp: Date.now(),
      status: 'pending',
    };

    // Add to FIFO queue
    this.pendingExecutionTasks.push(task);

    console.log(
      `[UnifiedTaskQueue] Execution task queued: ${task.id}, pending: ${this.pendingExecutionTasks.length}`
    );

    this.tryProcessNext();
    return task.id;
  }

  /**
   * Core scheduling logic - try to process the next task
   */
  private async tryProcessNext(): Promise<void> {
    // Already processing
    if (this.isProcessing) {
      console.log('[UnifiedTaskQueue] Already processing, queued');
      return;
    }

    // Select next task based on priority
    const nextTask = this.selectNextTask();
    if (!nextTask) {
      console.log('[UnifiedTaskQueue] No pending tasks');
      return;
    }

    this.isProcessing = true;
    this.currentTask = nextTask;
    nextTask.status = 'processing';

    console.log(
      `[UnifiedTaskQueue] Processing ${nextTask.type} task: ${nextTask.id}`
    );

    try {
      if (nextTask.type === 'inference') {
        await this.processInferenceTask(nextTask);
      } else {
        await this.processExecutionTask(nextTask);
      }
      nextTask.status = 'completed';
    } catch (error) {
      console.error(`[UnifiedTaskQueue] Task ${nextTask.id} failed:`, error);
      nextTask.status = 'failed';
    } finally {
      this.isProcessing = false;
      this.currentTask = null;

      // Continue processing if more tasks pending
      if (
        this.pendingExecutionTasks.length > 0 ||
        this.pendingInferenceTasks.length > 0
      ) {
        // Use setImmediate to avoid stack overflow on long queues
        setImmediate(() => this.tryProcessNext());
      }
    }
  }

  /**
   * Select the next task to process
   * Priority: Execution tasks first (FIFO), then latest inference task (others dropped)
   */
  private selectNextTask(): Task | null {
    // Priority 1: Execution tasks (FIFO)
    if (this.pendingExecutionTasks.length > 0) {
      return this.pendingExecutionTasks.shift()!;
    }

    // Priority 2: Latest inference task (drop older ones)
    if (this.pendingInferenceTasks.length > 0) {
      // Mark older tasks as dropped
      const droppedTasks = this.pendingInferenceTasks.slice(0, -1);
      for (const task of droppedTasks) {
        task.status = 'dropped';
        console.log(`[UnifiedTaskQueue] Inference task dropped: ${task.id}`);
      }

      // Return only the latest
      const latestTask =
        this.pendingInferenceTasks[this.pendingInferenceTasks.length - 1];
      this.pendingInferenceTasks = []; // Clear all
      return latestTask;
    }

    return null;
  }

  /**
   * Process an inference task
   */
  private async processInferenceTask(task: InferenceTask): Promise<void> {
    const { behaviors } = task;

    const promptContent = await this.inferenceProcessor(behaviors);

    if (!promptContent) {
      console.log(
        '[UnifiedTaskQueue] No prompt content generated for inference'
      );
      return;
    }

    const newPrompt: AIPrompt = {
      id: `prompt-${Date.now()}`,
      content: promptContent,
      timestamp: Date.now(),
      status: 'init',
    };

    const result: InferenceTaskResult = {
      type: 'inference',
      taskId: task.id,
      prompt: newPrompt,
      behaviors,
    };

    this.onResult?.(result);
  }

  /**
   * Process an execution task
   */
  private async processExecutionTask(task: ExecutionTask): Promise<void> {
    const { promptId, promptContent, currentPath } = task;

    // Create step callback for streaming
    const onStep = (step: ExecutionStep) => {
      this.onStreaming?.(promptId, step);
    };

    const execResult = await this.executionProcessor(
      promptContent,
      currentPath,
      onStep
    );

    const result: ExecutionTaskResult = {
      type: 'execution',
      taskId: task.id,
      promptId,
      success: execResult.success,
      data: execResult.data,
      error: execResult.error,
    };

    this.onResult?.(result);
  }

  /**
   * Get current queue status
   */
  getStatus() {
    return {
      isProcessing: this.isProcessing,
      currentTaskType: this.currentTask?.type ?? null,
      pendingInferenceCount: this.pendingInferenceTasks.length,
      pendingExecutionCount: this.pendingExecutionTasks.length,
    };
  }

  /**
   * Check if currently processing
   */
  get processing(): boolean {
    return this.isProcessing;
  }
}

// ============================================================================
// Global Instance & API
// ============================================================================

let globalQueue: UnifiedTaskQueue | null = null;

export function initUnifiedTaskQueue(
  inferenceProcessor: InferenceProcessor,
  executionProcessor: ExecutionProcessor
): UnifiedTaskQueue {
  if (!globalQueue) {
    globalQueue = new UnifiedTaskQueue(inferenceProcessor, executionProcessor);
  }
  return globalQueue;
}

export function getUnifiedTaskQueue(): UnifiedTaskQueue | null {
  return globalQueue;
}

// Convenience functions
export function pushInferenceTask(
  behaviors: BehaviorRecord[]
): string | undefined {
  return globalQueue?.pushInferenceTask(behaviors);
}

export function pushExecutionTask(
  promptId: string,
  promptContent: string,
  currentPath?: string
): string | undefined {
  return globalQueue?.pushExecutionTask(promptId, promptContent, currentPath);
}
