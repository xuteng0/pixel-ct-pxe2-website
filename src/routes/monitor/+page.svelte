<!-- src/routes/monitor/+page.svelte -->
<script lang="ts">
	import LiftInfo from '$lib/components/liftInfo.svelte';

let liftInfoComponent; // Reference to component

function updateLift() {
  liftInfoComponent.updateLiftData({
	timestamp: "0x" + Math.floor(Date.now() / 1000).toString(16).toUpperCase(),
	floor_label: "L3",
	// Other fields to update...
  });
}
</script>

<svelte:head>
	<title>Monitor - CT-PX2 Encoder</title>
</svelte:head>

<LiftInfo bind:this={liftInfoComponent} />

<!-- <div class="alert alert-info">Monitor page is under development.</div> -->

<style>
</style>
