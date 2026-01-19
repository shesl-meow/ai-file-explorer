/**
 * Network Connections IPC Handlers
 *
 * Handles network connection management:
 * - save-network-connection, remove-network-connection, get-network-connections
 */

import { ipcMain } from 'electron';
import type { NetworkConnection } from '../../shared/types';
import { broadcastToAllWindows } from '../services/broadcastService';

// Network connections storage
let savedConnections: NetworkConnection[] = [];

export function registerNetworkHandlers(): void {
  ipcMain.handle('save-network-connection', async (_, connection: NetworkConnection) => {
    // Check if connection already exists
    const existingIndex = savedConnections.findIndex(c => c.id === connection.id);
    if (existingIndex >= 0) {
      savedConnections[existingIndex] = connection;
    } else {
      savedConnections.push(connection);
    }

    // Broadcast to all windows
    broadcastToAllWindows('network-connections-updated', savedConnections);

    return { success: true };
  });

  ipcMain.handle('remove-network-connection', async (_, connectionId: string) => {
    savedConnections = savedConnections.filter(c => c.id !== connectionId);

    // Broadcast to all windows
    broadcastToAllWindows('network-connections-updated', savedConnections);

    return { success: true };
  });

  ipcMain.handle('get-network-connections', () => {
    return savedConnections;
  });
}

export function getSavedConnections(): NetworkConnection[] {
  return savedConnections;
}
