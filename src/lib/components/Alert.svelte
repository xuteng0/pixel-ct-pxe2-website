<!-- src/lib/components/Alert.svelte -->
<script lang="ts">
	import { onMount } from 'svelte';

	let type: 'success' | 'danger' | 'warning' | 'info' = 'info';
	// message is now handled only via showMessage API
	export let dismissible: boolean = true;
	export let autoDismiss: boolean = true;
	export let dismissTimeout: number = 5000;

	let visible = true;
	let timeoutId: number;
	let alertElement: HTMLElement;
	let displayMessage: string = '';
	let showTimeoutId: number;

	// Public API method that other components can call
	export function showMessage(
		newMessage: string,
		newType: 'success' | 'danger' | 'warning' | 'info' = 'info'
	) {
		type = newType;
		handleNewMessage(newMessage);
	}

	function handleNewMessage(newMessage: string) {
		// Clear any existing show timeout
		if (showTimeoutId) {
			clearTimeout(showTimeoutId);
		}
		// Hide the alert first
		displayMessage = '';
		visible = false;
		// Show the new message after a brief delay for reactivity
		showTimeoutId = window.setTimeout(() => {
			displayMessage = newMessage;
			visible = true;
			// Clear any existing auto-dismiss timeout
			if (timeoutId) {
				clearTimeout(timeoutId);
				timeoutId = 0;
			}
			// Set new auto-dismiss timeout if enabled
			if (autoDismiss) {
				timeoutId = window.setTimeout(() => {
					dismiss();
				}, dismissTimeout);
			}
			// Focus the alert for accessibility
			alertElement?.focus();
		}, 10);
	}

	onMount(() => {
		return () => {
			if (timeoutId) clearTimeout(timeoutId);
			if (showTimeoutId) clearTimeout(showTimeoutId);
		};
	});

	function dismiss() {
		visible = false;
		displayMessage = '';
		alertElement?.dispatchEvent(new CustomEvent('dismiss'));
	}
</script>

{#if visible && displayMessage}
	<div
		bind:this={alertElement}
		class="alert alert-{type} {dismissible ? 'alert-dismissible' : ''} fade show mt-2 mb-0"
		role="alert"
		aria-live="assertive"
		aria-atomic="true"
		{...dismissible ? { tabindex: 0 } : {}}
	>
		<span>{displayMessage}</span>
		{#if dismissible}
			<button type="button" class="btn-close" aria-label="Close" on:click={dismiss}></button>
		{/if}
	</div>
{/if}
