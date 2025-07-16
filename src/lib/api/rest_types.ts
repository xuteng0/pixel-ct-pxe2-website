// src/lib/api/rest_types.ts

/**
 * Types for the application settings structure
 */
export interface ProtocolSelection {
    input: string[];
    output: string[];
    io_func: string[];
    demo_mode?:string;
    demo_opts?: string[]; 
}

export interface NetworkSettings {
    eth_ip: string;
    eth_gateway: string;
    eth_netmask: string;
    eth_multicast_ip: string;
    eth_multicast_port: string;
    eth_dhcp: string; // "true" or "false"
    wifi_ip?: string;
    wifi_gateway?: string;
    wifi_netmask?: string;
}

export interface MappingSettings {
    msgs: number[][];
    msg_opts: string[];
    floor_labels: string[];
    btn_labels: string[];
    floor_btns_f: string[];
    floor_btns_r: string[];
    btn_opts: string[];
    device_loc_sel: string;
    device_loc_opts: string[];
}

export interface PixelEthernetSettings {
    dct_dst: string;
    dct_dstg: string;
    dct_src: string;
}

export interface DisabilitySettings {
    timeout: string; // Timeout in seconds as a string
}

export interface AppSettings {
    ptc_sel: ProtocolSelection;
    network: NetworkSettings;
    mappings: MappingSettings;
    pxl_eth: PixelEthernetSettings;
    disability: DisabilitySettings; // Added disability property
}

/**
 * Production settings interface
 */
export interface ProductionSettings {
    sn: string;           // Serial Number
    eth_mac: string;      // Ethernet MAC Address
    wifi_mac: string;     // WiFi MAC Address
    fv: string;           // Firmware Version
    sha: string;          // SHA256 Hash of the firmware
}

/**
 * API client interface
 */
export interface ApiClient {
    getAppSettings(): Promise<AppSettings>;
    getProductionSettings(): Promise<ProductionSettings>;
    getFirmwareVersion(): Promise<string>;
    postAppSettings(settings: AppSettings): Promise<void>;
    postProductionSettings(settings: ProductionSettings): Promise<void>;
    resetAppSettings(): Promise<void>;
    resetProductionSettings(): Promise<void>;
    rebootDevice(): Promise<void>;
    uploadFirmware(file: Blob | File, onProgress?: (percentage: number) => void): Promise<{ success: boolean; message: string }>;
    websiteUpdateComplete(): Promise<void>;
    uploadStaticFile(path: string, file: Blob, onProgress?: (percentage: number) => void): Promise<void>;
    uploadStaticFiles(
        files: Map<string, Blob>,
        onProgress?: (overall: number, current: number, total: number) => void,
        onFileProgress?: (path: string, percentage: number) => void
    ): Promise<void>;
    shutdownWiFi(): Promise<boolean>;
}