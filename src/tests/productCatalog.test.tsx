import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '../app/hooks/api/core/api-client';
import { OtherProductsTable } from '../app/component/admin/OtherProductsTable';
import { OtherProductsBulkEditor } from '../app/component/admin/OtherProductsBulkEditor';
import { NonMemoryProducts } from '../app/component/NonMemoryProducts';
import { ItemEditModal } from '../app/component/admin/ItemEditModal';
import {
	PURCHASE_PRODUCT_TYPES,
	setProductCatalog,
	type ProductTypeDefinition,
} from '../app/constants/purchaseProducts.constant';
import type { ItemDto } from '../app/hooks/api/endpoints/useItems';

vi.mock('../app/hooks/api/core/api-client', () => ({ apiFetch: vi.fn() }));

const defaults = structuredClone(PURCHASE_PRODUCT_TYPES);
let catalog: Record<string, ProductTypeDefinition>;
let root: Root;
let container: HTMLDivElement;
let client: QueryClient;
const item: ItemDto = {
	_id: 'iphone',
	version: 1,
	model: 'iPhone',
	bellekTipi: 'IPHONE',
	depolama: null,
	depolamaBirimi: 'GB',
	fiyat: 100,
	paraBirimi: 'TRY',
	fiyatBirimi: 'piece',
};
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
beforeEach(() => {
	catalog = structuredClone(defaults);
	setProductCatalog(catalog);
	vi.mocked(apiFetch).mockImplementation(async (_url, options) => {
		if (options?.method === 'PUT') {
			const { type, ...product } = options.body as ProductTypeDefinition & {
				type: string;
			};
			catalog = { ...catalog, [type]: product };
		}
		return {
			status: 200,
			statusText: 'OK',
			productTypes: structuredClone(catalog),
		};
	});
	client = new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: 0 },
			mutations: { retry: false },
		},
	});
	container = document.createElement('div');
	document.body.append(container);
	root = createRoot(container);
});
afterEach(() => {
	act(() => root.unmount());
	container.remove();
	client.clear();
	setProductCatalog(defaults);
	vi.clearAllMocks();
});
async function settle() {
	await act(async () => {
		await new Promise((resolve) => setTimeout(resolve, 20));
	});
}
async function mount(element: React.ReactNode) {
	await act(async () =>
		root.render(
			<QueryClientProvider client={client}>{element}</QueryClientProvider>,
		),
	);
	await settle();
}
function change(input: HTMLInputElement, value: string) {
	act(() => {
		Object.getOwnPropertyDescriptor(
			HTMLInputElement.prototype,
			'value',
		)!.set!.call(input, value);
		input.dispatchEvent(new Event('input', { bubbles: true }));
	});
}
describe('non-memory product catalog', () => {
	it.each([undefined, null, '', '   \n '])(
		'omits the info icon when the tooltip is %j',
		async (tooltipText) => {
			await mount(<NonMemoryProducts items={[{ ...item, tooltipText }]} />);
			expect(
				container.querySelector('[aria-label="iPhone model bilgisi"]'),
			).toBeNull();
			expect(container.textContent).toContain('iPhone');
		},
	);
	it('loads, saves and clears the optional tooltip in the admin property editor', async () => {
		const onApply = vi.fn().mockResolvedValue(1);
		await mount(
			<OtherProductsTable
				items={[{ ...item, tooltipText: 'Original note' }]}
				disabled={false}
				onApply={onApply}
			/>,
		);
		act(() =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone düzenle"]')!
				.click(),
		);
		const textarea = container.querySelector('textarea')!;
		expect(textarea.value).toBe('Original note');
		act(() => {
			Object.getOwnPropertyDescriptor(
				HTMLTextAreaElement.prototype,
				'value',
			)!.set!.call(textarea, '  Custom customer note  ');
			textarea.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await act(async () =>
			container
				.querySelector('form')!
				.dispatchEvent(
					new Event('submit', { bubbles: true, cancelable: true }),
				),
		);
		await settle();
		expect(onApply).toHaveBeenLastCalledWith(
			expect.any(Array),
			expect.objectContaining({ tooltipText: 'Custom customer note' }),
		);
		act(() =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone düzenle"]')!
				.click(),
		);
		const clear = container.querySelector('textarea')!;
		act(() => {
			Object.getOwnPropertyDescriptor(
				HTMLTextAreaElement.prototype,
				'value',
			)!.set!.call(clear, '');
			clear.dispatchEvent(new Event('input', { bubbles: true }));
		});
		await act(async () =>
			container
				.querySelector('form')!
				.dispatchEvent(
					new Event('submit', { bubbles: true, cancelable: true }),
				),
		);
		await settle();
		expect(onApply).toHaveBeenLastCalledWith(
			expect.any(Array),
			expect.objectContaining({ tooltipText: null }),
		);
	});
	it('hides a single item without treating HTTP metadata as product types', async () => {
		await mount(
			<OtherProductsTable items={[item]} disabled={false} onApply={vi.fn()} />,
		);
		expect(Object.keys(PURCHASE_PRODUCT_TYPES)).toEqual(Object.keys(defaults));
		expect(container.textContent).not.toContain('statusText');
		await act(async () =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone gizle"]')!
				.click(),
		);
		await settle();
		expect(apiFetch).toHaveBeenCalledWith('/items/iphone', {
			method: 'PATCH',
			body: { hiddenFromCustomers: true },
		});
		expect(PURCHASE_PRODUCT_TYPES.IPHONE.active).not.toBe(false);
		expect(container.querySelector('th')!.textContent).toBe('Ürün türü');
	});
	it('requires typing the product name before deletion and offers no restore action', async () => {
		await mount(
			<OtherProductsTable items={[item]} disabled={false} onApply={vi.fn()} />,
		);
		act(() =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone sil"]')!
				.click(),
		);
		const dialog = container.querySelector('[role="dialog"]')!;
		const confirm = [...dialog.querySelectorAll('button')].find(
			(button) => button.textContent === 'Sil',
		)!;
		expect(confirm.disabled).toBe(true);
		expect(dialog.textContent).toContain('geri alınamaz');
		change(dialog.querySelector('input')!, 'wrong');
		expect(confirm.disabled).toBe(true);
		expect(apiFetch).not.toHaveBeenCalledWith(
			'/items/iphone',
			expect.objectContaining({ method: 'DELETE' }),
		);
		change(dialog.querySelector('input')!, 'iPhone');
		await act(async () => confirm.click());
		await settle();
		expect(apiFetch).toHaveBeenCalledWith('/items/iphone', {
			method: 'DELETE',
		});
		expect(container.querySelector('[role="dialog"]')).toBeNull();
		expect(container.textContent).not.toContain('Geri ekle');
	});
	it('expands editing below the table row and saves the changed item without capacity', async () => {
		const onApply = vi.fn().mockResolvedValue(1);
		await mount(
			<OtherProductsTable items={[item]} disabled={false} onApply={onApply} />,
		);
		act(() =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone düzenle"]')!
				.click(),
		);
		const form = container.querySelector('form')!;
		expect(form.closest('tr')?.previousElementSibling?.textContent).toContain(
			'iPhone',
		);
		change(
			form.querySelector<HTMLInputElement>('input[type="number"]')!,
			'250',
		);
		await act(async () =>
			form.dispatchEvent(
				new Event('submit', { bubbles: true, cancelable: true }),
			),
		);
		await settle();
		expect(onApply).toHaveBeenCalledWith(
			[item],
			expect.objectContaining({ fiyat: 250, depolama: null }),
		);
		expect(container.querySelector('form')).toBeNull();
	});
	it('uses the shared customer table without the type column and explains model equivalence', async () => {
		await mount(
			<NonMemoryProducts
				items={[
					{
						...item,
						tooltipText: 'iPhone 10 ve iPhone 14 arasında ayrım yapmıyoruz.',
					},
					{ ...item, model: 'Hidden', hiddenFromCustomers: true },
				]}
			/>,
		);
		expect(
			[...container.querySelectorAll('th')].map((cell) => cell.textContent),
		).toEqual(['Ürün', 'Liste alış fiyatı']);
		expect(container.textContent).not.toContain('Hidden');
		expect(container.querySelector('[aria-label="iPhone sil"]')).toBeNull();
		act(() =>
			container
				.querySelector<HTMLButtonElement>(
					'[aria-label="iPhone model bilgisi"]',
				)!
				.click(),
		);
		expect(
			document.body.querySelector('[role="dialog"]')?.textContent,
		).toContain('iPhone 10 ve iPhone 14');
	});
	it('keeps hidden items editable by administrators', async () => {
		await mount(
			<OtherProductsTable
				items={[{ ...item, hiddenFromCustomers: true }]}
				disabled={false}
				onApply={vi.fn()}
			/>,
		);
		expect(container.textContent).toContain('Müşteriden gizli');
		await act(async () =>
			container
				.querySelector<HTMLButtonElement>('[aria-label="iPhone göster"]')!
				.click(),
		);
		await settle();
		expect(apiFetch).toHaveBeenCalledWith('/items/iphone', {
			method: 'PATCH',
			body: { hiddenFromCustomers: false },
		});
	});
	it('saves non-memory properties from the other-products bulk editor', async () => {
		const onApply = vi.fn().mockResolvedValue(1);
		await mount(
			<OtherProductsBulkEditor
				items={[item]}
				disabled={false}
				requireApproval={false}
				enterEnabled={false}
				escapeEnabled={false}
				onApply={onApply}
			/>,
		);
		change(
			container.querySelector<HTMLInputElement>('input[type="number"]')!,
			'500',
		);
		await act(async () =>
			container
				.querySelector('form')!
				.dispatchEvent(
					new Event('submit', { bubbles: true, cancelable: true }),
				),
		);
		await settle();
		expect(onApply).toHaveBeenCalledWith(
			[item],
			expect.objectContaining({ fiyat: 500, depolama: null }),
		);
	});
	it('adds a type and a separately named product from the unified dropdown', async () => {
		const onSave = vi.fn();
		await mount(
			<ItemEditModal
				item={{ ...item, model: '', bellekTipi: null, depolama: null }}
				mode='create'
				enterEnabled={false}
				escapeEnabled={false}
				onClose={() => {}}
				onSave={onSave}
			/>,
		);
		expect(container.querySelector('[role="switch"]')).toBeNull();
		const select = container.querySelector<HTMLSelectElement>(
			'#item-create-product',
		)!;
		expect(
			[...select.options].some(
				(option) => option.textContent === 'Ürün tipi ekle',
			),
		).toBe(true);
		act(() => {
			select.value = '__NEW__';
			select.dispatchEvent(new Event('change', { bubbles: true }));
		});
		const typeName = [...container.querySelectorAll('label')]
			.find((label) => label.textContent?.startsWith('Ürün tipi'))!
			.querySelector('input')!;
		change(typeName, 'Akıllı Saat');
		change(
			container.querySelector<HTMLInputElement>('#item-edit-model')!,
			'Saatler',
		);
		await act(async () =>
			[...container.querySelectorAll('button')]
				.find((button) => button.textContent === 'Ekle')!
				.click(),
		);
		await settle();
		expect(apiFetch).toHaveBeenCalledWith(
			'/product-types/AKILLI_SAAT',
			expect.objectContaining({
				method: 'PUT',
				body: {
					type: 'AKILLI_SAAT',
					label: 'Akıllı Saat',
					requiresMemorySize: false,
					active: true,
				},
			}),
		);
		expect(onSave).toHaveBeenCalledWith(
			expect.objectContaining({
				model: 'Saatler',
				bellekTipi: 'AKILLI_SAAT',
				depolama: null,
			}),
		);
	});
});
