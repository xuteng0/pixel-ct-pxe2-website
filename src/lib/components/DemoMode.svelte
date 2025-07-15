<!-- src/lib/components/DemoMode.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

	let demoModeOptions: string[] = [];
	let selectedDemoMode: string = '';
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	let showDemoMode: boolean = false;

	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`DemoMode: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 1000)); // Inline delay
		}

		if ($appSettings.ptc_sel?.demo_mode && ($appSettings.ptc_sel?.demo_opts?.length ?? 0) > 0) {
			// Get demo mode options from protocol selection input options
			demoModeOptions = $appSettings.ptc_sel.demo_opts || [];
			showDemoMode = true;

			// Set initial selection from app settings or default to first option
			if (
				$appSettings.ptc_sel?.demo_mode &&
				demoModeOptions.includes($appSettings.ptc_sel.demo_mode)
			) {
				selectedDemoMode = $appSettings.ptc_sel.demo_mode;
			} else if (demoModeOptions.length > 0) {
				selectedDemoMode = demoModeOptions[0];
			}

			console.info('Demo mode options:', demoModeOptions);
			console.info('Selected demo mode:', selectedDemoMode);
		} else {
			// Hide the component if demo options are not available
			showDemoMode = false;
			console.info('Demo mode options not available, hiding component');
		}
	});

	/**
	 * Handles the update button click
	 */
	function handleUpdate(): void {
		console.log('Updating demo mode to:', selectedDemoMode);

		const currentSettings = $appSettings;
		if (!currentSettings) return;

		const updatedFields: Partial<AppSettings> = {
			ptc_sel: {
				...currentSettings.ptc_sel,
				demo_mode: selectedDemoMode
			}
		};

		postAppSettings(updatedFields)
			.then((success) => {
				if (success) {
					alertMessage = 'Demo mode updated successfully';
					alertType = 'success';
				} else {
					alertMessage = 'Failed to update demo mode';
					alertType = 'danger';
				}
			})
			.catch((error) => {
				alertMessage = error.message || 'Failed to update demo mode';
				alertType = 'danger';
			});
	}
</script>

{#if showDemoMode}
	<section class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body">
			<h2 class="card-title">Demo Mode</h2>

			<form on:submit|preventDefault={handleUpdate}>
				<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
					<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
						<div class="alert alert-info mb-3">
							<p class="mb-0">
								Select the demo mode from the dropdown menu and click "Update" to save.
							</p>
						</div>

						<div class="mb-3">
							<label for="demo-mode-select" class="form-label">Demo Mode</label>
							<select
								id="demo-mode-select"
								class="form-select"
								bind:value={selectedDemoMode}
								aria-label="Demo mode selection"
							>
								{#each demoModeOptions as option}
									<option value={option}>{option}</option>
								{/each}
							</select>
						</div>

						<div class="d-grid gap-2 mt-4">
							<button
								type="submit"
								class="btn btn-info button-effect"
								disabled={$isUpdating || $connectionStatus !== 'connected' || !selectedDemoMode}
							>
								Update Demo Mode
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
		box-shadow: 0 4px 8px rgba(0, 191, 179, 0.3);
	}
</style>
