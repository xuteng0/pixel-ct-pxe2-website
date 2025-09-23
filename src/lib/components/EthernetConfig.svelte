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
	export let dhcpEnabled: boolean = false;
	let eth_mac: string = '';

	export function syncFromStore() {
		const settings = $appSettings;
		if (settings) {
			eth_ip = settings?.network?.eth_ip || '';
			eth_gateway = settings?.network?.eth_gateway || '';
			eth_netmask = settings?.network?.eth_netmask || '';
			eth_multicast_ip = settings?.network?.eth_multicast_ip || '';
			eth_multicast_port = settings?.network?.eth_multicast_port || '10000'; // Default multicast port
			eth_multicast_group = settings.pxl_eth.dct_dstg || '';
			let eth_dhcp_str = settings?.network?.eth_dhcp;
			dhcpEnabled = eth_dhcp_str === 'true';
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
				eth_dhcp: dhcpEnabled ? 'true' : 'false'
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
		<!-- <div class="col-md-4">
			<label for="ethMac" class="form-label">MAC Address</label>
			<input type="text" class="form-control" id="ethMac" bind:value={eth_mac} disabled />
		</div> -->

		<div class="row g-3 mt-3 align-items-end">
			<div class="col-md-4">
				<label for="dhcpEnabled" class="form-label">Enable DHCP</label>
				<div class="form-check form-switch m-0">
					<input
						class="form-check-input large-switch"
						type="checkbox"
						role="switch"
						id="dhcpEnabled"
						bind:checked={dhcpEnabled}
					/>
				</div>
			</div>
		</div>
	</div>

	<div class="row g-3 mt-3">
		<div class="col-md-4">
			<label for="ethIp" class="form-label">IP Address</label>
			<input
				type="text"
				class="form-control"
				id="ethIp"
				bind:value={eth_ip}
				disabled={dhcpEnabled}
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
				disabled={dhcpEnabled}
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
				disabled={dhcpEnabled}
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
</div>

<style>
	/* Increase toggle switch size */

	/* .large-switch {
		width: 3.5em;
		height: 1.75em;
	} */

	.form-switch .form-check-input {
		width: 3.5em;
		height: 1.75em;
		margin-top: 0;
		background-color: #d1d3e2;
		outline: none;
	}

	.form-check-input[type='checkbox'] {
		cursor: pointer;
	}

	.form-switch .form-check-input:checked {
		background-color: #00bfb3;
		border-color: #00a59a;
	}

	/* Remove focus outline and shadow */
	.form-switch .form-check-input:focus {
		box-shadow: none;
		outline: none;
		border-color: rgba(0, 0, 0, 0.25);
	}

	.form-switch .form-check-input:checked:focus {
		border-color: #00a59a;
	}
</style>
