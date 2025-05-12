<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '$lib/api/rest_client';
	import { connectionStatus, waitForConnection } from '$lib/api/connection';
	import { rebootDevice } from '$lib/api/rest_store';
	import Alert from '$lib/components/Alert.svelte';
	import { sha256 } from 'js-sha256';
	import JSZip from 'jszip';
	import type { JSZipObject } from 'jszip';

	let firmwareFile: FileList | null = null;
	let uploadProgress = 0;
	$: isUploading = uploadProgress > 0 && uploadProgress < 100;
	let otaLog = '';
	let showOtaLog = false;
	let totalFiles = 0;
	let uploadedFiles = 0;
	let totalBytes = 0;
	let uploadedBytes = 0;
	let currentFileSize = 0;
	let currentFileUploaded = 0;
	let currentFileName = '';
	let alertMessage: string | null = null;
	let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
	$: uploadProgress = totalBytes > 0 ? Math.round((uploadedBytes / totalBytes) * 100) : 0;

	let modulesLoaded = false;

	onMount(async () => {
		try {
			const jsZipModule = await import('jszip');
			modulesLoaded = true;
			logMessage('ZIP module loaded');
		} catch (error: any) {
			logMessage('Error loading ZIP module: ' + error.message);
			alertMessage = 'Failed to load ZIP module';
			alertType = 'danger';
		}
	});

	async function calculateSHA256(file: Blob): Promise<string> {
		const buffer = await file.arrayBuffer();
		if (crypto?.subtle?.digest) {
			const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
			const hashArray = Array.from(new Uint8Array(hashBuffer));
			return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
		} else {
			return fallbackSHA256(buffer);
		}
	}

	function fallbackSHA256(buffer: ArrayBuffer): string {
		const byteArray = new Uint8Array(buffer);
		return sha256(byteArray);
	}

	async function readChecksumFile(file: Blob): Promise<Map<string, string>> {
		const text = await file.text();
		const lines = text.split('\n');
		const checksums = new Map<string, string>();
		lines.forEach((line) => {
			if (line.trim() === '') return;
			const parts = line.split('  ');
			if (parts.length === 2) {
				checksums.set(parts[1].trim(), parts[0].trim());
			}
		});
		return checksums;
	}

	async function verifyFile(file: Blob, expectedHash: string): Promise<boolean> {
		const actualHash = await calculateSHA256(file);
		logMessage(`Verifying file. - Expected: ${expectedHash}, Actual: ${actualHash}`);
		return actualHash.toLowerCase() === expectedHash.toLowerCase();
	}

	async function uploadWebsiteFiles(files: Map<string, Blob>): Promise<void> {
		uploadedFiles = 0;
		let websiteFilesSize = 0;
		for (const blob of files.values()) {
			websiteFilesSize += blob.size;
		}
		logMessage(
			`Starting upload of ${files.size} website files (${formatFileSize(websiteFilesSize)})...`
		);
		try {
			await api.uploadStaticFiles(
				files,
				(overall, current) => {
					uploadedFiles = current;
					uploadedBytes = Math.round((overall / 100) * websiteFilesSize);
				},
				(path, percentage) => {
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

	async function uploadFirmwareBinary(binary: Blob): Promise<void> {
		logMessage('Uploading firmware binary...');
		try {
			const result = await api.uploadFirmware(binary, (percentage) => {
				const websiteFilesSize = totalBytes - binary.size;
				const firmwareBytesUploaded = Math.round((percentage / 100) * binary.size);
				uploadedBytes = websiteFilesSize + firmwareBytesUploaded;
			});
			if (!result.success) {
				throw new Error(`Failed to upload firmware binary: ${result.message}`);
			}
			uploadedBytes = totalBytes;
			logMessage('Firmware binary uploaded successfully');
		} catch (error: any) {
			throw new Error(`Firmware binary upload failed: ${error.message}`);
		}
	}

	async function signalWebsiteUpdateComplete(): Promise<void> {
		logMessage('Signaling website update completion...');
		try {
			await api.websiteUpdateComplete();
			logMessage('Website update completion signaled successfully');
		} catch (error: any) {
			throw new Error(`Failed to signal website update completion: ${error.message}`);
		}
	}

	async function handleOtaUpdate(event: Event) {
		event.preventDefault();
		if (!firmwareFile || firmwareFile.length === 0) {
			alertMessage = 'Please select a firmware file.';
			alertType = 'danger';
			return;
		}
		if (!modulesLoaded || !JSZip) {
			alertMessage = 'Required modules are not loaded. Please refresh the page and try again.';
			alertType = 'danger';
			return;
		}
		const file = firmwareFile[0];
		const fileExt = file.name.split('.').pop()?.toLowerCase();
		if (fileExt !== 'zip') {
			alertMessage = 'Please select a valid .zip firmware package.';
			alertType = 'danger';
			return;
		}
		uploadProgress = 0;
		logMessage(`Starting OTA update with file: ${file.name}`);
		try {
			logMessage('Extracting outer ZIP file...');
			const outerZip = await new JSZip().loadAsync(file);
			let checksumFile: Blob | null = null;
			let innerZipFile: Blob | null = null;
			let innerZipName = '';
			for (const filename of Object.keys(outerZip.files)) {
				if (filename.includes('checksums.sha256')) {
					checksumFile = await outerZip.files[filename].async('blob');
				} else if (filename.endsWith('.zip')) {
					innerZipName = filename;
					innerZipFile = await outerZip.files[filename].async('blob');
				}
			}
			if (!checksumFile || !innerZipFile) {
				throw new Error('Invalid firmware package: Missing checksum file or inner ZIP file');
			}
			logMessage('Verifying package integrity...');
			const checksums = await readChecksumFile(checksumFile);
			if (!checksums.has(innerZipName)) {
				throw new Error(`Checksum not found for ${innerZipName}`);
			}
			const isValid = await verifyFile(innerZipFile, checksums.get(innerZipName) || '');
			if (!isValid) {
				throw new Error('Inner ZIP file checksum verification failed');
			}
			logMessage('Checksum verification successful');
			logMessage('Extracting inner ZIP file...');
			const innerZip = await new JSZip().loadAsync(innerZipFile);
			const websiteFiles = new Map<string, Blob>();
			let firmwareBinary: Blob | null = null;
			for (const [path, entry] of Object.entries(innerZip.files)) {
				const zipEntry = entry as JSZipObject;
				if (zipEntry.dir) continue;
				if (path.startsWith('website/')) {
					const relativePath = path.replace('website/', '');
					if (relativePath) {
						websiteFiles.set(relativePath, await zipEntry.async('blob'));
					}
				} else if (path.endsWith('.bin')) {
					firmwareBinary = await zipEntry.async('blob');
				}
			}
			if (websiteFiles.size === 0 || !firmwareBinary) {
				throw new Error('Invalid firmware package: Missing website files or firmware binary');
			}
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
			totalFiles = websiteFiles.size + 1;
			uploadedFiles = 0;
			await uploadWebsiteFiles(websiteFiles);
			await signalWebsiteUpdateComplete();
			await uploadFirmwareBinary(firmwareBinary);
			logMessage('Firmware package uploaded successfully. Device is updating...');
			alertMessage = 'Firmware package uploaded successfully. Device will reboot shortly.';
			alertType = 'success';
			logMessage('Waiting for device to reboot...');
			const rebootSuccess = await rebootDevice();
			if (rebootSuccess) {
				const reconnected = await waitForConnection(15, 2000, (attempt, max) => {
					logMessage(`Reconnection attempt ${attempt}/${max}...`);
				});
				if (reconnected) {
					alertMessage = 'Firmware update completed successfully!';
					alertType = 'success';
					logMessage('Device reconnected successfully after firmware update.');
				} else {
					alertMessage =
						'Failed to reconnect after firmware update. The device may still be updating. Please refresh the page in a few minutes.';
					alertType = 'danger';
					logMessage('Failed to reconnect after maximum attempts.');
				}
			} else {
				alertMessage = 'Device reboot failed. Please try again.';
				alertType = 'danger';
				logMessage('Device reboot failed.');
			}
		} catch (err: any) {
			logMessage(`Error: ${err.message}`);
			alertMessage = err.message;
			alertType = 'danger';
		}
	}

	function logMessage(message: string) {
		const timestamp = new Date().toLocaleTimeString();
		otaLog += `${timestamp}: ${message}\n`;
		const logElement = document.getElementById('ota-log');
		if (logElement) {
			const nearBottom =
				logElement.scrollTop + logElement.clientHeight >= logElement.scrollHeight - 10;
			if (nearBottom) {
				logElement.scrollTop = logElement.scrollHeight;
			}
		}
	}

	function clearOtaLog() {
		otaLog = '';
	}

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

	function formatFileSize(bytes: number): string {
		if (bytes < 1024) return `${bytes} bytes`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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
					disabled={isUploading || $connectionStatus !== 'connected'}
				/>
				<div id="firmwareFileHelp" class="form-text">Select a CT-PX2E firmware .zip package</div>
			</div>

			<div class="d-grid gap-2">
				<button
					type="submit"
					class="btn btn-primary"
					disabled={$connectionStatus !== 'connected' ||
						isUploading ||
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
					{:else}
						Start OTA Update
					{/if}
				</button>
			</div>
		</form>

		<!-- Alert section -->
		{#if alertMessage}
			<br />
			<Alert
				type={alertType}
				message={alertMessage}
				autoDismiss={true}
				dismissTimeout={3000}
				on:close={() => (alertMessage = null)}
			/>
		{/if}

		<!-- Progress bar (shown during upload) -->
		{#if isUploading}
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
