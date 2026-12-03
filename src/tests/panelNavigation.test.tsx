import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScheduleAnalysisLink } from '../app/component/admin/ScheduleAnalysisLink';
import { ReportSchedulesSection } from '../app/component/admin/ReportSchedulesSection';
import { StockConversionPanel } from '../app/component/admin/StockConversionPanel';
import { StockConversionLink } from '../app/component/admin/StockConversionLink';
import { PAGE_PATHS } from '../app/constants/pagePaths.constant';

const mocks = vi.hoisted(() => ({ api: vi.fn(), scroll: vi.fn() }));
vi.mock('../app/hooks/api/core/api-client', () => ({ apiFetch: mocks.api }));
vi.mock('../app/hooks/api/endpoints/useStockConversions', () => ({
	useStockConversions: () => ({
		data: { sources: [], conversions: [] },
		isPending: false,
		isError: false,
	}),
	useConvertStock: () => ({ isPending: false, reset: vi.fn() }),
}));
vi.mock('../app/component/admin/BayiPicker', () => ({
	BayiPicker: () => null,
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root, container: HTMLDivElement, client: QueryClient;
beforeEach(() => {
	mocks.api.mockResolvedValue({ schedules: [] });
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) =>
		window.setTimeout(() => callback(0), 0),
	);
	vi.stubGlobal('cancelAnimationFrame', (id: number) =>
		window.clearTimeout(id),
	);
	Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
		configurable: true,
		value: mocks.scroll,
	});
	client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
	container = document.createElement('div');
	document.body.append(container);
	root = createRoot(container);
});
afterEach(() => {
	act(() => root.unmount());
	container.remove();
	client.clear();
	vi.clearAllMocks();
	vi.unstubAllGlobals();
});
async function settle() {
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 20));
	});
}
describe('admin panel navigation', () => {
	it('opens and fills scheduled reports from the analysis link while preserving filters', async () => {
		const reportUrl = `${window.location.origin}${PAGE_PATHS.ANALYSIS}?preset=stock&period=lastWeek&field1=quantityPiece&min1=2&type1=EMMC`;
		await act(async () =>
			root.render(
				<QueryClientProvider client={client}>
					<MemoryRouter initialEntries={[PAGE_PATHS.ANALYSIS]}>
						<Routes>
							<Route
								path={PAGE_PATHS.ANALYSIS}
								element={<ScheduleAnalysisLink analysisUrl={reportUrl} />}
							/>
							<Route
								path={PAGE_PATHS.ADMIN}
								element={<ReportSchedulesSection />}
							/>
						</Routes>
					</MemoryRouter>
				</QueryClientProvider>,
			),
		);
		expect(container.textContent).toContain(
			'Seçilen filtrelere göre düzenli rapor almak için',
		);
		const link = container.querySelector<HTMLAnchorElement>('a')!;
		expect(link.textContent).toBe('buraya tıklayın');
		expect(new URL(link.href).searchParams.get('scheduleAnalysisUrl')).toBe(
			reportUrl,
		);
		await act(async () => link.click());
		await settle();
		const panel =
			container.querySelector<HTMLDetailsElement>('#report-schedules')!;
		expect(panel.open).toBe(true);
		expect(
			container.querySelector<HTMLTextAreaElement>('#scheduled-analysis-url')!
				.value,
		).toBe(reportUrl);
		expect(
			[...container.querySelectorAll('select')].some(
				(select) => select.value === 'lastWeek',
			),
		).toBe(true);
		expect(document.activeElement).toBe(panel);
		expect(mocks.scroll).toHaveBeenCalledWith({
			behavior: 'smooth',
			block: 'start',
		});
		expect(
			mocks.api.mock.calls.every(([, options]) => options?.method !== 'POST'),
		).toBe(true);
		expect(
			container.querySelector<HTMLTextAreaElement>('textarea')!.className,
		).toContain('bg-button-focus-bg');
	});
	it('opens, scrolls to and focuses conversion when its hash is visited on the stock page', async () => {
		await act(async () =>
			root.render(
				<QueryClientProvider client={client}>
					<MemoryRouter initialEntries={[PAGE_PATHS.STOCK]}>
						<StockConversionLink />
						<StockConversionPanel />
					</MemoryRouter>
				</QueryClientProvider>,
			),
		);
		const panel = container.querySelector<HTMLDetailsElement>(
			'#stock-unit-conversion',
		)!;
		expect(panel.open).toBe(false);
		await act(async () =>
			container.querySelector<HTMLAnchorElement>('a')!.click(),
		);
		await settle();
		expect(panel.open).toBe(true);
		expect(document.activeElement).toBe(panel);
		expect(mocks.scroll).toHaveBeenCalledWith({
			behavior: 'smooth',
			block: 'start',
		});
	});
});
