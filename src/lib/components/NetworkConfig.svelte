<!--  src/lib/components/NetworkConfig.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { connectionStatus, fetchSettings, isUpdating, postAppSettings } from '$lib/api/store';
	import EthernetConfig from './EthernetConfig.svelte';
	import WifiConfig from './WifiConfig.svelte';
	import Alert from './Alert.svelte'; // Import Alert component

	let ethRef: InstanceType<typeof EthernetConfig> | null = null;
	let wifiRef: InstanceType<typeof WifiConfig> | null = null;

	// Local state for alerts
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;

	$: updating = $isUpdating; // Subscribe to the global isUpdating store

	// Function to trigger updates in child components
	async function handleUpdateSettings() {
		console.log('Update button pressed, triggering child component updates...');

		try {
			// Trigger update functions in both child components
			ethRef?.syncToStore();
			wifiRef?.syncToStore();
			await postAppSettings();

			alertMessage = 'Network settings updated successfully';
			alertType = 'success';
		} catch (err: any) {
			console.error('Error updating settings:', err);
			alertMessage = err.message || 'Failed to update network settings';
			alertType = 'danger'; // Use 'danger' instead of 'error'
		}
	}

	// Load settings on component mount
	onMount(async () => {
		try {
			const success = await fetchSettings();
			if (!success) {
				throw new Error('Failed to load network settings');
			}
		} catch (error) {
			console.error('Error loading network settings:', error);
			alertMessage = 'Failed to load network settings';
			alertType = 'danger'; // Use 'danger' instead of 'error'
		}
	});
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Network Settings</h2>

		<!-- Alert Component -->
		{#if alertMessage}
			<Alert type={alertType} message={alertMessage} on:close={() => (alertMessage = null)} />
		{/if}

		{#if $isUpdating}
			<div class="d-flex justify-content-center my-4">
				<div class="spinner-border text-primary" role="status">
					<span class="visually-hidden">Loading...</span>
				</div>
			</div>
		{:else}
			<form on:submit|preventDefault={handleUpdateSettings}>
				<fieldset disabled={updating}>
					<!-- Ethernet Settings Component -->
					<EthernetConfig bind:this={ethRef} />

					<!-- WiFi Settings Component -->
					<WifiConfig bind:this={wifiRef} />
				</fieldset>

				<!-- Update Button -->
				<div class="d-grid gap-2">
					<button
						type="submit"
						class="btn btn-primary button-effect"
						disabled={updating || $connectionStatus !== 'connected'}
					>
						{#if updating}
							<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
							></span>
							Updating...
						{:else}
							Update Network Settings
						{/if}
					</button>
				</div>
			</form>
		{/if}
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
