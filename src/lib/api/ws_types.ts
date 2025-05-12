// ws_types.ts

// Define the topics
export const MONITOR_UPDATE_TOPIC = 'monitor-update' as const;

export type WebSocketTopic = typeof MONITOR_UPDATE_TOPIC;

// Table structure used in monitor messages
export interface TableRow {
    field: string;
    values: (string | number | (string | number)[])[];
}

export interface TableData {
    title: string;
    headers: string[];
    rows: TableRow[];
}

// Messages

export interface WebSocketSubscribeMessage {
    type: 'subscribe' | 'unsubscribe';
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
        topic: K,
        callback: (message: WebSocketMessageMap[K]) => void
    ): () => void;
    getStatus(): 'connected' | 'disconnected' | 'connecting';
}
