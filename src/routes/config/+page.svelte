<!-- src/routes/config/+page.svelte -->
<script lang="ts">
	import { connectionStatus } from '$lib/api/rest_store';
	import DeviceLocation from '$lib/components/DeviceLocation.svelte';
	import DemoMode from '$lib/components/DemoMode.svelte';
	import FloorMapping from '$lib/components/FloorMapping.svelte';
	import MessageMapping from '$lib/components/MessageMapping.svelte';
	import NetworkConfig from '$lib/components/NetworkConfig.svelte';
	import DisabilitySettings from '$lib/components/DisabilitySettings.svelte';
	import ResetSettings from '$lib/components/ResetSettings.svelte';
	import IoSettings from '$lib/components/IOSettings.svelte';
</script>

<svelte:head>
	<title>Configuration - CT-PX2E Encoder</title>
</svelte:head>

<!-- Connection Status Alert -->
{#if $connectionStatus !== 'connected' && !import.meta.env.DEV}
	<div class="alert alert-warning" role="alert">
		Device is not connected. Configuration settings cannot be updated.
	</div>
{/if}

<DemoMode />

<DeviceLocation />

<IoSettings />

<FloorMapping />

<MessageMapping />

<DisabilitySettings />

<NetworkConfig />

<ResetSettings />
