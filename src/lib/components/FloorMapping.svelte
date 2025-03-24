<!-- src/lib/components/FloorMapping.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, loading, fetchAppSettings, updateAppSettings } from '$lib/api/store';
	import { connectionStatus } from '$lib/api/connection';

	// Props
	export let onUpdateSuccess: (message: string) => void = () => {};
	export let onUpdateError: (message: string) => void = () => {};

	// Local state
	let isUpdating = false;
	let formInitialized = false;
	let floorInput = '';
	let floorLabels: string[] = [];

	// Initialize floor labels from settings
	onMount(async () => {
		try {
			// Fetch settings if they haven't been loaded yet
			if (!$appSettings) {
				await fetchAppSettings();
			}

			// Initialize floor labels from app settings
			if ($appSettings && $appSettings.mappings && $appSettings.mappings.floor_labels) {
				floorLabels = [...$appSettings.mappings.floor_labels];
				floorInput = labelsToNotation(floorLabels);
			}

			formInitialized = true;
			console.log('Floor mapping initialized:', floorLabels);
		} catch (error) {
			console.error('Error initializing floor mapping:', error);
			onUpdateError('Failed to load floor mapping settings');
		}
	});

	// Update with real settings when they load
	$: if ($appSettings && $connectionStatus === 'connected' && !formInitialized) {
		if (
			$appSettings.mappings &&
			$appSettings.mappings.floor_labels &&
			$appSettings.mappings.floor_labels.length
		) {
			floorLabels = [...$appSettings.mappings.floor_labels];
			floorInput = labelsToNotation(floorLabels);
		}
	}

	// Function to update settings
	async function handleUpdateSettings() {
		console.log('Update button pressed for floor mappings');
		isUpdating = true;

		try {
			if (!$appSettings) {
				throw new Error('Settings not loaded');
			}

			// Create updated settings object
			const updatedSettings = { ...$appSettings };
			if (!updatedSettings.mappings) {
				updatedSettings.mappings = { floor_labels: [] };
			}
			updatedSettings.mappings.floor_labels = [...floorLabels];

			console.log('Floor labels to be updated:', floorLabels);

			// Update settings via API
			const result = await updateAppSettings(updatedSettings);

			if (result) {
				console.log('Floor labels updated successfully');
				onUpdateSuccess('Floor labels updated successfully');
			} else {
				console.log('Floor labels update failed');
				onUpdateError('Failed to update floor labels');
			}
		} catch (err: any) {
			console.error('Error updating floor labels:', err);
			onUpdateError(err.message || 'Failed to update floor labels');
		} finally {
			isUpdating = false;
		}
	}

	// Function to generate floor labels from notation
	function generateFloorLabels() {
		try {
			const newLabels = parseFloorNotation(floorInput);

			if (newLabels.length > 128) {
				onUpdateError(`Too many floor labels: ${newLabels.length}. Maximum is 128.`);
				return;
			}

			console.log(`Generated ${newLabels.length} floor labels:`, newLabels);
			floorLabels = newLabels;
		} catch (error) {
			console.error('Error parsing floor notation:', error);
			onUpdateError(`Invalid floor notation: ${error.message}`);
		}
	}

	// Function to parse floor notation like "L,G,1-5,7,10-12"
	function parseFloorNotation(notation: string): string[] {
		const result: string[] = [];

		// Split by comma and process each part
		const parts = notation
			.split(',')
			.map((part) => part.trim())
			.filter(Boolean);

		for (const part of parts) {
			if (part.includes('-')) {
				// Handle ranges like "1-5"
				const [start, end] = part.split('-').map((p) => p.trim());

				// If range contains non-numeric values like "B1-B3"
				if (isNaN(parseInt(start)) || isNaN(parseInt(end))) {
					// Check if there's a prefix
					const startMatch = start.match(/^([a-zA-Z]*)(\d+)$/);
					const endMatch = end.match(/^([a-zA-Z]*)(\d+)$/);

					if (startMatch && endMatch && startMatch[1] === endMatch[1]) {
						const prefix = startMatch[1];
						const startNum = parseInt(startMatch[2]);
						const endNum = parseInt(endMatch[2]);

						if (startNum > endNum) {
							throw new Error(`Invalid range: ${part} (start > end)`);
						}

						for (let i = startNum; i <= endNum; i++) {
							result.push(`${prefix}${i}`);
						}
					} else {
						// If no numeric pattern found, add as is
						result.push(part);
					}
				} else {
					// Numeric range like "1-5"
					const startNum = parseInt(start);
					const endNum = parseInt(end);

					if (startNum > endNum) {
						throw new Error(`Invalid range: ${part} (start > end)`);
					}

					for (let i = startNum; i <= endNum; i++) {
						result.push(i.toString());
					}
				}
			} else {
				// Single value
				result.push(part);
			}
		}

		return result;
	}

	// Function to convert labels array back to compact notation
	function labelsToNotation(labels: string[]): string {
		if (!labels.length) return '';

		const result: string[] = [];
		let currentRange: string[] = [];

		// Helper to add a range or single item to the result
		function addRange() {
			if (currentRange.length === 0) return;

			if (currentRange.length === 1) {
				result.push(currentRange[0]);
			} else {
				const allNumeric = currentRange.every((item) => /^\d+$/.test(item));

				if (allNumeric) {
					result.push(`${currentRange[0]}-${currentRange[currentRange.length - 1]}`);
				} else {
					const allSamePrefix = currentRange.every((item) => {
						const match = item.match(/^([a-zA-Z]*)(\d+)$/);
						return match && match[1] === currentRange[0].match(/^([a-zA-Z]*)(\d+)$/)?.[1];
					});

					if (allSamePrefix) {
						const first = currentRange[0];
						const last = currentRange[currentRange.length - 1];
						result.push(`${first}-${last}`);
					} else {
						// If no pattern, add items individually
						result.push(...currentRange);
					}
				}
			}

			currentRange = [];
		}

		// Process each label
		for (let i = 0; i < labels.length; i++) {
			const current = labels[i];

			if (currentRange.length === 0) {
				currentRange.push(current);
				continue;
			}

			const last = currentRange[currentRange.length - 1];

			// Check if current item continues the sequence
			const lastIsNumeric = /^\d+$/.test(last);
			const currentIsNumeric = /^\d+$/.test(current);

			if (lastIsNumeric && currentIsNumeric) {
				// For numeric sequences like 1,2,3
				if (parseInt(current) === parseInt(last) + 1) {
					currentRange.push(current);
				} else {
					addRange();
					currentRange.push(current);
				}
			} else {
				// For alphanumeric sequences like B1,B2,B3
				const lastMatch = last.match(/^([a-zA-Z]*)(\d+)$/);
				const currentMatch = current.match(/^([a-zA-Z]*)(\d+)$/);

				if (
					lastMatch &&
					currentMatch &&
					lastMatch[1] === currentMatch[1] &&
					parseInt(currentMatch[2]) === parseInt(lastMatch[2]) + 1
				) {
					currentRange.push(current);
				} else {
					addRange();
					currentRange.push(current);
				}
			}
		}

		// Add the last range
		addRange();

		return result.join(',');
	}
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Floor Mapping</h2>

		{#if $loading}
			<div class="d-flex justify-content-center my-4">
				<div class="spinner-border text-primary" role="status">
					<span class="visually-hidden">Loading...</span>
				</div>
			</div>
		{:else}
			<form on:submit|preventDefault={handleUpdateSettings}>
				<fieldset disabled={isUpdating}>
					<div class="mb-4 {isUpdating ? 'opacity-50' : ''}">
						<div class="alert alert-info mb-3">
							<small>
								Use comma-separated values in the notation field. Ranges can be specified with a
								dash (e.g., "B2-B1,L,G,1-10,PH").
							</small>
						</div>

						<div class="row g-3 align-items-end mb-3">
							<div class="col-md-9">
								<label for="floorInput" class="form-label"> Floor Labels Notation </label>
								<input
									type="text"
									class="form-control"
									id="floorInput"
									bind:value={floorInput}
									placeholder="B2-B1,L,G,1-10,PH"
								/>
							</div>
							<div class="col-md-3">
								<button
									type="button"
									class="btn btn-info w-100 text-white"
									on:click={generateFloorLabels}
									disabled={isUpdating}
								>
									Generate Labels
								</button>
							</div>
						</div>

						<!-- Display floor labels in a grid -->
						<div class="card mt-3">
							<div class="card-header">
								<div class="d-flex justify-content-between align-items-center">
									<h5 class="mb-0">Floor Labels</h5>
									<span class="badge bg-primary">{floorLabels.length} floors</span>
								</div>
							</div>
							<div class="card-body p-2">
								{#if floorLabels.length === 0}
									<p class="text-muted text-center">No floor labels defined</p>
								{:else}
									<div class="floor-container">
										<div class="floor-grid">
											{#each floorLabels as label, index}
												<div class="floor-item">
													<span class="floor-index">{index + 1}:</span>
													<span class="floor-label">{label}</span>
												</div>
											{/each}
										</div>
									</div>
								{/if}
							</div>
						</div>
					</div>
				</fieldset>

				<!-- Update Button -->
				<div class="d-grid gap-2 mt-4">
					<button
						type="submit"
						class="btn btn-primary button-effect"
						disabled={isUpdating || floorLabels.length === 0 || $connectionStatus !== 'connected'}
					>
						{#if isUpdating}
							<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
							></span>
							Updating...
						{:else}
							Save Floor Labels
						{/if}
					</button>
				</div>
			</form>
		{/if}
	</div>
</section>

<style>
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

	/* Floor grid styling */
	.floor-container {
		overflow-x: auto;
		padding-bottom: 0.5rem;
	}

	.floor-grid {
		display: grid;
		grid-template-columns: repeat(10, minmax(70px, auto));
		gap: 1px;
		width: fit-content;
		min-width: 100%;
	}

	.floor-item {
		font-size: 0.9rem;
		padding: 2px 4px;
		border: 1px solid #dee2e6;
		white-space: nowrap;
	}

	.floor-index {
		color: #6c757d;
		min-width: 1.8rem;
		text-align: right;
		display: inline-block;
		margin-right: 0.25rem;
	}

	.floor-label {
		font-weight: 500;
	}
</style>
