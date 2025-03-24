<!-- src/lib/components/NetworkConfig.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import {
		appSettings,
		productionSettings,
		loading,
		fetchAppSettings,
		fetchProductionSettings,
		updateAppSettings
	} from '$lib/api/store';
	import { connectionStatus } from '$lib/api/connection';
	import type { NetworkSettings } from '$lib/api/endpoints';

	// Props
	export let onUpdateSuccess: (message: string) => void = () => {};
	export let onUpdateError: (message: string) => void = () => {};

	// Local state - editable settings
	let isUpdating = false;
	let dhcpEnabled = false;
	let formInitialized = false;

	// Create a writable copy of the network settings with default values
	let networkSettings: NetworkSettings = {
		eth_ip: '',
		eth_gateway: '',
		eth_netmask: '',
		eth_dhcp: false,
		eth_multicast_ip: '',
		eth_multicast_group: '',
		wifi_ip: '',
		wifi_gateway: '',
		wifi_netmask: ''
	};

	// Initialize dhcpEnabled from settings, but only update if not user-modified
	$: {
		// Just update dhcpEnabled, don't overwrite network settings
		dhcpEnabled = networkSettings.eth_dhcp;
	}

	// Update with real settings when they load
	$: if ($appSettings && !formInitialized) {
		networkSettings = JSON.parse(JSON.stringify($appSettings.network));
		// Ensure multicast group exists in the loaded settings
		if (!networkSettings.eth_multicast_group) {
			networkSettings.eth_multicast_group = '';
		}
		console.log('Loaded real settings:', networkSettings);
	}

	// Constant port number (not editable)
	const MULTICAST_PORT = 10000;

	// Function to update network settings
	async function handleUpdateSettings() {
		console.log('Update button pressed, validating inputs...');

		if (!validateInputs()) {
			console.log('Validation failed');
			return;
		}

		console.log('Validation successful, updating settings:', networkSettings);
		isUpdating = true;

		try {
			if (!$appSettings) {
				throw new Error('Application settings not loaded');
			}

			// Create updated settings object
			const updatedSettings = { ...$appSettings };
			updatedSettings.network = networkSettings;

			// Update settings via API
			const result = await updateAppSettings(updatedSettings);

			if (result) {
				console.log('Settings updated successfully');
				onUpdateSuccess('Network settings updated successfully');
			} else {
				console.log('Settings update failed');
				onUpdateError('Failed to update network settings');
			}
		} catch (err: any) {
			console.error('Error updating settings:', err);
			onUpdateError(err.message || 'Failed to update network settings');
		} finally {
			isUpdating = false;
		}
	}

	// Function to validate IP address format
	function isValidIP(ip: string): boolean {
		const ipPattern = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
		if (!ipPattern.test(ip)) return false;

		return ip
			.split('.')
			.map(Number)
			.every((octet) => octet >= 0 && octet <= 255);
	}

	// Function to validate subnet mask
	function isValidSubnetMask(mask: string): boolean {
		// First check if it's a valid IP format
		if (!isValidIP(mask)) return false;

		// Convert to binary representation
		const binary = mask
			.split('.')
			.map((octet) => parseInt(octet).toString(2).padStart(8, '0'))
			.join('');

		// Valid subnet masks have all 1's followed by all 0's
		return /^1*0*$/.test(binary);
	}

	// Function to validate all inputs
	function validateInputs(): boolean {
		// Skip IP validation when DHCP is enabled for Ethernet
		if (!dhcpEnabled) {
			if (!isValidIP(networkSettings.eth_ip)) {
				onUpdateError('Invalid Ethernet IP address format');
				return false;
			}

			if (!isValidIP(networkSettings.eth_gateway)) {
				onUpdateError('Invalid Ethernet Gateway format');
				return false;
			}

			if (!isValidSubnetMask(networkSettings.eth_netmask)) {
				onUpdateError('Invalid Ethernet Subnet Mask format');
				return false;
			}
		}

		// Always validate multicast IP
		if (!isValidIP(networkSettings.eth_multicast_ip)) {
			onUpdateError('Invalid Multicast IP address format');
			return false;
		}

		// WiFi settings always required
		if (!isValidIP(networkSettings.wifi_ip)) {
			onUpdateError('Invalid WiFi IP address format');
			return false;
		}

		if (!isValidIP(networkSettings.wifi_gateway)) {
			onUpdateError('Invalid WiFi Gateway format');
			return false;
		}

		if (!isValidSubnetMask(networkSettings.wifi_netmask)) {
			onUpdateError('Invalid WiFi Subnet Mask format');
			return false;
		}

		return true;
	}

	// Function to toggle DHCP and update the settings
	function toggleDHCP() {
		console.log(`DHCP toggled: ${dhcpEnabled}`);
		networkSettings.eth_dhcp = dhcpEnabled;
	}

	// Input change handlers with console logging
	function handleIpChange(type: string, value: string) {
		console.log(`${type} IP changed: ${value}`);
	}

	function handleGatewayChange(type: string, value: string) {
		console.log(`${type} Gateway changed: ${value}`);
	}

	function handleNetmaskChange(type: string, value: string) {
		console.log(`${type} Netmask changed: ${value}`);
	}

	function handleMulticastIpChange(value: string) {
		console.log(`Multicast IP changed: ${value}`);
	}

	function handleMulticastGroupChange(value: string) {
		console.log(`Multicast Group changed: ${value}`);
	}

	// Load settings on component mount
	onMount(async () => {
		try {
			// Fetch settings on component mount
			const settingsPromises = [];

			if (!$appSettings) {
				settingsPromises.push(fetchAppSettings());
			}

			if (!$productionSettings) {
				settingsPromises.push(fetchProductionSettings());
			}

			if (settingsPromises.length > 0) {
				await Promise.all(settingsPromises);
			}

			// Mark form as initialized after initial fetch
			formInitialized = true;
		} catch (error) {
			console.error('Error loading network settings:', error);
			onUpdateError('Failed to load network settings');
		}
	});
</script>

<section class="card shadow-sm p-3 mb-4 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Network Settings</h2>

		{#if $loading}
			<div class="d-flex justify-content-center my-4">
				<div class="spinner-border text-primary" role="status">
					<span class="visually-hidden">Loading...</span>
				</div>
			</div>
		{:else}
			<form on:submit|preventDefault={handleUpdateSettings}>
				<fieldset disabled={isUpdating}>
					<!-- Ethernet Settings -->
					<div class="mb-4 {isUpdating ? 'opacity-50' : ''}">
						<h3 class="h5 border-bottom pb-2">Ethernet Settings</h3>

						<div class="row g-3">
							<div class="col-md-4">
								<label for="ethIp" class="form-label">IP Address</label>
								<input
									type="text"
									class="form-control"
									id="ethIp"
									bind:value={networkSettings.eth_ip}
									placeholder="192.168.1.100"
									disabled={dhcpEnabled || isUpdating}
									on:input={() => handleIpChange('Ethernet', networkSettings.eth_ip)}
								/>
							</div>

							<div class="col-md-4">
								<label for="ethGateway" class="form-label">Gateway</label>
								<input
									type="text"
									class="form-control"
									id="ethGateway"
									bind:value={networkSettings.eth_gateway}
									placeholder="192.168.1.1"
									disabled={dhcpEnabled || isUpdating}
									on:input={() => handleGatewayChange('Ethernet', networkSettings.eth_gateway)}
								/>
							</div>

							<div class="col-md-4">
								<label for="ethNetmask" class="form-label">Subnet Mask</label>
								<input
									type="text"
									class="form-control"
									id="ethNetmask"
									bind:value={networkSettings.eth_netmask}
									placeholder="255.255.255.0"
									disabled={dhcpEnabled || isUpdating}
									on:input={() => handleNetmaskChange('Ethernet', networkSettings.eth_netmask)}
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
									bind:value={networkSettings.eth_multicast_ip}
									placeholder="239.255.0.10"
									disabled={isUpdating}
									on:input={() => handleMulticastIpChange(networkSettings.eth_multicast_ip)}
								/>
							</div>

							<div class="col-md-4">
								<label for="multicastPort" class="form-label">Multicast Port</label>
								<input
									type="text"
									class="form-control bg-light"
									id="multicastPort"
									value={MULTICAST_PORT}
									readonly
								/>
							</div>

							<div class="col-md-4">
								<label for="multicastGroup" class="form-label"
									>Multicast Group Name <small class="text-muted">(case sensitive)</small></label
								>
								<input
									type="text"
									class="form-control"
									id="multicastGroup"
									bind:value={networkSettings.eth_multicast_group}
									placeholder="Enter group name"
									disabled={isUpdating}
									on:input={() => handleMulticastGroupChange(networkSettings.eth_multicast_group)}
								/>
							</div>
						</div>

						<div class="row g-3 mt-3">
							<!-- MAC Address (Read-only) -->
							<div class="col-md-4">
								<label for="ethMac" class="form-label">MAC Address</label>
								<input
									type="text"
									class="form-control bg-light"
									id="ethMac"
									value={$productionSettings?.MAC_ETH || ''}
									readonly
								/>
							</div>

							<div class="col-md-4">
								<div class="form-check mt-4">
									<input
										type="checkbox"
										class="form-check-input"
										id="dhcpEnabled"
										bind:checked={dhcpEnabled}
										on:change={toggleDHCP}
									/>
									<label class="form-check-label" for="dhcpEnabled">Enable DHCP</label>
								</div>
							</div>
						</div>
					</div>

					<!-- WiFi Settings -->
					<div class="mb-4 {isUpdating ? 'opacity-50' : ''}">
						<h3 class="h5 border-bottom pb-2">WiFi Access Point Settings</h3>

						<div class="row g-3">
							<div class="col-md-4">
								<label for="wifiIp" class="form-label">IP Address</label>
								<input
									type="text"
									class="form-control"
									id="wifiIp"
									bind:value={networkSettings.wifi_ip}
									placeholder="192.168.4.1"
									disabled={isUpdating}
									on:input={() => handleIpChange('WiFi', networkSettings.wifi_ip)}
								/>
							</div>

							<div class="col-md-4">
								<label for="wifiGateway" class="form-label">Gateway</label>
								<input
									type="text"
									class="form-control"
									id="wifiGateway"
									bind:value={networkSettings.wifi_gateway}
									placeholder="192.168.4.1"
									disabled={isUpdating}
									on:input={() => handleGatewayChange('WiFi', networkSettings.wifi_gateway)}
								/>
							</div>

							<div class="col-md-4">
								<label for="wifiNetmask" class="form-label">Subnet Mask</label>
								<input
									type="text"
									class="form-control"
									id="wifiNetmask"
									bind:value={networkSettings.wifi_netmask}
									placeholder="255.255.255.0"
									disabled={isUpdating}
									on:input={() => handleNetmaskChange('WiFi', networkSettings.wifi_netmask)}
								/>
							</div>
						</div>

						<!-- WiFi MAC Address (Read-only) -->
						<div class="row g-3 mt-3">
							<div class="col-md-4">
								<label for="wifiMac" class="form-label">MAC Address</label>
								<input
									type="text"
									class="form-control bg-light"
									id="wifiMac"
									value={$productionSettings?.MAC_WIFI || ''}
									readonly
								/>
							</div>
						</div>
					</div>
				</fieldset>

				<!-- Update Button -->
				<div class="d-grid gap-2">
					<button
						type="submit"
						class="btn btn-primary button-effect"
						disabled={isUpdating || $connectionStatus !== 'connected'}
					>
						{#if isUpdating}
							<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
							></span>
							Updating...
						{:else}
							Update Network Settings
						{/if}
					</button>
				</div>
			</form>
		{/if}
	</div>
</section>

<style>
	/* Button effect - matching DeviceInfo.svelte style */
	.button-effect {
		transition: all 0.3s ease;
	}

	.button-effect:hover:not(:disabled) {
		transform: translateY(-2px);
		box-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
	}

	.button-effect:active:not(:disabled) {
		transform: translateY(0);
		box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
	}
</style>
