// src/lib/api/rest_store.ts
import { readable, writable } from 'svelte/store';
import { api } from './rest_client';
import { connectionStatus, checkConnection } from './connection';
import type { AppSettings, ProductionSettings } from './rest_types';

// Create writable stores for our data
export const appSettings = writable<AppSettings | null>(null);
export const productionSettings = writable<ProductionSettings | null>(null);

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

  try {
    const result = await apiCall();

    // Log the result
    // prettyPrintJSON(result, `Response: ${operationName}`);

    return result;
  } catch (err: any) {
    console.error(`❌ ${errorMessage}`, err);
    error.set(err.message || errorMessage);
    return null;
  } finally {
    isUpdating.set(false); // Set isUpdating to false when the API call completes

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
  // console.log('Function: fetchAppSettings, Method: GET');
  const result = await safeApiCall<any>(
    () => api.getAppSettings(),
    'Failed to fetch application settings',
    'Fetch App Settings'
  );

  if (result !== null) {

    const transformedResult: AppSettings = {
      ptc_sel: {
        input: result.ptc_sel?.input || [],
        output: result.ptc_sel?.output || [],
        io_func: result.ptc_sel?.io_func || [],
        demo_mode: result.ptc_sel?.demo_mode || '',
        demo_opts: result.ptc_sel?.demo_opts || []
      },
      network: {
        eth_ip: result.network?.eth_ip || '',
        eth_gateway: result.network?.eth_gateway || '',
        eth_netmask: result.network?.eth_netmask || '',
        eth_multicast_ip: result.network?.eth_multicast_ip || '',
        eth_multicast_port: result.network?.eth_multicast_port || '',
        eth_dhcp: result.network?.eth_dhcp || false,
        wifi_ip: result.network?.wifi_ip || '',
        wifi_gateway: result.network?.wifi_gateway || '',
        wifi_netmask: result.network?.wifi_netmask || ''
      },
      mappings: {
        ...(typeof result.mappings?.msgs !== 'undefined' && { msgs: result.mappings.msgs }),
        ...(typeof result.mappings?.msg_opts !== 'undefined' && { msg_opts: result.mappings.msg_opts }),
        ...(typeof result.mappings?.floor_labels !== 'undefined' && { floor_labels: result.mappings.floor_labels }),
        ...(typeof result.mappings?.btn_labels !== 'undefined' && { btn_labels: result.mappings.btn_labels }),
        ...(typeof result.mappings?.floor_btns_f !== 'undefined' && { floor_btns_f: result.mappings.floor_btns_f }),
        ...(typeof result.mappings?.floor_btns_r !== 'undefined' && { floor_btns_r: result.mappings.floor_btns_r }),
        ...(typeof result.mappings?.btn_opts !== 'undefined' && { btn_opts: result.mappings.btn_opts }),
        ...(typeof result.mappings?.device_loc_sel !== 'undefined' && { device_loc_sel: result.mappings.device_loc_sel }),
        ...(typeof result.mappings?.device_loc_opts !== 'undefined' && { device_loc_opts: result.mappings.device_loc_opts })
      },
      pxl_eth: {
        dct_dst: result.pxl_eth?.dct_dst || '',
        dct_dstg: result.pxl_eth?.dct_dstg || '',
        dct_src: result.pxl_eth?.dct_src || ''
      },
      ...(typeof result.disability !== 'undefined' && {
        disability: {
          timeout: (result.disability.timeout != null ? result.disability.timeout : '0')
        }
      })
    };

    appSettings.set(transformedResult);
  }
}

/**
 * Fetch production settings from the backend
 */
async function fetchProductionSettings(): Promise<void> {
  // console.log('Function: fetchProductionSettings, Method: GET');
  const prod_result = await safeApiCall<any>(
    () => api.getProductionSettings(),
    'Failed to fetch production settings',
    'Fetch Production Settings'
  );

  // console.log('Production Settings Result:', prod_result);

  // If production settings don't include fv, fetch it separately
  if (prod_result && !prod_result.fv) {
    const fv_result = await safeApiCall<any>(
      () => api.getFirmwareVersion(),
      'Failed to fetch firmware version',
      'Fetch Firmware Version'
    );

    if (fv_result) {
      prod_result.fv = fv_result.fv || fv_result;
    }
  }

  if (prod_result !== null) {
    const transformedResult: ProductionSettings = {
      sn: prod_result.sn || '',
      eth_mac: prod_result.eth_mac || '',
      wifi_mac: prod_result.wifi_mac || '',
      fv: prod_result.fv || '',
      sha: prod_result.sha || ''
    };

    productionSettings.set(transformedResult);
  }
}

export function syncAppSettings(updatedFields: Partial<AppSettings>): boolean {
  // console.log('Function: syncAppSettings');
  const currentSettings = getStoreVar(appSettings);

  if (!currentSettings) {
    console.error('❌ Cannot sync app settings: No settings available in the store');
    return false;
  }

  // Merge updated fields into current settings using deepMerge
  const mergedSettings = deepMerge(currentSettings, updatedFields);

  // Log the request data
  prettyPrintJSON(mergedSettings, 'Sync App Settings');

  appSettings.set(mergedSettings);
  return true;
}

/**
 * Update application settings on the backend
 */
export async function postAppSettings(updatedFields?: Partial<AppSettings>): Promise<boolean> {
  console.log('Function: postAppSettings, Method: PUT');

  // Only sync if updatedFields is provided
  if (updatedFields !== undefined) {
    if (syncAppSettings(updatedFields) === false) {
      console.error('❌ Cannot update app settings: No settings available in the store');
      return false;
    }
  }

  // Get the current settings after synchronization
  const currentSettings = getStoreVar(appSettings);

  // Check if settings are available before making the API call
  if (!currentSettings) {
    console.error('❌ Cannot make API call: No settings available in the store');
    return false;
  }

  const success = await safeApiCall(
    () => api.postAppSettings(currentSettings),
    'Failed to update application settings',
    'Update App Settings'
  );

  return success !== null;
}

export function syncProductionSettings(updatedFields: Partial<ProductionSettings>): boolean {
  console.log('Function: syncProductionSettings');
  const currentSettings = getStoreVar(productionSettings);

  if (!currentSettings) {
    console.error('❌ Cannot sync production settings: No settings available in the store');
    return false;
  }

  // Merge updated fields into current settings using deepMerge
  const mergedSettings = deepMerge(currentSettings, updatedFields);

  // Log the request data
  prettyPrintJSON(mergedSettings, 'Sync Production Settings');

  productionSettings.set(mergedSettings);
  return true;
}

/**
 * Update production settings on the backend
 */
export async function postProductionSettings(updatedFields?: Partial<ProductionSettings>): Promise<boolean> {
  console.log('Function: postProductionSettings, Method: PUT');
  // Only sync if updatedFields is provided
  if (updatedFields !== undefined) {
    if (syncProductionSettings(updatedFields) === false) {
      console.error('❌ Cannot update production settings: No settings available in the store');
      return false;
    }
  }

  const currentSettings = getStoreVar(productionSettings);

  if (!currentSettings) {
    console.error('❌ Cannot make API call: No settings available in the store');
    return false;
  }
  const success = await safeApiCall(
    () => api.postProductionSettings(currentSettings),
    'Failed to update production settings',
    'Update Production Settings'
  );
  return success !== null;
}

/**
 * Helper function to wait for device reboot and refresh settings
 */
async function waitForDeviceReboot(): Promise<void> {
  const MAX_RETRIES = 30;
  const RETRY_INTERVAL = 1000;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    await new Promise(resolve => setTimeout(resolve, RETRY_INTERVAL));
    console.log(`📡 Ping attempt ${attempt}/${MAX_RETRIES}...`);

    try {
      if (await checkConnection(true)) {
        console.log('✅ Device is back online, fetching refreshed settings...');
        await fetchAppSettings();
        console.log('✅ App settings refreshed successfully after reset');
        return;
      }
    } catch (error) {
      // Device still rebooting, continue waiting
    }
  }

  throw new Error('Device did not come back online within 30 seconds');
}

/**
 * Reset application settings to factory defaults
 */
export async function resetAppSettings(): Promise<boolean> {
  console.log('Function: resetAppSettings, Method: POST');
  return await safeApiCall(
    async () => {
      await api.resetAppSettings();
      console.log('📡 App settings reset requested, waiting for device reboot...');
      await waitForDeviceReboot();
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
export async function fetchAllSettings(): Promise<boolean> {
  // console.log('Function: fetchAllSettings, Method: GET');
  isUpdating.set(true); // Replace loading.set(true)
  error.set(null);

  try {
    const results = await Promise.allSettled([
      fetchAppSettings(),
      fetchProductionSettings(),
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
      console.log('✅ All settings fetched successfully');


      printStoreVar(appSettings, 'App Settings');
      printStoreVar(productionSettings, 'Production Settings');

    }

    return true;
  } catch (err: any) {
    console.error('❌ Failed to fetch settings:', err);
    error.set(err.message || 'Failed to fetch settings');
    return false;
  } finally {
    isUpdating.set(false);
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

/**
 * Get the current value of a store variable.
 * @param store The Svelte store to retrieve the value from.
 * @returns The current value of the store.
 */
export function getStoreVar<T>(store: { subscribe: (run: (value: T) => void) => () => void }): T | null {
  let value: T | null = null;
  store.subscribe((v) => (value = v))();
  return value;
}

/**
 * Print the current value of a store variable to the console.
 * @param store The Svelte store to retrieve the value from.
 * @param label A label to identify the store in the console output.
 */
export function printStoreVar<T>(store: { subscribe: (run: (value: T) => void) => () => void }, label: string): void {
  const value = getStoreVar(store);
  console.log(`📊 ${label}:`, value);
}

// Re-export connectionStatus from connection.ts
export { connectionStatus, checkConnection } from './connection';