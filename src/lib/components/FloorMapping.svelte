<!-- src/lib/components/FloorMapping.svelte -->
<script lang="ts">
	import { parseFloorNotation, labelsToNotation } from './FloorMapping.utils';
	import { onMount } from 'svelte';
	import { appSettings, postAppSettings, connectionStatus, isUpdating } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

	// Local state
	let floorInput = '';
	let frontFloorInput = '';
	let rearFloorInput = '';
	let floorLabels: string[] = [];
	let frontFloorButton: string[] = [];
	let rearFloorButton: string[] = [];

	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;

	// Add state for grid visibility
	let isTableExpanded: boolean = false;

	// Add state for using same buttons as floor labels
	let useRearFloorLabels: boolean = true;

	// Initialize from store once on mount
	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`FloorMapping: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 1000)); // Inline delay
		}

		if ($appSettings?.mappings?.floor_labels) {
			floorLabels = [...$appSettings.mappings.floor_labels];
			floorInput = labelsToNotation(floorLabels);
		} else {
			console.warn('No floor labels found in app settings');
		}

		// Initialize front and rear floor button values
		if ($appSettings?.mappings?.floor_btns_f) {
			frontFloorButton = $appSettings.mappings.floor_btns_f;
			frontFloorInput = labelsToNotation(frontFloorButton);
		}

		if ($appSettings?.mappings?.floor_btns_r) {
			rearFloorButton = $appSettings.mappings.floor_btns_r;
			rearFloorInput = labelsToNotation(rearFloorButton);
		}

		// Check if front and rear buttons match floor labels
		useRearFloorLabels = areFloorLabelsDifferent();
	});

	// Function to check if front and rear buttons differ from floor labels
	function areFloorLabelsDifferent(): boolean {
		// If front and rear floors are null, return false
		if (!frontFloorButton.length && !rearFloorButton.length) {
			return false;
		}

		// If rear floor is null and front floor matches floor labels, return false
		if (!rearFloorButton.length && frontFloorButton.length === floorLabels.length) {
			if (frontFloorButton.every((label, i) => label === floorLabels[i])) {
				return false;
			}
		}

		// If front, rear, and floor labels match, return false
		if (
			frontFloorButton.length === floorLabels.length &&
			rearFloorButton.length === floorLabels.length &&
			frontFloorButton.every((label, i) => label === floorLabels[i]) &&
			rearFloorButton.every((label, i) => label === floorLabels[i])
		) {
			return false;
		}

		// Otherwise, return true
		return true;
	}

	// Function to update settings
	async function sendFloorMapping() {
		console.info('Update button pressed for floor mappings');

		try {
			const currentSettings = $appSettings;
			if (!currentSettings) return false;

			const updatedSettings: Partial<AppSettings> = {
				mappings: {
					...currentSettings.mappings,
					floor_labels: floorLabels,
					floor_btns_f: frontFloorButton,
					floor_btns_r: rearFloorButton
				}
			};

			console.info('Floor settings to be updated:', updatedSettings);

			// Update settings via API
			const result = await postAppSettings(updatedSettings);

			if (result) {
				// console.info('Floor labels updated successfully');
				alertType = 'success';
				alertMessage = 'Floor settings updated successfully';
			} else {
				alertType = 'danger';
				alertMessage = 'Failed to update floor settings';
				// console.warn('Floor labels update failed');
			}
		} catch (err: any) {
			// console.error('Error updating floor labels:', err);
			alertType = 'danger';
			alertMessage = err.message || 'Failed to update floor settings';
		}
	}

	// Function to generate all labels from notation
	function generateAllLabels() {
		try {
			// Generate floor labels
			const newFloorLabels = parseFloorNotation(floorInput);
			if (newFloorLabels.length > 128) {
				console.error(`Too many floor labels: ${newFloorLabels.length}. Maximum is 128.`);
				alertType = 'danger';
				alertMessage = `Too many floor labels: ${newFloorLabels.length}. Maximum is 128.`;
				return;
			}
			floorLabels = [...newFloorLabels];
			floorInput = labelsToNotation(floorLabels); // Update input field

			// If using same buttons, set both front and rear buttons to empty
			if (!useRearFloorLabels) {
				frontFloorButton = [];
				rearFloorButton = [];
				frontFloorInput = '';
				rearFloorInput = '';
			} else {
				// Generate front floor button labels
				const newFrontLabels = parseFloorNotation(frontFloorInput);
				if (newFrontLabels.length > 128) {
					console.error(`Too many front floor buttons: ${newFrontLabels.length}. Maximum is 128.`);
					alertType = 'danger';
					alertMessage = `Too many front floor buttons: ${newFrontLabels.length}. Maximum is 128.`;
					return;
				}
				frontFloorButton = [...newFrontLabels];

				// Generate rear floor button labels
				const newRearLabels = parseFloorNotation(rearFloorInput);
				if (newRearLabels.length > 128) {
					console.error(`Too many rear floor buttons: ${newRearLabels.length}. Maximum is 128.`);
					alertType = 'danger';
					alertMessage = `Too many rear floor buttons: ${newRearLabels.length}. Maximum is 128.`;
					return;
				}
				rearFloorButton = [...newRearLabels];

				// remove duplicate floors
				frontFloorButton = frontFloorButton.map((label, i) =>
					label === floorLabels[i] ? '' : label
				);
				rearFloorButton = rearFloorButton.map((label, i) =>
					label === floorLabels[i] ? '' : label
				);

				// Update input fields
				frontFloorInput = labelsToNotation(frontFloorButton); // Update input field
				rearFloorInput = labelsToNotation(rearFloorButton); // Update input field
			}

			console.info(
				`Generated ${floorLabels.length} floor labels, ${frontFloorButton.length} front buttons, and ${rearFloorButton.length} rear buttons`
			);
			alertType = 'success';
			alertMessage = 'Labels generated successfully';

			// Expand the accordion to show the generated labels
			isTableExpanded = true;
		} catch (error: any) {
			console.error('Error parsing floor notation:', error);
			alertType = 'danger';
			alertMessage = error.message || 'Error generating labels';
		}
	}

	// Helper function to get the maximum length of the three arrays
	function getMaxLength(): number {
		return Math.max(floorLabels.length, frontFloorButton.length, rearFloorButton.length);
	}
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Floor Mapping</h2>

		<form on:submit|preventDefault={sendFloorMapping}>
			<fieldset disabled={$isUpdating}>
				<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
					<div class="alert alert-info mb-3">
						<h6 class="mb-2 fw-bold">How to Enter Floor Labels:</h6>
						<ol class="mb-0">
							<li>Enter floor labels to match the configuration of your display.</li>
							<li>Use hyphens for ranges, commas to separate labels (e.g., "G,1-10")</li>
							<li>
								If your project has Front & Rear opening enable the toggle button below to enter
								your Front & Rear floors.
							</li>
							<li>
								If your Front & Rear floors do not share the same index, define both floors in your
								'Floor Labels' and use a '*' on the respective Front/Rear entries to indicate that
								there is no opening at that level.
							</li>
							<li>After entering labels, click "Generate Labels" then "Update Floor Mapping"</li>
						</ol>
					</div>

					<!-- Notation inputs with responsive layout -->
					<!-- Floor Labels Notation -->
					<div class="row mb-3">
						<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
							<label for="floorInput" class="form-label mb-0">Floor Labels:</label>
						</div>
						<div class="col-md-9 col-lg-10">
							<input
								type="text"
								class="form-control"
								id="floorInput"
								bind:value={floorInput}
								placeholder="Enter Floor Labels"
							/>
						</div>
					</div>

					<!-- Define Front / Rear Floors -->
					<div class="row mb-3">
						<div class="d-flex flex-column flex-md-row align-items-start align-items-md-center">
							<label for="useRearFloorLabels" class="form-label mb-2 mb-md-0 me-md-3 text-nowrap">
								Define Front / Rear Floors
							</label>
							<div class="form-check form-switch">
								<input
									class="form-check-input"
									type="checkbox"
									role="switch"
									id="useRearFloorLabels"
									bind:checked={useRearFloorLabels}
								/>
							</div>
						</div>
					</div>

					<!-- Front Floor Buttons Notation - show only if not using same buttons -->
					{#if useRearFloorLabels}
						<div class="row mb-3">
							<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
								<label for="frontFloorInput" class="form-label mb-0">Front Floors:</label>
							</div>
							<div class="col-md-9 col-lg-10">
								<input
									type="text"
									class="form-control"
									id="frontFloorInput"
									bind:value={frontFloorInput}
									placeholder="e.g. 1-10,G,L,B1-B2"
								/>
							</div>
						</div>

						<!-- Rear Floor Buttons Notation - show only if not using same buttons -->
						<div class="row mb-3">
							<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
								<label for="rearFloorInput" class="form-label mb-0">Rear Floors:</label>
							</div>
							<div class="col-md-9 col-lg-10">
								<input
									type="text"
									class="form-control"
									id="rearFloorInput"
									bind:value={rearFloorInput}
									placeholder="e.g. 1-10,G,L,B1-B2"
								/>
							</div>
						</div>
					{/if}

					<!-- Generate Labels Button -->
					<div class="d-grid mt-3">
						<button type="button" class="btn btn-info button-effect" on:click={generateAllLabels}>
							Generate Labels
						</button>
					</div>
					<!-- Floor Labels & Buttons section with accordion -->
					<div class="accordion mt-4" id="floorLabelsAccordion">
						<div class="accordion-item">
							<h2 class="accordion-header" id="floorLabelsHeading">
								<button
									class="accordion-button {!isTableExpanded ? 'collapsed' : ''}"
									type="button"
									on:click={() => (isTableExpanded = !isTableExpanded)}
									aria-expanded={isTableExpanded}
									aria-controls="floorLabelsContent"
								>
									<span class="fw-bold">Floor Mapping Table</span>
								</button>
							</h2>
							<div
								id="floorLabelsContent"
								class="accordion-collapse collapse {isTableExpanded ? 'show' : ''}"
								aria-labelledby="floorLabelsHeading"
							>
								<div class="accordion-body p-0">
									{#if getMaxLength() === 0}
										<p class="text-muted text-center p-3">No labels or buttons defined</p>
									{:else}
										<div class="table-container">
											<table class="table table-\\\\\ table-hover mb-0">
												<thead class="table-light sticky-header">
													<tr class="text-center">
														<th scope="col" class="col-3"
															>Index <span class="badge bg-primary">{getMaxLength()}</span></th
														>
														<th scope="col" class="col-3"
															>Floor Label <span class="badge bg-primary">{floorLabels.length}</span
															></th
														>
														<th scope="col" class="col-3"
															>Front Floor <span class="badge bg-primary"
																>{frontFloorButton.length}</span
															></th
														>
														<th scope="col" class="col-3"
															>Rear Floor <span class="badge bg-primary"
																>{rearFloorButton.length}</span
															></th
														>
													</tr>
												</thead>
												<tbody>
													{#if isTableExpanded}
														{#each Array(getMaxLength()) as _, i}
															<tr>
																<td class="text-center">{i + 1}</td>
																<td class="text-center">
																	{#if i < floorLabels.length}
																		<span class="">{floorLabels[i]}</span>
																	{/if}
																</td>
																<td class="text-center">
																	{#if i < frontFloorButton.length}
																		<span class="">{frontFloorButton[i]}</span>
																	{/if}
																</td>
																<td class="text-center">
																	{#if i < rearFloorButton.length}
																		<span class="">{rearFloorButton[i]}</span>
																	{/if}
																</td>
															</tr>
														{/each}
													{:else}
														<tr>
															<td colspan="4" class="text-center">
																<span class="text-muted"
																	>Table collapsed. Click to expand and view {getMaxLength()} rows.</span
																>
															</td>
														</tr>
													{/if}
												</tbody>
											</table>
										</div>
									{/if}
								</div>
							</div>
						</div>
					</div>
					<!-- </div> -->
				</div>
			</fieldset>

			<!-- Update Button -->
			<div class="d-grid gap-2 mt-4">
				<button
					type="submit"
					class="btn btn-info button-effect"
					disabled={$isUpdating || !floorLabels.length || $connectionStatus !== 'connected'}
				>
					{#if $isUpdating}
						<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
						></span>
						Updating...
					{:else}
						Update Floor Mapping
					{/if}
				</button>
			</div>
		</form>
		{#if alertMessage}
			<Alert
				type={alertType}
				message={alertMessage}
				autoDismiss={true}
				dismissTimeout={3000}
				on:close={() => (alertMessage = null)}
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

	/* Table styling */
	.table-container {
		max-height: 400px;
		overflow-y: auto;
		border-radius: 0.25rem;
		border: 1px solid rgba(0, 0, 0, 0.125);
	}

	.sticky-header {
		position: sticky;
		top: 0;
		z-index: 1;
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
	}

	/* Reduce the spacing in table cells */
	.table th,
	.table td {
		padding: 0.5rem;
		vertical-align: middle;
	}

	/* Highlight table rows on hover */
	.table-hover tbody tr:hover {
		background-color: rgba(0, 191, 179, 0.05);
	}

	/* Form element consistency */
	.form-check-input[type='checkbox'] {
		cursor: pointer;
	}

	.form-switch .form-check-input {
		width: 3.5em;
		height: 1.75em;
		margin-top: 0;
		background-color: #d1d3e2;
		outline: none;
	}

	.form-switch .form-check-input:checked {
		background-color: #00bfb3;
		border-color: #00a59a;
	}

	/* Remove focus outline and shadow */
	.form-switch .form-check-input:focus {
		box-shadow: none;
		outline: none;
		border-color: rgba(0, 0, 0, 0.25);
	}

	.form-switch .form-check-input:checked:focus {
		border-color: #00a59a;
	}

	/* Improve form appearance */
	.form-label {
		font-weight: 500;
	}

	.row + .row {
		margin-top: 1rem;
	}

	/* Make accordion more attractive */
	.accordion-button:not(.collapsed) {
		background-color: #e6f7f6;
		color: #00a59a;
	}
</style>
