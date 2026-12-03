import { Fragment, type ReactNode } from 'react';
import { Eye, EyeOff, Pencil, Trash2 } from 'lucide-react';
import type { InventoryItemRecord } from '../types';
import {
	PURCHASE_PRODUCT_TYPES,
	PURCHASE_QUANTITY_UNIT_LABELS,
} from '../constants/purchaseProducts.constant';
import { useProductTypes } from '../hooks/api/endpoints/useProductTypes';
import { InfoTooltip } from './InfoTooltip';
import { whatsappUrl } from '../constants/url.constant';

export function OtherProductsList<
	T extends InventoryItemRecord & { _id?: string },
>({
	items,
	showType = false,
	showActions = false,
	showHidden = false,
	showModelInfo = true,
	disabled = false,
	onEdit,
	onVisibility,
	onDelete,
	renderEditor,
}: {
	items: T[];
	showType?: boolean;
	showActions?: boolean;
	showHidden?: boolean;
	showModelInfo?: boolean;
	disabled?: boolean;
	onEdit?: (item: T) => void;
	onVisibility?: (item: T) => void;
	onDelete?: (item: T) => void;
	renderEditor?: (item: T) => ReactNode;
}) {
	const catalog = useProductTypes();
	const types = catalog.data ?? PURCHASE_PRODUCT_TYPES;
	const rows = items.filter((item) => {
		const type = types[item.bellekTipi?.trim().toUpperCase() ?? ''];
		return (
			type &&
			!type.requiresMemorySize &&
			type.active !== false &&
			item.depolama == null &&
			(showHidden || !item.hiddenFromCustomers)
		);
	});
	const columns = 2 + Number(showType) + Number(showActions);
	return (
		<section
			id='diger-urunler'
			className='mt-8 min-w-0 text-text'
			aria-label='Diğer ürünler tablosu'
		>
			<h2 className='mb-3 text-xl font-semibold text-heading-text'>
				Diğer ürünler
			</h2>
			<div className='overflow-x-auto'>
				<table className='w-full text-left text-sm'>
					<thead>
						<tr className='border-b border-border'>
							{showType && <th className='p-2'>Ürün türü</th>}
							<th className='p-2'>Ürün</th>
							<th className='p-2'>Liste alış fiyatı</th>
							{showActions && <th className='p-2 text-right'>İşlem</th>}
						</tr>
					</thead>
					<tbody>
						{rows.map((item, index) => {
							const type = types[item.bellekTipi!.trim().toUpperCase()];
							const editor = renderEditor?.(item);
							return (
								<Fragment key={item._id ?? index}>
									<tr className='border-b border-border'>
										{showType && <td className='p-2'>{type.label}</td>}
										<td className='p-2'>
											<span className='inline-flex items-center gap-1'>
												{item.model}
												{showModelInfo && (
													<InfoTooltip label={`${item.model} model bilgisi`}>
														Bu ürünün farklı modelleri arasında ayrım
														yapmıyoruz. Örneğin iPhone 10 ve iPhone 14 aynı ürün
														olarak değerlendirilir.
													</InfoTooltip>
												)}
											</span>
											{showHidden && item.hiddenFromCustomers && (
												<span className='ml-2 text-xs opacity-60'>
													Müşteriden gizli
												</span>
											)}
										</td>
										<td className='p-2'>
											{item.fiyat == null ? (
												<a
													href={whatsappUrl}
													className='underline underline-offset-2'
												>
													Fiyat için iletişime geçin
												</a>
											) : (
												`${item.fiyat.toLocaleString('tr-TR', { style: 'currency', currency: item.paraBirimi })} / ${PURCHASE_QUANTITY_UNIT_LABELS[item.fiyatBirimi ?? 'piece']}`
											)}
										</td>
										{showActions && (
											<td className='p-2'>
												<div className='flex justify-end gap-1'>
													<button
														type='button'
														disabled={disabled}
														title='Düzenle'
														aria-label={`${item.model} düzenle`}
														aria-expanded={!!editor}
														className='rounded p-1 hover:bg-button-hover-bg'
														onClick={() => onEdit?.(item)}
													>
														<Pencil className='h-3.5 w-3.5' />
													</button>
													<button
														type='button'
														disabled={disabled}
														title={
															item.hiddenFromCustomers ? 'Göster' : 'Gizle'
														}
														aria-label={`${item.model} ${item.hiddenFromCustomers ? 'göster' : 'gizle'}`}
														className='rounded p-1 hover:bg-button-hover-bg'
														onClick={() => onVisibility?.(item)}
													>
														{item.hiddenFromCustomers ? (
															<Eye className='h-3.5 w-3.5' />
														) : (
															<EyeOff className='h-3.5 w-3.5' />
														)}
													</button>
													<button
														type='button'
														disabled={disabled}
														title='Sil'
														aria-label={`${item.model} sil`}
														className='rounded p-1 hover:bg-button-hover-bg'
														onClick={() => onDelete?.(item)}
													>
														<Trash2 className='h-3.5 w-3.5' />
													</button>
												</div>
											</td>
										)}
									</tr>
									{editor && (
										<tr className='border-b border-border'>
											<td colSpan={columns} className='bg-button-bg/40 p-3'>
												{editor}
											</td>
										</tr>
									)}
								</Fragment>
							);
						})}
					</tbody>
				</table>
			</div>
			{!rows.length && (
				<p className='p-2 text-sm opacity-70'>Henüz ürün eklenmedi.</p>
			)}
		</section>
	);
}
