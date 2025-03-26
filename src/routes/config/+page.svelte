<!-- src/routes/config/+page.svelte -->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { error as apiError } from '$lib/api/store';
	import {
		connectionStatus,
		checkConnection,
		startConnectionMonitoring
	} from '$lib/api/connection';

	// Import components
	import Alert from '$lib/components/Alert.svelte';
	import NetworkConfig from '$lib/components/NetworkConfig.svelte';
	import FloorMapping from '$lib/components/FloorMapping.svelte';
	import MessageMapping from '$lib/components/MessageMapping.svelte';

	// Local state
	let errorMessage = '';
	let successMessage = '';

	// Stop connection monitoring when component is destroyed
	let stopConnectionMonitoring: (() => void) | null = null;

	// Handle API errors
	$: if ($apiError && !errorMessage) {
		errorMessage = $apiError;
	}

	// Initialize component
	onMount(() => {
		// Initial connection check
		checkConnection();

		// Start periodic connection monitoring
		stopConnectionMonitoring = startConnectionMonitoring();
	});

	// Clean up when component is destroyed
	onDestroy(() => {
		if (stopConnectionMonitoring) {
			stopConnectionMonitoring();
		}
	});

	// Handle success and error messages
	function handleSuccess(message: string) {
		successMessage = message;
		errorMessage = '';
	}

	function handleError(message: string) {
		errorMessage = message;
		successMessage = '';
	}

	// Handle Message Mapping updates
	function handleMessageMappingUpdate(event) {
		const { messageArrays } = event.detail;
		console.log('Message mapping updated:', JSON.stringify(messageArrays));

		// Here you would typically send the data to your API
		// For example:
		// updateMessageMappings(messageArrays)
		//   .then(() => handleSuccess('Message mappings updated successfully!'))
		//   .catch(err => handleError('Failed to update message mappings: ' + err.message));

		// For demo, we'll just show success
		handleSuccess('Message mappings updated successfully!');
	}

	// Define elevator message types
	const elevatorMessageTypes = [
		'Seismic',
		'Inspection',
		'Emergency Power',
		'Overload',
		'Independent Service',
		'Sabbath',
		'Swing',
		'Normal',
		'Out of Service',
		'Fire Phase 1',
		'Fire Phase 2',
		'Recall to Main Floor',
		'Recall to Alternate Floor',
		'EMS Phase 1',
		'EMS Phase 2'
	];
</script>

<svelte:head>
	<title>Configuration - CT-PX2E Encoder</title>
</svelte:head>

<!-- Alert messages -->
{#if errorMessage}
	<Alert type="danger" message={errorMessage} on:dismiss={() => (errorMessage = '')} />
{/if}

{#if successMessage}
	<Alert type="success" message={successMessage} on:dismiss={() => (successMessage = '')} />
{/if}

<!-- Connection Status Alert - we'll hide this in mock mode -->
{#if $connectionStatus !== 'connected' && !import.meta.env.DEV}
	<Alert
		type="warning"
		message="Device is not connected. Configuration settings cannot be updated."
		dismissible={false}
	/>
{/if}

<!-- Floor Mapping Component -->
<FloorMapping onUpdateSuccess={handleSuccess} onUpdateError={handleError} />

<!-- Message Mapping Component - using our new component -->
<div class="mb-4">
	<MessageMapping
		messageTypes={elevatorMessageTypes}
		initialRows={11}
		maxRows={21}
		title="Message Type Mapping"
		subtitle="Configure elevator message types"
		infoText="Select message types to map to specific functions. Each message type can only be used once."
		on:update={handleMessageMappingUpdate}
	/>
</div>

<!-- Network Configuration Component -->
<NetworkConfig onUpdateSuccess={handleSuccess} onUpdateError={handleError} />

<!-- Placeholder for future configuration sections -->
<!-- <div class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Protocol Settings</h2>
		<div class="alert alert-info">
			Protocol configuration will be implemented in a future update.
		</div>
	</div>
</div> -->
