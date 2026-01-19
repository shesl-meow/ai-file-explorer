/**
 * Annotation and Intent IPC Handlers
 *
 * Handles annotation and intent list operations:
 * - load-intents-from-api, append-annotation-to-csv
 */

import { ipcMain } from 'electron';
import * as fs from 'fs';
import type { AnnotationData, IntentListResponse, IntentRecord } from '../../shared/types';

export function registerAnnotationHandlers(): void {
  // Load intent list from API
  ipcMain.handle('load-intents-from-api', async (_, token: string) => {
    try {
      const INTENT_LIST_ENDPOINT = 'https://api.haitai-social.com/aigc_api/v7/intent_list';

      const response = await fetch(INTENT_LIST_ENDPOINT, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[load-intents-from-api] API error:', response.status, errorText);
        return {
          success: false,
          error: `API request failed: ${response.status} ${errorText}`
        };
      }

      const result = await response.json() as IntentListResponse;

      if (result.success && Array.isArray(result.intents)) {
        // Convert IntentRecord to Intent (id: number -> string)
        const intents = result.intents.map((intent: IntentRecord) => ({
          id: String(intent.id),
          intent_text: intent.intent_text,
        }));
        return { success: true, data: intents };
      } else {
        return { success: false, error: result.error || 'Invalid response format' };
      }
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to load intents from API:', errorMessage);
      return { success: false, error: errorMessage };
    }
  });

  // Append annotation to CSV
  ipcMain.handle('append-annotation-to-csv', async (_, csvPath: string, annotation: AnnotationData) => {
    try {
      // Format CSV line: behaviors,intent_id,intent_text,label
      // Wrap fields in double quotes to handle commas or newlines
      const escapeCsvField = (field: string): string => {
        if (field.includes(',') || field.includes('\n') || field.includes('"')) {
          return `"${field.replace(/"/g, '""')}"`;
        }
        return field;
      };

      const csvLine = `${escapeCsvField(annotation.behaviors)},${escapeCsvField(annotation.intent_id)},${escapeCsvField(annotation.intent_text)},${annotation.label}\n`;

      // Check if file exists, create with header if not
      try {
        await fs.promises.access(csvPath);
      } catch {
        // File doesn't exist, create it with header
        await fs.promises.writeFile(csvPath, 'behaviors,intent_id,intent_text,label\n');
      }

      // Append data
      await fs.promises.appendFile(csvPath, csvLine, 'utf-8');

      return { success: true };
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      console.error('Failed to append annotation to CSV:', errorMessage);
      return { success: false, error: errorMessage };
    }
  });
}
