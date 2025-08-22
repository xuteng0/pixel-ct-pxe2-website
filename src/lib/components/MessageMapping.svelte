<script lang="ts">
	import Select from 'svelte-select';
	import { onMount } from 'svelte';
	import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';
	import Alert from '$lib/components/Alert.svelte';

	const ROW_COUNT = 16;

	interface MessageItem {
		value: number;
		label: string;
		selectable: boolean;
	}

	interface SelectEvent {
		detail: MessageItem | MessageItem[];
	}

	// Type for array of arrays of selected message indices
	// where the outer array index represents the row (0-indexed)
	type SelectedMessageIndices = number[][];


	// Track selected indices for each row
	let selectedIndices: SelectedMessageIndices = Array(ROW_COUNT)
		.fill(null)
		.map(() => []);

	// Create message items with selectable state
	let messageItems: MessageItem[] = [];
	let messageOptions: string[] = [];

	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	let showMessageMapping: boolean = false;

	// Assign messageOptions and messageItems once on mount
	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`MessageMapping: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		if ($appSettings.mappings?.msg_opts && $appSettings.mappings?.msgs) {
			showMessageMapping = true;
			messageOptions = $appSettings.mappings.msg_opts;
			console.info('Message options:', messageOptions);

			// Ensure selectedIndices has ROW_COUNT rows, filling missing rows with empty arrays
			const msgsArr = $appSettings.mappings.msgs || [];
			selectedIndices = Array.from(
				{ length: ROW_COUNT },
				(_, i) => msgsArr[i] || []
			);
			console.info('Selected indices:', selectedIndices);

			messageItems = messageOptions.map((option, index) => {
				return {
					value: index,
					label: option,
					selectable: !selectedIndices.flat().includes(index) // Flatten selectedIndices to check all rows
				};
			});

			console.info('Message items:', messageItems);
		} else {
			showMessageMapping = false;
			console.info('Message mapping info not available, hiding component');
		}
	});

	$: selectableItems = messageItems.filter((item) => item.selectable);
	$: rows = Array.from({ length: ROW_COUNT }, (_, i) => i + 1);

	/**
	 * Handles selection of a message item for a specific row
	 */
	function handleSelect(event: SelectEvent, rowIndex: number): void {
		const selected = event.detail as MessageItem;
		const arrayIndex = rowIndex - 1;
		// print selected item
		// console.log('handleSelect, Selected item:', selected);
		// print index
		// console.log('handleSelect, Selected index:', arrayIndex);

		// Mark the selected item as not selectable anymore
		messageItems = messageItems.map((item) =>
			item.value === selected.value ? { ...item, selectable: false } : item
		);

		// Add the selected value to the appropriate row (convert from 1-indexed to 0-indexed)
		selectedIndices[arrayIndex] = [...selectedIndices[arrayIndex], selected.value];
	}

	/**
	 * Handles clearing of selected message items for a specific row
	 */
	function handleClear(event: SelectEvent, rowIndex: number): void {
		const cleared = event.detail;
		const arrayIndex = rowIndex - 1;
		// print cleared item
		// console.log('handleClear, Cleared item:', cleared);
		// print index
		// console.log('handleClear, Cleared index:', arrayIndex);

		if (Array.isArray(cleared)) {
			// Multiple items cleared
			const clearedValues = cleared.map((item) => item.value);

			// Make all cleared items selectable again
			messageItems = messageItems.map((item) =>
				clearedValues.includes(item.value) ? { ...item, selectable: true } : item
			);

			// Remove all cleared indices from the current row
			selectedIndices[arrayIndex] = selectedIndices[arrayIndex].filter(
				(idx) => !clearedValues.includes(idx)
			);
		} else if (cleared) {
			// Single item cleared
			messageItems = messageItems.map((item) =>
				item.value === cleared.value ? { ...item, selectable: true } : item
			);

			// Remove the cleared index from the current row
			selectedIndices[arrayIndex] = selectedIndices[arrayIndex].filter(
				(idx) => idx !== cleared.value
			);
		}
	}

	/**
	 * Handles the update button click
	 */
	function handleUpdate(): void {
		console.log('Updated selected indices:', selectedIndices);

		const curentSettings = $appSettings;
		if (!curentSettings) return;

		const updatedFields: Partial<AppSettings> = {
			mappings: {
				...curentSettings.mappings,
				msgs: selectedIndices
			}
		};

		postAppSettings(updatedFields)
			.then((success) => {
				if (success) {
					alertMessage = 'Message mapping updated successfully';
					alertType = 'success';
					// console.log('Settings updated successfully');
				} else {
					alertMessage = 'Failed to update message mapping';
					alertType = 'danger';
					// console.error('Failed to update settings');
				}
			})
			.catch((error) => {
				alertMessage = error.message || 'Failed to update message mapping';
				alertType = 'danger';
				// console.error('Error updating settings:', error);
			});
	}
</script>

{#if showMessageMapping}
<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Message Mapping</h2>

		<form on:submit|preventDefault={handleUpdate}>
			<fieldset disabled={$isUpdating || $connectionStatus !== 'connected'}>
				<div class="mb-4 {$isUpdating ? 'opacity-50' : ''}">
					<div class="alert alert-info mb-3">
						<ol class="mb-0">
							<li>Select messages for each row from the dropdown menu</li>
							<li>Each message can only be assigned to one row</li>
							<li>Use the "X" button to remove selected messages from a row</li>
							<li>Click "Update Message Mapping" to save your changes</li>
						</ol>
					</div>

					<table class="table">
						<thead>
							<tr>
								<th class="col-1">#</th>
								<th class="col-11">Message Selection</th>
							</tr>
						</thead>
						<tbody>
							{#each rows as index}
								<tr>
									<td class="fw-bold">{index}</td>
									<td>
										<Select
											items={selectableItems}
											multiple={true}
											value={selectedIndices[index - 1]
												.map((val) => messageItems.find((item) => item.value === val))
												.filter(Boolean)}
											on:select={(e) => handleSelect(e, index)}
											on:clear={(e) => handleClear(e, index)}
											placeholder="Select a message"
										/>
									</td>
								</tr>
							{/each}
						</tbody>
					</table>

					<div class="d-grid gap-2 mt-4">
						<button
							type="submit"
							class="btn btn-info button-effect"
							disabled={$isUpdating || $connectionStatus !== 'connected'}
						>
							Update Message Mapping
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

		<!-- <div class="card mt-3">
			<div class="card-header">
				<h5 class="mb-0">Selected Message Indices. for dev only</h5>
			</div>
			<div class="card-body p-2">
				<pre class="selected-indices">{JSON.stringify(selectedIndices, null, 2)}</pre>
			</div>
		</div> -->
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
