<!-- src/lib/components/DeviceInfo.svelte -->
<script lang="ts">
	import { onMount, createEventDispatcher } from 'svelte';
	import Button from '$lib/components/Button.svelte';
	import {
		productionSettings,
		firmwareVersion,
		loading,
		fetchProductionSettings,
		fetchFirmwareVersion,
		appSettings,
		fetchAppSettings,
		updateProductionSettings
	} from '$lib/api/store';
	import { connectionStatus } from '$lib/api/connection';
	import type { ProductionSettings } from '$lib/api/endpoints';

	// Props
	export let onReboot: () => void = () => {};
	export let waitingForReboot: boolean = false;
	export let editable: boolean = false; // Control editability
	export let onSuccess: (message: string) => void = () => {};
	export let onError: (message: string) => void = () => {};

	// Event dispatcher
	const dispatch = createEventDispatcher();

	// Local state
	let infoLoading = false;
	let saveLoading = false;
	let originalSettings: Partial<ProductionSettings> = {
		SN: '',
		MAC_ETH: '',
		MAC_WIFI: ''
	};

	// Function to refresh device information
	async function refreshDeviceInfo() {
		infoLoading = true;
		try {
			await Promise.all([fetchProductionSettings(), fetchFirmwareVersion(), fetchAppSettings()]);

			// Store original values for comparison/reset
			if ($productionSettings) {
				originalSettings = {
					SN: $productionSettings.SN,
					MAC_ETH: $productionSettings.MAC_ETH,
					MAC_WIFI: $productionSettings.MAC_WIFI
				};
			}
		} catch (error: any) {
			onError(error?.message || 'Failed to refresh device information');
		} finally {
			infoLoading = false;
		}
	}

	// Function to save production settings
	async function saveSettings() {
		if (!$productionSettings) return;

		saveLoading = true;
		try {
			const success = await updateProductionSettings($productionSettings);

			if (success) {
				// Update original values after successful save
				originalSettings = {
					SN: $productionSettings.SN,
					MAC_ETH: $productionSettings.MAC_ETH,
					MAC_WIFI: $productionSettings.MAC_WIFI
				};
				onSuccess('Settings saved successfully');
				dispatch('success', { message: 'Settings saved successfully' });
			} else {
				throw new Error('Failed to save settings');
			}
		} catch (error: any) {
			console.error('Error saving settings:', error);
			onError(error?.message || 'Failed to save settings');
			dispatch('error', { message: error?.message || 'Failed to save settings' });
		} finally {
			saveLoading = false;
		}
	}

	// Function to update settings on the device
	async function updateSettings() {
		if (!$productionSettings) return;

		saveLoading = true;
		try {
			// In a real implementation, this would potentially call a different API endpoint
			// that writes the settings to the device hardware or triggers a specific update
			const success = await updateProductionSettings($productionSettings);

			if (success) {
				onSuccess('Device updated successfully');
				dispatch('success', { message: 'Device updated successfully' });
			} else {
				throw new Error('Failed to update device');
			}
		} catch (error: any) {
			console.error('Error updating device:', error);
			onError(error?.message || 'Failed to update device');
			dispatch('error', { message: error?.message || 'Failed to update device' });
		} finally {
			saveLoading = false;
		}
	}

	// Function to reset form to original values
	function resetForm() {
		if ($productionSettings) {
			$productionSettings.SN = originalSettings.SN || '';
			$productionSettings.MAC_ETH = originalSettings.MAC_ETH || '';
			$productionSettings.MAC_WIFI = originalSettings.MAC_WIFI || '';
		}
	}

	// Check if values have been modified
	$: hasChanges =
		$productionSettings &&
		($productionSettings.SN !== originalSettings.SN ||
			$productionSettings.MAC_ETH !== originalSettings.MAC_ETH ||
			$productionSettings.MAC_WIFI !== originalSettings.MAC_WIFI);

	// Load device information on component mount
	onMount(async () => {
		try {
			await refreshDeviceInfo();

			// In dev mode without a backend, ensure connection status is 'connected'
		} catch (error) {
			console.error('Error loading device info:', error);
		}
	});
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Device Information</h2>

		{#if $loading || infoLoading}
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
							{#if editable}
								<input
									type="text"
									class="form-control"
									bind:value={$productionSettings.SN}
									disabled={saveLoading}
									placeholder="Enter serial number"
								/>
							{:else}
								{$productionSettings?.SN || 'Not available'}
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
									bind:value={$productionSettings.MAC_ETH}
									disabled={saveLoading}
									placeholder="Format: XX:XX:XX:XX:XX:XX"
								/>
							{:else}
								{$productionSettings?.MAC_ETH || 'Not available'}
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
									bind:value={$productionSettings.MAC_WIFI}
									disabled={saveLoading}
									placeholder="Format: XX:XX:XX:XX:XX:XX"
								/>
							{:else}
								{$productionSettings?.MAC_WIFI || 'Not available'}
							{/if}
						</td>
					</tr>
					<tr>
						<th scope="row">Firmware Version</th>
						<td>{$firmwareVersion || 'Not available'}</td>
					</tr>
					<tr>
						<th scope="row">Protocol Selection</th>
						<td>{$appSettings?.ptc_sel?.input?.[0] || 'Not available'}</td>
					</tr>
				</tbody>
			</table>

			<div class="d-grid gap-2">
				<Button
					variant="info"
					disabled={infoLoading || $connectionStatus !== 'connected' || waitingForReboot}
					loading={infoLoading}
					loadingText="Refreshing..."
					on:click={refreshDeviceInfo}
				>
					Refresh
				</Button>

				{#if editable}
					<Button
						variant="warning"
						disabled={saveLoading || $connectionStatus !== 'connected'}
						loading={saveLoading}
						loadingText="Updating..."
						on:click={updateSettings}
					>
						Update
					</Button>
				{/if}

				<Button
					variant="danger"
					disabled={$connectionStatus !== 'connected' ||
						$loading ||
						infoLoading ||
						waitingForReboot}
					loading={waitingForReboot}
					loadingText="Rebooting..."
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
