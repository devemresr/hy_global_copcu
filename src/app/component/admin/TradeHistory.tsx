import { ConfirmDialog } from './ConfirmDialog';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch, type ApiError } from '../../hooks/api/core/api-client';
import { PURCHASE_ROUTES } from '../../constants/routes.constant';
import {
	STOCK_BUTTON,
	STOCK_CONTROL,
} from '../../constants/stockStyles.constant';
import {
	PURCHASE_QUANTITY_UNIT_LABELS,
	type PurchaseQuantityUnit,
} from '../../constants/purchaseProducts.constant';
import { formatPurchaseProduct } from '../../helpers/purchaseProduct.helper';
import {
	PurchaseProductSelect,
	type PurchaseProductChoice,
} from './PurchaseProductSelect';
import { BayiPicker } from './BayiPicker';

type Kind = 'purchase' | 'sale';
type Line = PurchaseProductChoice & {
	quantity: number;
	quantityUnit: PurchaseQuantityUnit;
	bayiId?: string | null;
	total?: number;
	revenue?: number;
};
type Trade = {
	id: string;
	revision: string;
	createdAt: string;
	name?: string;
	bayiId?: string;
	mode?: 'complete' | 'partial';
	total: number;
	lines: Line[];
};
const button = STOCK_BUTTON + ' disabled:opacity-40';
const danger = button + ' text-red-600 dark:text-red-400';
const money = (n: number) =>
	n.toLocaleString('tr-TR', { style: 'currency', currency: 'TRY' });
const historyUrl = (kind: Kind) => PURCHASE_ROUTES.LIST + '/history/' + kind;

function TradeAction({
	kind,
	row,
	deleting,
	close,
}: {
	kind: Kind;
	row: Trade;
	deleting: boolean;
	close: () => void;
}) {
	const purchase = kind === 'purchase';
	const client = useQueryClient();
	const [sent, setSent] = useState(false);
	const [code, setCode] = useState('');
	const [bayiId, setBayiId] = useState(row.bayiId ?? '');
	const [confirming, setConfirming] = useState(false);
	const [initialLines] = useState(() =>
		row.lines.map((line, i) => {
			// Stock sales store grams as kilograms, including sub-gram fractions.
			const useGrams =
				!purchase &&
				line.quantityUnit === 'kg' &&
				Number(line.quantity.toFixed(3)) !== line.quantity;
			return {
				...line,
				key: i,
				requiresMemorySize: line.memoryGb != null,
				quantityUnit: useGrams
					? ('g' as const)
					: (line.quantityUnit ?? 'piece'),
				quantity: String(
					useGrams ? Number((line.quantity * 1000).toFixed(3)) : line.quantity,
				),
				amount: String(line.total ?? line.revenue ?? 0),
			};
		}),
	);
	const [lines, setLines] = useState(initialLines);
	const changed =
		bayiId !== (row.bayiId ?? '') ||
		lines.length !== initialLines.length ||
		lines.some((line, i) => {
			const old = initialLines[i];
			return (
				line.type !== old.type ||
				line.memoryGb !== old.memoryGb ||
				line.quantityUnit !== old.quantityUnit ||
				(line.bayiId || '') !== (old.bayiId || '') ||
				Number(line.quantity) !== Number(old.quantity) ||
				Number(line.amount) !== Number(old.amount)
			);
		});
	const total =
		lines.reduce(
			(sum, line) => sum + Math.round(Number(line.amount) * 100),
			0,
		) / 100;
	const patch = (i: number, values: Partial<(typeof lines)[number]>) =>
		setLines((current) =>
			current.map((line, index) =>
				i === index ? { ...line, ...values } : line,
			),
		);
	const mutation = useMutation<unknown, ApiError, 'code' | 'save' | 'delete'>({
		mutationFn: (action) => {
			const url = historyUrl(kind) + '/' + row.id;
			const revision = row.revision;
			if (action === 'code')
				return apiFetch(url + '/code', { method: 'POST', body: { revision } });
			if (action === 'delete')
				return apiFetch(url, { method: 'DELETE', body: { revision, code } });
			const input = {
				...(purchase
					? { bayiId }
					: {
							mode:
								row.mode === 'complete' || lines.some((l) => !l.bayiId)
									? 'complete'
									: 'partial',
						}),
				lines: lines.map((line) => ({
					type: line.type,
					memoryGb: line.memoryGb ?? null,
					quantityUnit: line.quantityUnit,
					quantity: Number(line.quantity),
					...(purchase
						? { totalPriceOverride: Number(line.amount) }
						: {
								bayiId: line.bayiId || undefined,
								revenue: Number(line.amount),
							}),
				})),
			};
			return apiFetch(url, { method: 'PATCH', body: { revision, input } });
		},
		onSuccess: async (_, action) => {
			if (action === 'code') {
				setSent(true);
				setCode('');
				return;
			}
			toast.success(
				action === 'delete' ? 'Kayıt silindi' : 'Değişiklikler kaydedildi',
			);
			await Promise.all(
				['orders', 'stock', 'finance', 'tradeHistory', 'logEvents'].map((key) =>
					client.invalidateQueries({ queryKey: [key] }),
				),
			);
			close();
		},
	});
	return (
		<form
			className='mt-3 space-y-3 rounded-lg border border-border p-3'
			onSubmit={(e) => {
				e.preventDefault();
				if (mutation.isPending || confirming) return;
				if (deleting) mutation.mutate(sent ? 'delete' : 'code');
				else if (changed) setConfirming(true);
			}}
		>
			<fieldset
				disabled={mutation.isPending || confirming}
				className='min-w-0 space-y-3'
			>
				{deleting ? (
					<>
						<p>
							Bu {purchase ? 'alışı' : 'satışı'} kalıcı olarak silmek
							istediğinizden emin misiniz? Stok güncellenecek.
						</p>
						{sent ? (
							<>
								<label className='block'>
									Hesabınızın e-posta adresine gönderilen 6 haneli kodu girin.
									Kod 5 dakika geçerlidir.
									<input
										className={STOCK_CONTROL + ' mt-2 block'}
										required
										inputMode='numeric'
										autoComplete='one-time-code'
										pattern='[0-9]{6}'
										maxLength={6}
										value={code}
										onChange={(e) => setCode(e.target.value)}
									/>
								</label>
								<button
									type='button'
									className={button}
									onClick={() => mutation.mutate('code')}
								>
									Yeni kod gönder
								</button>
							</>
						) : (
							<p>Doğrulama kodu hesabınızın e-posta adresine gönderilecek.</p>
						)}
					</>
				) : (
					<>
						{purchase && (
							<BayiPicker id='edit-bayi' value={bayiId} onChange={setBayiId} />
						)}
						{lines.map((line, i) => (
							<div key={line.key} className='flex flex-wrap items-end gap-2'>
								<div className='w-48 text-xs'>
									Ürün
									<PurchaseProductSelect
										id={'type-edit-' + line.key}
										rowNumber={i + 1}
										value={line}
										disabled={mutation.isPending}
										onChange={(choice) => patch(i, choice)}
										excluded={
											purchase ? lines.filter((_, index) => index !== i) : []
										}
									/>
								</div>
								{!purchase && (
									<div className='w-48'>
										<BayiPicker
											id={'edit-supplier-' + line.key}
											label='Tüm bayiler'
											compact
											value={line.bayiId ?? ''}
											onChange={(value: string) => patch(i, { bayiId: value })}
										/>
									</div>
								)}
								<label className='text-xs'>
									Miktar
									<input
										id={'count-edit-' + line.key}
										className={STOCK_CONTROL + ' block w-24'}
										type='number'
										required
										min={line.quantityUnit === 'piece' ? 1 : 0.001}
										step={line.quantityUnit === 'piece' ? 1 : 0.001}
										value={line.quantity}
										onChange={(e) => patch(i, { quantity: e.target.value })}
									/>
								</label>
								<label className='text-xs'>
									Birim
									<select
										className={STOCK_CONTROL + ' block'}
										value={line.quantityUnit}
										onChange={(e) =>
											patch(i, {
												quantityUnit: e.target.value as PurchaseQuantityUnit,
											})
										}
									>
										{Object.entries(PURCHASE_QUANTITY_UNIT_LABELS).map(
											([unit, label]) => (
												<option key={unit} value={unit}>
													{label}
												</option>
											),
										)}
									</select>
								</label>
								<label className='text-xs'>
									Satır toplamı (TL)
									<input
										className={STOCK_CONTROL + ' block w-32'}
										type='number'
										min={0}
										step='0.01'
										required
										value={line.amount}
										onChange={(e) => patch(i, { amount: e.target.value })}
									/>
								</label>
								{lines.length > 1 && (
									<button
										type='button'
										className={button}
										onClick={() =>
											setLines(lines.filter((_, index) => i !== index))
										}
									>
										Satırı kaldır
									</button>
								)}
							</div>
						))}
						<button
							className={button}
							type='button'
							disabled={lines.length >= 200}
							onClick={() =>
								setLines([
									...lines,
									{
										...lines[0],
										key: lines.at(-1)!.key + 1,
										quantity: '1',
										amount: '',
									},
								])
							}
						>
							Satır ekle
						</button>
						<p className='text-sm'>
							Toplam {money(total)} - Miktar değiştiğinde satır toplamını
							kontrol edin.
						</p>
					</>
				)}
				{mutation.error && (
					<p role='alert' className='text-red-500'>
						{purchase && mutation.error.status === 409 && (
							<strong className='block'>Alış/satışta kayıt kontrolü</strong>
						)}
						{mutation.error.message}
					</p>
				)}
				<div className='flex flex-wrap gap-2'>
					<button
						type='submit'
						disabled={!deleting && !changed}
						className={deleting ? danger : button}
					>
						{mutation.isPending
							? 'İşleniyor…'
							: !deleting
								? 'Kaydet'
								: sent
									? 'Kalıcı olarak sil'
									: 'Doğrulama kodu gönder'}
					</button>
					<button type='button' className={button} onClick={close}>
						Vazgeç
					</button>
				</div>
			</fieldset>
			{confirming && (
				<ConfirmDialog
					title={purchase ? 'Alışı düzenle' : 'Satışı düzenle'}
					message={
						<>
							<p>Değişiklikleri kaydetmek istediğinizden emin misiniz?</p>
							<p className='mt-2'>
								Toplam {money(row.total)} → {money(total)}
							</p>
						</>
					}
					confirmLabel='Evet, kaydet'
					cancelLabel='Kapat'
					additionalAction={{
						label: 'Düzenlemeye dön',
						onClick: () => setConfirming(false),
					}}
					onCancel={() => setConfirming(false)}
					onConfirm={() => {
						setConfirming(false);
						if (changed && !mutation.isPending) mutation.mutate('save');
					}}
				/>
			)}
		</form>
	);
}

export function TradeHistory({ kind }: { kind: Kind }) {
	const [page, setPage] = useState(1);
	const [action, setAction] = useState<{
		row: Trade;
		deleting: boolean;
	} | null>(null);
	const query = useQuery<{ rows: Trade[]; more: boolean }, ApiError>({
		queryKey: ['tradeHistory', kind, page],
		queryFn: () => apiFetch(historyUrl(kind), { params: { page } }),
	});
	return (
		<section className='space-y-3 rounded-xl border border-border p-4'>
			<h2 className='font-semibold'>
				{kind === 'purchase' ? 'Alış geçmişi' : 'Satış geçmişi'}
			</h2>
			{query.isPending && <p role='status'>Yükleniyor…</p>}
			{query.error && (
				<p role='alert'>
					{query.error.message}{' '}
					<button className={button} onClick={() => void query.refetch()}>
						Yenile
					</button>
				</p>
			)}
			{query.data?.rows.length === 0 && <p>Bu sayfada kayıt yok.</p>}
			{query.data?.rows.map((row) => (
				<article key={row.id} className='border-t border-border pt-3'>
					<div className='flex flex-wrap items-center gap-2'>
						<div className='min-w-0 flex-1 basis-56'>
							<strong>
								{row.name ?? 'Satış'} - {money(row.total)}
							</strong>
							<p className='text-xs'>
								{new Date(row.createdAt).toLocaleString('tr-TR')} -{' '}
								{row.id.slice(-8)}
							</p>
							<p className='text-sm'>
								{row.lines
									.map(
										(l) =>
											formatPurchaseProduct(l) +
											' × ' +
											l.quantity +
											' ' +
											PURCHASE_QUANTITY_UNIT_LABELS[l.quantityUnit ?? 'piece'],
									)
									.join(', ')}
							</p>
						</div>
						<button
							disabled={!!action}
							className={button}
							onClick={() => setAction({ row, deleting: false })}
						>
							Düzenle
						</button>
						<button
							disabled={!!action}
							className={danger}
							onClick={() => setAction({ row, deleting: true })}
						>
							Sil
						</button>
					</div>
					{action?.row.id === row.id && (
						<TradeAction
							kind={kind}
							row={action.row}
							deleting={action.deleting}
							close={() => setAction(null)}
						/>
					)}
				</article>
			))}
			{action && !query.data?.rows.some((r) => r.id === action.row.id) && (
				<button className={button} onClick={() => setAction(null)}>
					Vazgeç
				</button>
			)}
			{(page > 1 || query.data?.more) && (
				<div className='flex items-center gap-2'>
					<button
						className={button}
						disabled={page === 1 || !!action}
						onClick={() => setPage(page - 1)}
					>
						Önceki
					</button>
					{page}
					<button
						className={button}
						disabled={!query.data?.more || !!action}
						onClick={() => setPage(page + 1)}
					>
						Sonraki
					</button>
				</div>
			)}
		</section>
	);
}
