<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/stores';
	import { connectionStatus, checkConnection } from '$lib/api/connection';

	// Import Bootstrap CSS and icons
	import 'bootstrap/dist/css/bootstrap.min.css';
	import 'bootstrap-icons/font/bootstrap-icons.css';

	// Initialize Bootstrap JS
	onMount(() => {
		import('bootstrap/dist/js/bootstrap.bundle.min.js');

		// Initial connection check
		checkConnection();

		// Start periodic connection monitoring
		stopConnectionMonitoring = startConnectionMonitoring();
	});

	// Clean up on destroy
	onDestroy(() => {
		if (stopConnectionMonitoring) {
			stopConnectionMonitoring();
		}
	});

	// Function to start connection monitoring
	function startConnectionMonitoring() {
		// Check connection every 10 seconds
		const intervalId = setInterval(async () => {
			await checkConnection();
		}, 10000);

		return () => clearInterval(intervalId);
	}

	// Stop connection monitoring when component is destroyed
	let stopConnectionMonitoring: (() => void) | null = null;

	// Display connection status
	$: connectionStatusClass =
		$connectionStatus === 'connected'
			? 'text-success'
			: $connectionStatus === 'connecting'
				? 'text-warning'
				: 'text-danger';

	$: connectionStatusText =
		$connectionStatus === 'connected'
			? 'Connected'
			: $connectionStatus === 'connecting'
				? 'Connecting...'
				: 'Disconnected';

	// Get current path for active link styling
	$: path = $page.url.pathname;

	// Get page title based on path
	$: pageTitle = getPageTitle(path);

	function getPageTitle(path: string): string {
		switch (path) {
			case '/':
				return 'CT-PX2-E Encoder';
			case '/config':
				return 'CT-PX2-E Configuration';
			case '/monitor':
				return 'CT-PX2-E Monitor';
			case '/production':
				return 'CT-PX2-E Production';
			default:
				return 'CT-PX2-E Encoder';
		}
	}
</script>

<div class="d-flex flex-column min-vh-100">
	<nav class="navbar navbar-expand-lg sticky-top navbar-dark bg-dark">
		<div class="container-fluid">
			<a class="navbar-brand" href="/">
				<img src="/favicon.ico" alt="logo" class="me-2 ms-3" height="32" />
				<span>CT-PX2-E Encoder</span>
			</a>

			<button
				class="navbar-toggler"
				type="button"
				data-bs-toggle="collapse"
				data-bs-target="#navbarNav"
				aria-controls="navbarNav"
				aria-expanded="false"
				aria-label="Toggle navigation"
			>
				<span class="navbar-toggler-icon"></span>
			</button>

			<div class="collapse navbar-collapse" id="navbarNav">
				<ul class="navbar-nav ms-auto">
					<li class="nav-item">
						<a
							class="nav-link {path === '/' ? 'active' : ''}"
							href="/"
							aria-current={path === '/' ? 'page' : undefined}
						>
							Home
						</a>
					</li>
					<li class="nav-item">
						<a
							class="nav-link {path === '/config' ? 'active' : ''}"
							href="/config"
							aria-current={path === '/config' ? 'page' : undefined}
						>
							Configuration
						</a>
					</li>
					<li class="nav-item">
						<a
							class="nav-link {path === '/monitor' ? 'active' : ''}"
							href="/monitor"
							aria-current={path === '/monitor' ? 'page' : undefined}
						>
							Monitor
						</a>
					</li>
					<li class="nav-item">
						<a
							class="nav-link {path === '/production' ? 'active' : ''}"
							href="/production"
							aria-current={path === '/production' ? 'page' : undefined}
						>
							Production
						</a>
					</li>
				</ul>
			</div>
		</div>
	</nav>

	<main class="container flex-grow-1 my-4">
		<!-- Common page header with title and connection status -->
		<header id="header" class="text-center mb-4">
			<h1>{pageTitle}</h1>
			<div class="text-muted">
				<small>
					Network Status:
					<span class={connectionStatusClass}>
						<!-- Use emoji instead of icons -->
						{#if $connectionStatus === 'connected'}
							🟢
						{:else if $connectionStatus === 'connecting'}
							🟠
						{:else}
							🔴
						{/if}
						{connectionStatusText}
					</span>
				</small>
			</div>
			<hr />
		</header>

		<slot />
	</main>

	<footer>
		&copy; {new Date().getFullYear()}
		<a href="http://www.pixeltechnologies.com.au" target="_blank"> Pixel Technologies </a>
	</footer>
</div>

<style>
	/* Component-specific styles for footer */
	footer {
		background-color: #4d4d4d;
		color: white;
		padding: 15px 0;
		text-align: center;
		width: 100%;
	}

	footer a {
		color: inherit;
		text-decoration: none;
	}

	footer a:hover {
		text-decoration: underline;
	}

	/* Header styles */
	h1 {
		color: #00bfb3;
	}

	/* Active nav link styling */
	:global(.navbar-nav .nav-link.active) {
		color: #00bfb3 !important;
		font-weight: bold;
	}
</style>
