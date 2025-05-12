// src/lib/api/rest_client.ts
import { API_ENDPOINTS } from './endpoints';
import type { AppSettings, ProductionSettings, ApiClient } from './rest_types';

/**
 * Handles API errors consistently
 * @param response The fetch response object
 * @param message Custom error message
 */
async function handleErrors(response: Response, message = 'API request failed') {
  if (!response.ok) {
    const errorText = await response.text().catch(() => 'Unknown error');
    throw new Error(`${message} (${response.status}): ${errorText}`);
  }
  return response;
}

/**
 * Generic GET request helper with error handling
 */
async function get<T>(url: string): Promise<T> {
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json'
      }
    });

    await handleErrors(response, `Failed to fetch from ${url}`);

    // Handle empty responses
    const text = await response.text();
    if (!text) return {} as T;

    try {
      return JSON.parse(text) as T;
    } catch (e) {
      // console.warn('Response is not valid JSON:', text);
      return text as unknown as T;
    }
  } catch (error) {
    console.error(`Error in GET request to ${url}:`, error);
    throw error;
  }
}

/**
 * Generic POST request helper with error handling
 */
async function post<T>(url: string, data?: any): Promise<T> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: data ? JSON.stringify(data) : undefined
    });

    await handleErrors(response, `Failed to post to ${url}`);

    // Handle empty responses
    const text = await response.text();
    if (!text) return {} as T;

    try {
      return JSON.parse(text) as T;
    } catch (e) {
      console.warn('Response is not valid JSON:', text);
      return text as unknown as T;
    }
  } catch (error) {
    console.error(`Error in POST request to ${url}:`, error);
    throw error;
  }
}

/**
 * API implementation
 */
export const api: ApiClient = {
  /**
   * Get application settings
   */
  async getAppSettings(): Promise<AppSettings> {
    return get<AppSettings>(API_ENDPOINTS.APP_SETTINGS);
  },

  /**
   * Get production settings
   */
  async getProductionSettings(): Promise<ProductionSettings> {
    return get<ProductionSettings>(API_ENDPOINTS.PROD_SETTINGS);
  },

  /**
   * Get firmware version
   */
  async getFirmwareVersion(): Promise<string> {
    return get<string>(API_ENDPOINTS.FIRMWARE_VERSION);
  },

  /**
   * Update application settings
   */
  async postAppSettings(settings: AppSettings): Promise<void> {
    await post(API_ENDPOINTS.UPDATE_APP_SETTINGS, settings);
  },

  /**
   * Update production settings
   */
  async postProductionSettings(settings: ProductionSettings): Promise<void> {
    await post(API_ENDPOINTS.UPDATE_PROD_SETTINGS, settings);
  },

  /**
   * Reset application settings to factory defaults
   */
  async resetAppSettings(): Promise<void> {
    await post(API_ENDPOINTS.RESET_APP_SETTINGS);
  },

  /**
   * Reset production settings
   */
  async resetProductionSettings(): Promise<void> {
    await post(API_ENDPOINTS.RESET_PROD_SETTINGS);
  },

  /**
   * Reboot the device
   */
  async rebootDevice(): Promise<void> {
    await post(API_ENDPOINTS.REBOOT, { action: 'reboot' });
  },

  /**
   * Upload firmware via OTA
   * @param file Firmware binary file or blob
   * @param onProgress Optional callback for progress updates
   */
  uploadFirmware(file: Blob | File, onProgress?: (percentage: number) => void): Promise<{ success: boolean, message: string }> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', API_ENDPOINTS.OTA_UPDATE);
      xhr.timeout = 120000; // 2 minute timeout
      xhr.setRequestHeader('Content-Type', 'application/octet-stream');

      // Set up progress tracking if callback provided
      if (onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentage = Math.round((event.loaded / event.total) * 100);
            onProgress(percentage);
          }
        };
      }

      // Handle completion
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve({
            success: true,
            message: 'Firmware uploaded successfully'
          });
        } else {
          reject(new Error(`Upload failed with status: ${xhr.status}`));
        }
      };

      // Handle errors
      xhr.onerror = () => reject(new Error('Network error during upload'));
      xhr.ontimeout = () => reject(new Error('Upload timed out'));
      xhr.onabort = () => reject(new Error('Upload aborted'));

      // Send the file or blob
      xhr.send(file);
    });
  },


  /**
   * Signal that website update is complete
   */
  async websiteUpdateComplete(): Promise<void> {
    await post(API_ENDPOINTS.WEBSITE_UPDATE_COMPLETE);
  },

  /**
   * Upload a static website file to the server
   * @param path Path where the file should be saved
   * @param file File blob to upload
   * @param onProgress Optional callback for progress updates
   */
  uploadStaticFile(path: string, file: Blob, onProgress?: (percentage: number) => void): Promise<void> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', `${API_ENDPOINTS.STATIC_FILE_BASE}${path}`);
      xhr.timeout = 30000; // 30 second timeout for individual files

      // Set up progress tracking if callback provided
      if (onProgress) {
        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const percentage = Math.round((event.loaded / event.total) * 100);
            onProgress(percentage);
          }
        };
      }

      // Handle completion
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve();
        } else {
          reject(new Error(`File upload failed with status: ${xhr.status} - ${xhr.responseText || 'Unknown error'}`));
        }
      };

      // Handle errors
      xhr.onerror = () => reject(new Error('Network error during file upload'));
      xhr.ontimeout = () => reject(new Error('File upload timed out'));
      xhr.onabort = () => reject(new Error('File upload aborted'));

      // Send the file
      xhr.send(file);
    });
  },

  /**
   * Upload multiple static website files in sequence
   * @param files Map of file paths to file blobs
   * @param onProgress Optional callback with overall progress percentage
   * @param onFileProgress Optional callback with individual file progress
   */
  async uploadStaticFiles(
    files: Map<string, Blob>,
    onProgress?: (overall: number, current: number, total: number) => void,
    onFileProgress?: (path: string, percentage: number) => void
  ): Promise<void> {
    const total = files.size;
    let current = 0;

    for (const [path, blob] of files.entries()) {
      try {
        await this.uploadStaticFile(
          path,
          blob,
          onFileProgress ? (percentage) => onFileProgress(path, percentage) : undefined
        );

        current++;
        if (onProgress) {
          onProgress(Math.round((current / total) * 100), current, total);
        }
      } catch (error) {
        throw new Error(`Failed to upload ${path}: ${error.message}`);
      }
    }
  },

  /**
   * Shut down the WiFi module
   */
  async shutdownWiFi(): Promise<boolean> {
    try {
      const response = await fetch(API_ENDPOINTS.SHUTDOWN_WIFI, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action: 'shutdown' })
      });

      if (response.ok) {
        return true;
      } else {
        console.error('Failed to shut down WiFi:', await response.text());
        return false;
      }
    } catch (error) {
      console.error('Error in WiFi shutdown process:', error);
      return false;
    }
  }
};