<!-- src/routes/+layout.svelte -->
<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { connectionStatus, startConnectionMonitoring } from '$lib/api/connection';
	import { fetchAllSettings } from '$lib/api/rest_store';

	// Import Bootstrap CSS and icons
	import 'bootstrap/dist/css/bootstrap.min.css';
	import 'bootstrap-icons/font/bootstrap-icons.css';

	// Connection monitoring handler
	let stopConnectionMonitoring: (() => void) | null = null;
	let currentPath: string = '';
	$: pageTitle = getPageTitle(currentPath);

	// Initialize Bootstrap JS and connection monitoring
	onMount(() => {
		import('bootstrap/dist/js/bootstrap.bundle.min.js');

		stopConnectionMonitoring = startConnectionMonitoring(10000);

		fetchAllSettings(); // Fetch settings on mount

		

		// Handle direct access to routes other than home
		if (!window.location.hash) {
			console.log('No hash found, redirecting to home');
			window.location.hash = '/';
		}

		// Handle initial hash route
		updateCurrentHash(window.location.hash);
	});

	// Clean up on destroy
	onDestroy(() => {
		if (stopConnectionMonitoring) {
			stopConnectionMonitoring();
		}
	});

	// Handle hash changes
	function updateCurrentHash(href?: string) {
		currentPath = href ? href.replace('#', '') : '/';
		console.log('Hash changed to:', currentPath);
	}

	// Compute connection display properties
	// $: {
	// 	console.log('currentPath changed:', currentPath);
	// 	console.log('Page title:', pageTitle);
	// }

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

	// Get page title based on path

	function getPageTitle(path: string): string {
		switch (path) {
			case '/':
				return 'Home';
			case '/config':
				return 'Configuration';
			case '/monitor':
				return 'Monitor';
			case '/production':
				return 'Production';
			default:
				return 'CT-PX2E Encoder';
		}
	}
</script>

<svelte:head>
	<title>Svelte-App</title>
</svelte:head>

<!-- Header Section -->
<header>
	<nav class="navbar navbar-expand-lg fixed-top navbar-dark bg-dark">
		<div class="container-fluid">
			<a class="navbar-brand" href="/#/">
				<img src="/favicon.ico" alt="logo" class="me-2 ms-3" height="32" />
				<span>CT-PX2E Encoder</span>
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
							class="nav-link {currentPath === '/' ? 'active' : ''}"
							href="/#/"
							aria-current={currentPath === '/' ? 'page' : undefined}
							on:click={() => {
								updateCurrentHash('/');
							}}
						>
							Home
						</a>
					</li>
					<li class="nav-item">
						<a
							class="nav-link {currentPath === '/config' ? 'active' : ''}"
							href="/#/config"
							aria-current={currentPath === '/config' ? 'page' : undefined}
							on:click={() => {
								updateCurrentHash('/config');
							}}
						>
							Configuration
						</a>
					</li>
					<li class="nav-item">
						<a
							class="nav-link {currentPath === '/monitor' ? 'active' : ''}"
							href="/#/monitor"
							aria-current={currentPath === '/monitor' ? 'page' : undefined}
							on:click={() => {
								updateCurrentHash('/monitor');
							}}
						>
							Monitor
						</a>
					</li>
					<!-- <li class="nav-item">
						<a
							class="nav-link {currentPath === '/production' ? 'active' : ''}"
							href="/#/production"
							aria-current={currentPath === '/production' ? 'page' : undefined}
							on:click={() => {
								updateCurrentHash('/production');
							}}
						>
							Production
						</a>
					</li> -->
				</ul>
			</div>
		</div>
	</nav>
</header>

<!-- Main Section -->
<main class="container flex-grow-1 my-4" style="padding-top: 70px; min-height: 100vh;">
	<!-- Common page header with title and connection status -->
	<header id="header" class="text-center mb-4">
		<h1>{pageTitle}</h1>
		<div class="text-muted connection-status">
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

<!-- Footer Section -->
<footer>
	&copy; {new Date().getFullYear()}
	<a href="http://www.pixeltechnologies.com.au" target="_blank"> Pixel Technologies </a>
</footer>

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

	/* Connection status transition */
	.connection-status {
		transition: opacity 0.3s ease;
	}

	/* Active nav link styling */
	:global(.navbar-nav .nav-link.active) {
		color: #00bfb3 !important;
		font-weight: bold;
	}
</style>
