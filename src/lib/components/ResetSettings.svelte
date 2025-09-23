<script lang="ts">
	import { isUpdating, connectionStatus, appSettings, resetAppSettings } from '$lib/api/rest_store';
	import Alert from '$lib/components/Alert.svelte';

	let alertRef: Alert | null = null;

	/**
	 * Handles the reset button click
	 */
	async function handleReset(): Promise<void> {
		if (!confirm('Are you sure you want to reset all settings to factory defaults?')) {
			return;
		}

		alertRef?.showMessage('The device is rebooting. It should be back online in about 30 seconds. If it doesn\'t connect, check your network and refresh the page.', 'info');

		try {
			const success = await resetAppSettings();
			if (success) {
				alertRef?.showMessage('Settings have been reset to factory defaults.', 'success');
			} else {
				throw new Error('Failed to reset settings.');
			}
		} catch (error: any) {
			alertRef?.showMessage(error.message || 'Failed to reset settings.', 'danger');
		}
	}

	/**
	 * Handles the backup button click
	 */
	function handleBackup(): void {
		const settings = $appSettings;
		if (!settings) {
			alertRef?.showMessage('No settings available to backup.', 'warning');
			return;
		}

		const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'applicationSettings.json';
		a.click();
		URL.revokeObjectURL(url);
	}
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Reset Settings</h2>
		<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
			<div class=" {$isUpdating ? 'opacity-50' : ''}">
				<div class="alert alert-warning mb-3">
					<p class="mb-0">
						Clicking "Reset Settings" will restore all settings to their factory defaults. This
						action cannot be undone.
					</p>
				</div>

				<div class="d-grid gap-2 mt-4">
					<button type="button" class="btn btn-danger button-effect" on:click={handleReset}>
						Reset Settings
					</button>
					<button
						type="button"
						class="btn btn-secondary button-effect"
						on:click={handleBackup}
						disabled={!$appSettings}
					>
						Backup Current Settings
					</button>
				</div>
			</div>
		</fieldset>

		<Alert bind:this={alertRef} dismissTimeout={30000} />
	</div>
</section>

<style>
	h2 {
		color: #00bfb3;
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
