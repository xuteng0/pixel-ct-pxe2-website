// src/lib/api/endpoints.ts

/**
 * API endpoints based on the ESP32 backend webserver.c implementation
 */
export const API_ENDPOINTS = {
  // GET endpoints
  APP_SETTINGS: '/api/settings/app',      // Get application settings
  PROD_SETTINGS: '/api/settings/prod',    // Get production settings (serial number, MAC, etc.)
  FIRMWARE_VERSION: '/api/settings/fv',   // Get firmware version

  // POST endpoints
  UPDATE_APP_SETTINGS: '/api/settings/app',         // Update application settings
  UPDATE_PROD_SETTINGS: '/api/settings/prod',       // Update production settings
  RESET_APP_SETTINGS: '/api/settings/app_reset',    // Factory reset application settings
  RESET_PROD_SETTINGS: '/api/settings/prod_reset',  // Reset production settings
  OTA_UPDATE: '/api/ota-update',                    // OTA firmware update
  REBOOT: '/api/reboot',                            // Reboot the device
  WEBSITE_UPDATE_COMPLETE: '/api/website-update-cplt', // Website update complete
};

/**
 * Types for the application settings structure
 */
export interface ProtocolSelection {
  input: string[];
  output: string[];
  io_func: string[];
}

export interface NetworkSettings {
  eth_ip: string;
  eth_gateway: string;
  eth_netmask: string;
  eth_multicast_ip: string;
  eth_dhcp: boolean;
  wifi_ip: string;
  wifi_gateway: string;
  wifi_netmask: string;
}

export interface MappingSettings {
  msgs: any[];
  msg_opts: string[];
  floor_labels: string[];
  btn_labels: any[];
  btn_opts: string[];
  device_loc_sel: string;
  device_loc_opts: string[];
}

export interface PixelEthernetSettings {
  dct_dst: string;
  dct_dstg: string;
  dct_src: string;
}

export interface AppSettings {
  ptc_sel: ProtocolSelection;
  network: NetworkSettings;
  mappings: MappingSettings;
  pxl_eth: PixelEthernetSettings;
}

/**
 * Production settings interface
 */
export interface ProductionSettings {
  SN: string;           // Serial Number
  MAC_ETH: string;      // Ethernet MAC Address
  MAC_WIFI: string;     // WiFi MAC Address
  FV?: string;           // Firmware Version
}