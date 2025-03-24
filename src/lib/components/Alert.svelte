<!-- src/lib/components/Alert.svelte -->
<script lang="ts">
    import { createEventDispatcher, onMount } from 'svelte';
    
    export let type: 'success' | 'danger' | 'warning' | 'info' = 'info';
    export let message: string = '';
    export let dismissible: boolean = true;
    export let autoDismiss: boolean = false;
    export let dismissTimeout: number = 5000;
    
    const dispatch = createEventDispatcher();
    let visible = true;
    let timeoutId: number;
    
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
      dispatch('dismiss');
    }
  </script>
  
  {#if visible && message}
    <div 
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