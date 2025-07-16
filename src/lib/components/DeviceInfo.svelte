<!-- src/lib/components/DeviceInfo.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Alert from './Alert.svelte';
	import {
		productionSettings,
		isUpdating,
		appSettings,
		connectionStatus,
		fetchAllSettings,
		postProductionSettings,
		resetProductionSettings,
		rebootDevice
	} from '$lib/api/rest_store';

	// Props
	export let editable: boolean = false; // Control editability

	// Local state
	let sn = '';
	let eth_mac = '';
	let wifi_mac = '';
	let fv = '';
	let ptc = '';
	let sha = '';
	let waitingForReboot = false;
	let successMessage = '';
	let errorMessage = '';

	onMount(async () => {
		// Wait until appSettings and productionSettings are available
		while (!$appSettings || !$productionSettings) {
			console.warn(`DeviceInfo: Waiting for appSettings and productionSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		// Proceed once settings are available
		ptc = $appSettings?.ptc_sel?.input[0] || '';
		sn = $productionSettings?.sn || '';
		eth_mac = $productionSettings?.eth_mac || '';
		wifi_mac = $productionSettings?.wifi_mac || '';
		fv = $productionSettings?.fv || '';
		sha = $productionSettings?.sha || '';
	});

	// Function to refresh device information
	async function refreshDeviceInfo() {
		try {
			const success = await fetchAllSettings();
			console.log('Fetch Settings Success:', success); // Debug fetch result
			if (!success) {
				throw new Error('Failed to fetch settings');
			}

			// Sync local state with updated store values
			sn = $productionSettings?.sn || '';
			eth_mac = $productionSettings?.eth_mac || '';
			wifi_mac = $productionSettings?.wifi_mac || '';
			fv = $productionSettings?.fv || '';
			ptc = $appSettings?.ptc_sel?.input?.[0] || '';
			sha = $productionSettings?.sha || '';
		} catch (error: any) {
			console.error('Error refreshing device info:', error); // Debug error
			errorMessage = error?.message || 'Failed to refresh device information';
		}
	}

	// Function to save production settings
	async function saveSettings() {
		console.info('Saving settings...');
		try {
			const success = await postProductionSettings({
				sn,
				eth_mac,
				wifi_mac
			});
			if (success) {
				successMessage = 'Settings saved successfully';
			} else {
				throw new Error('Failed to save settings');
			}
		} catch (error: any) {
			errorMessage = error?.message || 'Failed to save settings';
		}
	}

	// Function to reset production settings
	async function resetSettings() {
		try {
			const success = await resetProductionSettings();
			if (success) {
				successMessage = 'Production settings reset successfully';
				// Refresh local state with reset values
				sn = $productionSettings?.sn || '';
				eth_mac = $productionSettings?.eth_mac || '';
				wifi_mac = $productionSettings?.wifi_mac || '';
				fv = $productionSettings?.fv || '';
				sha = $productionSettings?.sha || '';
			} else {
				throw new Error('Failed to reset production settings');
			}
		} catch (error: any) {
			errorMessage = error?.message || 'Failed to reset production settings';
		}
	}

	// Function to handle reboot
	async function handleReboot() {
		try {
			waitingForReboot = true;
			const success = await rebootDevice();
			if (success) {
				successMessage = 'Device rebooted successfully';
			} else {
				throw new Error('Failed to reboot device');
			}
		} catch (error: any) {
			errorMessage = error?.message || 'Failed to reboot device';
		} finally {
			waitingForReboot = false;
		}
	}
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Device Information</h2>

		{#if successMessage}
			<Alert
				type="success"
				dismissible
				message={successMessage}
				on:close={() => (successMessage = '')}
			/>
		{/if}
		{#if errorMessage}
			<Alert
				type="danger"
				dismissible
				message={errorMessage}
				on:close={() => (errorMessage = '')}
			/>
		{/if}

		<table class="table">
			<tbody>
				<tr>
					<th scope="row">Serial Number</th>
					<td>
						{#if editable}
							<input
								type="text"
								class="form-control"
								bind:value={sn}
								placeholder="Format: XXXXX-XXXX"
							/>
						{:else}
							<span>{sn || 'waiting...'}</span>
						{/if}
					</td>
				</tr>
				<tr>
					<th scope="row">MAC Address (Ethernet)</th>
					<td>
						{#if editable}
							<input
								type="text"
								class="form-control"
								bind:value={eth_mac}
								placeholder="Format: XX:XX:XX:XX:XX:XX"
							/>
						{:else}
							<span>{eth_mac || 'waiting...'}</span>
						{/if}
					</td>
				</tr>
				<tr>
					<th scope="row">MAC Address (WiFi)</th>
					<td>
						{#if editable}
							<input
								type="text"
								class="form-control"
								bind:value={wifi_mac}
								placeholder="Format: XX:XX:XX:XX:XX:XX"
							/>
						{:else}
							<span>{wifi_mac || 'waiting...'}</span>
						{/if}
					</td>
				</tr>
				<tr>
					<th scope="row">Firmware Version</th>
					<td>
						<span>{fv || 'waiting...'}</span>
					</td>
				</tr>
				<tr>
					<th scope="row">Protocol</th>
					<td>
						<span>{ptc || 'waiting...'}</span>
					</td>
				</tr>
				{#if editable}
					<tr>
						<th scope="row">SHA</th>
						<td>
							<span>{sha || 'waiting...'}</span>
						</td>
					</tr>
				{/if}
			</tbody>
		</table>

		<div class="d-grid gap-2">
			<button
				class="btn btn-info button-effect"
				disabled={$connectionStatus !== 'connected' || waitingForReboot || $isUpdating}
				on:click={refreshDeviceInfo}
			>
				Refresh
			</button>

			{#if editable}
				<button class="btn btn-success button-effect" 
				disabled={$connectionStatus !== 'connected' || waitingForReboot || $isUpdating}
				on:click={saveSettings}
					>Save</button
				>
				<button
					class="btn btn-warning button-effect"
					disabled={$connectionStatus !== 'connected' || waitingForReboot || $isUpdating}
					on:click={resetSettings}
				>
					Reset
				</button>
			{/if}

			<button
				class="btn btn-danger button-effect"
				disabled={$connectionStatus !== 'connected' || waitingForReboot || $isUpdating}
				on:click={handleReboot}
			>
				Reboot
			</button>
		</div>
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

	/* Button effect */
	.button-effect {
		transition: all 0.3s ease;
	}

	.button-effect:hover:not(:disabled) {
		transform: translateY(-2px);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
	}

	.button-effect:active:not(:disabled) {
		transform: translateY(0);
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
	}
</style>
