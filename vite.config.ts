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
		// Set assets directory
		assetsDir: 'assets',

		// Optimize for ESP32 deployment
		minify: true,

		// Don't output source maps to reduce build size
		sourcemap: false,

		// Target compatible JavaScript version
		target: 'es2015',

		rollupOptions: {
			output: {
				// Use manualChunks instead of trying to control filenames directly
				manualChunks: undefined,
			}
		}
	},
});