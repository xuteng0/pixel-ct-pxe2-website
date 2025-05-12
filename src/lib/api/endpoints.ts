// src/lib/api/endpoints.ts

/**
 * API endpoints that mirror the C code constants in webserver.h
 */
export const API_ENDPOINTS = {
  // GET endpoints
  APP_SETTINGS: '/api/settings/app',      // Get application settings
  PROD_SETTINGS: '/api/settings/prod',    // Get production settings
  FIRMWARE_VERSION: '/api/settings/fv',   // Get firmware version
  PING: '/api/ping',                      // Connection check endpoint

  // POST endpoints
  UPDATE_APP_SETTINGS: '/api/settings/app',         // Update application settings
  UPDATE_PROD_SETTINGS: '/api/settings/prod',       // Update production settings
  RESET_APP_SETTINGS: '/api/settings/app_reset',    // Factory reset application settings
  RESET_PROD_SETTINGS: '/api/settings/prod_reset',  // Reset production settings
  OTA_UPDATE: '/api/ota-update',                    // OTA firmware update
  REBOOT: '/api/reboot',                            // Reboot the device
  WEBSITE_UPDATE_COMPLETE: '/api/website-update-cplt', // Website update complete
  SHUTDOWN_WIFI: '/api/wifi_shutdown',              // Shutdown WiFi

  // PUT endpoints
  STATIC_FILE_BASE: '/api/static/',      // Base path for static file uploads
  
  // WebSocket endpoints
  WEBSOCKET: '/api/ws',                  // WebSocket endpoint for real-time data
};