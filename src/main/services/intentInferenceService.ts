/**
 * Intent Inference Service (Main Process)
 *
 * 负责从 behaviors 推理意图的服务
 * 通过调用 Behavior2Intent API 将用户行为序列转换为用户意图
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

export interface IntentInferenceProcessor {
  (behaviors: BehaviorRecord[]): Promise<string>;
}

// Callback interface for when an intent is inferred
export interface IntentResultCallback {
  (data: { prompt: AIPrompt; behaviors: BehaviorRecord[] }): void;
}

// Settings provider type
export type SettingsProvider = () => Promise<AISettings | null>;

// Global settings provider reference
let globalSettingsProvider: SettingsProvider | null = null;

/**
 * Set the AISettings provider function
 */
export function setSettingsProvider(provider: SettingsProvider): void {
  globalSettingsProvider = provider;
}

// ============================================================================
// Intent Inference Function - Network Request Implementation
// ============================================================================

export async function inferIntentFromBehaviors(behaviors: BehaviorRecord[]): Promise<string> {
  console.log('[intentInference] behaviors: ', behaviors);
  // Get token from aiSettings
  const aiSettings = await globalSettingsProvider?.();
  const token = aiSettings?.behaviorApiToken;
  const useMode = aiSettings?.useMode;

  if (!token) {
    console.warn('[intentInference] No behaviorApiToken configured, returning placeholder');
    return 'AI助手placeholder - 请配置 Behavior2Intent API Token';
  }

  if (useMode === 'annotation') {
    console.log('[intentInference] Annotation mode, 标注模式下不进行意图推理');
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
      console.error('[intentInference] API error:', response.status, errorText);
      throw new Error(`API request failed: ${response.status} ${errorText}`);
    }

    const result = await response.json() as Behavior2IntentResponse;
    return result.intent;
  } catch (error) {
    console.error('[intentInference] Network error:', error);
    throw error;
  }
}
