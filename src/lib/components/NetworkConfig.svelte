<script lang="ts">
	import { onMount } from 'svelte';
	import { connectionStatus, fetchSettings, isUpdating } from '$lib/api/store';
	import EthernetConfig from './EthernetConfig.svelte';
	import WifiConfig from './WifiConfig.svelte';

	// Props
	export let onUpdateSuccess: (message: string) => void = () => {};
	export let onUpdateError: (message: string) => void = () => {};

	$: updating = $isUpdating; // Subscribe to the global isUpdating store

	// References to child components
	let ethernetConfigRef: EthernetConfig;
	let wifiConfigRef: WifiConfig;

	// Function to trigger updates in child components
	async function handleUpdateSettings() {
		console.log('Update button pressed, triggering child component updates...');

		try {
			// Trigger update functions in both child components
			await Promise.all([ethernetConfigRef?.updateSettings(), wifiConfigRef?.updateSettings()]);

			onUpdateSuccess('Network settings updated successfully');
		} catch (err: any) {
			console.error('Error updating settings:', err);
			onUpdateError(err.message || 'Failed to update network settings');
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
			onUpdateError('Failed to load network settings');
		}
	});
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Network Settings</h2>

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
					<EthernetConfig bind:this={ethernetConfigRef} />

					<!-- WiFi Settings Component -->
					<WifiConfig bind:this={wifiConfigRef} />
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
