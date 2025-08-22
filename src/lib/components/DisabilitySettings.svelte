<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

	let timeoutValueString: string = '';
	let timeoutValue: number | null = null;
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	let keepDoorsOpen: boolean = true;
	let showDisabilitySettings: boolean = false;

	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`DisabilitySettings: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		if ($appSettings?.disability) {
			// Show the component if disability settings are available
			showDisabilitySettings = true;

			if ($appSettings.disability.timeout) {
				// Set initial timeout value from app settings
				timeoutValueString = $appSettings.disability.timeout;
				timeoutValue = parseInt(timeoutValueString, 10);
				keepDoorsOpen = timeoutValue > 0;
				// print timeoutValue
				console.log('Initial timeout value:', timeoutValue);
				console.log('Initial timeout value string:', timeoutValueString);
			} else {
				// Set default timeout value if not available in app settings
				timeoutValue = 0;
				keepDoorsOpen = false;
				console.warn('timeout value not found, Default timeout value:', timeoutValue);
			}

			console.info('Disability settings available, showing component');
		} else {
			// Hide the component if disability settings are not available
			showDisabilitySettings = false;
			console.info('Disability settings not available, hiding component');
		}
	});

	$: if (!keepDoorsOpen) {
		timeoutValue = 0;
	} else if (keepDoorsOpen && timeoutValue === 0) {
		// Reset timeout value to default 30 seconds when toggled on
		timeoutValue = 30;
	}

	/**
	 * Handles the update button click
	 */
	function handleUpdate(): void {
		if (keepDoorsOpen && (timeoutValue === null || timeoutValue < 0)) {
			alertMessage = 'Please enter a valid timeout value.';
			alertType = 'warning';
			return;
		}

		timeoutValueString = timeoutValue?.toString() ?? '0';
		console.log('Updating timeout value to:', timeoutValueString);

		const currentSettings = $appSettings;
		if (!currentSettings) return;

		const updatedFields: Partial<AppSettings> = {
			disability: {
				...currentSettings.disability,
				timeout: timeoutValueString
			}
		};

		postAppSettings(updatedFields)
			.then((success) => {
				if (success) {
					alertMessage = 'Timeout value updated successfully';
					alertType = 'success';
				} else {
					alertMessage = 'Failed to update timeout value';
					alertType = 'danger';
				}
			})
			.catch((error) => {
				alertMessage = error.message || 'Failed to update timeout value';
				alertType = 'danger';
			});
	}
</script>

{#if showDisabilitySettings}
	<section class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body">
			<h2 class="card-title">Accessibility Settings</h2>

			<form on:submit|preventDefault={handleUpdate}>
				<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
					<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
						<div id="keep-doors-open-description" class="alert alert-info mb-3">
							<p class="mb-0">
								Enable this option to keep the doors open during accessibility mode until a floor
								level selection is made. Click "Update" to save your changes.
							</p>
						</div>

						<div class="form-check mb-3">
							<input
								class="form-check-input"
								type="checkbox"
								id="keep-doors-open"
								bind:checked={keepDoorsOpen}
								aria-describedby="keep-doors-open-description"
							/>
							<label class="form-check-label" for="keep-doors-open">
								Keep Doors On Hold In Accessibility Mode
							</label>
						</div>

						{#if keepDoorsOpen}
							<div id="timeout-input-description" class="alert alert-info mb-3">
								<p class="mb-0">
									Specify the duration (in seconds) to keep the doors open while waiting for a floor
									level selection. If no selection is made within this period, the doors will close
									automatically.
								</p>
							</div>

							<div class="mb-3">
								<label for="timeout-input" class="form-label">Timeout (seconds)</label>
								<input
									id="timeout-input"
									type="number"
									class="form-control"
									bind:value={timeoutValue}
									min="0"
									aria-label="Timeout input"
									aria-describedby="timeout-input-description"
								/>
							</div>
						{/if}

						<div class="d-grid gap-2 mt-4">
							<button
								type="submit"
								class="btn btn-info button-effect"
								disabled={$isUpdating ||
									$connectionStatus !== 'connected' ||
									(keepDoorsOpen && timeoutValue === null)}
							>
								Update Accessibility Settings
							</button>
						</div>
					</div>
				</fieldset>
			</form>

			{#if alertMessage}
				<Alert
					type={alertType}
					message={alertMessage}
					dismissible={true}
					autoDismiss={true}
					dismissTimeout={5000}
					on:dismiss={() => (alertMessage = null)}
				/>
			{/if}
		</div>
	</section>
{/if}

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
