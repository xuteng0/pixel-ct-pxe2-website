<!-- src/routes/production/+page.svelte -->
<script lang="ts">
	import DeviceInfo from '$lib/components/DeviceInfo.svelte';
</script>

<svelte:head>
	<title>Production - CT-PX2E Encoder</title>
</svelte:head>

<DeviceInfo editable={true} />
