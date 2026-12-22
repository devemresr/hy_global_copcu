import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createPdfFile } from '../app/helpers/pdf.helper';
vi.mock('../app/helpers/pdf.helper', () => ({ createPdfFile: vi.fn() }));
import { CustomerQuoteCard } from '../app/component/CustomerQuoteCard';
import {
	customerQuote,
	quoteCatalog,
	memoryQuotes,
	quotePdf,
} from '../app/helpers/customerQuote';
import type { InventoryItemRecord } from '../app/types';

const item: InventoryItemRecord = {
	model: 'Sample',
	bellekTipi: 'EMCP',
	depolama: 128,
	depolamaBirimi: 'GB',
	fiyat: 55,
	paraBirimi: 'TRY',
};
it('keeps currency totals separate, handles grams and excludes unavailable items', () => {
	const catalog = quoteCatalog([
		item,
		{ ...item, model: 'Weight', fiyatBirimi: 'g', paraBirimi: 'USD', fiyat: 2 },
		{ ...item, hiddenFromCustomers: true },
		{ ...item, fiyat: null },
		{ ...item, bellekTipi: 'NAND' },
	]);
	expect(catalog).toHaveLength(2);
	const draft = { [catalog[0].key]: '3', [catalog[1].key]: '1,25' };
	const quote = customerQuote(catalog, draft);
	expect(quote.total).toContain('165,00');
	expect(quote.total).toContain('2,50');
	expect(JSON.stringify(quotePdf(quote))).toContain('1,25 g');
	expect(customerQuote(catalog.slice(0, 1), draft).ready).toBe(false);
	expect(customerQuote(catalog, { [catalog[0].key]: '1.2' }).ready).toBe(false);
	const many = quoteCatalog(
		Array.from({ length: 40 }, (_, i) => ({ ...item, model: 'Product ' + i })),
	);
	const long = customerQuote(
		many,
		Object.fromEntries(many.map((p) => [p.key, '3'])),
	);
	expect(long.attach).toBe(true);
	expect(JSON.stringify(quotePdf(long))).toContain('Product 39');
});
it('adds items by capacity and updates a WhatsApp draft without sending it', () => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	sessionStorage.clear();
	const el = document.createElement('div');
	document.body.append(el);
	const root = createRoot(el);
	try {
		act(() => root.render(<CustomerQuoteCard items={[item]} />));
		act(() => el.querySelector('button')!.click());
		function enter(selector: string, value: string) {
			const input = el.querySelector<HTMLInputElement>(selector)!;
			act(() => {
				Object.getOwnPropertyDescriptor(
					HTMLInputElement.prototype,
					'value',
				)!.set!.call(input, value);
				input.dispatchEvent(new Event('input', { bubbles: true }));
			});
		}
		expect(el.querySelector('input[type=search]')).toBeNull();
		act(() =>
			[...el.querySelectorAll('button')]
				.find((b) => b.textContent?.includes('128 GB'))!
				.click(),
		);
		enter('#quote-quantity-0', '2');
		const link = new URL(el.querySelector('a')!.href);
		expect(link.hostname).toBe('wa.me');
		expect(link.searchParams.get('text')).toContain('2 adet');
		expect(link.searchParams.get('text')).toContain('110,00');
		enter('#quote-quantity-0', '0');
		expect(el.querySelector('a')!.hasAttribute('href')).toBe(false);
		act(() =>
			el
				.querySelector<HTMLButtonElement>(
					'button[aria-label$="listeden çıkar"]',
				)!
				.click(),
		);
		expect(el.querySelector('a')).toBeNull();
	} finally {
		act(() => root.unmount());
		el.remove();
		sessionStorage.clear();
	}
});

it('shares the current PDF, handles cancellation and keeps download available without file sharing', async () => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	sessionStorage.clear();
	const el = document.createElement('div');
	document.body.append(el);
	const root = createRoot(el);
	const pdf = new File(['pdf'], 'HY-Global-satis-listem.pdf', {
		type: 'application/pdf',
	});
	const share = vi
		.fn()
		.mockResolvedValueOnce(undefined)
		.mockRejectedValueOnce(new DOMException('Cancelled', 'AbortError'))
		.mockRejectedValueOnce(new Error('Failed'));
	const canShare = vi.fn().mockReturnValue(true);
	const button = (text: string) =>
		[...el.querySelectorAll('button')].find((b) =>
			b.textContent?.includes(text),
		);
	vi.useFakeTimers();
	try {
		vi.stubGlobal(
			'navigator',
			Object.assign(Object.create(navigator), { share, canShare }),
		);
		vi.mocked(createPdfFile).mockResolvedValue(pdf);
		act(() => root.render(<CustomerQuoteCard items={[item]} />));
		act(() => el.querySelector('button')!.click());
		act(() => button('128 GB')!.click());
		await act(async () => {
			await vi.advanceTimersByTimeAsync(400);
		});
		expect(share).not.toHaveBeenCalled();
		const clickShare = () =>
			act(async () => {
				button('PDF paylaş')!.click();
			});
		await clickShare();
		expect(share).toHaveBeenCalledWith(
			expect.objectContaining({ files: [pdf] }),
		);
		await clickShare();
		expect(el.querySelector('[role=alert]')).toBeNull();
		await clickShare();
		expect(el.textContent).toContain('PDF paylaşılamadı');
		canShare.mockReturnValue(false);
		const input = el.querySelector<HTMLInputElement>('#quote-quantity-0')!;
		act(() => {
			Object.getOwnPropertyDescriptor(
				HTMLInputElement.prototype,
				'value',
			)!.set!.call(input, '3');
			input.dispatchEvent(new Event('input', { bubbles: true }));
		});
		expect(button('PDF paylaş')).toBeUndefined();
		await act(async () => {
			await vi.advanceTimersByTimeAsync(400);
		});
		expect(button('PDF paylaş')).toBeUndefined();
		expect(button('PDF indir')?.disabled).toBe(false);
	} finally {
		act(() => root.unmount());
		el.remove();
		sessionStorage.clear();
		vi.unstubAllGlobals();
		vi.useRealTimers();
	}
});
it('uses the most common public price for a capacity and keeps units separate', () => {
	const rows = quoteCatalog([
		item,
		{ ...item, model: 'B', fiyat: 45 },
		{ ...item, model: 'C', fiyat: 45 },
		{ ...item, model: 'Hidden', fiyat: 55, hiddenFromCustomers: true },
		{ ...item, model: 'D', fiyatBirimi: 'kg' },
		{ ...item, model: 'E', depolama: 1, depolamaBirimi: 'TB' },
	]);
	const memory = memoryQuotes(rows);
	expect(memory).toHaveLength(3);
	expect(memory[0]).toMatchObject({
		price: 45,
		hasExceptions: true,
		label: 'eMCP 128 GB',
	});
	expect(memory[2].memoryGb).toBe(1024);
});
it('combines a capacity-only selection with a catalog-defined non-memory product', () => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	sessionStorage.clear();
	const el = document.createElement('div');
	document.body.append(el);
	const root = createRoot(el);
	const types = {
		EMCP: { label: 'eMCP', requiresMemorySize: true },
		LENS: { label: 'Kamera', requiresMemorySize: false },
		HIDDEN: { label: 'Inactive', active: false, requiresMemorySize: false },
	};
	const camera = {
		...item,
		model: 'Arka kamera',
		depolama: null,
		bellekTipi: 'LENS',
	};
	const click = (name: string) =>
		act(() =>
			[...el.querySelectorAll('button')]
				.find((b) => b.textContent?.includes(name))!
				.click(),
		);
	try {
		act(() =>
			root.render(
				<CustomerQuoteCard
					items={[
						item,
						camera,
						{ ...camera, bellekTipi: 'HIDDEN', model: 'Inactive' },
					]}
					types={types}
				/>,
			),
		);
		click('Ürünlerimi');
		click('128 GB');
		expect(document.activeElement?.id).toBe('quote-quantity-0');
		expect(el.textContent).not.toContain('Ürün ekle');
		expect(el.textContent).toContain('128 GB');
		click('Diğer ürünler');
		expect(el.textContent).not.toContain('Inactive');
		click('Arka kamera');
		const message = new URL(el.querySelector('a')!.href).searchParams.get(
			'text',
		);
		expect(message).toContain('eMCP 128 GB');
		expect(message).not.toContain(item.model);
		expect(message).toContain('Arka kamera Kamera');
		expect(message).toContain('110,00');
	} finally {
		act(() => root.unmount());
		el.remove();
		sessionStorage.clear();
	}
});

it('leaves non-memory price enquiries out of estimates and includes them in messages', () => {
	const catalog = quoteCatalog([
		item,
		{
			...item,
			bellekTipi: 'TABLET',
			model: 'Kamera',
			depolama: null,
			fiyat: null,
		},
	]);
	const quote = customerQuote(catalog, {
		[catalog[0].key]: '2',
		[catalog[1].key]: '1',
	});
	expect(quote.ready).toBe(true);
	expect(quote.total).toContain('110,00');
	expect(quote.summary).toContain('Fiyatı olan ürünler');
	expect(new URL(quote.href).searchParams.get('text')).toContain('Fiyat sor');
	expect(JSON.stringify(quotePdf(quote))).toContain('Kamera');
});

it('converts grams and kilograms but never estimates weight from piece counts', () => {
	const catalog = quoteCatalog([
		{ ...item, fiyat: 200, fiyatBirimi: 'kg' },
		{ ...item, model: 'Per gram', fiyat: 2, fiyatBirimi: 'g' },
		item,
	]);
	const quote = customerQuote(catalog, {
		[catalog[0].key]: { raw: '250', unit: 'g' },
		[catalog[1].key]: { raw: '0,125', unit: 'kg' },
		[catalog[2].key]: { raw: '5', unit: 'kg' },
	});
	expect(quote.ready).toBe(true);
	expect(quote.rows[0].amount).toContain('50,00');
	expect(quote.rows[1].amount).toContain('250,00');
	expect(quote.rows[2].warning).toContain('Adet üzerinden');
	expect(quote.total).toContain('300,00');
	expect(quote.summary).toContain('ara toplam');
	expect(JSON.stringify(quotePdf(quote))).toContain('Adet gerekli');
	expect(
		customerQuote(catalog, { [catalog[0].key]: { raw: '1,25', unit: 'piece' } })
			.ready,
	).toBe(false);
});
it('keeps a count-only offer for a weight-priced product shareable after reopening', () => {
	Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
	sessionStorage.clear();
	const el = document.createElement('div');
	document.body.append(el);
	const root = createRoot(el);
	const render = (key: string) =>
		act(() =>
			root.render(
				<CustomerQuoteCard
					key={key}
					items={[{ ...item, fiyatBirimi: 'kg' }]}
				/>,
			),
		);
	try {
		render('first');
		act(() => el.querySelector('button')!.click());
		expect(el.textContent).toContain('Toplu satışlarda');
		act(() =>
			[...el.querySelectorAll('button')]
				.find((b) => b.textContent?.includes('128 GB'))!
				.click(),
		);
		expect(el.querySelector('input[type=search]')).toBeNull();
		const unit = el.querySelector('select')!;
		expect(unit.value).toBe('kg');
		act(() => {
			unit.value = 'piece';
			unit.dispatchEvent(new Event('change', { bubbles: true }));
		});
		expect(el.textContent).toContain('Ağırlık üzerinden ödeme yapıyoruz');
		expect(el.querySelector('strong')!.textContent).toBe('Fiyat sor');
		const message = new URL(el.querySelector('a')!.href).searchParams.get(
			'text',
		)!;
		expect(message).toContain('1 adet');
		expect(message).not.toContain('55,00');
		expect(message).not.toContain('\u00b7');
		expect(
			el.querySelector<HTMLButtonElement>('button[aria-expanded=true]'),
		).toBeTruthy();
		const catalog = quoteCatalog([{ ...item, fiyatBirimi: 'kg' }]);
		const quote = customerQuote(
			memoryQuotes(catalog),
			JSON.parse(sessionStorage.getItem('hy.customerQuote.v1')!),
		);
		expect(quote.total).toBe('');
		const pdf = JSON.stringify(quotePdf(quote));
		expect(pdf).toContain('Tartım gerekli');
		expect(pdf).not.toContain('\u00b7');
		render('second');
		act(() => el.querySelector('button')!.click());
		expect(el.querySelector('select')!.value).toBe('piece');
	} finally {
		act(() => root.unmount());
		el.remove();
		sessionStorage.clear();
	}
});
