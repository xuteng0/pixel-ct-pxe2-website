// src/lib/api/ws_store.ts

import { readable, writable } from 'svelte/store';
import type { TableData, MonitorMessage } from './ws_types';
import { wsClient } from './ws_client';
import { API_ENDPOINTS } from './endpoints';
import { MONITOR_UPDATE_TOPIC } from './ws_types';

const DEFAULT_MONITOR_MESSAGE: MonitorMessage = {
    topic: 'monitor-update',
    tables: [
        {
            title: 'Controller to Encoder',
            headers: ['CAN RX', 'Ethernet TX', 'Databus Mode3 TX'],
            rows: [
                { field: 'Position', values: ['none', 'none', 'none'] },
                { field: 'Travelling Arrow', values: ['none', 'none', 'none'] },
                { field: 'Lantern', values: [['front', 'none', 'rear', 'none'], 'none', 'none'] },
                { field: 'Gong', values: ['none', 'none', 'none'] },
                { field: 'Trigger', values: ['none', 'none', 'none'] },
                {
                    field: 'Door Status',
                    values: [['front', 'none', 'rear', 'none'], 'none', 'none']
                },
                { field: 'Latched Floor', values: [['none'], ['none'], 'none'] },
                { field: 'Messages', values: [['none'], ['none'], ['none']] }
            ]
        },
        {
            title: 'Encoder to Controller',
            headers: ['Ethernet RX', 'CAN TX', ''],
            rows: [
                { field: 'Destination Request', values: ['none', ['none']] },
                { field: 'Door Hold', values: ['none', 'none'] }
            ]
        }
    ]
};


// ==== Writable monitor_log ====
export const monitor_log = writable<{ timestamp: number; message: MonitorMessage }[]>([]);


// ==== Merge helper ====
function mergeTables(oldTables: TableData[], newTables: TableData[]): TableData[] {
    const map = new Map(oldTables.map((t) => [t.title, t]));
    for (const table of newTables) {
        map.set(table.title, table); // overwrite
    }
    return Array.from(map.values());
}

// ==== monitor_status store ====
export const monitor_status = readable<TableData[]>([], (set) => {
	let current: TableData[] = [];

	// ✅ Set initial UI values
	current = DEFAULT_MONITOR_MESSAGE.tables;
	set(current);
	console.log('[monitor_status] Initialized with default values.');

	const wsUrl = `ws://${location.host}${API_ENDPOINTS.WEBSOCKET}`;
	console.log(`[monitor_status] Connecting to WebSocket: ${wsUrl}`);
	wsClient.connect(wsUrl);
	wsClient.subscribe(MONITOR_UPDATE_TOPIC);
	console.log(`[monitor_status] Subscribed to topic: ${MONITOR_UPDATE_TOPIC}`);

	const onMessage = (msg: MonitorMessage) => {
		console.log(`[monitor_status] Received monitor-update message:`, msg);

		current = mergeTables(current, msg.tables);
		set(current);
		console.log(`[monitor_status] Updated store with ${msg.tables.length} tables.`);

		monitor_log.update((log) => {
			const updated = [...log, { timestamp: Date.now(), message: msg }];
			console.log(`[monitor_log] Appended new monitor message. Total entries: ${updated.length}`);
			return updated;
		});
	};

	const off = wsClient.on(MONITOR_UPDATE_TOPIC, onMessage);

	return () => {
		console.log(`[monitor_status] Unsubscribing from topic: ${MONITOR_UPDATE_TOPIC}`);
		off();
		wsClient.unsubscribe(MONITOR_UPDATE_TOPIC);
		console.log(`[monitor_status] Cleaned up WebSocket listener.`);
	};
});
