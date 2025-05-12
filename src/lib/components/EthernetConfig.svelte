<!-- src/lib/components/EthernetConfig.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { appSettings, productionSettings, syncAppSettings } from '$lib/api/rest_store';
	import type { AppSettings } from '$lib/api/rest_types';

	// Local state derived from stores
	let eth_ip: string = '';
	let eth_gateway: string = '';
	let eth_netmask: string = '';
	let eth_multicast_ip: string = '';
	let eth_multicast_port: string = ''; // Default multicast port
	let eth_multicast_group: string = '';
	let eth_dhcp_bool: boolean = false;
	let eth_mac: string = '';

	function syncFromStore() {
		const settings = $appSettings;
		if (settings) {
			eth_ip = settings?.network?.eth_ip || '';
			eth_gateway = settings?.network?.eth_gateway || '';
			eth_netmask = settings?.network?.eth_netmask || '';
			eth_multicast_ip = settings?.network?.eth_multicast_ip || '';
			eth_multicast_port = settings?.network?.eth_multicast_port || '10000'; // Default multicast port
			eth_multicast_group = settings.pxl_eth.dct_dstg || '';
			let eth_dhcp_str = settings?.network?.eth_dhcp;
			eth_dhcp_bool = eth_dhcp_str === 'true';
		}
		eth_mac = $productionSettings?.eth_mac || '';
	}

	export function syncToStore(): boolean {
		console.log('sync Ethernet settings...');
		const currentSettings = $appSettings;
		if (!currentSettings) return false;

		const updatedFields: Partial<AppSettings> = {
			network: {
				...currentSettings.network,
				eth_ip,
				eth_gateway,
				eth_netmask,
				eth_multicast_ip,
				eth_multicast_port,
				eth_dhcp: eth_dhcp_bool ? 'true' : 'false'
			},
			pxl_eth: {
				...currentSettings.pxl_eth,
				dct_dstg: eth_multicast_group
			}
		};

		return syncAppSettings(updatedFields);
	}

	onMount(async () => {
		while (!$appSettings) {
			// wait for appSettings to be available
			console.warn(`EthernetConfig: Waiting for appSettings to be available...`);
			await new Promise((resolve) => setTimeout(resolve, 500)); // Inline delay
		}

		syncFromStore();
	});

	// Input change handlers with console logging
	const logFieldChange = (field: string, value: string) => {
		// console.log(`${field} changed:`, value);
	};

</script>

<div class="mb-4">
	<h3 class="h5 border-bottom pb-2">Ethernet Settings</h3>

	<div class="row g-3">
		<div class="col-md-4">
			<label for="ethIp" class="form-label">IP Address</label>
			<input
				type="text"
				class="form-control"
				id="ethIp"
				bind:value={eth_ip}
				disabled={eth_dhcp_bool}
				on:input={() => logFieldChange('Ethernet IP', eth_ip)}
			/>
		</div>

		<div class="col-md-4">
			<label for="ethNetmask" class="form-label">Netmask</label>
			<input
				type="text"
				class="form-control"
				id="ethNetmask"
				bind:value={eth_netmask}
				disabled={eth_dhcp_bool}
				on:input={() => logFieldChange('Ethernet Netmask', eth_netmask)}
			/>
		</div>

		<div class="col-md-4">
			<label for="ethGateway" class="form-label">Gateway</label>
			<input
				type="text"
				class="form-control"
				id="ethGateway"
				bind:value={eth_gateway}
				disabled={eth_dhcp_bool}
				on:input={() => logFieldChange('Ethernet Gateway', eth_gateway)}
			/>
		</div>
	</div>

	<div class="row g-3 mt-3">
		<!-- Multicast Settings -->
		<div class="col-md-4">
			<label for="multicastGroup" class="form-label"
				>Multicast Group <small class="text-muted">(case sensitive)</small></label
			>
			<input
				type="text"
				class="form-control"
				id="multicastGroup"
				bind:value={eth_multicast_group}
				placeholder="E.g. Lift 1"
				on:input={() => logFieldChange('Multicast Group', eth_multicast_group)}
			/>
		</div>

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
			<input
				type="text"
				class="form-control"
				id="multicastPort"
				bind:value={eth_multicast_port}
				disabled
			/>
		</div>
	</div>

	<!-- <div class="row g-3 mt-3">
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
					bind:checked={eth_dhcp_bool}
					disabled={updating}
				/>
				<label class="form-check-label" for="dhcpEnabled">Enable DHCP</label>
			</div>
		</div>
	</div> -->
</div>
