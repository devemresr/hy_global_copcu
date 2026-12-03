import { useState } from 'react';
import type { ItemDto } from '../../hooks/api/endpoints/useItems';
import { PURCHASE_PRODUCT_TYPES } from '../../constants/purchaseProducts.constant';
import type { EditableInventoryItem } from '../../types';
import { editableInventoryItemSchema } from '../../schemas/item.schema';
import { OtherProductFields } from './OtherProductFields';
import { ConfirmDialog } from './ConfirmDialog';

type Props = {
	items: ItemDto[];
	disabled: boolean;
	requireApproval: boolean;
	enterEnabled: boolean;
	escapeEnabled: boolean;
	onApply: (
		items: ItemDto[],
		fields: Partial<EditableInventoryItem>,
	) => Promise<void | number>;
};
function ProductRow({
	item,
	disabled,
	requireApproval,
	enterEnabled,
	escapeEnabled,
	onApply,
}: Omit<Props, 'items'> & { item: ItemDto }) {
	const [draft, setDraft] = useState<EditableInventoryItem>({
		...item,
		depolama: null,
	});
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [pending, setPending] = useState<EditableInventoryItem | null>(null);
	const [saved, setSaved] = useState(false);
	async function save(value: EditableInventoryItem) {
		setSaving(true);
		setError('');
		setSaved(false);
		try {
			await onApply([item], value);
			setSaved(true);
		} catch (error) {
			if (!(error instanceof DOMException && error.name === 'AbortError'))
				setError((error as Error).message);
		} finally {
			setSaving(false);
		}
	}
	return (
		<form
			className='space-y-2 border-t border-border py-3'
			onSubmit={(event) => {
				event.preventDefault();
				setError('');
				const parsed = editableInventoryItemSchema.safeParse(draft);
				if (!parsed.success) {
					setError(parsed.error.issues[0].message);
					return;
				}
				if (requireApproval) setPending(parsed.data);
				else void save(parsed.data);
			}}
		>
			<OtherProductFields
				value={draft}
				onChange={(value) => {
					setDraft(value);
					setSaved(false);
				}}
				disabled={disabled || saving || !!pending}
			/>
			<button
				disabled={disabled || saving || !!pending}
				className='rounded-lg bg-button-focus-bg px-3 py-1.5 text-sm'
			>
				{saving ? 'Kaydediliyor...' : 'Kaydet'}
			</button>
			{error && (
				<p role='alert' className='text-sm text-red-500'>
					{error}
				</p>
			)}
			{saved && (
				<p role='status' className='text-sm'>
					Kaydedildi.
				</p>
			)}
			{pending && (
				<ConfirmDialog
					title='Ürün değişikliğini onayla'
					message={`${item.model} özellikleri güncellenecek.`}
					enterEnabled={enterEnabled}
					escapeEnabled={escapeEnabled}
					onCancel={() => setPending(null)}
					onConfirm={() => {
						const value = pending;
						setPending(null);
						void save(value);
					}}
				/>
			)}
		</form>
	);
}
export function OtherProductsBulkEditor(props: Props) {
	const items = props.items.filter((item) => {
		const type =
			PURCHASE_PRODUCT_TYPES[item.bellekTipi?.trim().toUpperCase() ?? ''];
		return type && !type.requiresMemorySize && type.active !== false;
	});
	return (
		<section
			className='min-w-0 rounded-xl border border-border p-3'
			aria-label='Diğer ürünler düzenleme'
		>
			<h3 className='mb-2 font-semibold'>Diğer ürünler</h3>
			{items.map((item) => (
				<ProductRow
					key={`${item._id}:${item.version}`}
					{...props}
					item={item}
				/>
			))}
			{!items.length && <p className='text-sm opacity-70'>Ürün yok</p>}
		</section>
	);
}
