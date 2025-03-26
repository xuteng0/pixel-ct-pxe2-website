<!-- src/lib/components/WifiConfig.svelte -->
<script lang="ts">
	import { api } from '$lib/api/client';
	import { appSettings, productionSettings, isUpdating, postAppSettings } from '$lib/api/store';
	import type { AppSettings, NetworkSettings } from '$lib/api/types';

	// Local state derived from stores
	$: wifi_ip = $appSettings?.network.wifi_ip;
	$: wifi_gateway = $appSettings?.network.wifi_gateway;
	$: wifi_netmask = $appSettings?.network.wifi_netmask;
	$: macAddress = $productionSettings?.MAC_WIFI;
	$: updating = $isUpdating; // Subscribe to the global isUpdating store

	// Props - callbacks
	export let onSuccess: (message: string) => void = () => {};
	export let onError: (message: string) => void = () => {};

	// Local state
	let isTerminatingWifi = false;

	// Terminate WiFi functionality
	async function terminateWiFi() {
		try {
			console.log('Terminating WiFi...');
			isTerminatingWifi = true;

			const result = await api.shutdownWiFi();

			if (result) {
				console.log('WiFi terminated successfully');
				onSuccess('WiFi terminated successfully');
			} else {
				throw new Error('Failed to terminate WiFi');
			}
		} catch (error) {
			console.error('Error terminating WiFi:', error);
			onError('Failed to terminate WiFi');
		} finally {
			isTerminatingWifi = false;
		}
	}

	// Update settings function
	export async function updateSettings() {
		console.log('Updating WiFi settings...');
		try {
			// Create a partial update for the network section
			const updatedFields: Partial<AppSettings> = {
				network: {
					wifi_ip: wifi_ip ?? '', // Use nullish coalescing to default to an empty string
					wifi_gateway: wifi_gateway ?? '',
					wifi_netmask: wifi_netmask ?? ''
				} as Partial<NetworkSettings> // Explicitly cast to Partial<NetworkSettings>
			};

			// Pass the partial update to the store
			const success = await postAppSettings(updatedFields);
			if (success) {
				console.log('WiFi settings updated successfully');
			} else {
				console.error('Failed to update WiFi settings');
			}
		} catch (error) {
			console.error('Error updating WiFi settings:', error);
		}
	}
</script>

<div class="mb-4 {updating ? 'opacity-50' : ''}">
	<h3 class="h5 border-bottom pb-2">WiFi Access Point Settings</h3>

	<div class="row g-3">
		<div class="col-md-4">
			<label for="wifiIp" class="form-label">IP Address</label>
			<input
				type="text"
				class="form-control"
				id="wifiIp"
				bind:value={wifi_ip}
				placeholder="10.100.1.151"
				disabled={updating}
			/>
		</div>

		<div class="col-md-4">
			<label for="wifiGateway" class="form-label">Gateway</label>
			<input
				type="text"
				class="form-control"
				id="wifiGateway"
				bind:value={wifi_gateway}
				placeholder="10.100.1.1"
				disabled
			/>
		</div>

		<div class="col-md-4">
			<label for="wifiNetmask" class="form-label">Subnet Mask</label>
			<input
				type="text"
				class="form-control"
				id="wifiNetmask"
				bind:value={wifi_netmask}
				placeholder="255.255.255.0"
				disabled
			/>
		</div>
	</div>

	<!-- WiFi MAC Address (Read-only) -->
	<div class="row g-3 mt-3">
		<div class="col-md-4">
			<label for="wifiMac" class="form-label">MAC Address</label>
			<input type="text" class="form-control" id="wifiMac" bind:value={macAddress} disabled />
		</div>

		<div class="col-md-4 d-flex align-items-end">
			<button
				type="button"
				class="btn btn-danger"
				on:click={terminateWiFi}
				disabled={isTerminatingWifi}
			>
				{#if isTerminatingWifi}
					<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
					></span>
					Terminating...
				{:else}
					Terminate WiFi
				{/if}
			</button>
		</div>
	</div>
</div>
