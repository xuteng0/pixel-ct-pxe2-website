// src/lib/api/connection.ts
import { writable } from 'svelte/store';
import { API_ENDPOINTS } from './endpoints';

// Connection status store
export const connectionStatus = writable<'connected' | 'disconnected' | 'connecting'>('connecting');

/**
 * Check if the device is connected by making a simple request to the API
 * @returns Promise<boolean> true if connected, false otherwise
 */
export async function checkConnection(): Promise<boolean> {
  try {
    connectionStatus.set('connecting');

    // Try to fetch firmware version as a lightweight connection test
    const response = await fetch(API_ENDPOINTS.FIRMWARE_VERSION, {
      method: 'GET',
      // Use a short timeout
      signal: AbortSignal.timeout(3000)
    });

    if (response.ok) {
      connectionStatus.set('connected');
      return true;
    } else {
      connectionStatus.set('disconnected');
      return false;
    }
  } catch (error) {
    console.error('Connection check failed:', error);
    connectionStatus.set('disconnected');
    return false;
  }
}

/**
 * Wait for the device to become accessible after reboot
 * @param maxAttempts Maximum number of connection attempts
 * @param delayMs Delay between attempts in milliseconds
 * @param onAttempt Optional callback for each connection attempt
 * @returns Promise<boolean> true if reconnected, false if all attempts failed
 */
export async function waitForConnection(
  maxAttempts = 10,
  delayMs = 2000,
  onAttempt?: (attempt: number, max: number) => void
): Promise<boolean> {
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts++;

    if (onAttempt) {
      onAttempt(attempts, maxAttempts);
    }

    const isConnected = await checkConnection();
    if (isConnected) {
      return true;
    }

    // Wait before the next attempt
    await new Promise(resolve => setTimeout(resolve, delayMs));
  }

  return false;
}

/**
 * Start periodic connection monitoring
 * @param intervalMs Interval between checks in milliseconds
 * @returns Function to stop monitoring
 */
export function startConnectionMonitoring(intervalMs = 10000): () => void {
  const intervalId = setInterval(async () => {
    await checkConnection();
  }, intervalMs);

  return () => {
    clearInterval(intervalId);
  };
}

/**
 * Reboot device and wait for it to come back online
 * @param maxAttempts Maximum number of reconnection attempts
 * @param delayMs Delay between attempts in milliseconds
 * @param onAttempt Optional callback for each reconnection attempt
 * @returns Promise<boolean> true if reboot and reconnection was successful
 */
export async function rebootAndWaitForReconnection(
  maxAttempts = 10,
  delayMs = 2000,
  onAttempt?: (attempt: number, max: number) => void
): Promise<boolean> {
  try {
    // Initiate reboot
    const response = await fetch(API_ENDPOINTS.REBOOT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ action: 'reboot' })
    });

    if (!response.ok) {
      console.error('Failed to initiate reboot:', await response.text());
      return false;
    }

    // Wait for the device to actually go offline (it might take a moment)
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Now wait for it to come back online
    return await waitForConnection(maxAttempts, delayMs, onAttempt);
  } catch (error) {
    console.error('Error in reboot process:', error);
    return false;
  }
}