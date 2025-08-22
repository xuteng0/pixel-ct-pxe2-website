<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';


	let locationOptions: string[] = [];
	let selectedLocation: string = '';
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	let showDeviceLocation: boolean = false;

	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`DeviceLocation: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		const mappings = $appSettings.mappings;
		if (mappings && mappings.device_loc_sel && mappings.device_loc_opts && mappings.device_loc_opts.length > 0) {
			// Show the component only if both device_loc_sel and device_loc_opts are present
			showDeviceLocation = true;
			locationOptions = mappings.device_loc_opts;

			// Set initial selection from app settings or default to first option
			if (locationOptions.includes(mappings.device_loc_sel)) {
				selectedLocation = mappings.device_loc_sel;
			} else {
				selectedLocation = locationOptions[0];
			}

			console.info('Location options:', locationOptions);
			console.info('Selected location:', selectedLocation);
		} else {
			showDeviceLocation = false;
			console.info('Device location info not available, hiding component');
		}
	});

	/**
	 * Handles the update button click
	 */
	function handleUpdate(): void {
		console.log('Updating device location to:', selectedLocation);

		const currentSettings = $appSettings;
		if (!currentSettings) return;

		const updatedFields: Partial<AppSettings> = {
			mappings: {
				...currentSettings.mappings,
				device_loc_sel: selectedLocation
			}
		};

		postAppSettings(updatedFields)
			.then((success) => {
				if (success) {
					alertMessage = 'Device location updated successfully';
					alertType = 'success';
				} else {
					alertMessage = 'Failed to update device location';
					alertType = 'danger';
				}
			})
			.catch((error) => {
				alertMessage = error.message || 'Failed to update device location';
				alertType = 'danger';
			});
	}
</script>

{#if showDeviceLocation}
<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Device Location</h2>

		<form on:submit|preventDefault={handleUpdate}>
			<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
				<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
					<div class="alert alert-info mb-3">
						<p class="mb-0">
							Select the device location from the dropdown menu and click "Update" to save.
						</p>
					</div>

					<div class="mb-3">
						<label for="location-select" class="form-label">Location</label>
						<select
							id="location-select"
							class="form-select"
							bind:value={selectedLocation}
							aria-label="Location selection"
						>
							{#each locationOptions as option}
								<option value={option}>{option}</option>
							{/each}
						</select>
					</div>

					<div class="d-grid gap-2 mt-4">
						<button
							type="submit"
							class="btn btn-info button-effect"
							disabled={$isUpdating || $connectionStatus !== 'connected' || !selectedLocation}
						>
							Update Device Location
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
