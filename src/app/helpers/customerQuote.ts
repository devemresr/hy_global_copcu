import type { InventoryItemRecord } from '../types';
import { PRICE_UNIT_LABELS } from '../constants/priceUnits.constant';
import { PURCHASE_PRODUCT_TYPES } from '../constants/purchaseProducts.constant';
import { isDisplayedBellekTipi } from '../constants/bellekTipi.constant';
import { customerItemKey } from './inventoryPageHelpers/customerInventory.helper';
import { whatsappUrl } from '../constants/url.constant';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import type { PriceUnit } from '../schemas/item.schema';

// Older lists in session storage only have a quantity in the catalog unit.
export type QuoteDraft = Record<
	string,
	string | { raw: string; unit: PriceUnit }
>;
export const bulkOfferNote = 'Toplu satışlarda daha iyi fiyat alabilirsiniz.';
const formatters = new Map<string, Intl.NumberFormat>();
function money(value: number, currency: string) {
	let formatter = formatters.get(currency);
	if (!formatter) {
		formatter = new Intl.NumberFormat('tr-TR', {
			style: 'currency',
			currency,
			maximumFractionDigits: 6,
		});
		formatters.set(currency, formatter);
	}
	return formatter.format(value);
}
export function quoteCatalog(
	items: (InventoryItemRecord & { _id?: string })[],
	types = PURCHASE_PRODUCT_TYPES,
) {
	return items.flatMap((item) => {
		const type = item.bellekTipi?.trim().toUpperCase() ?? '';
		const product = types[type];
		if (
			(item.fiyat == null
				? product?.requiresMemorySize !== false
				: !Number.isFinite(item.fiyat) || item.fiyat < 0) ||
			item.hiddenFromCustomers ||
			product?.active === false ||
			(!product && !isDisplayedBellekTipi(type)) ||
			(product && !product.requiresMemorySize && item.depolama != null)
		)
			return [];
		const memoryGb =
			product?.requiresMemorySize && item.depolama != null
				? item.depolama * (item.depolamaBirimi === 'TB' ? 1024 : 1)
				: null;
		const label = [
			item.model,
			product?.label ?? type,
			item.depolama != null ? item.depolama + ' ' + item.depolamaBirimi : '',
		]
			.filter(Boolean)
			.join(' ');
		const unit = item.fiyatBirimi ?? 'piece';
		const price = item.fiyat;
		return [
			{
				key: JSON.stringify([item._id, customerItemKey(item)]),
				type,
				typeLabel: product?.label ?? type,
				memoryGb,
				requiresMemorySize: product?.requiresMemorySize,
				label,
				unit,
				unitLabel: PRICE_UNIT_LABELS[unit],
				price,
				currency: item.paraBirimi,
				priceLabel:
					price == null
						? 'Fiyat sor'
						: money(price, item.paraBirimi) + ' / ' + PRICE_UNIT_LABELS[unit],
			},
		];
	});
}
export type QuoteProduct = ReturnType<typeof quoteCatalog>[number];
// Use the most frequent public price per type, capacity, currency and unit.
export function memoryQuotes(catalog: QuoteProduct[]) {
	const groups = new Map<
		string,
		Map<number, { product: QuoteProduct; count: number }>
	>();
	for (const product of catalog) {
		if (
			product.price == null ||
			product.memoryGb == null ||
			product.memoryGb <= 0
		)
			continue;
		const key = JSON.stringify([
			'memory',
			product.type,
			product.memoryGb,
			product.unit,
			product.currency,
		]);
		const prices =
			groups.get(key) ??
			new Map<number, { product: QuoteProduct; count: number }>();
		const entry = prices.get(product.price) ?? { product, count: 0 };
		entry.count++;
		prices.set(product.price, entry);
		groups.set(key, prices);
	}
	return [...groups]
		.map(([key, prices]) => {
			const { product } = [...prices.values()].sort(
				(a, b) => b.count - a.count || a.product.price! - b.product.price!,
			)[0];
			const label = product.typeLabel + ' ' + product.memoryGb + ' GB';
			return {
				...product,
				key,
				label,

				hasExceptions: prices.size > 1,
			};
		})
		.sort((a, b) => a.memoryGb! - b.memoryGb!);
}
export function customerQuote(catalog: QuoteProduct[], draft: QuoteDraft) {
	const byKey = new Map(catalog.map((p) => [p.key, p]));
	const totals = new Map<string, number>();
	const rows = Object.entries(draft).flatMap(([key, entry]) => {
		const product = byKey.get(key);
		if (!product) return [];
		const raw = typeof entry === 'string' ? entry : entry.raw;
		const offeredUnit = typeof entry === 'string' ? product.unit : entry.unit;
		const mismatch = (offeredUnit === 'piece') !== (product.unit === 'piece');
		const warning = !mismatch
			? ''
			: product.unit === 'piece'
				? 'Adet üzerinden ödeme yapıyoruz. Ağırlık belirterek de teklif gönderebilirsiniz.'
				: 'Ağırlık üzerinden ödeme yapıyoruz. Adetle de teklif gönderebilirsiniz.';
		const quantity = Number(raw.replace(',', '.'));
		const valid =
			(offeredUnit === 'piece' ? /^\d+$/ : /^\d+(?:[.,]\d{1,3})?$/).test(raw) &&
			quantity > 0 &&
			quantity <= 1000000;
		// Convert within weight units only. Piece counts never imply a weight.
		const pricedQuantity =
			offeredUnit === product.unit
				? quantity
				: offeredUnit === 'kg'
					? quantity * 1000
					: quantity / 1000;
		const cents =
			!valid || mismatch || product.price == null
				? null
				: Math.round(Number((product.price * pricedQuantity * 100).toFixed(8)));
		if (cents !== null)
			totals.set(product.currency, (totals.get(product.currency) ?? 0) + cents);
		return [
			{
				...product,
				offeredUnit,
				warning,
				raw,
				valid,
				amount:
					cents !== null
						? money(cents / 100, product.currency)
						: valid
							? 'Fiyat sor'
							: '—',
				quantityLabel:
					quantity.toLocaleString('tr-TR') +
					' ' +
					PRICE_UNIT_LABELS[offeredUnit],
			},
		];
	});
	const total = [...totals]
		.map(([currency, cents]) => money(cents / 100, currency))
		.join(' + ');
	const missing = Object.keys(draft).filter((key) => !byKey.has(key));
	const ready =
		rows.length > 0 && !missing.length && rows.every((row) => row.valid);
	const hasUnpriced = rows.some((row) => row.price == null);
	const totalLabel = rows.some((row) => row.warning)
		? 'Hesaplanan ara toplam'
		: hasUnpriced
			? 'Fiyatı olan ürünler'
			: 'Tahmini toplam';
	const summary = total
		? totalLabel + ': ' + total
		: 'Fiyat bilgisi rica ediyorum.';
	const intro =
		'Merhaba, aşağıdaki ürünleri satmak istiyorum. Alış fiyatlarını teyit edebilir misiniz?';
	const text = [
		intro,
		...rows.map((r) => {
			const description = r.label + ' (' + r.quantityLabel + ')';
			if (r.warning)
				return (
					description +
					' - ' +
					(r.unit === 'piece' ? 'Adet' : 'Ağırlık') +
					' üzerinden fiyat rica ediyorum.'
				);
			if (r.price == null) return description + ' - Fiyat sor';
			return description + ' - ' + r.priceLabel + ' = ' + r.amount;
		}),
		summary,
	].join('\n');
	const url = new URL(whatsappUrl);
	url.searchParams.set('text', text);
	const attach = url.href.length > 1900;
	if (attach)
		url.searchParams.set(
			'text',
			'Merhaba, PDF listemdeki ürünleri satmak istiyorum. Alış fiyatlarını teyit edebilir misiniz?\n' +
				summary,
		);
	return {
		rows,
		missing,
		ready,
		total,
		totalLabel,
		summary,
		attach,
		href: url.href,
	};
}

export function quotePdf(
	quote: ReturnType<typeof customerQuote>,
): TDocumentDefinitions {
	return {
		info: { title: 'HY Global - Satış listem' },
		defaultStyle: { fontSize: 10 },
		content: [
			{ text: 'HY Global', bold: true, color: '#116343', fontSize: 13 },
			{ text: 'Satış listem', fontSize: 22, bold: true, margin: [0, 6, 0, 4] },
			{
				text:
					new Date().toLocaleDateString('tr-TR') + ' - Liste alış fiyatları',
				margin: [0, 0, 0, 18],
			},
			{
				layout: 'lightHorizontalLines',
				table: {
					headerRows: 1,
					widths: ['*', 72, 100, 84],
					body: [
						['Ürün', 'Miktar', 'Liste fiyatı', 'Tutar'].map((text) => ({
							text,
							bold: true,
							color: '#116343',
						})),
						...quote.rows.map((r) => [
							r.label,
							r.quantityLabel,
							r.priceLabel,
							r.warning
								? r.unit === 'piece'
									? 'Adet gerekli'
									: 'Tartım gerekli'
								: r.amount,
						]),
					],
				},
			},
			{
				text: quote.summary,
				alignment: 'right',
				bold: true,
				fontSize: 13,
				margin: [0, 16, 0, 8],
			},
			{
				text:
					'Bu hesaplama tahminidir. Güncel alış fiyatlarını HY Global ile teyit edin. ' +
					bulkOfferNote,
				color: '#48534d',
			},
		],
	};
}
