import { initializeStockPalette } from './hooks/useStockPalette';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import DevToolsBlocker from './component/DevToolsBlocker.tsx';
import { Layout } from './component/Layout.tsx';
import { MaintenanceGate } from './component/MaintenanceGate.tsx';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from 'react-error-boundary';
import { RootFallback } from './component/RootFallback';
import { Toaster } from 'sonner';
import type { CSSProperties } from 'react';
import { setupApiClient } from './config/apiClient.config';

// HTTP on a LAN or Tailscale IP lacks randomUUID, used by trade drafts.
if (import.meta.env.DEV && typeof crypto.randomUUID !== 'function') {
	crypto.randomUUID = () => {
		const bytes = crypto.getRandomValues(new Uint8Array(16));
		bytes[6] = (bytes[6] & 0x0f) | 0x40;
		bytes[8] = (bytes[8] & 0x3f) | 0x80;
		const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join(
			'',
		);
		return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
	};
}

initializeStockPalette();
setupApiClient();

const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: 60 * 1000, // 1 minute
		},
	},
});

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<DevToolsBlocker>
			<QueryClientProvider client={queryClient}>
				{/*
				 * Sonner's own light/dark palette is skipped in favor of the app's
				 * existing --color-* custom properties (App.css) via sonner's
				 * documented CSS-variable theming hook - so a toast reads as "this
				 * app's modal" rather than "a toast library's default", and
				 * light/dark already resolves for free since those variables
				 * already flip on the .dark class Layout.tsx toggles. richColors
				 * was tried too and dropped: it replaces the whole toast background
				 * with sonner's own baked-in red/amber palette rather than
				 * respecting these overrides. error/warning below tint just the
				 * text instead, matching how the app already flags state elsewhere
				 * (text-red-500 for errors, text-amber-* for a warning callout) on
				 * the same neutral surface every other toast and modal already uses.
				 */}
				<Toaster
					position='bottom-right'
					style={
						{
							'--normal-bg': 'var(--color-modal-bg)',
							'--normal-text': 'var(--color-text)',
							'--normal-border': 'var(--color-border)',
						} as CSSProperties
					}
					toastOptions={{
						classNames: {
							toast: 'rounded-xl! border! font-sans!',
							title: 'text-sm!',
							description: 'text-neutral-600! dark:text-neutral-300!',
							error: 'text-red-500!',
							warning: 'text-amber-500!',
							actionButton:
								'rounded-xl! bg-button-focus-bg! text-text! hover:bg-button-hover-bg!',
							closeButton:
								'rounded-xl! bg-button-bg! text-text! border-border!',
						},
					}}
				/>
				<ErrorBoundary FallbackComponent={RootFallback}>
					<BrowserRouter>
						<MaintenanceGate>
							<Layout>
								<App></App>
							</Layout>
						</MaintenanceGate>
					</BrowserRouter>
				</ErrorBoundary>
			</QueryClientProvider>
		</DevToolsBlocker>
	</StrictMode>,
);
