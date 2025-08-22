<script lang="ts">
import { onMount } from 'svelte';
import { appSettings, connectionStatus, isUpdating, postAppSettings } from '$lib/api/rest_store';
import type { AppSettings } from '$lib/api/rest_types';
import Alert from '$lib/components/Alert.svelte';

let ioFuncValues: string[] = [];
let alertMessage: string | null = null;
let alertType: 'success' | 'danger' | 'warning' | 'info' | undefined = undefined;
let showIOSettings: boolean = false;

onMount(async () => {
    while (!$appSettings) {
        // wait for appSettings to be available
        console.warn(`IOSettings: Waiting for appSettings to be available...`);
        await new Promise((resolve) => setTimeout(resolve, 500));
    }

    if (
        $appSettings.ptc_sel?.io_func &&
        Array.isArray($appSettings.ptc_sel.io_func) &&
        $appSettings.ptc_sel.io_func.some((v) => v && v.trim() !== '')
    ) {
        showIOSettings = true;
        ioFuncValues = [...$appSettings.ptc_sel.io_func];
        console.info('IO function values:', ioFuncValues);
    } else {
        showIOSettings = false;
        console.info('IO function info not available, hiding component');
    }
});

function handleInputChange(event: Event, index: number) {
    const target = event.target as HTMLInputElement;
    ioFuncValues[index] = target.value;
}

function handleUpdate(): void {
    console.log('Updating io_func to:', ioFuncValues);
    const currentSettings = $appSettings;
    if (!currentSettings) return;

    const updatedFields: Partial<AppSettings> = {
        ptc_sel: {
            ...currentSettings.ptc_sel,
            io_func: [...ioFuncValues]
        }
    };

    postAppSettings(updatedFields)
        .then((success) => {
            if (success) {
                alertMessage = 'IO Settings updated successfully';
                alertType = 'success';
            } else {
                alertMessage = 'Failed to update IO Settings';
                alertType = 'danger';
            }
        })
        .catch((error) => {
            alertMessage = error.message || 'Failed to update IO Settings';
            alertType = 'danger';
        });
}
</script>

{#if showIOSettings}
<section class="card shadow-sm p-3 mb-4 bg-body rounded">
    <div class="card-body">
        <h2 class="card-title">IO Settings</h2>
        <form>
            <div class="mb-4">
                {#each ioFuncValues as value, idx}
                    <div class="mb-3">
                        <label class="form-label" for={`io-func-input-${idx}`}>IO Function {idx + 1}</label>
                        <input
                            id={`io-func-input-${idx}`}
                            type="text"
                            class="form-control"
                            value={ioFuncValues[idx]}
                            readonly
                            aria-label={`IO Function ${idx + 1}`}
                        />
                    </div>
                {/each}
            </div>
        </form>
        {#if alertMessage}
            <Alert
                type={alertType}
                message={alertMessage}
                dismissible={true}
                autoDismiss={true}
                dismissTimeout={5000}
                on:dismiss={() => (alertMessage = null)}
            />
        {/if}
    </div>
</section>
{/if}

<style>
h2 {
    color: #00bfb3;
}
.button-effect {
    transition: all 0.3s ease;
}
.button-effect:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(0, 191, 179, 0.3);
}
</style>
