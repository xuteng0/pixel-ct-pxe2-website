<!-- src/lib/components/LoadingSpinner.svelte -->
<script lang="ts">
    export let size: 'sm' | 'md' | 'lg' = 'md';
    export let color: 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'light' | 'dark' | 'custom' = 'primary';
    export let text: string | null = null;
    export let inline: boolean = false;
    
    // Map size to Bootstrap spinner sizes
    const sizeClasses = {
      sm: 'spinner-border-sm',
      md: '',
      lg: 'spinner-border-lg'
    };
    
    // Custom color is the app's teal color
    const colorClass = color === 'custom' ? 'text-custom' : `text-${color}`;
  </script>
  
  {#if inline}
    <span class="spinner-border {sizeClasses[size]}" role="status" aria-hidden="true"></span>
    {#if text}
      <span class="ms-2">{text}</span>
    {/if}
  {:else}
    <div class="d-flex justify-content-center align-items-center my-3">
      <div class="text-center">
        <div class="spinner-border {colorClass} {sizeClasses[size]}" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        {#if text}
          <div class="mt-2">{text}</div>
        {/if}
      </div>
    </div>
  {/if}
  
  <style>
    :global(.text-custom) {
      color: #00BFB3 !important;
    }
    
    :global(.spinner-border-lg) {
      width: 3rem;
      height: 3rem;
    }
  </style>