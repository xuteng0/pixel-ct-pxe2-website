import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),

	kit: {
		adapter: adapter({
			pages: 'build',
			assets: 'build',
			fallback: 'index.html',
			precompress: false,
			strict: true
		}),

		// This ensures all routes are prerendered as static HTML
		prerender: {
			entries: ['*'],
			crawl: true,
		},

		// Control asset paths for better ESP32 compatibility
		paths: {
			base: '',
			assets: ''
		},

		// Customize how assets are handled
		inlineStyleThreshold: 0, // Don't inline styles to keep files separate

		// Set router to use hash-based routing instead of disabling it
		router: {
			type: 'hash'
		}
	}
};

export default config;