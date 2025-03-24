// src/lib/api/store.ts
import { writable, derived } from 'svelte/store';
import { api } from './client';
import { connectionStatus } from './connection';
import type { AppSettings, ProductionSettings } from './endpoints';

// Create writable stores for our data
export const appSettings = writable<AppSettings | null>(null);
export const productionSettings = writable<ProductionSettings | null>(null);
export const firmwareVersion = writable<string>('Loading...');

// Create loading and error status stores
export const loading = writable<boolean>(false);
export const error = writable<string | null>(null);

// Enable debug mode to log all API requests and responses
const DEBUG_API = true;

// Derived store to check if data is loaded
export const dataLoaded = derived(
  [appSettings, productionSettings],
  ([$appSettings, $productionSettings]) => {
    return $appSettings !== null && $productionSettings !== null;
  }
);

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
  loading.set(true);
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
    loading.set(false);

    if (DEBUG_API) {
      console.log(`✅ Completed: ${operationName}`);
    }
  }
}

/**
 * Fetch application settings from the backend
 */
export async function fetchAppSettings(): Promise<AppSettings | null> {
  const result = await safeApiCall<AppSettings>(
    () => api.getAppSettings(),
    'Failed to fetch application settings',
    'Fetch App Settings'
  );

  if (result !== null) {
    appSettings.set(result);
    return result;
  }

  return null;
}

/**
 * Fetch production settings from the backend
 */
export async function fetchProductionSettings(): Promise<ProductionSettings | null> {
  const result = await safeApiCall<any>(
    () => api.getProductionSettings(),
    'Failed to fetch production settings',
    'Fetch Production Settings'
  );

  if (result !== null) {
    // Transform the API response to match the ProductionSettings interface
    const transformedResult: ProductionSettings = {
      SN: result.sn || '',
      MAC_ETH: result.eth_mac || '',
      MAC_WIFI: result.wifi_mac || '',
      FV: '' // Empty since FV is handled by a separate API call
    };
    
    productionSettings.set(transformedResult);
    return transformedResult;
  }

  return null;
}

/**
 * Fetch firmware version from the backend
 */
/**
 * Fetch firmware version from the backend
 */
export async function fetchFirmwareVersion(): Promise<string | null> {
  const result = await safeApiCall<any>(
    () => api.getFirmwareVersion(),
    'Failed to fetch firmware version',
    'Fetch Firmware Version'
  );

  if (result !== null) {
    // Log the raw result
    console.log('Firmware Version (raw):', result);

    // Handle different response formats
    let versionString = 'Unknown';

    if (typeof result === 'string') {
      // If result is already a string, use it directly
      versionString = result;
    } else if (result && typeof result === 'object') {
      // If result is an object, check for common version properties
      if (result.fv) {
        versionString = result.fv;
      } else {
        // If we can't find a specific version property, stringify the whole object
        try {
          versionString = JSON.stringify(result);
        } catch (e) {
          console.error('Error stringifying firmware version:', e);
        }
      }
    }

    console.log('Firmware Version (processed):', versionString);
    firmwareVersion.set(versionString);
    return versionString;
  } else {
    firmwareVersion.set('Unknown');
    return null;
  }
}

/**
 * Update application settings on the backend
 */
export async function updateAppSettings(settings: AppSettings): Promise<boolean> {
  // Log the request data
  prettyPrintJSON(settings, 'Request: Update App Settings');

  const success = await safeApiCall(
    () => api.updateAppSettings(settings),
    'Failed to update application settings',
    'Update App Settings'
  );

  if (success !== null) {
    appSettings.set(settings);
    return true;
  }

  return false;
}

/**
 * Update production settings on the backend
 */
export async function updateProductionSettings(settings: ProductionSettings): Promise<boolean> {
  // Log the request data
  prettyPrintJSON(settings, 'Request: Update Production Settings');

  const success = await safeApiCall(
    () => api.updateProductionSettings(settings),
    'Failed to update production settings',
    'Update Production Settings'
  );

  if (success !== null) {
    productionSettings.set(settings);
    return true;
  }

  return false;
}

/**
 * Reset application settings to factory defaults
 */
export async function resetAppSettings(): Promise<boolean> {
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
export async function loadAllSettings(): Promise<boolean> {
  loading.set(true);
  error.set(null);

  if (DEBUG_API) {
    console.log('🔄 Starting: Load All Settings');
  }

  try {
    const results = await Promise.allSettled([
      fetchAppSettings(),
      fetchProductionSettings(),
      fetchFirmwareVersion()
    ]);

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
      console.log('✅ All settings loaded successfully');

      // Log the current state of stores
      console.group('📊 Current Store State');
      console.log('App Settings:', JSON.stringify(appSettings, null, 2));
      console.log('Production Settings:', JSON.stringify(productionSettings, null, 2));
      console.log('Firmware Version:', firmwareVersion);
      console.groupEnd();
    }

    return true;
  } catch (err: any) {
    console.error('❌ Failed to load settings:', err);
    error.set(err.message || 'Failed to load settings');
    return false;
  } finally {
    loading.set(false);
  }
}