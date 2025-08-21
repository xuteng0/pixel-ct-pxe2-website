<!-- src/routes/monitor/+page.svelte -->
<script lang="ts">
	import { connectionStatus } from '$lib/api/rest_store';
	import LiftInfo from '$lib/components/liftInfo.svelte';
</script>

<svelte:head>
	<title>Monitor - CT-PX2 Encoder</title>
</svelte:head>

<!-- Connection Status Alert -->
{#if $connectionStatus !== 'connected' && !import.meta.env.DEV}
	<div class="alert alert-warning" role="alert">
		Device is not connected. Lift Information cannot be updated.
	</div>
{/if}

<LiftInfo />

<style>
</style>
