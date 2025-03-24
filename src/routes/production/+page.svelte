<!-- src/routes/production/+page.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		error as apiError,
		loading,
		loadAllSettings,
		productionSettings,
		appSettings,
		firmwareVersion
	} from '$lib/api/store';
	import { connectionStatus } from '$lib/api/connection';
	import Alert from '$lib/components/Alert.svelte';
	import DeviceInfo from '$lib/components/DeviceInfo.svelte';

	// Local state for UI
	let errorMessage = '';
	let successMessage = '';
	let waitingForReboot = false;
	let pageLoaded = false;

	console.log('Production page initializing');

	// Handle API errors
	$: if ($apiError && !errorMessage) {
		errorMessage = $apiError;
	}

	// Handle successful actions
	function handleSuccess(message: string) {
		console.log('Success:', message);
		successMessage = message;
		// Clear success message after 5 seconds
		setTimeout(() => {
			successMessage = '';
		}, 5000);
	}

	// Handle error messages
	function handleError(message: string) {
		console.log('Error:', message);
		errorMessage = message;
	}

	// Initialize with development data if needed
	function initDevData() {}

	// Load all settings
	async function loadData() {
		console.log('Loading all settings...');

		try {
			await loadAllSettings();

			console.log(
				'Settings loaded. Production settings:',
				$productionSettings ? 'available' : 'null'
			);
			console.log('App settings:', $appSettings ? 'available' : 'null');
		} catch (error) {
			console.error('Error loading settings:', error);
		} finally {
			pageLoaded = true;
		}
	}

	// Component initialization
	onMount(() => {
		console.log('Production page mounted');

		// For development mode, initialize with mock data immediately
		if (inDevMode) {
			initDevData();
		}

		// Then load actual data
		loadData();

		return () => {
			console.log('Production page unmounting');
		};
	});
</script>

<svelte:head>
	<title>Production - CT-PX2-E Encoder</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<!-- Alert messages -->
{#if errorMessage}
	<Alert type="danger" message={errorMessage} on:dismiss={() => (errorMessage = '')} />
{/if}

{#if successMessage}
	<Alert type="success" message={successMessage} on:dismiss={() => (successMessage = '')} />
{/if}

<!-- Loading state -->
{#if $loading && !pageLoaded}
	<div class="card shadow-sm p-3 mb-4 bg-body rounded">
		<div class="card-body text-center">
			<div class="spinner-border text-primary" role="status">
				<span class="visually-hidden">Loading...</span>
			</div>
			<p class="mt-3">Loading device information...</p>
		</div>
	</div>
{:else}
	<!-- Device Information Component -->
	<DeviceInfo
		editable={true}
		showButtons={false}
		{waitingForReboot}
		onSuccess={(message) => handleSuccess(message)}
		onError={(message) => handleError(message)}
	/>
{/if}
