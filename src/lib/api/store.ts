// src/lib/api/store.ts
import { writable } from 'svelte/store';
import { api } from './client';
import { connectionStatus } from './connection';
import type { AppSettings, ProductionSettings } from './types';

// Create writable stores for our data
export const appSettings = writable<AppSettings | null>(null);
export const productionSettings = writable<ProductionSettings | null>(null);
export const firmwareVersion = writable<string>('Loading...');

// Create error status store
export const error = writable<string | null>(null);

// Add a global isUpdating store
export const isUpdating = writable<boolean>(false);

// Enable debug mode to log all API requests and responses
const DEBUG_API = true;

// Helper function to pretty-print JSON
function prettyPrintJSON(obj: any, label: string): void {
  if (DEBUG_API) {
    console.group(`📡 ${label}`);
    console.log(JSON.stringify(obj, null, 2));
    console.groupEnd();
  }
}

// Helper to handle API requests safely
async function safeApiCall<T>(
  apiCall: () => Promise<T>,
  errorMessage: string,
  operationName: string = 'API Call'
): Promise<T | null> {
  isUpdating.set(true); // Set isUpdating to true when the API call starts
  error.set(null);

  if (DEBUG_API) {
    console.log(`🔄 Starting: ${operationName}`);
  }

  try {
    const result = await apiCall();

    // Log the result
    prettyPrintJSON(result, `Response: ${operationName}`);

    return result;
  } catch (err: any) {
    console.error(`❌ ${errorMessage}`, err);
    error.set(err.message || errorMessage);
    return null;
  } finally {
    isUpdating.set(false); // Set isUpdating to false when the API call completes

    if (DEBUG_API) {
      console.log(`✅ Completed: ${operationName}`);
    }
  }
}

/**
 * Deep merge two objects, including nested objects.
 * @param target The target object to merge into.
 * @param source The source object to merge from.
 * @returns A new object with merged properties.
 */
function deepMerge<T extends object>(target: T, source: Partial<T>): T {
  const result = structuredClone(target); // Make a safe deep copy

  for (const key in source) {
    // Only update if the key exists in the target
    if (key in result) {
      const value = source[key];
      const current = result[key];

      if (
        value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        current &&
        typeof current === 'object'
      ) {
        // Recursively merge nested object
        result[key] = deepMerge(current, value);
      } else {
        // Replace primitive or array
        result[key] = value as T[Extract<keyof T, string>];
      }
    }
  }

  return result;
}

/**
 * Fetch application settings from the backend
 */
async function fetchAppSettings(): Promise<void> {
  console.log('Function: fetchAppSettings, Method: GET');
  const result = await safeApiCall<any>(
    () => api.getAppSettings(),
    'Failed to fetch application settings',
    'Fetch App Settings'
  );

  if (result !== null) {
    console.log('Content Received:', result);
    const transformedResult: AppSettings = {
      ptc_sel: {
        input: result.ptc_sel?.input || [],
        output: result.ptc_sel?.output || [],
        io_func: result.ptc_sel?.io_func || []
      },
      network: {
        eth_ip: result.network?.eth_ip || '',
        eth_gateway: result.network?.eth_gateway || '',
        eth_netmask: result.network?.eth_netmask || '',
        eth_multicast_ip: result.network?.eth_multicast_ip || '',
        eth_dhcp: result.network?.eth_dhcp || false,
        wifi_ip: result.network?.wifi_ip || '',
        wifi_gateway: result.network?.wifi_gateway || '',
        wifi_netmask: result.network?.wifi_netmask || ''
      },
      mappings: {
        msgs: result.mappings?.msgs || [],
        msg_opts: result.mappings?.msg_opts || [],
        floor_labels: result.mappings?.floor_labels || [],
        btn_labels: result.mappings?.btn_labels || [],
        btn_opts: result.mappings?.btn_opts || [],
        device_loc_sel: result.mappings?.device_loc_sel || '',
        device_loc_opts: result.mappings?.device_loc_opts || []
      },
      pxl_eth: {
        dct_dst: result.pxl_eth?.dct_dst || '',
        dct_dstg: result.pxl_eth?.dct_dstg || '',
        dct_src: result.pxl_eth?.dct_src || ''
      }
    };

    // Ensure ptc_sel is always assigned a valid ProtocolSelection object
    if (!transformedResult.ptc_sel) {
      transformedResult.ptc_sel = {
        input: [],
        output: [],
        io_func: []
      };
    }

    appSettings.set(transformedResult);
  }
}

/**
 * Fetch production settings from the backend
 */
async function fetchProductionSettings(): Promise<void> {
  console.log('Function: fetchProductionSettings, Method: GET');
  const result = await safeApiCall<any>(
    () => api.getProductionSettings(),
    'Failed to fetch production settings',
    'Fetch Production Settings'
  );

  if (result !== null) {
    console.log('Content Received:', result);
    const transformedResult: ProductionSettings = {
      SN: result.sn || '',
      MAC_ETH: result.eth_mac || '',
      MAC_WIFI: result.wifi_mac || '',
      FV: '' // Empty since FV is handled by a separate API call
    };

    productionSettings.set(transformedResult);
  }
}

/**
 * Fetch firmware version from the backend
 */
async function fetchFirmwareVersion(): Promise<void> {
  console.log('Function: fetchFirmwareVersion, Method: GET');
  const result = await safeApiCall<any>(
    () => api.getFirmwareVersion(),
    'Failed to fetch firmware version',
    'Fetch Firmware Version'
  );

  if (result !== null) {
    console.log('Content Received:', result);
    let versionString = 'Unknown';

    if (typeof result === 'string') {
      versionString = result;
    } else if (result && typeof result === 'object') {
      if (result.fv) {
        versionString = result.fv;
      } else {
        try {
          versionString = JSON.stringify(result);
        } catch (e) {
          console.error('Error stringifying firmware version:', e);
        }
      }
    }

    firmwareVersion.set(versionString);
  } else {
    firmwareVersion.set('Unknown');
  }
}

/**
 * Update application settings on the backend
 */
export async function postAppSettings(updatedFields: Partial<AppSettings>): Promise<boolean> {
  console.log('Function: postAppSettings, Method: PUT');
  let currentSettings: AppSettings | null = null;
  appSettings.subscribe((value) => (currentSettings = value))();

  if (!currentSettings) {
    console.error('❌ Cannot update app settings: No settings available in the store');
    return false;
  }

  // Merge updated fields into current settings using deepMerge
  const mergedSettings = deepMerge(currentSettings, updatedFields);

  // Log the request data
  prettyPrintJSON(mergedSettings, 'Request: Update App Settings');
  console.log('Content Sent:', mergedSettings);

  const success = await safeApiCall(
    () => api.postAppSettings(mergedSettings),
    'Failed to update application settings',
    'Update App Settings'
  );

  if (success !== null) {
    appSettings.set(mergedSettings);
  }

  return success !== null;
}

/**
 * Update production settings on the backend
 */
export async function postProductionSettings(updatedFields: Partial<ProductionSettings>): Promise<boolean> {
  console.log('Function: postProductionSettings, Method: PUT');
  let currentSettings: ProductionSettings | null = null;
  productionSettings.subscribe((value) => (currentSettings = value))();

  if (!currentSettings) {
    console.error('❌ Cannot update production settings: No settings available in the store');
    return false;
  }

  // Merge updated fields into current settings using deepMerge
  const mergedSettings = deepMerge(currentSettings, updatedFields);

  // Log the request data
  prettyPrintJSON(mergedSettings, 'Request: Update Production Settings');
  console.log('Content Sent:', mergedSettings);

  const success = await safeApiCall(
    () => api.postProductionSettings(mergedSettings),
    'Failed to update production settings',
    'Update Production Settings'
  );

  if (success !== null) {
    productionSettings.set(mergedSettings);
  }

  return success !== null;
}

/**
 * Reset application settings to factory defaults
 */
export async function resetAppSettings(): Promise<boolean> {
  console.log('Function: resetAppSettings, Method: POST');
  return await safeApiCall(
    async () => {
      await api.resetAppSettings();
      console.log('📡 App settings reset requested');

      // Refresh settings after reset
      const refreshedSettings = await fetchAppSettings();
      prettyPrintJSON(refreshedSettings, 'Refreshed App Settings after reset');

      return true;
    },
    'Failed to reset application settings',
    'Reset App Settings'
  ) !== null;
}

/**
 * Reset production settings
 */
export async function resetProductionSettings(): Promise<boolean> {
  console.log('Function: resetProductionSettings, Method: POST');
  return await safeApiCall(
    async () => {
      await api.resetProductionSettings();
      console.log('📡 Production settings reset requested');

      // Refresh settings after reset
      const refreshedSettings = await fetchProductionSettings();
      prettyPrintJSON(refreshedSettings, 'Refreshed Production Settings after reset');

      return true;
    },
    'Failed to reset production settings',
    'Reset Production Settings'
  ) !== null;
}

/**
 * Reboot the device
 */
export async function rebootDevice(): Promise<boolean> {
  console.log('Function: rebootDevice, Method: POST');
  return await safeApiCall(
    async () => {
      console.log('📡 Device reboot requested');
      await api.rebootDevice();
      return true;
    },
    'Failed to reboot device',
    'Reboot Device'
  ) !== null;
}

/**
 * Load all settings at once
 */
export async function fetchSettings(): Promise<boolean> {
  console.log('Function: fetchSettings, Method: GET');
  isUpdating.set(true); // Replace loading.set(true)
  error.set(null);

  if (DEBUG_API) {
    console.log('🔄 Starting: Fetch All Settings');
  }

  try {
    const results = await Promise.allSettled([
      fetchAppSettings(),
      fetchProductionSettings(),
      fetchFirmwareVersion()
    ]);

    console.log('Content Received:', results);

    // Check if any promises were rejected
    const failedResults = results.filter(r => r.status === 'rejected');

    if (failedResults.length > 0) {
      const firstError = (failedResults[0] as PromiseRejectedResult).reason;
      error.set(firstError?.message || 'Failed to load some settings');

      if (DEBUG_API) {
        console.error('❌ Some settings failed to load:', failedResults);
      }

      return false;
    }

    if (DEBUG_API) {
      console.log('✅ All settings fetched successfully');

      // Log the current state of stores
      console.group('📊 Current Store State');
      console.log('App Settings:', JSON.stringify(appSettings, null, 2));
      console.log('Production Settings:', JSON.stringify(productionSettings, null, 2));
      console.log('Firmware Version:', firmwareVersion);
      console.groupEnd();
    }

    return true;
  } catch (err: any) {
    console.error('❌ Failed to fetch settings:', err);
    error.set(err.message || 'Failed to fetch settings');
    return false;
  } finally {
    isUpdating.set(false); // Replace loading.set(false)
  }
}

/**
 * Shut down the WiFi module
 * @returns Promise<boolean> true if the shutdown request was successful, false otherwise
 */
export async function shutdownWiFi(): Promise<boolean> {
  console.log('Function: shutdownWiFi, Method: POST');
  return await safeApiCall(
    async () => {
      console.log('📡 WiFi shutdown requested');
      await api.shutdownWiFi();
      return true;
    },
    'Failed to shut down WiFi',
    'Shutdown WiFi'
  ) !== null;
}

// Re-export connectionStatus from connection.ts
export { connectionStatus } from './connection';
