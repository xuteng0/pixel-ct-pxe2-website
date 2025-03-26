<!-- src/lib/components/FirmwareUpdate.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '$lib/api/client';
	import { connectionStatus, waitForConnection } from '$lib/api/connection';

	// Props
	export let waitingForReboot: boolean = false;
	export let onRebootStart: () => void = () => {};
	export let onRebootComplete: () => void = () => {};
	export let onError: (message: string) => void = () => {};
	export let onSuccess: (message: string) => void = () => {};

	// Local state
	let firmwareFile: FileList | null = null;
	let isUploading = false;
	let uploadProgress = 0;
	let otaLog = '';
	let showOtaLog = false;
	let totalFiles = 0;
	let uploadedFiles = 0;
	let totalBytes = 0;
	let uploadedBytes = 0;
	let currentFileSize = 0;
	let currentFileUploaded = 0;
	let currentFileName = '';
	let preparationProgress = 0; // For tracking progress during preparation steps
	let preparationWeight = 0.1; // Preparation steps are 10% of total progress

	// Calculate progress reactively based on bytes
	$: uploadProgress = totalBytes > 0
		? Math.round((uploadedBytes / totalBytes) * 100 * (1 - preparationWeight) + preparationProgress * preparationWeight)
		: preparationProgress;

	// Module instances for dynamic imports
	let JSZip: any = null;
	let CryptoJS: any = null;
	let modulesLoaded = false;

	// Generate a random UUID (RFC4122 v4)
	function generateUUID(): string {
		return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
			const r = (Math.random() * 16) | 0;
			const v = c === 'x' ? r : (r & 0x3) | 0x8;
			return v.toString(16);
		});
	}

	onMount(async () => {
		try {
			// Check if crypto is available at all
			if (typeof window.crypto === 'undefined') {
				logMessage('Warning: Web Crypto API not available');
				// Create a basic crypto object if it doesn't exist
				(window as any).crypto = {};
			}

			// Polyfill for crypto.randomUUID if needed
			if (!window.crypto.randomUUID) {
				logMessage('Adding crypto.randomUUID polyfill');
				window.crypto.randomUUID = generateUUID;
			}

			// Dynamically import JSZip and CryptoJS
			const jsZipModule = await import('jszip');
			const cryptoJSModule = await import('crypto-js');

			JSZip = jsZipModule.default;
			CryptoJS = cryptoJSModule;

			modulesLoaded = true;
			logMessage('ZIP processing modules loaded');
		} catch (error: any) {
			logMessage('Error loading required modules: ' + error.message);
			onError('Failed to load required modules for firmware update processing');
		}
	});

	// Function to calculate SHA-256 of a file
	async function calculateSHA256(file: Blob): Promise<string> {
		if (!CryptoJS) {
			throw new Error('CryptoJS module not loaded');
		}

		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.readAsArrayBuffer(file);

			reader.onload = function () {
				const wordArray = CryptoJS.lib.WordArray.create(reader.result);
				const hash = CryptoJS.SHA256(wordArray).toString();
				resolve(hash);
			};

			reader.onerror = function () {
				reject(new Error('Failed to read file for SHA calculation'));
			};
		});
	}

	// Function to read checksum file
	async function readChecksumFile(file: Blob): Promise<Map<string, string>> {
		const text = await file.text();
		const lines = text.split('\n');
		const checksums = new Map<string, string>();

		lines.forEach((line) => {
			if (line.trim() === '') return;
			const parts = line.split('  '); // Two spaces separate the hash and filename
			if (parts.length === 2) {
				const hash = parts[0].trim();
				const filename = parts[1].trim();
				checksums.set(filename, hash);
			}
		});

		return checksums;
	}

	// Function to verify file against checksum
	async function verifyFile(file: Blob, expectedHash: string): Promise<boolean> {
		const actualHash = await calculateSHA256(file);
		return actualHash.toLowerCase() === expectedHash.toLowerCase();
	}

	// Step 4: Upload website files
	async function uploadWebsiteFiles(files: Map<string, Blob>): Promise<void> {
		uploadedFiles = 0;

			// Calculate websiteFilesSize
		let websiteFilesSize = 0;
		for (const blob of files.values()) {
			websiteFilesSize += blob.size;
		}

		logMessage(
			`Starting upload of ${files.size} website files (${formatFileSize(websiteFilesSize)})...`
		);

		try {
			// Use the API client for uploading files
			await api.uploadStaticFiles(
				files,
				(overall, current, total) => {
					// Update overall progress based solely on bytes
					uploadedFiles = current;
					uploadedBytes = Math.round((overall / 100) * websiteFilesSize);
				},
				(path, percentage) => {
					// Update current file progress
					currentFileName = path;
					const fileBlob = files.get(path);
					if (fileBlob) {
						currentFileSize = fileBlob.size;
						currentFileUploaded = Math.round((percentage / 100) * fileBlob.size);
					}
					logMessage(`Uploading: ${path} - ${percentage}%`);
				}
			);

			logMessage(
				`All ${files.size} website files uploaded successfully (${formatFileSize(websiteFilesSize)})`
			);
		} catch (error: any) {
			throw new Error(`Website files upload failed: ${error.message}`);
		}
	}

	// Function to upload firmware binary
	async function uploadFirmwareBinary(binary: Blob): Promise<void> {
		logMessage('Uploading firmware binary...');

		try {
			// Use the API client for firmware upload
			const result = await api.uploadFirmware(binary, (percentage) => {
					// Update based on actual bytes uploaded
				const websiteFilesSize = totalBytes - binary.size;
				const firmwareBytesUploaded = Math.round((percentage / 100) * binary.size);
				uploadedBytes = websiteFilesSize + firmwareBytesUploaded;
			});

			if (!result.success) {
				throw new Error(`Failed to upload firmware binary: ${result.message}`);
			}

			// Set to 100% only when truly complete
			uploadedBytes = totalBytes;
			logMessage('Firmware binary uploaded successfully');
		} catch (error: any) {
			throw new Error(`Firmware binary upload failed: ${error.message}`);
		}
	}

	// Function to signal website update completion
	async function signalWebsiteUpdateComplete(): Promise<void> {
		logMessage('Signaling website update completion...');

		try {
			// Use the API client for website update completion
			await api.websiteUpdateComplete();
			logMessage('Website update completion signaled successfully');
		} catch (error: any) {
			throw new Error(`Failed to signal website update completion: ${error.message}`);
		}
	}

	// Main OTA update function
	async function handleOtaUpdate(event: Event) {
		event.preventDefault();

		if (!firmwareFile || firmwareFile.length === 0) {
			onError('Please select a firmware file.');
			return;
		}

		if (!modulesLoaded || !JSZip || !CryptoJS) {
			onError('Required modules are not loaded. Please refresh the page and try again.');
			return;
		}

		const file = firmwareFile[0];
		const fileExt = file.name.split('.').pop()?.toLowerCase();

		if (fileExt !== 'zip') {
			onError('Please select a valid .zip firmware package.');
			return;
		}

		isUploading = true;
		uploadProgress = 0;
		preparationProgress = 0;

		// Define total preparation steps
		const totalPrepSteps = 3;
		let currentPrepStep = 0;

		logMessage(`Starting OTA update with file: ${file.name}`);

		try {
			// Step 1: Unzip the outer ZIP file
			logMessage('Extracting outer ZIP file...');
			currentPrepStep++;
			updatePreparationProgress(currentPrepStep, totalPrepSteps);

			const outerZip = await new JSZip().loadAsync(file);

			// Find the checksum file and inner zip file
			let checksumFile: Blob | null = null;
			let innerZipFile: Blob | null = null;
			let innerZipName = '';

			Object.keys(outerZip.files).forEach((filename) => {
				if (filename.includes('checksums.sha256')) {
					checksumFile = outerZip.files[filename].async('blob');
				} else if (filename.endsWith('.zip')) {
					innerZipName = filename;
					innerZipFile = outerZip.files[filename].async('blob');
				}
			});

			if (!checksumFile || !innerZipFile) {
				throw new Error('Invalid firmware package: Missing checksum file or inner ZIP file');
			}

			// Step 2: Read checksums and verify inner ZIP
			logMessage('Verifying package integrity...');
			currentPrepStep++;
			updatePreparationProgress(currentPrepStep, totalPrepSteps);

			const checksums = await readChecksumFile(await checksumFile);
			const innerZipBlob = await innerZipFile;

			if (!checksums.has(innerZipName)) {
				throw new Error(`Checksum not found for ${innerZipName}`);
			}

			const isValid = await verifyFile(innerZipBlob, checksums.get(innerZipName) || '');
			if (!isValid) {
				throw new Error('Inner ZIP file checksum verification failed');
			}

			logMessage('Checksum verification successful');
			uploadProgress = 20;

			// Step 3: Extract inner ZIP
			logMessage('Extracting inner ZIP file...');
			currentPrepStep++;
			updatePreparationProgress(currentPrepStep, totalPrepSteps);

			const innerZip = await new JSZip().loadAsync(innerZipBlob);

			// Prepare files for upload
			const websiteFiles = new Map<string, Blob>();
			let firmwareBinary: Blob | null = null;

			for (const [path, zipEntry] of Object.entries(innerZip.files)) {
				if (zipEntry.dir) continue;

				if (path.startsWith('website/')) {
					// Website file
					const relativePath = path.replace('website/', '');
					if (relativePath) {
						websiteFiles.set(relativePath, await zipEntry.async('blob'));
					}
				} else if (path.endsWith('.bin')) {
					// Firmware binary
					firmwareBinary = await zipEntry.async('blob');
				}
			}

			if (websiteFiles.size === 0 || !firmwareBinary) {
				throw new Error('Invalid firmware package: Missing website files or firmware binary');
			}

			// Calculate total size for all files
			let websiteFilesSize = 0;
			for (const blob of websiteFiles.values()) {
				websiteFilesSize += blob.size;
			}

			const firmwareBinarySize = firmwareBinary.size;
			totalBytes = websiteFilesSize + firmwareBinarySize;
			uploadedBytes = 0;

			logMessage(
				`Found ${websiteFiles.size} website files (${formatFileSize(websiteFilesSize)}) and firmware binary (${formatFileSize(firmwareBinarySize)})`
			);
			logMessage(`Total upload size: ${formatFileSize(totalBytes)}`);

			// Reset tracking variables for upload
			totalFiles = websiteFiles.size + 1; // +1 for firmware binary
			uploadedFiles = 0;

			uploadProgress = 30;

			// Step 4: Upload website files
			await uploadWebsiteFiles(websiteFiles);

			// Step 5: Signal website update completion
			await signalWebsiteUpdateComplete();

			// Step 6: Upload firmware binary
			await uploadFirmwareBinary(firmwareBinary);

			// Success!
			logMessage('Firmware package uploaded successfully. Device is updating...');
			onSuccess('Firmware package uploaded successfully. Device will reboot shortly.');

			// Signal that we're waiting for reboot
			onRebootStart();

			// Wait for device to reboot
			logMessage('Waiting for device to reboot...');

			// Reset upload state
			isUploading = false;

			// Wait shorter time before starting reconnection attempts
			setTimeout(async () => {
				const reconnected = await waitForConnection(
					15, // More attempts for full update
					2000, // 2 seconds between attempts
					(attempt, max) => {
						logMessage(`Reconnection attempt ${attempt}/${max}...`);
					}
				);

				if (reconnected) {
					onSuccess('Firmware update completed successfully!');
					logMessage('Device reconnected successfully after firmware update.');
					onRebootComplete();
				} else {
					onError(
						'Failed to reconnect after firmware update. The device may still be updating. Please refresh the page in a few minutes.'
					);
					logMessage('Failed to reconnect after maximum attempts.');
					onRebootComplete();
				}
			}, 10000); // Wait 10 seconds before attempting reconnection
		} catch (err: any) {
			logMessage(`Error: ${err.message}`);
			onError(err.message || 'Error during firmware update');
			isUploading = false;
		}
	}

	// Function to add message to OTA log
	function logMessage(message: string) {
		const timestamp = new Date().toLocaleTimeString();
		otaLog += `${timestamp}: ${message}\n`;

		// Auto scroll to bottom
		const logElement = document.getElementById('ota-log');
		if (logElement) {
			logElement.scrollTop = logElement.scrollHeight;
		}
	}

	// Function to clear OTA log
	function clearOtaLog() {
		otaLog = '';
	}

	// Function to handle firmware file selection
	function handleFileChange() {
		if (firmwareFile && firmwareFile.length > 0) {
			const file = firmwareFile[0];
			const fileExt = file.name.split('.').pop()?.toLowerCase();

			logMessage(`File selected: ${file.name} (${formatFileSize(file.size)})`);

			if (fileExt !== 'zip') {
				logMessage(
					'Warning: The selected file is not a .zip file. Please select a valid firmware package.'
				);
			} else {
				logMessage(
					'Valid firmware package selected. Click "Start OTA Update" to begin the update process.'
				);
			}
		}
	}

	// Function to format file size
	function formatFileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} bytes`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	// Function to update preparation progress
	function updatePreparationProgress(step: number, totalSteps: number): void {
		preparationProgress = Math.round((step / totalSteps) * 100);
	}
</script>

<section class="card shadow-sm p-3 mb-5 bg-body rounded">
	<div class="card-body">
		<h2 class="card-title">Firmware Update</h2>

		<div class="mb-3">
			<div class="alert alert-info" role="alert">
				<h3 class="alert-heading h5">Instructions:</h3>
				<ol>
					<li>
						<strong>Select</strong> a firmware <code>.zip</code> package by clicking the "Choose File"
						button below.
					</li>
					<li>
						<strong>Click</strong> the <strong>"Start OTA Update"</strong> button to begin the update
						process.
					</li>
					<li>
						<strong>Wait:</strong> The entire process takes several minutes and includes:
						<ul>
							<li>Extracting the firmware package</li>
							<li>Verifying package integrity</li>
							<li>Uploading website files</li>
							<li>Uploading firmware binary</li>
						</ul>
					</li>
					<li>
						<strong>Reboot:</strong> After a successful update, the device will automatically reboot.
					</li>
				</ol>
			</div>
		</div>

		<form id="firmwareUpdateForm" on:submit={handleOtaUpdate}>
			<div class="mb-3">
				<label for="firmwareFile" class="form-label">Firmware Package</label>
				<input
					type="file"
					class="form-control"
					id="firmwareFile"
					accept=".zip"
					aria-describedby="firmwareFileHelp"
					bind:files={firmwareFile}
					on:change={handleFileChange}
					disabled={isUploading || waitingForReboot || $connectionStatus !== 'connected'}
				/>
				<div id="firmwareFileHelp" class="form-text">Select a CT-PX2E firmware .zip package</div>
			</div>

			<div class="d-grid gap-2">
				<button
					type="submit"
					class="btn btn-primary"
					disabled={$connectionStatus !== 'connected' ||
						isUploading ||
						waitingForReboot ||
						!firmwareFile ||
						firmwareFile.length === 0 ||
						!modulesLoaded}
				>
					{#if !modulesLoaded}
						Loading required modules...
					{:else if isUploading}
						<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
						></span>
						Uploading...
					{:else if waitingForReboot}
						<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"
						></span>
						Waiting for device...
					{:else}
						Start OTA Update
					{/if}
				</button>
			</div>
		</form>

		<!-- Progress bar (shown during upload) -->
		{#if isUploading || waitingForReboot}
			<div id="progress-container" class="progress mt-3">
				<div
					id="progress-bar"
					class="progress-bar progress-bar-striped progress-bar-animated {uploadProgress === 100
						? 'bg-success'
						: ''}"
					role="progressbar"
					style="width: {uploadProgress}%;"
					aria-valuenow={uploadProgress}
					aria-valuemin="0"
					aria-valuemax="100"
				>
					{uploadProgress}%
				</div>
			</div>

			{#if isUploading}
				{#if totalBytes > 0}
					<div class="text-center mt-2">
						<small>
							{uploadedBytes > 0
								? `${formatFileSize(uploadedBytes)} of ${formatFileSize(totalBytes)}`
								: 'Preparing upload...'}
							{#if uploadedFiles > 0 && totalFiles > 0}
								({uploadedFiles} of {totalFiles} files)
							{/if}
						</small>
					</div>
				{/if}

				{#if currentFileSize > 0 && currentFileName}
					<div class="text-center mt-1">
						<small class="text-muted">
							Current file: {currentFileName.split('/').pop()}
							({formatFileSize(currentFileUploaded)} of {formatFileSize(currentFileSize)})
						</small>
					</div>
				{/if}
			{/if}
		{/if}

		<!-- OTA Log section - Always show when uploading -->
		<div class="mt-3">
			<!-- Always show log when uploading -->
			<button
				class="btn {showOtaLog || isUploading ? 'btn-info' : 'btn-secondary'} btn-sm"
				on:click={() => (showOtaLog = !showOtaLog)}
				disabled={isUploading}
			>
				{showOtaLog || isUploading ? 'Hide Log' : 'Show Log'}
			</button>

			{#if showOtaLog || isUploading}
				<button class="btn btn-danger btn-sm ms-2" on:click={clearOtaLog} disabled={isUploading}>
					Clear Log
				</button>

				<div class="card card-body mt-2">
					<textarea
						id="ota-log"
						class="form-control"
						rows="8"
						readonly
						aria-label="OTA Update Log"
						value={otaLog}
					></textarea>
				</div>
			{/if}
		</div>
	</div>
</section>

<style>
	h2,
	h3 {
		color: #00bfb3;
	}

	/* Progress bar styling */
	.progress-bar {
		transition: width 0.6s ease;
		white-space: nowrap;
		font-weight: bold;
	}

	/* Log textarea */
	#ota-log {
		font-family: monospace;
		font-size: 0.875rem;
	}

	.btn-primary {
		background-color: #00bfb3;
		border-color: #00bfb3;
	}

	.btn-primary:hover:not(:disabled) {
		background-color: #00897b;
		border-color: #00897b;
	}
</style>
