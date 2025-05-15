<script lang="ts">
	import { MONITOR_UPDATE_TOPIC } from '$lib/api/ws_types';
	import { wsClient } from '$lib/api/ws_client';
	import { monitor_status, monitor_log } from '$lib/api/ws_store';

	let isMonitoring = false;
	let isConsoleExpanded = false;
	let terminalContainer: HTMLElement;
	const MAX_LOG_ENTRIES = 50;

	$: formattedLogText = $monitor_log
		.slice(-MAX_LOG_ENTRIES)
		.map(
			(entry) =>
				`[${new Date(entry.timestamp).toLocaleTimeString()}] ${JSON.stringify(entry.message)}`
		)
		.join('\n');

	function copyLogToClipboard() {
		if (!formattedLogText) return;

		navigator.clipboard.writeText(formattedLogText).then(() => {
			const copyButton = document.getElementById('copy-log-button');
			if (copyButton) {
				const originalText = copyButton.textContent;
				copyButton.textContent = 'Copied!';
				setTimeout(() => {
					copyButton.textContent = originalText;
				}, 2000);
			}
		});
	}

	function getBadgeClass(value: string | number, fieldName?: string): string {
		const val = String(value).toLowerCase();
		const field = fieldName?.toLowerCase();

		if (val.includes('up') || val.includes('open') || val === 'on') return 'text-bg-success';
		if (val.includes('down') || val.includes('clos') || val === 'off') return 'text-bg-primary';
		if (val === 'front') return 'text-bg-success';
		if (val === 'rear') return 'text-bg-primary';
		if (val === 'on') return 'text-bg-warning';
		if (val.includes('none') || val === '-') return 'text-bg-secondary';
		if (field === 'position' || field === 'latched floor' || field === 'destination request')
			return 'text-bg-dark';
		if (field === 'messages') return 'text-bg-warning';
		if (field === 'door hold') return 'text-bg-secondary';

		return 'bg-secondary';
	}

	async function toggleMonitoring() {
		isMonitoring = !isMonitoring;

		if (wsClient.getStatus() !== 'connected') {
			console.warn('WebSocket not connected. Attempting to connect...');
			try {
				await wsClient.connect(`ws://${location.host}/api/ws`);
				console.log('WebSocket connected.');
			} catch (err) {
				console.error('WebSocket connection failed:', err);
				return;
			}
		}

		wsClient.send({
			method: isMonitoring ? 'subscribe' : 'unsubscribe',
			topic: MONITOR_UPDATE_TOPIC
		});
		console.log(
			`[monitor_status] ${isMonitoring ? 'Subscribed to' : 'Unsubscribed from'} ${MONITOR_UPDATE_TOPIC}`
		);
	}
</script>

<div>
	<!-- Monitor Data Card -->
	<section class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body">
			{#each $monitor_status as table, i}
				<div class="d-flex justify-content-between">
					<h2>{table.title}</h2>
					{#if i === 0}
						<button
							class="btn custom-btn {isMonitoring ? 'btn-danger' : 'btn-success'}"
							on:click={toggleMonitoring}
						>
							{isMonitoring ? 'Stop' : 'Start'}
						</button>
					{/if}
				</div>
				<div class="table-responsive {i < $monitor_status.length - 1 ? 'mb-4' : ''}">
					<table class="table table-hover align-middle mb-0">
						<thead class="table-light">
							<tr class="text-start">
								<th class="col-3">Data Field</th>
								{#each table.headers as header}
									<th class="col-3">{header}</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each table.rows as row}
								<tr>
									{#each Object.entries(row) as [field, values]}
										<th scope="row" class="text-start col-3">{field}</th>
										{#each values as val}
											<td class="text-start w-auto">
												{#if Array.isArray(val)}
													{#each val as item}
														{#if item !== ''}
															<span class={`badge ${getBadgeClass(item, field)} me-1 fs-6`}>
																{item}
															</span>
														{/if}
													{/each}
												{:else if val !== ''}
													<span class={`badge ${getBadgeClass(val, field)} me-1 fs-6`}>
														{val}
													</span>
												{/if}
											</td>
										{/each}
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<br />
			{/each}
		</div>
	</section>

	<!-- Console Log -->
	<section class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body">
			<div class="d-flex justify-content-between align-items-center mb-2">
				<h2 class="card-title m-0">Log</h2>
				<div class="btn-group">
					<button
						class="btn custom-btn btn-success"
						on:click={() => (isConsoleExpanded = !isConsoleExpanded)}
					>
						{isConsoleExpanded ? 'Hide' : 'Show'}
					</button>
				</div>
			</div>

			{#if isConsoleExpanded}
				<div class="mt-2">
					<textarea
						id="terminal-log"
						class="form-control"
						rows="20"
						readonly
						value={formattedLogText}
						bind:this={terminalContainer}
					></textarea>
					<div class="d-flex justify-content-end mt-2">
						<button
							id="copy-log-button"
							class="btn custom-btn btn-warning me-2"
							on:click={copyLogToClipboard}
							disabled={$monitor_log.length === 0}
						>
							Copy
						</button>
						<button class="btn custom-btn btn-danger" on:click={() => monitor_log.set([])}>
							Clear
						</button>
					</div>
				</div>
			{/if}
		</div>
	</section>
</div>

<style>
	th,
	td {
		padding: 0.5rem;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	td span.badge {
		display: inline-block;
		margin-bottom: 2px;
	}

	h2 {
		color: #00bfb3;
	}

	#terminal-log {
		font-family: monospace;
		font-size: 0.875rem;
		background-color: #f8f9fa;
		color: #212529;
		border: 1px solid #dee2e6;
		overflow-y: auto;
		resize: vertical;
	}

	.custom-btn {
		min-width: 100px;
		height: 38px;
	}
</style>
