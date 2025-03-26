<script lang="ts">
	import { onMount } from 'svelte';
	import { connectionStatus } from '$lib/api/store';
	import Alert from '$lib/components/Alert.svelte';
	import FloorMapping from '$lib/components/FloorMapping.svelte';
	import MessageMapping from '$lib/components/MessageMapping.svelte';
	import NetworkConfig from '$lib/components/NetworkConfig.svelte';

	let errorMessage = '';
	let successMessage = '';

	// References to child components
	let floorMappingRef;
	let messageMappingRef;
	let networkConfigRef;

	// Function to trigger updates in child components
	async function handleUpdateAllSettings() {
		try {
			await Promise.all([
				floorMappingRef?.sendFloorMapping(),
				messageMappingRef?.handleSubmit(),
				networkConfigRef?.handleUpdateSettings()
			]);
			handleSuccess('All settings updated successfully');
		} catch (err: any) {
			handleError(err.message || 'Failed to update all settings');
		}
	}

	function handleError(message: string) {
		errorMessage = message;
	}

	function handleSuccess(message: string) {
		successMessage = message;
	}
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

<!-- Connection Status Alert -->
{#if $connectionStatus !== 'connected' && !import.meta.env.DEV}
	<Alert
		type="warning"
		message="Device is not connected. Configuration settings cannot be updated."
		dismissible={false}
	/>
{/if}

<FloorMapping
	bind:this={floorMappingRef}
/>

<MessageMapping
	bind:this={messageMappingRef}
	initialRows={11}
	maxRows={21}
	title="Message Type Mapping"
	infoText="Select message types to map to specific functions. Each message type can only be used once."
/>

<NetworkConfig
	bind:this={networkConfigRef}
/>
