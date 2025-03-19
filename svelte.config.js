import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	// Consult https://svelte.dev/docs/kit/integrations
	// for more information about preprocessors
	preprocess: vitePreprocess(),

	kit: {
		// adapter-static generates static HTML/JS/CSS files perfect for ESP32
		adapter: adapter({
			// Output to the 'build' directory
			pages: 'build',
			assets: 'build',
			// Use index.html as fallback for client-side routing
			fallback: 'index.html',
			// Disable precompression to make it easier to upload to ESP32
			precompress: false,
			// Make sure all files are properly generated
			strict: true
		}),
		
		// This ensures all routes are prerendered as static HTML
		prerender: {
			entries: ['*']
		}
	}
};

export default config;