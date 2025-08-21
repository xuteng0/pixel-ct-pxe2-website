// ws_types.ts

// Define the topics
export const MONITOR_UPDATE_TOPIC = 'monitor-update' as const;

export type WebSocketTopic = typeof MONITOR_UPDATE_TOPIC;

// Table structure used in monitor messages
export type TableRows = Record<string, (string | number | (string | number)[])[]>;

export interface TableData {
    title: string;
    headers: string[];
    rows: TableRows;
    row_order: string[];
}

// Messages

export interface WebSocketSubscribeMessage {
    method: 'subscribe' | 'unsubscribe';
    topic: WebSocketTopic;
}

export interface MonitorMessage {
    topic: 'monitor-update';
    tables: TableData[];
}

// export interface MonitorLogEntry {
//     timestamp: number;
//     message: MonitorMessage;
// }

// Topic-to-message mapping
export interface WebSocketMessageMap {
    'monitor-update': MonitorMessage;
}

export type WebSocketMessage =
    | WebSocketSubscribeMessage
    | WebSocketMessageMap[keyof WebSocketMessageMap];

// WebSocket client interface
export interface WebSocketClient {
    connect(url: string): Promise<void>;
    disconnect(): void;
    send(message: WebSocketMessage): void;
    subscribe(topic: WebSocketTopic): void;
    unsubscribe(topic: WebSocketTopic): void;
    on<K extends keyof WebSocketMessageMap>(
        method: K,
        callback: (message: WebSocketMessageMap[K]) => void
    ): () => void;
    isConnected: import('svelte/store').Writable<boolean>;
    subscribedTopics: import('svelte/store').Writable<Set<WebSocketTopic>>;
}
