<!--  src/lib/components/NetworkConfig.svelte -->
<script lang="ts">
	import {
		connectionStatus,
		isUpdating,
		postAppSettings,
		appSettings,
		fetchAllSettings
	} from '$lib/api/rest_store';
	import EthernetConfig from './EthernetConfig.svelte';
	import WifiConfig from './WifiConfig.svelte';
	import Alert from './Alert.svelte';

	let ethRef: InstanceType<typeof EthernetConfig> | null = null;
	let wifiRef: InstanceType<typeof WifiConfig> | null = null;
	let alertRef: InstanceType<typeof Alert> | null = null;

	// Local DHCP state for reactive UI updates
	let dhcpEnabled: boolean = false;

	// Local state for alerts (keeping for backward compatibility)

	// Function to trigger updates in child components
	async function handleUpdateSettings() {
		console.log('Update button pressed, triggering child component updates...');

		try {
			// Trigger update functions in both child components
			ethRef?.syncToStore();
			wifiRef?.syncToStore();
			await postAppSettings();

			const successMessage = dhcpEnabled
				? 'Network settings updated successfully. Please refresh to get the latest IP information from DHCP.'
				: 'Network settings updated successfully';
			alertRef?.showMessage(successMessage, 'success');
			console.log('Network settings updated successfully');
		} catch (err: any) {
			console.error('Error updating settings:', err);
			alertRef?.showMessage(err.message || 'Failed to update network settings', 'danger');
		}
	}

	// Function to refresh network settings
	async function refreshNetworkSettings() {
		try {
			await fetchAllSettings();
			// Update child component UI with fresh data
			ethRef?.syncFromStore();
			wifiRef?.syncFromStore();
			alertRef?.showMessage('Network settings refreshed successfully', 'success');
		} catch (error: any) {
			console.error('Error refreshing network settings:', error);
			alertRef?.showMessage(error?.message || 'Failed to refresh network settings', 'danger');
		}
	}
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Network Settings</h2>

		<form on:submit|preventDefault={handleUpdateSettings}>
			<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
				<div class=" {$isUpdating ? 'opacity-50' : ''}">
					<!-- Ethernet Settings Component -->
					<EthernetConfig bind:this={ethRef} bind:dhcpEnabled />

					<!-- WiFi Settings Component -->
					<WifiConfig bind:this={wifiRef} />

					<!-- Update and Refresh Buttons -->
					<div class="d-grid gap-2 mt-4">
						<button type="submit" class="btn btn-info button-effect">
							{#if $isUpdating}
								<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
								></span>
								Updating...
							{:else}
								Update Network Settings
							{/if}
						</button>

						{#if dhcpEnabled && $appSettings?.network?.eth_dhcp === 'true'}
							<button class="btn btn-success button-effect" on:click={refreshNetworkSettings}>
								Refresh DHCP IP Info
							</button>
						{/if}
					</div>
				</div>
			</fieldset>
		</form>

		<Alert bind:this={alertRef} />
	</div>
</section>

<style>
	h2 {
		color: #00bfb3;
	}

	/* Button effect - matching DeviceInfo.svelte style */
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
