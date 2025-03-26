<!-- src/lib/components/DeviceInfo.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Button from '$lib/components/Button.svelte';
	import {
		productionSettings,
		firmwareVersion,
		isUpdating,
		appSettings,
		connectionStatus,
		fetchSettings,
		postProductionSettings
	} from '$lib/api/store';

	// Props
	export let onReboot: () => void = () => {};
	export let waitingForReboot: boolean = false;
	export let editable: boolean = false; // Control editability
	export let onSuccess: (message: string) => void = () => {};
	export let onError: (message: string) => void = () => {};

	// Local state for two-way binding
	let localSN = '';
	let localMAC_ETH = '';
	let localMAC_WIFI = '';
	let localFirmwareVersion = '';
	let localInputProtocol = '';

	// Sync local state with store
	$: if ($productionSettings) {
		localSN = $productionSettings.SN;
		localMAC_ETH = $productionSettings.MAC_ETH;
		localMAC_WIFI = $productionSettings.MAC_WIFI;
	}
	$: localFirmwareVersion = $firmwareVersion;
	$: localInputProtocol = $appSettings?.ptc_sel?.input?.[0] || '';

	// Function to refresh device information
	async function refreshDeviceInfo() {
		try {
			const success = await fetchSettings();
			if (!success) {
				throw new Error('Failed to fetch settings');
			}
		} catch (error: any) {
			onError(error?.message || 'Failed to refresh device information');
		}
	}

	// Function to save production settings
	async function saveSettings() {
		try {
			const success = await postProductionSettings({
				SN: localSN,
				MAC_ETH: localMAC_ETH,
				MAC_WIFI: localMAC_WIFI
			});
			if (success) {
				onSuccess('Settings saved successfully');
			} else {
				throw new Error('Failed to save settings');
			}
		} catch (error: any) {
			onError(error?.message || 'Failed to save settings');
		}
	}

	// Load device information on component mount
	onMount(async () => {
		try {
			await refreshDeviceInfo();
		} catch (error) {
			console.error('Error isUpdating device info:', error);
		}
	});
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Device Information</h2>

		{#if $isUpdating}
			<div class="d-flex justify-content-center my-4">
				<div class="spinner-border text-primary" role="status">
					<span class="visually-hidden">Loading...</span>
				</div>
			</div>
		{:else}
			<table class="table">
				<tbody>
					<tr>
						<th scope="row">Serial Number</th>
						<td>
							<input
								type="text"
								class="form-control"
								bind:value={localSN}
								placeholder="Enter serial number"
								disabled={!editable}
							/>
						</td>
					</tr>
					<tr>
						<th scope="row">MAC Address (Ethernet)</th>
						<td>
							<input
								type="text"
								class="form-control"
								bind:value={localMAC_ETH}
								placeholder="Format: XX:XX:XX:XX:XX:XX"
								disabled={!editable}
							/>
						</td>
					</tr>
					<tr>
						<th scope="row">MAC Address (WiFi)</th>
						<td>
							<input
								type="text"
								class="form-control"
								bind:value={localMAC_WIFI}
								placeholder="Format: XX:XX:XX:XX:XX:XX"
								disabled={!editable}
							/>
						</td>
					</tr>
					<tr>
						<th scope="row">Firmware Version</th>
						<td>
							<input
								type="text"
								class="form-control"
								value={localFirmwareVersion}
								disabled
							/>
						</td>
					</tr>
					<tr>
						<th scope="row">Protocol</th>
						<td>
							<input
								type="text"
								class="form-control"
								value={localInputProtocol}
								disabled
							/>
						</td>
					</tr>
				</tbody>
			</table>

			<div class="d-grid gap-2">
				<Button
					variant="info"
					disabled={$connectionStatus !== 'connected' || waitingForReboot}
					on:click={refreshDeviceInfo}
				>
					Refresh
				</Button>

				{#if editable}
					<Button
						variant="warning"
						on:click={saveSettings}
					>
						Save
					</Button>
				{/if}

				<Button
					variant="danger"
					disabled={$connectionStatus !== 'connected' || waitingForReboot}
					on:click={onReboot}
				>
					Reboot
				</Button>
			</div>
		{/if}
	</div>
</section>

<style>
	h2 {
		color: #00bfb3;
	}

	.form-control:focus {
		border-color: #00bfb3;
		box-shadow: 0 0 0 0.25rem rgba(0, 191, 179, 0.25);
	}
</style>
