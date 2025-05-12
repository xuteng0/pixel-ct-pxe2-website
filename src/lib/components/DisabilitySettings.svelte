<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

    let timeoutValueString: string = '';
	let timeoutValue: number | null = null;
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;

	onMount(async () => {
        while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`DisabilitySettings: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		if ($appSettings?.disability?.timeout) {
			// Set initial timeout value from app settings
			timeoutValueString = $appSettings.disability.timeout;
            timeoutValue = parseInt(timeoutValueString, 10);
            // print timeoutValue
            console.log('Initial timeout value:', timeoutValue);
            console.log('Initial timeout value string:', timeoutValueString);
		}
        else {
            // Set default timeout value if not available in app settings
            timeoutValue = 0;
            console.warn('timeout value  not found, Default timeout value:', timeoutValue);
        }
	});

	/**
	 * Handles the update button click
	 */
	function handleUpdate(): void {
		if (timeoutValue === null || timeoutValue < 0) {
			alertMessage = 'Please enter a valid timeout value.';
			alertType = 'warning';
			return;
		}

		
        timeoutValueString = timeoutValue.toString();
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

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Accessibility Settings</h2>

		<form on:submit|preventDefault={handleUpdate}>
			<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
				<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
					<div class="alert alert-info mb-3">
						<p class="mb-0">
							The Doors will be held open during accessibility mode until a floor level selection has been made.
                            If no selection has been made for the following period the doors will be released. 
                            Enter a period in seconds and click "Update" to save.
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
						/>
					</div>

					<div class="d-grid gap-2 mt-4">
						<button
							type="submit"
							class="btn btn-primary button-effect"
							disabled={$isUpdating || $connectionStatus !== 'connected' || timeoutValue === null}
						>
							Update Timeout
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
