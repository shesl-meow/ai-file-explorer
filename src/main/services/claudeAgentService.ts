/**
 * Claude Agent Service
 *
 * Handles Claude Agent SDK integration, including:
 * - Dynamic SDK loading
 * - Execution with streaming support
 * - Configuration management
 */

import * as os from 'os';
import * as path from 'path';
import * as fs from 'fs';
import type { ExecutionStep } from '../../shared/types';
import { getConfig } from '../config';

// Dynamic import for ESM modules
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const importDynamic = new Function('modulePath', 'return import(modulePath)');

// Claude Agent SDK
type QueryFunction = typeof import('@anthropic-ai/claude-agent-sdk').query;
let queryFn: QueryFunction | null = null;

async function loadClaudeAgentSDK(): Promise<QueryFunction> {
  if (!queryFn) {
    const sdk = await importDynamic('@anthropic-ai/claude-agent-sdk');
    queryFn = sdk.query;
  }
  return queryFn!;
}

class ClaudeAgentService {
  /**
   * Invoke Claude Agent with streaming support
   */
  async invoke(
    prompt: string,
    currentPath: string | undefined,
    onStep?: (step: ExecutionStep) => void
  ): Promise<{ success: boolean; data?: string; error?: string }> {
    try {
      // Get AI settings from config
      const config = await getConfig();
      const baseUrl = await config.getBaseUrl();
      const apiKey = await config.getApiKey();
      const modelName = await config.getModelName();

      console.log('Using AI settings:', {
        baseUrl,
        apiKey: apiKey ? '***' : '(empty)',
        modelName,
      });

      if (!baseUrl || !apiKey || !modelName) {
        return {
          success: false,
          error: 'Missing AI settings: BASE_URL, API_KEY, or MODEL_NAME. Please configure in AI Settings.'
        };
      }

      // Use current path if provided, otherwise fall back to home directory
      let workingDir = currentPath || os.homedir();
      try {
        const stats = await fs.promises.stat(workingDir);
        if (!stats.isDirectory()) {
          workingDir = path.dirname(workingDir);
        }
      } catch {
        workingDir = os.homedir();
      }

      console.log('Using working directory:', workingDir);

      // Load SDK dynamically
      const query = await loadClaudeAgentSDK();

      const messages: string[] = [];
      const messageCount = await this.processQueryMessages(
        query,
        prompt,
        modelName,
        baseUrl,
        apiKey,
        workingDir,
        messages,
        onStep
      );

      console.log(`\n📊 消息收集完成: 共收到 ${messageCount} 条消息，提取了 ${messages.length} 条文本内容\n`);

      return {
        success: true,
        data: messages.join('\n')
      };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Claude Agent SDK error:', error);
      return { success: false, error: errorMessage };
    }
  }

  private async processQueryMessages(
    query: QueryFunction,
    prompt: string,
    modelName: string,
    baseUrl: string,
    apiKey: string,
    workingDir: string,
    messages: string[],
    onStep?: (step: ExecutionStep) => void
  ): Promise<number> {
    const queryIterator = query({
      prompt,
      options: {
        model: modelName,
        cwd: workingDir,
        permissionMode: 'bypassPermissions',
        allowDangerouslySkipPermissions: true,
        tools: ['Read', 'Write', 'WebFetch', 'Bash', 'Grep', 'Glob', 'Edit'],
        allowedTools: ['Read', 'Write', 'WebFetch', 'Bash', 'Grep', 'Glob', 'Edit'],
        env: {
          ...process.env,
          ANTHROPIC_BASE_URL: baseUrl,
          ANTHROPIC_API_KEY: '',
          ANTHROPIC_AUTH_TOKEN: apiKey,
        },
      }
    });

    let messageCount = 0;

    for await (const message of queryIterator) {
      messageCount++;
      this.processMessage(message, messages, messageCount, onStep);
    }

    return messageCount;
  }

  private processMessage(
    message: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    messages: string[],
    messageCount: number,
    onStep?: (step: ExecutionStep) => void
  ): void {
    const messageInfo: Record<string, unknown> = {
      index: messageCount,
      type: message.type,
    };

    if ('uuid' in message) messageInfo.uuid = (message as { uuid?: string }).uuid;
    if ('session_id' in message) messageInfo.session_id = (message as { session_id?: string }).session_id;

    if (message.type === 'assistant') {
      this.processAssistantMessage(message, messages, messageInfo, messageCount, onStep);
    } else if (message.type === 'result') {
      this.processResultMessage(message, messages, messageInfo, messageCount);
    } else if (message.type === 'system') {
      this.processSystemMessage(message, messageInfo, messageCount);
    } else if (message.type === 'user') {
      this.processUserMessage(message, messageInfo, messageCount, onStep);
    } else {
      console.log(`📨 [${messageCount}] Other Message (${message.type}):`, messageInfo);
    }
  }

  private processAssistantMessage(
    message: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    messages: string[],
    messageInfo: Record<string, unknown>,
    messageCount: number,
    onStep?: (step: ExecutionStep) => void
  ): void {
    const content = message.message.content;
    messageInfo.contentType = Array.isArray(content) ? 'array' : typeof content;

    if (Array.isArray(content)) {
      messageInfo.contentBlocks = content.length;
      for (let i = 0; i < content.length; i++) {
        const block = content[i];
        if ('text' in block && typeof block.text === 'string') {
          const text = block.text;
          messages.push(text);

          onStep?.({
            type: 'text',
            content: text,
            timestamp: Date.now(),
          });

          messageInfo[`block_${i + 1}`] = {
            type: block.type || 'text',
            length: text.length,
            preview: this.truncateText(text, 150),
          };
        } else if ('type' in block) {
          const blockType = (block as { type?: string }).type || 'unknown';

          if (blockType === 'tool_use' && 'name' in block) {
            const toolBlock = block as { name?: string; input?: unknown };
            onStep?.({
              type: 'tool_call',
              content: JSON.stringify(toolBlock.input || {}, null, 2),
              timestamp: Date.now(),
              toolName: toolBlock.name,
            });
          }

          messageInfo[`block_${i + 1}`] = {
            type: blockType,
            hasText: 'text' in block,
          };
        }
      }
    } else if (typeof content === 'string') {
      messages.push(content);
      onStep?.({
        type: 'text',
        content,
        timestamp: Date.now(),
      });
      messageInfo.content = {
        length: content.length,
        preview: this.truncateText(content, 150),
      };
    }
    console.log(`📩 [${messageCount}] Assistant Message:`, messageInfo);
  }

  private processResultMessage(
    message: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    messages: string[],
    messageInfo: Record<string, unknown>,
    messageCount: number
  ): void {
    messageInfo.subtype = message.subtype;
    messageInfo.isError = message.is_error || false;
    messageInfo.duration = message.duration_ms ? `${message.duration_ms}ms` : 'N/A';
    messageInfo.apiDuration = message.duration_api_ms ? `${message.duration_api_ms}ms` : 'N/A';
    messageInfo.numTurns = message.num_turns || 0;
    messageInfo.totalCost = message.total_cost_usd ? `$${message.total_cost_usd.toFixed(6)}` : 'N/A';

    if (message.subtype === 'success') {
      if (message.result) {
        const result = typeof message.result === 'string' ? message.result : String(message.result);
        messages.push(result);
        messageInfo.result = {
          type: typeof message.result,
          length: result.length,
          preview: this.truncateText(result, 150),
        };
        console.log(`✅ [${messageCount}] Result (Success):`, messageInfo);
      } else {
        console.log(`⚠️  [${messageCount}] Result (Success, but empty):`, messageInfo);
      }
    } else {
      messageInfo.errorSubtype = message.subtype;
      console.error(`❌ [${messageCount}] Result (Error):`, messageInfo);
    }
  }

  private processSystemMessage(
    message: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    messageInfo: Record<string, unknown>,
    messageCount: number
  ): void {
    const systemMessage = message as { subtype?: string; [key: string]: unknown };
    messageInfo.subtype = systemMessage.subtype || 'unknown';
    if (systemMessage.subtype === 'compact_boundary' && 'compact_metadata' in systemMessage) {
      messageInfo.compactMetadata = systemMessage.compact_metadata;
    }
    console.log(`🔧 [${messageCount}] System Message:`, messageInfo);
  }

  private processUserMessage(
    message: any, // eslint-disable-line @typescript-eslint/no-explicit-any
    messageInfo: Record<string, unknown>,
    messageCount: number,
    onStep?: (step: ExecutionStep) => void
  ): void {
    const userMessage = message as { content?: unknown; [key: string]: unknown };
    if (Array.isArray(userMessage.content)) {
      messageInfo.contentBlocks = userMessage.content.length;
    }

    if (Array.isArray(userMessage.content)) {
      for (const item of userMessage.content) {
        if (item && typeof item === 'object' && 'type' in item && item.type === 'tool_result') {
          const toolResult = item as { content?: string };
          onStep?.({
            type: 'tool_result',
            content: toolResult.content || '',
            timestamp: Date.now(),
          });
        }
      }
    }

    console.log(`👤 [${messageCount}] User Message:`, messageInfo);
  }

  private truncateText(text: string, maxLength: number = 200): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }
}

export const claudeAgentService = new ClaudeAgentService();
