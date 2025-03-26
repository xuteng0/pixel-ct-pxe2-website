import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	
	// Enable better error reporting
	logLevel: 'info',
	
	// Allow debugging
	server: {
		hmr: {
			protocol: 'ws'
		}
	},
	
	// Add build options directly in vite config
	build: {
		assetsDir: 'assets',
		rollupOptions: {
			output: {
				// Use manualChunks instead of trying to control filenames directly
				manualChunks: undefined
				// Removed assetFileNames as it is overridden by SvelteKit
			}
		}
	}
});