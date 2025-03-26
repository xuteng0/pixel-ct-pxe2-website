<script lang="ts">
	import { connectionStatus } from '$lib/api/store';
	import Alert from '$lib/components/Alert.svelte';
	import FloorMapping from '$lib/components/FloorMapping.svelte';
	import MessageMapping from '$lib/components/MessageMapping.svelte';
	import NetworkConfig from '$lib/components/NetworkConfig.svelte';
</script>

<svelte:head>
	<title>Configuration - CT-PX2E Encoder</title>
</svelte:head>

<!-- Connection Status Alert -->
{#if $connectionStatus !== 'connected' && !import.meta.env.DEV}
	<Alert
		type="warning"
		message="Device is not connected. Configuration settings cannot be updated."
		dismissible={false}
	/>
{/if}

<FloorMapping />

<MessageMapping />

<NetworkConfig />
