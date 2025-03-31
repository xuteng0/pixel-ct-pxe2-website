<!-- src/routes/+page.svelte -->
<script lang="ts">
	import DeviceInfo from '$lib/components/DeviceInfo.svelte';
	import FirmwareUpdate from '$lib/components/FirmwareUpdate.svelte';
</script>

<svelte:head>
	<title>Home - CT-PX2E Encoder</title>
</svelte:head>

<!-- Device Information Component -->
<DeviceInfo editable={false} />

<!-- Firmware Update Component -->
<FirmwareUpdate />
