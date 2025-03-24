<!-- src/routes/+page.svelte -->
<script lang="ts">
	import { error as apiError } from '$lib/api/store';
	import { rebootAndWaitForReconnection } from '$lib/api/connection';

	// Import components
	import Alert from '$lib/components/Alert.svelte';
	import DeviceInfo from '$lib/components/DeviceInfo.svelte';
	import FirmwareUpdate from '$lib/components/FirmwareUpdate.svelte';

	// Local state for UI
	let errorMessage = '';
	let successMessage = '';
	let waitingForReboot = false;

	// Handle API errors
	$: if ($apiError && !errorMessage) {
		errorMessage = $apiError;
	}

	// Function to reboot device
	async function handleReboot() {
		if (confirm('Are you sure you want to reboot the device?')) {
			waitingForReboot = true;
			errorMessage = '';
			successMessage = 'Initiating device reboot...';

			try {
				const success = await rebootAndWaitForReconnection(
					12, // More attempts
					2000, // 2 second between attempts
					(attempt, max) => {
						console.log(`Reconnection attempt ${attempt}/${max}...`);
					}
				);

				if (success) {
					successMessage = 'Device rebooted successfully!';
				} else {
					errorMessage =
						'Failed to reconnect after reboot. The device may still be rebooting. Please refresh the page in a few moments.';
				}
			} catch (err: any) {
				errorMessage = `Reboot error: ${err.message}`;
			} finally {
				waitingForReboot = false;
			}
		}
	}
</script>

<svelte:head>
	<title>Home - CT-PX2-E Encoder</title>
</svelte:head>

<!-- Alert messages -->
{#if errorMessage}
	<Alert type="danger" message={errorMessage} on:dismiss={() => (errorMessage = '')} />
{/if}

{#if successMessage}
	<Alert type="success" message={successMessage} on:dismiss={() => (successMessage = '')} />
{/if}

<!-- Device Information Component -->
<DeviceInfo {waitingForReboot} onReboot={handleReboot} />

<!-- Firmware Update Component -->
<FirmwareUpdate
	{waitingForReboot}
	onRebootStart={() => (waitingForReboot = true)}
	onRebootComplete={() => (waitingForReboot = false)}
	onError={(message) => (errorMessage = message)}
	onSuccess={(message) => (successMessage = message)}
/>
