<!-- src/routes/production/+page.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		error as apiError,
		isUpdating,
		productionSettings,
		appSettings,
		fetchSettings,
	} from '$lib/api/store';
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
			await fetchSettings();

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

		// Then load actual data
		loadData();

		return () => {
			console.log('Production page unmounting');
		};
	});
</script>

<svelte:head>
	<title>Production - CT-PX2E Encoder</title>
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
{#if $isUpdating && !pageLoaded}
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
		{waitingForReboot}
		onSuccess={(message) => handleSuccess(message)}
		onError={(message) => handleError(message)}
	/>
{/if}
