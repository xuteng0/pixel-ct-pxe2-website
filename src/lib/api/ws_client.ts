// ws_client.ts
import type {
	WebSocketClient,
	WebSocketMessage,
	WebSocketMessageMap,
	WebSocketSubscribeMessage,
	WebSocketTopic
} from './ws_types';
import { writable, get } from 'svelte/store';

type MessageCallback<T> = (message: T) => void;

export class WSClient implements WebSocketClient {
	private socket: WebSocket | null = null;
	public isConnected = writable(false);
	private url: string = '';
	private topicListeners = new Map<WebSocketTopic, Set<Function>>();
	public subscribedTopics = writable<Set<WebSocketTopic>>(new Set());

	async connect(url: string): Promise<void> {
		if (this.socket || get(this.isConnected)) return;

		this.url = url;
		this.isConnected.set(false);
		this.socket = new WebSocket(url);

		this.socket.onclose = () => {
			console.warn('[WS] Disconnected');
			this.isConnected.set(false);
			this.socket = null;
		};

		this.socket.onerror = (e) => {
			console.error('[WS] Error:', e);
		};

		this.socket.onmessage = (event) => {
			try {
				const msg = JSON.parse(event.data);
				const topic: WebSocketTopic = msg.topic;

				if (this.topicListeners.has(topic)) {
					this.topicListeners.get(topic)!.forEach((cb) => cb(msg));
				}
			} catch (e) {
				console.error('[WS] Failed to parse message:', event.data);
			}
		};

		return new Promise((resolve) => {
			this.socket!.onopen = () => {
				this.isConnected.set(true);
				console.log('[WS] Connected');
				// Re-subscribe to topics after reconnect
				const topics = Array.from(get(this.subscribedTopics));
				for (const topic of topics) {
					this.send({ method: 'subscribe', topic });
				}
				resolve();
			};
		});
	}

	disconnect(): void {
		// Unsubscribe from all topics before disconnecting
		const topics = Array.from(get(this.subscribedTopics));
		for (const topic of topics) {
			this.send({ method: 'unsubscribe', topic });
		}
		
		// Clear the subscribed topics store
		this.subscribedTopics.set(new Set());
		
		// Close the socket
		this.socket?.close();
		this.socket = null;
		this.isConnected.set(false);
		console.log('[WS] Disconnected and unsubscribed from all topics');
	}

	send(message: WebSocketMessage): void {
		if (get(this.isConnected) && this.socket) {
			this.socket.send(JSON.stringify(message));
		} else {
			console.warn('[WS] Cannot send: not connected');
		}
	}

	subscribe(topic: WebSocketTopic): void {
		if (!get(this.subscribedTopics).has(topic)) {
			this.send({ method: 'subscribe', topic });
			this.subscribedTopics.update(set => {
				const newSet = new Set(set);
				newSet.add(topic);
				return newSet;
			});
			console.log(`[WSClient] Subscribed topics after add:`, Array.from(get(this.subscribedTopics)));
		} else {
			console.log(`[WSClient] Already subscribed to topic: ${topic}`);
		}
	}

	unsubscribe(topic: WebSocketTopic): void {
		if (get(this.subscribedTopics).has(topic)) {
			console.log(`[WSClient] Unsubscribing from topic:`, topic);
			this.subscribedTopics.update(set => {
				const newSet = new Set(set);
				newSet.delete(topic);
				return newSet;
			});
			this.send({ method: 'unsubscribe', topic });
			console.log(`[WSClient] Subscribed topics after delete:`, Array.from(get(this.subscribedTopics)));
		} else {
			console.log(`[WSClient] Tried to unsubscribe from topic not in set:`, topic);
		}
	}

	on<K extends keyof WebSocketMessageMap>(
		topic: K,
		callback: (message: WebSocketMessageMap[K]) => void
	): () => void {
		if (!this.topicListeners.has(topic)) {
			this.topicListeners.set(topic, new Set());
		}
		this.topicListeners.get(topic)!.add(callback);

		return () => {
			this.topicListeners.get(topic)!.delete(callback);
			if (this.topicListeners.get(topic)!.size === 0) {
				this.topicListeners.delete(topic);
			}
		};
	}

	// Removed isConnected method - use the isConnected store directly
}

// Singleton instance to use across app
export const wsClient: WebSocketClient = new WSClient();
