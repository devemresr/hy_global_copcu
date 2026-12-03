import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
	useDeleteAnyItem,
	useSetItemVisibility,
	type ItemDto,
} from '../../hooks/api/endpoints/useItems';
import { editableInventoryItemSchema } from '../../schemas/item.schema';
import type { EditableInventoryItem } from '../../types';
import { OtherProductFields } from './OtherProductFields';
import { OtherProductsList } from '../OtherProductsList';
import { ConfirmDialog } from './ConfirmDialog';

export function OtherProductsTable({
	items,
	disabled,
	onApply,
}: {
	items: ItemDto[];
	disabled: boolean;
	onApply: (
		items: ItemDto[],
		fields: Partial<EditableInventoryItem>,
	) => Promise<void | number>;
}) {
	const client = useQueryClient();
	const visibility = useSetItemVisibility();
	const remove = useDeleteAnyItem();
	const [editing, setEditing] = useState<string | null>(null);
	const [draft, setDraft] = useState<EditableInventoryItem | null>(null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState('');
	const [deleteTarget, setDeleteTarget] = useState<ItemDto | null>(null);
	const [confirmation, setConfirmation] = useState('');
	const busy = disabled || saving || visibility.isPending || remove.isPending;
	async function invalidate() {
		await Promise.all(
			['items', 'stock', 'purchasePricing', 'logEvents'].map((key) =>
				client.invalidateQueries({ queryKey: [key] }),
			),
		);
	}
	return (
		<>
			<OtherProductsList
				items={items}
				showType
				showActions
				showHidden
				showModelInfo={false}
				disabled={busy}
				onEdit={(item) => {
					setEditing(editing === item._id ? null : item._id);
					setError('');
					setDraft({
						model: item.model,
						tooltipText: item.tooltipText ?? null,
						bellekTipi: item.bellekTipi,
						depolama: null,
						depolamaBirimi: 'GB',
						fiyat: item.fiyat,
						paraBirimi: item.paraBirimi,
						fiyatBirimi: item.fiyatBirimi ?? 'piece',
					});
				}}
				onVisibility={async (item) => {
					try {
						await visibility.mutateAsync({
							id: item._id,
							hidden: !item.hiddenFromCustomers,
						});
						await invalidate();
					} catch (error) {
						toast.error((error as Error).message);
					}
				}}
				onDelete={(item) => {
					setDeleteTarget(item);
					setConfirmation('');
					setError('');
				}}
				renderEditor={(item) =>
					editing === item._id &&
					draft && (
						<form
							className='space-y-3'
							onSubmit={async (event) => {
								event.preventDefault();
								setError('');
								const parsed = editableInventoryItemSchema.safeParse(draft);
								if (!parsed.success) {
									setError(parsed.error.issues[0].message);
									return;
								}
								setSaving(true);
								try {
									await onApply([item], parsed.data);
									await invalidate();
									setEditing(null);
								} catch (error) {
									setError((error as Error).message);
								} finally {
									setSaving(false);
								}
							}}
						>
							<OtherProductFields
								value={draft}
								onChange={setDraft}
								disabled={busy}
							/>
							{error && (
								<p role='alert' className='text-sm text-red-500'>
									{error}
								</p>
							)}
							<div className='flex gap-2'>
								<button
									disabled={busy}
									className='rounded-lg bg-button-focus-bg px-3 py-1.5'
								>
									Kaydet
								</button>
								<button
									type='button'
									disabled={busy}
									onClick={() => setEditing(null)}
								>
									Vazgeç
								</button>
							</div>
						</form>
					)
				}
			/>
			{deleteTarget && (
				<ConfirmDialog
					danger
					title='Ürünü sil'
					confirmLabel={remove.isPending ? 'Siliniyor...' : 'Sil'}
					confirmDisabled={busy || confirmation !== deleteTarget.model}
					message={
						<div className='space-y-3'>
							<p>
								<strong>{deleteTarget.model}</strong> ürününü silmek
								istediğinizden emin misiniz? Bu işlem geri alınamaz; silinen
								ürünü geri yükleyemezsiniz.
							</p>
							<label className='block'>
								Onaylamak için ürün adını yazın:{' '}
								<strong>{deleteTarget.model}</strong>
								<input
									autoFocus
									value={confirmation}
									disabled={busy}
									onChange={(event) => setConfirmation(event.target.value)}
									className='mt-2 w-full rounded-lg border border-border bg-button-focus-bg p-2'
								/>
							</label>
							{error && (
								<p role='alert' className='text-red-500'>
									{error}
								</p>
							)}
						</div>
					}
					onCancel={() => {
						if (!busy) setDeleteTarget(null);
					}}
					onConfirm={async () => {
						if (busy || confirmation !== deleteTarget.model) return;
						try {
							await remove.mutateAsync(deleteTarget._id);
							await invalidate();
							setDeleteTarget(null);
							if (editing === deleteTarget._id) setEditing(null);
						} catch (error) {
							setError((error as Error).message);
						}
					}}
				/>
			)}
		</>
	);
}
