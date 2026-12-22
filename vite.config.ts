import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import svgr from 'vite-plugin-svgr';

// https://vite.dev/config/
export default defineConfig({
	plugins: [
		react(),
		tailwindcss(),
		babel({ presets: [reactCompilerPreset()] }),
		svgr(),
	],

	server: {
		// Keep browser requests on the Vite origin, including LAN and Tailscale.
		proxy: {
			'/__dev-api/': {
				target: 'http://127.0.0.1:3001',
				rewrite: (path) => path.slice('/__dev-api'.length),
			},
		},
		// Detect Windows-side file edits when Vite runs in WSL.
		watch: { usePolling: true },
	},
	assetsInclude: ['**/*.xlsx'],
});
