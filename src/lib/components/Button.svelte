<!-- src/lib/components/Button.svelte -->
<script lang="ts">
    export let type: 'button' | 'submit' | 'reset' = 'button';
    export let variant: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark' | 'custom' = 'primary';
    export let size: 'sm' | 'md' | 'lg' = 'md';
    export let outline: boolean = false;
    export let block: boolean = false;
    export let disabled: boolean = false;
    export let loading: boolean = false;
    export let loadingText: string | null = null;
    export let icon: string | null = null;
    
    // Compute button classes
    $: variantClass = variant === 'custom' 
      ? (outline ? 'btn-outline-custom' : 'btn-custom') 
      : (outline ? `btn-outline-${variant}` : `btn-${variant}`);
    
    $: sizeClass = size === 'md' ? '' : `btn-${size}`;
    $: blockClass = block ? 'd-grid w-100' : '';
  </script>
  
  <button
    {type}
    class="btn {variantClass} {sizeClass} {blockClass} {$$restProps.class || ''}"
    disabled={disabled || loading}
    on:click
    on:mouseenter
    on:mouseleave
    {...$$restProps}
  >
    {#if loading}
      <span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
      {#if loadingText}
        {loadingText}
      {:else}
        <slot>Loading...</slot>
      {/if}
    {:else if icon}
      <i class="{icon} me-2"></i>
      <slot></slot>
    {:else}
      <slot></slot>
    {/if}
  </button>
  
  <style>
    /* Custom button classes */
    :global(.btn-custom) {
      background-color: #00BFB3;
      border-color: #00BFB3;
      color: white;
    }
    
    :global(.btn-custom:hover:not(:disabled)) {
      background-color: #00897B;
      border-color: #00897B;
      color: white;
    }
    
    :global(.btn-outline-custom) {
      background-color: transparent;
      border-color: #00BFB3;
      color: #00BFB3;
    }
    
    :global(.btn-outline-custom:hover:not(:disabled)) {
      background-color: #00BFB3;
      color: white;
    }
  </style>