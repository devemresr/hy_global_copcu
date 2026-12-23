import { expect, it, vi } from 'vitest';
import { toast } from 'sonner';
vi.mock('sonner', () => ({ toast: { success: vi.fn() } }));
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotherboardsPage, motherboardWhatsApp } from '../app/Motherboards';
vi.mock('../app/assets/icons/icons8-whatsapp.svg?react', () => ({
	default: () => null,
}));
it('prepares a Turkish WhatsApp draft for the exact brand, model and condition', () => {
	const board = {
		_id: '1',
		brand: 'Samsung',
		model: 'A-12',
		condition: 'working' as const,
	};
	const phone = '0532 123 45 67';
	const draft = new URL(
		motherboardWhatsApp(board, phone, [
			{ ...board, brand: 'SAMSUNG', model: 'A12' },
		])!,
	);
	expect(draft.origin + draft.pathname).toBe('https://wa.me/905321234567');
	expect(draft.searchParams.get('text')).toContain('Samsung A-12');
	expect(draft.searchParams.get('text')).toContain(
		'sağlam anakart şu anda stoklarımızda mevcut',
	);
	const missing = new URL(
		motherboardWhatsApp(board, phone, [
			{ ...board, condition: 'scrap' },
			{ ...board, brand: 'Other' },
			{ ...board, model: 'A13' },
		])!,
	);
	expect(missing.searchParams.get('text')).toContain(
		'stok listemizde görünmüyor',
	);
	expect(motherboardWhatsApp(board, 'invalid', [])).toBeUndefined();
});
import { apiFetch } from '../app/hooks/api/core/api-client';
vi.mock('../app/hooks/api/core/api-client', () => ({ apiFetch: vi.fn() }));
vi.mock('../app/component/InventoryDataGrid', () => ({
	InventoryDataGrid: ({ rowData }: { rowData: unknown[] }) => (
		<output>{JSON.stringify(rowData)}</output>
	),
}));
it('combines brand and model search and accepts a free-text request without a match', async () => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	const client = new QueryClient();
	const data = {
		boards: [
			{ brand: 'Apple', model: 'iPhone 12', condition: 'working' },
			{ brand: 'Samsung', model: 'A12', condition: 'scrap' },
		],
	};
	client.setQueryData(['/motherboards'], data);
	const key = 'a'.repeat(64);
	const recovery = 'b'.repeat(64);
	localStorage.removeItem('hy.board.history');
	localStorage.removeItem('hy.board.recovery');
	vi.mocked(apiFetch).mockImplementation(async (url) =>
		url.endsWith('/mine')
			? {
					requests: [
						{
							...data.boards[0],
							_id: '1',
							createdAt: new Date().toISOString(),
						},
					],
				}
			: url.endsWith('/recover')
				? { recovery }
				: url.endsWith('/requests')
					? { historyKey: key }
					: data,
	);
	const el = document.createElement('div');
	document.body.append(el);
	const root = createRoot(el);
	try {
		await act(async () =>
			root.render(
				<QueryClientProvider client={client}>
					<MemoryRouter>
						<MotherboardsPage />
					</MemoryRouter>
				</QueryClientProvider>,
			),
		);
		const search = el.querySelector<HTMLInputElement>('input[type=search]')!;
		expect(el.querySelector('select')).toBeNull();
		expect(el.querySelector('summary')?.textContent).toContain('Taleplerim');
		expect(
			el.querySelector('[aria-label="Talep geçmişi hakkında bilgi"]'),
		).not.toBeNull();
		expect(el.textContent).not.toContain('Tarayıcı verilerini temizlemek');
		const brand = [...el.querySelectorAll('label')].find((l) =>
			l.textContent?.includes('Apple'),
		)!;
		act(() => brand.querySelector('input')!.click());
		expect(el.querySelector('output')?.textContent).toContain('A12');
		expect(el.querySelector('output')?.textContent).not.toContain('iPhone');
		act(() => {
			Object.getOwnPropertyDescriptor(
				HTMLInputElement.prototype,
				'value',
			)!.set!.call(search, 'Z10');
			search.dispatchEvent(new Event('input', { bubbles: true }));
		});
		expect(el.querySelector('output')).toBeNull();
		const input = { brand: 'Custom', model: 'Z10', phone: '0532 123 45 67' };
		for (const [name, value] of Object.entries(input))
			el.querySelector<HTMLInputElement>('[name=' + name + ']')!.value = value;
		act(() => el.querySelector<HTMLInputElement>('[value=scrap]')!.click());
		const phone = el.querySelector<HTMLInputElement>('[name=phone]')!;
		phone.value = '+442079460018';
		await act(async () => el.querySelector('form')!.requestSubmit());
		expect(phone.validity.customError).toBe(true);
		phone.value = input.phone;
		phone.dispatchEvent(new Event('input', { bubbles: true }));
		await act(async () => el.querySelector('form')!.requestSubmit());
		expect(apiFetch).toHaveBeenCalledWith('/motherboards/requests', {
			method: 'POST',
			body: { ...input, condition: 'scrap', historyKey: undefined },
		});
		expect(toast.success).toHaveBeenCalledWith(
			expect.stringContaining('Talebiniz alındı'),
		);
		expect(localStorage.getItem('hy.board.history')).toBe(key);
		const restore = el.querySelector<HTMLInputElement>('#history-phone')!;
		restore.value = input.phone;
		await act(async () => restore.form!.requestSubmit());
		expect(localStorage.getItem('hy.board.recovery')).toBe(recovery);
		expect(apiFetch).toHaveBeenCalledWith('/motherboards/requests/mine', {
			method: 'POST',
			body: { historyKey: key, recovery },
		});
	} finally {
		localStorage.removeItem('hy.board.history');
		localStorage.removeItem('hy.board.recovery');
		act(() => root.unmount());
		client.clear();
		el.remove();
	}
});
