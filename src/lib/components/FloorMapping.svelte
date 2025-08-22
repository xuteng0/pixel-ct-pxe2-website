<!-- src/lib/components/FloorMapping.svelte -->
<script lang="ts">
	import { parseFloorNotation, labelsToNotation } from './FloorMapping.utils';
	import { onMount } from 'svelte';
	import { appSettings, postAppSettings, connectionStatus, isUpdating } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

	// Local state for inputs
	let floorInput = '';
	let frontFloorInput = '';
	let rearFloorInput = '';

	// Local state for data
	let floorLabels: string[] = [];
	let frontFloorButton: string[] = [];
	let rearFloorButton: string[] = [];

	// UI state
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	let isTableExpanded: boolean = false; // tracking if the Floor Mapping table is expanded
	let useFloorButtonLabels: boolean = true; // control visibility of front/rear floor buttons in the floor mapping table
	let showToggleButton: boolean = true; // control visibility of the "Define Front / Rear Floors" toggle button
	let showFloorMapping: boolean = true; // control visibility of entire component

	// Edit mode state
	let editingIndex: number | null = null;
	let editingType: 'floor' | 'front' | 'rear' | null = null;
	let editValue: string = '';

	// Add state for popover toggling
	let showExample1 = false;
	let showExample2 = false;

	// Add reactive logging for debugging
	$: floorLabels && console.log('floorLabels:', floorLabels);
	$: frontFloorButton && console.log('frontFloorButton:', frontFloorButton);
	$: rearFloorButton && console.log('rearFloorButton:', rearFloorButton);

	// Initialize from store once on mount
	onMount(async () => {
		await initializeSettings();
	});

	// Function to initialize settings from appSettings store
	async function initializeSettings() {
		while (!$appSettings) {
			console.warn(`FloorMapping: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 1000));
		}

		// Initialize floor labels
		if ($appSettings?.mappings?.floor_labels) {
			floorLabels = [...$appSettings.mappings.floor_labels];
			floorInput = labelsToNotation(floorLabels);
			showFloorMapping = true;
		} else {
			console.warn('No floor labels found in app settings');
			showFloorMapping = false;
		}

		// Initialize front floor button values
		if ($appSettings?.mappings?.floor_btns_f) {
			frontFloorButton = $appSettings.mappings.floor_btns_f;
			frontFloorInput = labelsToNotation(frontFloorButton);
		}

		// Initialize rear floor button values
		if ($appSettings?.mappings?.floor_btns_r) {
			rearFloorButton = $appSettings.mappings.floor_btns_r;
			rearFloorInput = labelsToNotation(rearFloorButton);
		}

		// Show toggle only if at least one of the arrays exists
		showToggleButton = Boolean(
			$appSettings?.mappings?.floor_btns_f || $appSettings?.mappings?.floor_btns_r
		);

		// Check if front and rear buttons match floor labels
		useFloorButtonLabels = areFloorLabelsDifferent();
	}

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
				alertType = 'success';
				alertMessage = 'Floor settings updated successfully';
			} else {
				alertType = 'danger';
				alertMessage = 'Failed to update floor settings';
			}
		} catch (err: any) {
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

			// Handle front and rear floor buttons
			if (!useFloorButtonLabels) {
				// If not using separate front/rear buttons, clear them
				frontFloorButton = [];
				rearFloorButton = [];
				frontFloorInput = '';
				rearFloorInput = '';
			} else {
				// Process front floor buttons
				processFloorButtons('front');

				// Process rear floor buttons
				processFloorButtons('rear');

				// Remove duplicate floors
				frontFloorButton = frontFloorButton.map((label, i) =>
					label === floorLabels[i] ? '' : label
				);

				// Update input fields
				frontFloorInput = labelsToNotation(frontFloorButton);
				rearFloorInput = labelsToNotation(rearFloorButton);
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

	// Helper function to process floor buttons
	function processFloorButtons(type: 'front' | 'rear') {
		const input = type === 'front' ? frontFloorInput : rearFloorInput;
		const newLabels = parseFloorNotation(input);

		if (newLabels.length > 128) {
			console.error(`Too many ${type} floor buttons: ${newLabels.length}. Maximum is 128.`);
			alertType = 'danger';
			alertMessage = `Too many ${type} floor buttons: ${newLabels.length}. Maximum is 128.`;
			throw new Error(`Too many ${type} floor buttons`);
		}

		if (type === 'front') {
			frontFloorButton = [...newLabels];
		} else {
			rearFloorButton = [...newLabels];
		}
	}

	// Helper function to get the maximum length of the three arrays
	function getMaxLength(): number {
		return Math.max(floorLabels.length, frontFloorButton.length, rearFloorButton.length);
	}

	// Function to start editing a cell
	function startEdit(index: number, type: 'floor' | 'front' | 'rear', value: string) {
		editingIndex = index;
		editingType = type;
		editValue = value;
	}

	// Helper function to update array value - returns a new array
	function updateArrayValue(array: string[], index: number, value: string): string[] {
		// Create a copy of the array
		const newArray = [...array];

		// Ensure the array has enough elements
		while (index >= newArray.length) {
			newArray.push('');
		}

		// Update the value at the specified index
		newArray[index] = value;

		// Return the new array
		return newArray;
	}

	// Function to save edit
	function saveEdit() {
		if (editingIndex === null || editingType === null) return;

		if (editingType === 'floor') {
			floorLabels = updateArrayValue(floorLabels, editingIndex, editValue);
			floorInput = labelsToNotation(floorLabels);
		} else if (editingType === 'front') {
			frontFloorButton = updateArrayValue(frontFloorButton, editingIndex, editValue);
			frontFloorInput = labelsToNotation(frontFloorButton);
		} else if (editingType === 'rear') {
			rearFloorButton = updateArrayValue(rearFloorButton, editingIndex, editValue);
			rearFloorInput = labelsToNotation(rearFloorButton);
		}

		cancelEdit();
	}

	// Function to cancel edit
	function cancelEdit() {
		editingIndex = null;
		editingType = null;
		editValue = '';
	}

	// Function to toggle example popovers
	function toggleExample(num: 1 | 2) {
		if (num === 1) {
			showExample1 = !showExample1;
			showExample2 = false;
		} else {
			showExample2 = !showExample2;
			showExample1 = false;
		}
	}
</script>

{#if showFloorMapping}
	<section class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body">
			<h2 class="card-title">Floor Mapping</h2>

			<form on:submit|preventDefault={sendFloorMapping}>
				<fieldset disabled={$isUpdating}>
					<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
						<!-- Instructions -->
						<div class="alert alert-info mb-3">
							<h6 class="mb-2 fw-bold">How to Enter Floor Labels:</h6>
							<ul class="mb-0">
								<li>Enter Floor Label (PI) as configured in your display.</li>
								<li>
									Use hyphens ('-') to define ranges and commas (',') to separate labels. (e.g.,
									G,1-10)
								</li>
								<li>
									If your project has <strong>Front</strong> & <strong>Rear</strong> floors, enable the
									toggle button below.
								</li>
								<li>
									After entering labels, click <strong> Generate Labels</strong> then
									<strong>Update Floor Mapping</strong>"
								</li>
							</ul>
						</div>

						<!-- Floor Labels Input -->
						<div class="row mb-3">
							<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
								<label for="floorInput" class="form-label mb-0">Floor Label (PI):</label>
							</div>
							<div class="col-md-9 col-lg-10">
								<input
									type="text"
									class="form-control"
									id="floorInput"
									bind:value={floorInput}
									placeholder="Enter Floor Label (PI)"
								/>
							</div>
						</div>

						<!-- Front/Rear Toggle -->
						{#if showToggleButton}
							<div class="row mb-3">
								<div class="d-flex flex-column flex-md-row align-items-start align-items-md-center">
									<label
										for="useFloorButtonLabels"
										class="form-label mb-2 mb-md-0 me-md-3 text-nowrap"
									>
										Define Front / Rear Floors
									</label>
									<div class="form-check form-switch">
										<input
											class="form-check-input"
											type="checkbox"
											role="switch"
											id="useFloorButtonLabels"
											bind:checked={useFloorButtonLabels}
										/>
									</div>
								</div>
							</div>
						{/if}

						<!-- Front/Rear Floor Inputs (conditional) -->
						{#if useFloorButtonLabels}
							<!-- Front/Rear Instructions -->
							<div class="alert alert-info mb-3 position-relative">
								<h6 class="mb-2 fw-bold">How to Enter Front & Rear Floor Button:</h6>
								<ul class="mb-0">
									<li>
										If your touch display has Front & Rear buttons configured on the same index
										(thru car eleavtor), edit the Front and Rear Floor buttons to assign these
										buttons to the same Floor Label (PI) index.
									</li>
									<li>
										Alternatively for Front & Rear buttons that do not share the same index, you
										must define the Rear Floor Buttons only in the table below.
									</li>
									<li>Click on the Front/Rear Floor Buttons in the table below to edit.</li>

									<!-- <button type="button" class="btn btn-sm btn-info mt-2 me-2" on:click={() => toggleExample(1)}>
									Example 1
								</button>
								<button type="button" class="btn btn-sm btn-info mt-2" on:click={() => toggleExample(2)}>
									Example 2
								</button> -->
								</ul>

								<!-- Example 1 Popover -->
								{#if showExample1}
									<div class="popover-container">
										<div
											class="popover bs-popover-auto show"
											style="position: relative; max-width: 100%;"
										>
											<div class="popover-header bg-light text-dark">
												<span class="fw-bold">Example 1:</span> Same index for front & rear floor
												buttons
												<button
													type="button"
													class="btn-close float-end"
													on:click={() => (showExample1 = false)}
													aria-label="Close Example 1"
												>
												</button>
											</div>
											<div class="popover-body">
												<table class="table table-sm align-middle csv-table">
													<tbody>
														<tr>
															<th class="pe-2 text-start">PI</th>
															<td class="csv-cell">G,</td>
															<td class="csv-cell">1,</td>
															<td class="csv-cell">2-10</td>
															<td class="csv-cell"></td>
														</tr>
														<tr>
															<th class="pe-2 text-start">Front</th>
															<td class="csv-cell"><span class="csv-asterisk">*</span>G,</td>
															<td class="csv-cell">1F,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>2-10</td>
															<td class="csv-cell"></td>
														</tr>
														<tr>
															<th class="pe-2 text-start">Rear</th>
															<td class="csv-cell"><span class="csv-asterisk">*</span>G,</td>
															<td class="csv-cell">1R,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>2-10</td>
															<td class="csv-cell"></td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>
									</div>
								{/if}

								<!-- Example 2 Popover -->
								{#if showExample2}
									<div class="popover-container">
										<div
											class="popover bs-popover-auto show"
											style="position: relative; max-width: 100%;"
										>
											<div class="popover-header bg-light text-dark">
												<span class="fw-bold">Example 2:</span> Separate indices for front & rear
												floor buttons
												<button
													type="button"
													class="btn-close float-end"
													on:click={() => (showExample2 = false)}
													aria-label="Close Example 2"
												>
												</button>
											</div>
											<div class="popover-body">
												<table class="table table-bordered table-sm align-middle csv-table">
													<tbody>
														<tr>
															<th class="pe-2 text-start">PI</th>
															<td class="csv-cell">G,</td>
															<td class="csv-cell">1F,</td>
															<td class="csv-cell">1R,</td>
															<td class="csv-cell">2-10</td>
														</tr>
														<tr>
															<th class="pe-2 text-start">Front</th>
															<td class="csv-cell"><span class="csv-asterisk">*</span>G,</td>
															<td class="csv-cell">1F,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>1R,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>2-10</td>
														</tr>
														<tr>
															<th class="pe-2 text-start">Rear</th>
															<td class="csv-cell"><span class="csv-asterisk">*</span>G,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>1F,</td>
															<td class="csv-cell">1R,</td>
															<td class="csv-cell"><span class="csv-asterisk">*</span>2-10</td>
														</tr>
													</tbody>
												</table>
											</div>
										</div>
									</div>
								{/if}
							</div>

							<!-- Front Floor Input -->
							<!-- <div class="row mb-3">
							<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
								<label for="frontFloorInput" class="form-label mb-0">Front Floor Buttons:</label>
							</div>
							<div class="col-md-9 col-lg-10">
								<input
									type="text"
									class="form-control"
									id="frontFloorInput"
									bind:value={frontFloorInput}
								/>
							</div>
						</div> -->

							<!-- Rear Floor Input -->
							<!-- <div class="row mb-3">
							<div class="col-md-3 col-lg-2 mb-2 mb-md-0 d-flex align-items-center">
								<label for="rearFloorInput" class="form-label mb-0">Rear Floor Buttons:</label>
							</div>
							<div class="col-md-9 col-lg-10">
								<input
									type="text"
									class="form-control"
									id="rearFloorInput"
									bind:value={rearFloorInput}
								/>
							</div>
						</div> -->
						{/if}

						<!-- Generate Labels Button -->
						<div class="d-grid mt-3">
							<button type="button" class="btn btn-info button-effect" on:click={generateAllLabels}>
								Generate Labels
							</button>
						</div>

						<!-- Floor Mapping Table Accordion -->
						<div class="accordion mt-4" id="floorLabelsAccordion">
							<div class="accordion-item">
								<!-- Accordion Header -->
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

								<!-- Accordion Content -->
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
												<!-- Floor Mapping Table -->
												<table class="table table-hover mb-0">
													<!-- Table Header -->
													<thead class="table-light sticky-header">
														<tr class="text-center">
															<th scope="col" class="col-3"
																>Index <span class="badge bg-primary">{getMaxLength()}</span></th
															>
															<th scope="col" class="col-3"
																>Floor Label (PI) <span class="badge bg-primary"
																	>{floorLabels.length}</span
																></th
															>
															{#if useFloorButtonLabels}
																<th scope="col" class="col-3"
																	>Front Floor Buttons <span class="badge bg-primary"
																		>{frontFloorButton.length}</span
																	></th
																>
																<th scope="col" class="col-3"
																	>Rear Floor Buttons <span class="badge bg-primary"
																		>{rearFloorButton.length}</span
																	></th
																>
															{/if}
														</tr>
													</thead>

													<!-- Table Body -->
													<tbody>
														{#if isTableExpanded}
															{#each Array(getMaxLength()) as _, i}
																<tr>
																	<td class="text-center">{i + 1}</td>
																	<!-- Floor Label Cell -->
																	<td
																		class="text-center floor-cell"
																		on:click={() =>
																			startEdit(
																				i,
																				'floor',
																				i < floorLabels.length ? floorLabels[i] : ''
																			)}
																		class:empty-cell={!floorLabels[i]}
																	>
																		{#if i < floorLabels.length && floorLabels[i]}
																			{floorLabels[i]}
																		{:else}
																			<span class="text-muted">-</span>
																		{/if}
																	</td>
																	{#if useFloorButtonLabels}
																		<!-- Front Floor Button Cell -->
																		<td
																			class="text-center floor-cell"
																			on:click={() =>
																				startEdit(
																					i,
																					'front',
																					i < frontFloorButton.length ? frontFloorButton[i] : ''
																				)}
																			class:empty-cell={!frontFloorButton[i]}
																		>
																			{#if i < frontFloorButton.length && frontFloorButton[i]}
																				{frontFloorButton[i]}
																			{:else}
																				<span class="text-muted">-</span>
																			{/if}
																		</td>
																		<!-- Rear Floor Button Cell -->
																		<td
																			class="text-center floor-cell"
																			on:click={() =>
																				startEdit(
																					i,
																					'rear',
																					i < rearFloorButton.length ? rearFloorButton[i] : ''
																				)}
																			class:empty-cell={!rearFloorButton[i]}
																		>
																			{#if i < rearFloorButton.length && rearFloorButton[i]}
																				{rearFloorButton[i]}
																			{:else}
																				<span class="text-muted">-</span>
																			{/if}
																		</td>
																	{/if}
																</tr>
															{/each}
														{:else}
															<tr>
																<td colspan={useFloorButtonLabels ? 4 : 2} class="text-center">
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

			<!-- Alert Messages -->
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
{/if}

<!-- Edit Modal -->
{#if editingIndex !== null && editingType !== null}
	<div class="modal-backdrop fade show"></div>
	<div class="modal d-block" tabindex="-1">
		<div class="modal-dialog modal-dialog-centered">
			<div class="modal-content">
				<div class="modal-header">
					<h5 class="modal-title">
						Edit {editingType === 'floor'
							? 'Floor Label'
							: editingType === 'front'
								? 'Front Floor Button'
								: 'Rear Floor Button'}
					</h5>
					<button
						type="button"
						class="btn-close"
						on:click={cancelEdit}
						aria-label="Close edit dialog"
					>
					</button>
				</div>
				<div class="modal-body">
					<div class="mb-3">
						<label for="editValueInput" class="form-label">
							Value for position {editingIndex + 1}:
						</label>
						<input
							type="text"
							class="form-control"
							id="editValueInput"
							bind:value={editValue}
							maxlength="8"
							autocomplete="off"
						/>
					</div>
				</div>
				<div class="modal-footer">
					<button type="button" class="btn btn-secondary" on:click={cancelEdit}> Cancel </button>
					<button type="button" class="btn btn-primary" on:click={saveEdit}> Save </button>
				</div>
			</div>
		</div>
	</div>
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

	.csv-table {
		width: auto;
		background-color: transparent;
	}
	.csv-table th,
	.csv-table td {
		background-color: transparent !important;
	}
	.csv-cell {
		width: 4ch;
		text-align: right;
		white-space: nowrap;
		font-family: inherit;
	}
	.csv-asterisk {
		color: #d63384; /* Bootstrap pink or use your preferred highlight */
		font-weight: bold;
	}

	/* Table cell styles */
	.floor-cell {
		cursor: pointer;
		padding: 0.75rem;
		transition: background-color 0.2s;
	}

	.floor-cell:hover {
		background-color: rgba(0, 191, 179, 0.1);
	}

	.empty-cell {
		font-style: italic;
	}

	.disabled-cell {
		cursor: not-allowed;
		opacity: 0.5;
	}

	/* Modal backdrop */
	/* .modal-backdrop {
		z-index: 1040;
	} */

	/* .modal {
		z-index: 1050;
	} */

	/* Popover styling */
	.popover-container {
		position: absolute;
		/* top: 100%; */
		/* left: 50%; */
		/* transform: translateX(-50%); */
		/* width: 100%; */
		/* max-width: 500px; */
		/* z-index: 1030; */
		/* margin-top: -10px; */
	}

	/* .popover {
		box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15);
		border: 1px solid rgba(0, 0, 0, 0.15);
		position: relative;
	} */

	/* .popover-header {
		background-color: #f0f9f9;
		border-bottom: 1px solid #e2f3f3;
		color: #00a59a;
		padding: 0.5rem 0.75rem;
	} */

	/* .popover-body {
		padding: 0.5rem 0.75rem;
	} */
</style>
