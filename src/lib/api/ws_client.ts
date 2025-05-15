// ws_client.ts
import type {
	WebSocketClient,
	WebSocketMessage,
	WebSocketMessageMap,
	WebSocketSubscribeMessage,
	WebSocketTopic
} from './ws_types';

type MessageCallback<T> = (message: T) => void;

export class WSClient implements WebSocketClient {
	private socket: WebSocket | null = null;
	private status: 'connected' | 'disconnected' | 'connecting' = 'disconnected';
	private url: string = '';
	private topicListeners = new Map<WebSocketTopic, Set<Function>>();
	private subscribedTopics = new Set<WebSocketTopic>();

	async connect(url: string): Promise<void> {
		if (this.socket || this.status === 'connecting') return;

		this.url = url;
		this.status = 'connecting';
		this.socket = new WebSocket(url);

		this.socket.onopen = () => {
			this.status = 'connected';
			console.log('[WS] Connected');

			// Re-subscribe to topics after reconnect
			for (const topic of this.subscribedTopics) {
				this.send({ method: 'subscribe', topic });
			}
		};

		this.socket.onclose = () => {
			console.warn('[WS] Disconnected');
			this.status = 'disconnected';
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
				this.status = 'connected';
				resolve();
			};
		});
	}

	disconnect(): void {
		this.socket?.close();
		this.socket = null;
		this.status = 'disconnected';
	}

	send(message: WebSocketMessage): void {
		if (this.status === 'connected' && this.socket) {
			this.socket.send(JSON.stringify(message));
		} else {
			console.warn('[WS] Cannot send: not connected');
		}
	}

	subscribe(topic: WebSocketTopic): void {
		if (!this.subscribedTopics.has(topic)) {
			this.subscribedTopics.add(topic);
			this.send({ method: 'subscribe', topic });
		}
	}

	unsubscribe(topic: WebSocketTopic): void {
		if (this.subscribedTopics.has(topic)) {
			this.subscribedTopics.delete(topic);
			this.send({ method: 'unsubscribe', topic });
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

	getStatus(): 'connected' | 'disconnected' | 'connecting' {
		return this.status;
	}
}

// Singleton instance to use across app
export const wsClient: WebSocketClient = new WSClient();
