import { AdminPageHeading } from './component/admin/AdminPageHeading';
import { OtherProductsTable } from './component/admin/OtherProductsTable';
import { useProductTypes } from './hooks/api/endpoints/useProductTypes';
import { TestEmailSection } from './component/admin/TestEmailSection';
import { ReportSchedulesSection } from './component/admin/ReportSchedulesSection';
import { AutomaticEmailPreferences } from './component/admin/AutomaticEmailPreferences';
import { InventorySnapshotSection } from './component/admin/InventorySnapshotSection';
import { useMemo, useState, type ComponentType } from 'react';
import { PromotionSection } from './component/admin/PromotionSection';
import type { HighlightCellProps } from './component/HighlightCellRenderer';
// import {  type ChangeEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import type { ColDef } from 'ag-grid-community';
// import { useWorkbookLoader } from './hooks/Useworkbookloader';
import { useInventoryRows } from './hooks/useInventoryRows';
import { useAdminEditSettings } from './hooks/useAdminEditSettings';
import { diffEditableItem } from './helpers/adminPageHelpers/itemDiff.helper';
import type { ApiError } from './hooks/api/core/api-client';
import { ItemEditModal } from './component/admin/ItemEditModal';
// import { FieldEditModal } from './component/admin/FieldEditModal';
import { ConfirmDialog } from './component/admin/ConfirmDialog';
// import { AdminFieldCell } from './component/admin/AdminFieldCell';
import { BulkEditPanel } from './component/admin/BulkEditPanel';
import { SideBySideEditor } from './component/admin/SideBySideEditor';
import { ItemRulesPanel } from './component/admin/ItemRulesPanel';
import { useItemRules } from './hooks/useItemRules';
import { useBulkRuleApproval } from './hooks/useBulkRuleApproval';
import { findBulkRuleConflicts } from './helpers/adminPageHelpers/itemRules.helper';
import { LogEventsSection } from './component/admin/LogEventsSection';
import { MotherboardPanel } from './Motherboards';
import { MaintenanceSection } from './component/admin/MaintenanceSection';
import { InventoryBrowser } from './component/InventoryBrowser';
import {
	useGetItems,
	useCreateItem,
	useUpdateItem,
	// useUpdateAnyItem,
	useDeleteAnyItem,
	useBulkUpdateItems,
	useBulkDeleteItems,
} from './hooks/api/endpoints/useItems';
import type { ItemDto } from './hooks/api/endpoints/useItems';
// import { isFieldNullable } from './constants/fieldRegistry.constant';
import { FIELD_NAMES } from './constants/columnDefinitons.constant';
import { CURRENCY_OPTIONS } from './constants/currency.constant';
import { STORAGE_UNIT_OPTIONS } from './constants/storageUnit.constant';
import type { EditableInventoryItem } from './types';

// A stable reference, so ItemEditModal's item-changed effect (which resets
// its form state) doesn't fire on every AdminPage re-render while the create
// modal is open and wipe out whatever the admin has typed so far.
const EMPTY_ITEM: EditableInventoryItem = {
	model: '',
	bellekTipi: null,
	depolama: null,
	depolamaBirimi: STORAGE_UNIT_OPTIONS[0].value,
	// ram: null,
	fiyat: null,
	paraBirimi: CURRENCY_OPTIONS[0].value,
	fiyatBirimi: 'piece',
};

function toEditable(record: ItemDto): EditableInventoryItem {
	const {
		model,
		tooltipText,
		bellekTipi,
		depolama,
		depolamaBirimi,
		// ram,
		fiyat,
		paraBirimi,
		fiyatBirimi,
	} = record;
	return {
		model,
		tooltipText: tooltipText ?? null,
		bellekTipi,
		depolama: depolama ?? null,
		depolamaBirimi,
		// ram,
		fiyat,
		paraBirimi,
		fiyatBirimi: fiyatBirimi ?? 'piece',
	};
}

// Replaces the Model column's renderer in the admin grid: the column's
// original display (search highlighting) plus whole-row edit/delete icons.
function ModelActionsCell(
	props: Omit<HighlightCellProps, 'data'> & {
		data: ItemDto & NonNullable<HighlightCellProps['data']>;
		displayRenderer?: ComponentType<HighlightCellProps>;
		onEdit: (id: string) => void;
		onDelete: (item: ItemDto) => void;
	},
) {
	const { value, data, displayRenderer: Display, onEdit, onDelete } = props;
	return (
		<div className='flex h-full w-full items-center justify-between gap-1'>
			<span className='truncate min-w-0'>
				{Display ? <Display {...props} /> : String(value ?? '')}
			</span>
			<span className='flex shrink-0 gap-1'>
				<button
					type='button'
					onClick={() => onEdit(data._id)}
					title='Düzenle'
					aria-label='Düzenle'
					className='rounded p-1 hover:bg-button-hover-bg'
				>
					<Pencil className='h-3.5 w-3.5' />
				</button>
				<button
					type='button'
					onClick={() => onDelete(data)}
					title='Sil'
					aria-label='Sil'
					className='rounded p-1 hover:bg-button-hover-bg'
				>
					<Trash2 className='h-3.5 w-3.5' />
				</button>
			</span>
		</div>
	);
}

/**
 * Excel-upload wiring (pick a file, run it through the generic
 * workbook-parsing hook) sits alongside the real item list/edit flow, which
 * now reads and writes through /items instead of local-only state - editing
 * an item PATCHes the server and refetches the list on success. The upload
 * flow itself still doesn't persist anything (no bulk-create endpoint yet).
 */
function AdminPage() {
	// const [fileName, setFileName] = useState('');
	// const {
	// 	sheetNames,
	// 	selectedSheet,
	// 	rows: previewRows,
	// 	parseState,
	// 	handleFileChange,
	// } = useWorkbookLoader();

	const { data, status: _status } = useGetItems(true);
	const items = data?.items ?? [];

	const [editingId, setEditingId] = useState<string | null>(null);
	const [isCreatingItem, setIsCreatingItem] = useState(false);
	const catalog = useProductTypes();
	const {
		rules: itemRules,
		revision: rulesRevision,
		saveRules,
		isLoading: rulesLoading,
		isSaving: rulesSaving,
		error: rulesError,
		refetch: refetchRules,
		legacyRules,
		importLegacyRules,
	} = useItemRules();
	const queryClient = useQueryClient();

	const editingRecord = items.find((item) => item._id === editingId) ?? null;
	const editingItem = editingRecord ? toEditable(editingRecord) : null;

	// Re-created each render with whatever id is currently being edited - see
	// useUpdateItem's comment for why that's fine.
	const updateItemMutation = useUpdateItem(editingId ?? '');
	const createItemMutation = useCreateItem();

	// Per-cell edit/delete (see AdminFieldCell) can target any row in the grid
	// without first "opening" it the way the whole-row modal above does, so it
	// uses useUpdateAnyItem instead - see that hook's comment for why.
	const {
		confirmEdits,
		// confirmDeletes,
		enterToConfirm,
		escapeToCancel,
		setConfirmEdits,
		// setConfirmDeletes,
		setEnterToConfirm,
		setEscapeToCancel,
	} = useAdminEditSettings();
	const ruleApproval = useBulkRuleApproval(escapeToCancel);
	// const updateAnyItemMutation = useUpdateAnyItem();
	const deleteAnyItemMutation = useDeleteAnyItem();
	const bulkUpdateItemsMutation = useBulkUpdateItems();
	const bulkDeleteItemsMutation = useBulkDeleteItems();
	// const [fieldEditTarget, setFieldEditTarget] = useState<{
	// 	row: ItemDto;
	// 	field: EditableField;
	// 	label: string;
	// } | null>(null);
	// const [fieldDeleteTarget, setFieldDeleteTarget] = useState<{
	// 	row: ItemDto;
	// 	field: EditableField;
	// 	label: string;
	// } | null>(null);
	const [rowDeleteTarget, setRowDeleteTarget] = useState<ItemDto | null>(null);

	// The server records its own log entry for every PATCH/DELETE it handles
	// (see items.controller.ts's recordLogEvent calls), so a successful
	// mutation here just needs to invalidate 'logEvents' alongside 'items' -
	// no client-built log entry to construct or keep in sync with the server's.
	function invalidateAfterMutation() {
		return Promise.all([
			queryClient.invalidateQueries({ queryKey: ['items'] }),
			queryClient.invalidateQueries({ queryKey: ['stock'] }),
			queryClient.invalidateQueries({ queryKey: ['purchasePricing'] }),
			queryClient.invalidateQueries({ queryKey: ['logEvents'] }),
		]);
	}

	// `fields` can carry more than one key - depolama/fiyat edits also carry
	// their paired depolamaBirimi/paraBirimi (see FieldEditModal), so a single
	// field+value pair isn't enough to describe every edit this handles.
	// function commitFieldChange(
	// 	row: ItemDto,
	// 	fields: Partial<EditableInventoryItem>,
	// 	label: string,
	// ) {
	// 	updateAnyItemMutation.mutate(
	// 		{ id: row._id, fields },
	// 		{
	// 			onSuccess: () => {
	// 				invalidateAfterMutation();
	// 				toast.success(`${label} güncellendi`);
	// 			},
	// 			onError: (error) => {
	// 				toast.error('Güncelleme başarısız', { description: error.message });
	// 			},
	// 		},
	// 	);
	// }

	// Rule conflicts require their own approval even when ordinary confirmations are off.
	async function commitBulkFieldChange(
		matched: ItemDto[],
		fields: Partial<EditableInventoryItem>,
	) {
		const conflictingItems = matched
			.map((item) => ({
				item,
				conflicts: findBulkRuleConflicts(item, fields, itemRules),
			}))
			.filter((entry) => entry.conflicts.length > 0);
		const conflicts = conflictingItems.flatMap((entry) => entry.conflicts);
		let targets = matched;
		let ruleOverrideRevision: number | undefined;
		if (conflicts.length > 0) {
			const decision = await ruleApproval.requestApproval(conflicts);
			if (decision === 'cancel')
				throw new DOMException('Değişiklik iptal edildi.', 'AbortError');
			if (decision === 'exclude') {
				const excludedIds = new Set(
					conflictingItems.map(({ item }) => item._id),
				);
				targets = matched.filter((item) => !excludedIds.has(item._id));
				if (targets.length === 0) {
					toast.info(
						'Tüm seçili ürünler kuralla çeliştiği için atlandı. Hiçbir ürün değiştirilmedi.',
					);
					return 0;
				}
			} else ruleOverrideRevision = rulesRevision;
		}
		try {
			const result = await bulkUpdateItemsMutation.mutateAsync({
				ids: targets.map((row) => row._id),
				fields,
				ruleOverrideRevision,
			});
			await invalidateAfterMutation();

			const missingCount = targets.length - result.matchedCount;
			if (missingCount > 0) {
				toast.warning(
					`${result.matchedCount} öğe güncellendi, ${missingCount} öğe artık mevcut değil`,
				);
			} else {
				toast.success(`${result.matchedCount} öğe güncellendi`);
			}
			return result.matchedCount;
		} catch (error) {
			if ((error as ApiError).status === 409) void refetchRules();
			toast.error('Toplu güncelleme başarısız', {
				description: (error as ApiError).message,
			});
			throw error;
		}
	}

	async function commitBulkDelete(matched: ItemDto[]) {
		try {
			const result = await bulkDeleteItemsMutation.mutateAsync({
				ids: matched.map((row) => row._id),
			});
			invalidateAfterMutation();
			const skipped = matched.length - result.deletedCount;
			if (skipped > 0)
				toast.warning(
					`${result.deletedCount} öğe silindi, ${skipped} öğe artık mevcut değil`,
				);
			else toast.success(`${result.deletedCount} öğe silindi`);
		} catch (error) {
			invalidateAfterMutation();
			toast.error('Toplu silme başarısız', {
				description: (error as ApiError).message,
			});
			throw error;
		}
	}

	// function handleEditField(row: ItemDto, field: EditableField, label: string) {
	// 	setFieldEditTarget({ row, field, label });
	// }

	// function handleDeleteField(
	// 	row: ItemDto,
	// 	field: EditableField,
	// 	label: string,
	// ) {
	// 	if (confirmDeletes) {
	// 		setFieldDeleteTarget({ row, field, label });
	// 	} else {
	// 		commitFieldChange(row, { [field]: null }, label);
	// 	}
	// }

	// Removing the whole row is harder to reverse than clearing one field, so
	// this always confirms regardless of the confirmDeletes setting (which
	// only governs single-field clears).
	function commitDeleteRow(row: ItemDto) {
		deleteAnyItemMutation.mutate(row._id, {
			onSuccess: () => {
				invalidateAfterMutation();
				toast.success('Ürün silindi');
			},
			onError: (error) => {
				toast.error('Silme başarısız', { description: error.message });
			},
		});
	}

	// Same rows/columnDefs derivation the public inventory page uses, so the
	// admin grid gets identical model/depolama/bellekTipi/fiyat columns, search
	// and filters - plus whole-row edit/delete icons inside the Model column.
	const { rows, colDef: baseColDef } = useInventoryRows(true, items);
	const colDef = useMemo<ColDef[]>(
		() =>
			baseColDef.map((col) =>
				col.field === FIELD_NAMES.MODEL
					? {
							...col,
							width: 190,
							minWidth: 160,
							cellRenderer: ModelActionsCell,
							cellRendererParams: {
								displayRenderer: col.cellRenderer,
								onEdit: setEditingId,
								onDelete: setRowDeleteTarget,
							},
						}
					: col,
			),
		[baseColDef],
	);
	// const colDef = useMemo<ColDef[]>(
	// 	() => [
	// 		...baseColDef.map((col) => ({
	// 			...col,
	// 			cellRenderer: AdminFieldCell,
	// 			cellRendererParams: {
	// 				displayRenderer: col.cellRenderer,
	// 				onEdit: handleEditField,
	// 				// A required field (e.g. model) has no valid "cleared" state, so
	// 				// it gets no delete button at all instead of one that always
	// 				// fails validation.
	// 				onDelete: isFieldNullable(col.field as EditableField)
	// 					? handleDeleteField
	// 					: undefined,
	// 				disabled: updateAnyItemMutation.isPending,
	// 			},
	// 		})),
	// 	],
	// 	// updateAnyItemMutation.isPending is a dependency on purpose - it's what
	// 	// gives AdminFieldCell's buttons a new `disabled` value each time the
	// 	// pending state flips, since AG Grid only re-reads cellRendererParams
	// 	// when the columnDefs array itself gets a new reference.
	// 	[baseColDef, confirmDeletes, updateAnyItemMutation.isPending],
	// );

	function handleSaveItem(updated: EditableInventoryItem) {
		if (!editingRecord) return;
		const previous = toEditable(editingRecord);
		const fields = diffEditableItem(previous, updated);
		if (fields.length === 0) {
			setEditingId(null);
			return;
		}

		updateItemMutation.mutate(updated, {
			onSuccess: () => {
				invalidateAfterMutation();
				setEditingId(null);
				toast.success('Ürün güncellendi');
			},
			onError: (error) => {
				toast.error('Güncelleme başarısız', { description: error.message });
			},
		});
	}

	function handleCreateItem(newItem: EditableInventoryItem) {
		createItemMutation.mutate(newItem, {
			onSuccess: () => {
				invalidateAfterMutation();
				setIsCreatingItem(false);
				toast.success('Ürün eklendi');
			},
			onError: (error) => {
				toast.error('Ekleme başarısız', { description: error.message });
			},
		});
	}

	// function onFileInputChange(e: ChangeEvent<HTMLInputElement>) {
	// 	const file = e.target.files?.[0];
	// 	if (!file) return;
	// 	setFileName(file.name);
	// 	handleFileChange(file);
	// }

	return (
		<div className='mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 text-text'>
			{/* <h1 className='text-xl font-semibold mb-4'>Admin: Excel Import</h1>
			<input type='file' accept='.xlsx,.xls' onChange={onFileInputChange} />
			<div className='mt-4 text-sm flex flex-col gap-1'>
				<p>Status: {parseState.status}</p>
				{parseState.errorMsg && (
					<p className='text-red-500'>{parseState.errorMsg}</p>
				)}
				{fileName && <p>File: {fileName}</p>}
				{sheetNames.length > 0 && <p>Sheets: {sheetNames.join(', ')}</p>}
				{selectedSheet && <p>Selected sheet: {selectedSheet}</p>}
				<p>Parsed rows: {previewRows.length}</p>
			</div>

			<h2 className='text-lg font-semibold mt-8 mb-2'>Ürünler</h2>
			{status === 'pending' && (
				<p className='text-sm opacity-70'>Yükleniyor...</p>
			)}
			{status === 'error' && (
				<p className='text-sm text-red-500'>Ürünler yüklenemedi</p>
			)} */}

			<AdminPageHeading title='Yönetim' />

			<MaintenanceSection />
			<PromotionSection />
			<TestEmailSection />
			<AutomaticEmailPreferences />
			<ReportSchedulesSection />
			<InventorySnapshotSection />

			<BulkEditPanel
				rules={itemRules}
				disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
				items={items}
				requireApproval={confirmEdits}
				enterEnabled={enterToConfirm}
				escapeEnabled={escapeToCancel}
				onApply={commitBulkFieldChange}
				onDelete={commitBulkDelete}
			/>
			{rulesLoading && (
				<p className='mb-3 text-sm opacity-70'>Kurallar yükleniyor...</p>
			)}
			{rulesError && (
				<div className='mb-3 text-sm text-red-600 dark:text-red-400'>
					Kurallar yüklenemedi: {rulesError.message}{' '}
					<button
						type='button'
						className='underline'
						onClick={() => void refetchRules()}
					>
						Tekrar dene
					</button>
				</div>
			)}
			{legacyRules.length > 0 && (
				<button
					type='button'
					disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
					className='mb-3 rounded-xl bg-button-focus-bg px-3 py-1.5 text-sm disabled:opacity-40'
					onClick={() => void importLegacyRules().catch(() => {})}
				>
					Bu tarayıcıdaki {legacyRules.length} kuralı sunucuya aktar
				</button>
			)}
			<ItemRulesPanel
				rules={itemRules}
				onChange={saveRules}
				disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
			/>

			<SideBySideEditor
				items={items}
				rules={itemRules}
				disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
				requireApproval={confirmEdits}
				enterEnabled={enterToConfirm}
				escapeEnabled={escapeToCancel}
				onApply={commitBulkFieldChange}
			/>
			<div className='mb-3 flex flex-col gap-1 rounded-xl bg-button-bg p-3 text-sm'>
				<span className='font-medium'>Alan düzenleme ayarları</span>
				<label className='flex items-center gap-2'>
					<input
						type='checkbox'
						checked={confirmEdits}
						onChange={(e) => setConfirmEdits(e.target.checked)}
					/>
					Alan düzenlemelerinde onay iste
				</label>
				{/* <label className='flex items-center gap-2'>
					<input
						type='checkbox'
						checked={confirmDeletes}
						onChange={(e) => setConfirmDeletes(e.target.checked)}
					/>
					Alan silmelerinde onay iste
				</label> */}
				<label className='flex items-center gap-2'>
					<input
						type='checkbox'
						checked={enterToConfirm}
						onChange={(e) => setEnterToConfirm(e.target.checked)}
					/>
					Enter tuşuyla onayla
				</label>
				<label className='flex items-center gap-2'>
					<input
						type='checkbox'
						checked={escapeToCancel}
						onChange={(e) => setEscapeToCancel(e.target.checked)}
					/>
					Escape tuşuyla kapat
				</label>
			</div>

			<button
				type='button'
				onClick={() => {
					setIsCreatingItem(true);
				}}
				disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
				className='mb-3 rounded-xl bg-button-focus-bg px-3 py-1.5 text-sm font-medium hover:bg-button-hover-bg'
			>
				+ Yeni Ürün Ekle
			</button>
			<>
				<InventoryBrowser
					rows={rows.filter(
						(row) =>
							catalog.data?.[
								String(row.bellekTipi ?? '')
									.trim()
									.toUpperCase()
							]?.requiresMemorySize !== false,
					)}
					colDef={colDef}
					autoFocusSearch={false}
				/>
				<OtherProductsTable
					items={items}
					disabled={rulesLoading || Boolean(rulesError) || rulesSaving}
					onApply={commitBulkFieldChange}
				/>
			</>
			{ruleApproval.dialog}

			{editingItem && (
				<ItemEditModal
					item={editingItem}
					onClose={() => setEditingId(null)}
					onSave={handleSaveItem}
					isSaving={updateItemMutation.isPending}
					enterEnabled={enterToConfirm}
					escapeEnabled={escapeToCancel}
				/>
			)}

			{isCreatingItem && (
				<ItemEditModal
					mode='create'
					rules={itemRules}
					item={EMPTY_ITEM}
					onClose={() => setIsCreatingItem(false)}
					onSave={handleCreateItem}
					isSaving={
						createItemMutation.isPending ||
						rulesLoading ||
						Boolean(rulesError) ||
						rulesSaving
					}
					enterEnabled={enterToConfirm}
					escapeEnabled={escapeToCancel}
				/>
			)}

			{/* {fieldEditTarget && (
				<FieldEditModal
					row={fieldEditTarget.row}
					field={fieldEditTarget.field}
					label={fieldEditTarget.label}
					requireApproval={confirmEdits}
					enterEnabled={enterToConfirm}
					escapeEnabled={escapeToCancel}
					onClose={() => setFieldEditTarget(null)}
					onConfirm={(changes) => {
						commitFieldChange(
							fieldEditTarget.row,
							changes,
							fieldEditTarget.label,
						);
						setFieldEditTarget(null);
					}}
				/>
			)}

			{fieldDeleteTarget && (
				<ConfirmDialog
					title='Alanı sil'
					message={
						<>
							<b>{fieldDeleteTarget.label}</b> alanı{' '}
							<b>{fieldDeleteTarget.row.model}</b> için temizlenecek.
						</>
					}
					onConfirm={() => {
						commitFieldChange(
							fieldDeleteTarget.row,
							{ [fieldDeleteTarget.field]: null },
							fieldDeleteTarget.label,
						);
						setFieldDeleteTarget(null);
					}}
					onCancel={() => setFieldDeleteTarget(null)}
					enterEnabled={enterToConfirm}
					escapeEnabled={escapeToCancel}
				/>
			)} */}

			{rowDeleteTarget && (
				<ConfirmDialog
					title='Ürünü sil'
					message={
						<>
							<b>{rowDeleteTarget.model}</b> kalıcı olarak silinecek.
						</>
					}
					onConfirm={() => {
						commitDeleteRow(rowDeleteTarget);
						setRowDeleteTarget(null);
					}}
					onCancel={() => setRowDeleteTarget(null)}
					enterEnabled={enterToConfirm}
					escapeEnabled={escapeToCancel}
				/>
			)}

			<MotherboardPanel />
			<LogEventsSection />
		</div>
	);
}

export default AdminPage;
