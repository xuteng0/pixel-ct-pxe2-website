<!-- src/lib/components/EthernetConfig.svelte -->
<script lang="ts">
	import { appSettings, productionSettings, isUpdating, postAppSettings } from '$lib/api/store';
	import type { AppSettings, NetworkSettings, PixelEthernetSettings } from '$lib/api/types';

	// Local state derived from stores
	$: eth_ip = $appSettings?.network.eth_ip || '';
	$: eth_gateway = $appSettings?.network.eth_gateway || '';
	$: eth_netmask = $appSettings?.network.eth_netmask || '';
	$: eth_multicast_ip = $appSettings?.network.eth_multicast_ip || '';
	$: eth_dhcp = $appSettings?.network.eth_dhcp || false;
	$: eth_port = 10000; // Default multicast port
	$: eth_group = $appSettings?.pxl_eth.dct_dstg || '';
	$: macAddress = $productionSettings?.MAC_ETH || '';
	$: updating = $isUpdating; // Subscribe to the global isUpdating store

	// Input change handlers with console logging
	const logFieldChange = (field: string, value: string) => {
		console.log(`${field} changed:`, value);
	};

	// Update settings function
	export async function updateSettings() {
		console.log('Updating Ethernet settings...');
		try {
			// Create a partial update for the network and pxl_eth sections
			const updatedFields: Partial<AppSettings> = {
				network: {
					eth_ip: eth_ip ?? '', // Use nullish coalescing to default to an empty string
					eth_gateway: eth_gateway ?? '',
					eth_netmask: eth_netmask ?? '',
					eth_multicast_ip: eth_multicast_ip ?? '',
					eth_dhcp: eth_dhcp
				} as Partial<NetworkSettings>, // Explicitly cast to Partial<NetworkSettings>
				pxl_eth: {
					dct_dstg: eth_group ?? '' // Use nullish coalescing to default to an empty string
				} as Partial<PixelEthernetSettings> // Explicitly cast to Partial<PixelEthernetSettings>
			};

			// Pass the partial update to the store
			const success = await postAppSettings(updatedFields);
			if (success) {
				console.log('Ethernet settings updated successfully');
			} else {
				console.error('Failed to update Ethernet settings');
			}
		} catch (error) {
			console.error('Error updating Ethernet settings:', error);
		}
	}
</script>

<div class="mb-4 {updating ? 'opacity-50' : ''}">
	<h3 class="h5 border-bottom pb-2">Ethernet Settings</h3>

	<div class="row g-3">
		<div class="col-md-4">
			<label for="ethIp" class="form-label">IP Address</label>
			<input
				type="text"
				class="form-control"
				id="ethIp"
				bind:value={eth_ip}
				placeholder="192.168.1.100"
				disabled={eth_dhcp || updating}
				on:input={() => logFieldChange('Ethernet IP', eth_ip)}
			/>
		</div>

		<div class="col-md-4">
			<label for="ethGateway" class="form-label">Gateway</label>
			<input
				type="text"
				class="form-control"
				id="ethGateway"
				bind:value={eth_gateway}
				placeholder="192.168.1.1"
				disabled={eth_dhcp || updating}
				on:input={() => logFieldChange('Ethernet Gateway', eth_gateway)}
			/>
		</div>

		<div class="col-md-4">
			<label for="ethNetmask" class="form-label">Subnet Mask</label>
			<input
				type="text"
				class="form-control"
				id="ethNetmask"
				bind:value={eth_netmask}
				placeholder="255.255.255.0"
				disabled={eth_dhcp || updating}
				on:input={() => logFieldChange('Ethernet Netmask', eth_netmask)}
			/>
		</div>
	</div>

	<div class="row g-3 mt-3">
		<!-- Multicast Settings -->
		<div class="col-md-4">
			<label for="multicastIp" class="form-label">Multicast IP</label>
			<input
				type="text"
				class="form-control"
				id="multicastIp"
				bind:value={eth_multicast_ip}
				placeholder="239.255.0.10"
				on:input={() => logFieldChange('Multicast IP', eth_multicast_ip)}
			/>
		</div>

		<div class="col-md-4">
			<label for="multicastPort" class="form-label">Multicast Port</label>
			<input type="text" class="form-control" id="multicastPort" bind:value={eth_port} disabled />
		</div>

		<div class="col-md-4">
			<label for="multicastGroup" class="form-label"
				>Multicast Group <small class="text-muted">(case sensitive)</small></label
			>
			<input
				type="text"
				class="form-control"
				id="multicastGroup"
				bind:value={eth_group}
				placeholder="Enter group name"
				on:input={() => logFieldChange('Multicast Group', eth_group)}
			/>
		</div>
	</div>

	<div class="row g-3 mt-3">
		<!-- MAC Address (Read-only) -->
		<div class="col-md-4">
			<label for="ethMac" class="form-label">MAC Address</label>
			<input type="text" class="form-control" id="ethMac" bind:value={macAddress} disabled />
		</div>

		<div class="col-md-4">
			<div class="form-check mt-4">
				<input
					type="checkbox"
					class="form-check-input"
					id="dhcpEnabled"
					bind:checked={eth_dhcp}
					disabled={updating}
				/>
				<label class="form-check-label" for="dhcpEnabled">Enable DHCP</label>
			</div>
		</div>
	</div>
</div>
