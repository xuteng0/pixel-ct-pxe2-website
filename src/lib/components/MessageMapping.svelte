<script lang="ts">
	import { onMount } from 'svelte';
	import Select from 'svelte-select';
	import { appSettings, postAppSettings, isUpdating } from '$lib/api/store';
	import type { AppSettings, MappingSettings } from '$lib/api/types';

	interface MessageItem {
		value: string;
		label: string;
		index: number;
		selectable?: boolean;
	}

	interface Row {
		id: number;
		selection: MessageItem[];
	}

	let messageSelections: number[][] = [];
	let messageItems: MessageItem[] = [];

	// Reactive statement for messageItems
	$: if ($appSettings?.mappings?.msg_opts) {
		messageItems = $appSettings.mappings.msg_opts.map((label, index) => ({
			value: label.toLowerCase().replace(/\s+/g, '_'),
			label: label,
			index: index
		}));
	}

	onMount(() => {
		if ($appSettings?.mappings?.msgs) {
			messageSelections = [...$appSettings.mappings.msgs];
		}
	});

	// Fix the number of rows to 11
	const fixedRows = 11;
	let rows: Row[] = Array.from({ length: fixedRows }, (_, i) => ({ id: i + 1, selection: [] }));

	// Form state
	let formData: { mappings?: { id: number; selections: string[] }[] } = {};

	// Function to get available items for a specific row
	function getAvailableItems(rowId: number): MessageItem[] {
		// Get all selected items from other rows
		const selectedInOtherRows = rows
			.filter((r) => r.id !== rowId)
			.flatMap((r) => r.selection)
			.map((item) => item.value);

		// Return items that aren't selected in other rows
		return messageItems.map((item) => ({
			...item,
			selectable: !selectedInOtherRows.includes(item.value)
		}));
	}

	// Function to handle selection change
	function handleSelect(event: CustomEvent<MessageItem>, rowId: number): void {
		// Find and update the row with the selection
		const rowIndex = rows.findIndex((r) => r.id === rowId);
		if (rowIndex !== -1) {
			// For multi-select, event.detail is the currently selected item
			if (!Array.isArray(rows[rowIndex].selection)) {
				rows[rowIndex].selection = [];
			}

			// Add the selected item to our array if it doesn't exist already
			const exists = rows[rowIndex].selection.some((item) => item.value === event.detail.value);
			if (!exists) {
				rows[rowIndex].selection = [...rows[rowIndex].selection, event.detail];
			}

			// Force Svelte to update
			rows = rows.slice();
		}
	}

	// Function to handle clearing selections
	function handleClear(rowId: number): void {
		const rowIndex = rows.findIndex((r) => r.id === rowId);
		if (rowIndex !== -1) {
			rows[rowIndex].selection = [];
			rows = rows.slice();
		}
	}

	async function updateMessageMapping(): Promise<void> {
		// Get the data in the required format: array of number arrays
		// where numbers represent message index starting from 0
		const messageArrays = rows
			.filter((row) => row.selection.length > 0)
			.map((row) => {
				// Extract the original index for each selected item
				return row.selection.map((item) => item.index);
			});

		// Store the formatted data for display
		formData = {
			mappings: rows
				.filter((row) => row.selection.length > 0)
				.map((row) => ({
					id: row.id,
					selections: row.selection.map((s) => s.label)
				}))
		};

		// Log the array of number arrays format
		console.info('Message mappings:');
		console.log(JSON.stringify(messageArrays));

		try {
			// Call the postAppSettings API to update the backend
			const success = await postAppSettings({ mappings: { msgs: messageArrays } });
			if (success) {
				console.info('Message mappings updated successfully.');
			} else {
				console.warn('Failed to update message mappings.');
			}
		} catch (error) {
			console.error('Error updating message mappings:', error);
		} finally {
		}
	}
</script>

<div class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Message Mapping</h2>

		<div class="alert alert-info mb-3">
			<small
				>'Select message types to map to specific functions. Each message type can only be used
				once. Selecting a message type will add a new row for additional mappings.';
			</small>
		</div>

		<form on:submit|preventDefault={updateMessageMapping}>
			<fieldset disabled={$isUpdating}>
				<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
					<div class="table-responsive">
						<table class="table table-sm table-hover">
							<thead class="table-light">
								<tr class="text-center">
									<th style="width: 60px">Index</th>
									<th>Message Names</th>
								</tr>
							</thead>
							<tbody>
								{#each rows as row (row.id)}
									<tr class="border-bottom">
										<td class="align-middle text-center">{row.id}</td>
										<td>
											<div class="select-container">
												<Select
													items={getAvailableItems(row.id)}
													on:select={(e) => handleSelect(e, row.id)}
													on:clear={() => handleClear(row.id)}
													selectedValue={row.selection}
													multiple={true}
													placeholder="Select message types..."
												/>
											</div>
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</div>

				<!-- Update Button -->
				<div class="d-grid gap-2 mt-4">
					<button type="submit" class="btn btn-primary button-effect" disabled={$isUpdating}>
						{#if $isUpdating}
							<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
							></span>
							Updating...
						{:else}
							Update Mapping
						{/if}
					</button>
				</div>
			</fieldset>
		</form>
	</div>
</div>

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

	/* Custom styles for svelte-select */
	:global(.selectContainer) {
		border: 1px solid #ced4da;
		border-radius: 0.25rem;
	}

	:global(.multiSelectItem) {
		background: #0d6efd;
		color: white;
		margin: 0.1rem;
		padding: 0.2rem 0.6rem;
		border-radius: 0.25rem;
	}

	:global(.selectContainer:focus-within) {
		border-color: #86b7fe;
		box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
	}

	/* Override to ensure dropdown is properly positioned */
	.select-container {
		position: relative;
	}

	:global(.listContainer) {
		position: absolute;
		z-index: 1000;
		max-height: 300px;
		min-width: 300px;
	}
</style>
