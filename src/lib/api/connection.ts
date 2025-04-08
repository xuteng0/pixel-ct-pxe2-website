// src/lib/api/connection.ts
import { writable, get } from 'svelte/store';
import { API_ENDPOINTS } from './endpoints';

// Connection status store
export const connectionStatus = writable<'connected' | 'disconnected' | 'connecting'>('connecting');

// Track in-flight connection checks to prevent duplicate state changes
let checkInProgress = false;

/**
 * Check if the device is connected by pinging the API
 * @param forceStatusUpdate Force the connection status to update even if already set
 * @returns Promise<boolean> true if connected, false otherwise
 */
export async function checkConnection(forceStatusUpdate = false): Promise<boolean> {
  // Don't change status to "connecting" if we're already in that state or if a check is in progress
  const currentStatus = get(connectionStatus);

  // Prevent multiple simultaneous checks
  if (checkInProgress) {
    return currentStatus === 'connected';
  }

  try {
    checkInProgress = true;

    // Only set to connecting if we're forcing an update or if we're disconnected
    if (forceStatusUpdate || currentStatus === 'disconnected') {
      connectionStatus.set('connecting');
    }

    // Use the dedicated ping endpoint for connection checking
    const response = await fetch(API_ENDPOINTS.PING, {
      method: 'GET',
      // Use a short timeout for quick feedback
      signal: AbortSignal.timeout(2000),
      headers: {
        // Prevent caching
        'Cache-Control': 'no-cache, no-store',
        'Pragma': 'no-cache'
      }
    });

    if (response.ok) {
      // Only update the status if it's changed
      if (currentStatus !== 'connected') {
        connectionStatus.set('connected');
      }
      return true;
    } else {
      // Only update the status if it's changed
      if (currentStatus !== 'disconnected') {
        connectionStatus.set('disconnected');
      }
      return false;
    }
  } catch (error) {
    console.error('Connection check failed:', error);
    // Only update the status if it's changed
    if (currentStatus !== 'disconnected') {
      connectionStatus.set('disconnected');
    }
    return false;
  } finally {
    checkInProgress = false;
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

    // Force status updates during reconnection attempts for better feedback
    const isConnected = await checkConnection(true);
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
  // Do an initial check with forced update
  checkConnection(true);

  const intervalId = setInterval(() => {
    // Regular checks should not force status updates
    checkConnection(false);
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
// export async function rebootAndWaitForReconnection(
//   maxAttempts = 10,
//   delayMs = 2000,
//   onAttempt?: (attempt: number, max: number) => void
// ): Promise<boolean> {
//   try {
//     // Initiate reboot
//     const response = await fetch(API_ENDPOINTS.REBOOT, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json'
//       },
//       body: JSON.stringify({ action: 'reboot' })
//     });

//     if (!response.ok) {
//       console.error('Failed to initiate reboot:', await response.text());
//       return false;
//     }

//     // Explicitly set status to disconnected
//     connectionStatus.set('disconnected');

//     // Wait for the device to actually go offline (it might take a moment)
//     await new Promise(resolve => setTimeout(resolve, 2000));

//     // Now wait for it to come back online
//     return await waitForConnection(maxAttempts, delayMs, onAttempt);
//   } catch (error) {
//     console.error('Error in reboot process:', error);
//     return false;
//   }
// }