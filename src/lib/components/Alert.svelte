<!-- src/lib/components/Alert.svelte -->
<script lang="ts">
    import { onMount } from 'svelte';
    
    export let type: 'success' | 'danger' | 'warning' | 'info' = 'info';
    export let message: string = '';
    export let dismissible: boolean = true;
    export let autoDismiss: boolean = false;
    export let dismissTimeout: number = 5000;
    
    let visible = true;
    let timeoutId: number;
    let alertElement: HTMLElement;

    onMount(() => {
      if (autoDismiss && message) {
        timeoutId = window.setTimeout(() => {
          dismiss();
        }, dismissTimeout);
      }
      
      return () => {
        if (timeoutId) clearTimeout(timeoutId);
      };
    });
    
    function dismiss() {
      visible = false;
      alertElement?.dispatchEvent(new CustomEvent('dismiss'));
    }
</script>

{#if visible && message}
  <div 
    bind:this={alertElement}
    class="alert alert-{type} {dismissible ? 'alert-dismissible' : ''} fade show" 
    role="alert"
  >
    {message}
    
    {#if dismissible}
      <button 
        type="button" 
        class="btn-close" 
        aria-label="Close" 
        on:click={dismiss}
      ></button>
    {/if}
  </div>
{/if}