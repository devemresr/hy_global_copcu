import { CustomerHero } from './component/CustomerHero';
import { InfoTooltip } from './component/InfoTooltip';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import WhatsappIcon from './assets/icons/icons8-whatsapp.svg?react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
	Search,
	CircuitBoard,
	Inbox,
	Trash2,
	Plus,
	Send,
	Phone,
	RefreshCw,
	ChevronLeft,
	ChevronRight,
	ChevronDown,
	History,
	Package,
	CircleCheck,
	Recycle,
} from 'lucide-react';
import { InventoryDataGrid } from './component/InventoryDataGrid';
import { apiFetch, type ApiError } from './hooks/api/core/api-client';

import { ColumnFilterPanel } from './component/paymentCalculator/ColumnFilterPanel';
import { useInventoryColumnFilter } from './hooks/useInventoryColumnFilter';
import { normalizeBayiPhone } from './helpers/bayiPhone.helper';
import { ConfirmDialog } from './component/admin/ConfirmDialog';
const path = '/motherboards';
const requestsPath = path + '/requests';
const labels = { working: 'Sağlam', scrap: 'Hurda' };
function ConditionIcon({ value }: { value: string }) {
	const Icon = value === 'working' ? CircleCheck : Recycle;
	return <Icon size={16} aria-hidden />;
}
function checkPhone(phone: HTMLInputElement) {
	if (normalizeBayiPhone(phone.value).startsWith('+90')) return true;
	phone.setCustomValidity(
		'Geçerli bir Türkiye telefon numarası girin. Örnek: 0532 123 45 67',
	);
	phone.reportValidity();
	return false;
}
type Board = {
	_id: string;
	brand: string;
	model: string;
	condition: keyof typeof labels;
};
type Inquiry = Board & { phone: string; createdAt: string };
const control =
	'min-w-0 w-full rounded-xl border border-border bg-bg px-3 py-2 text-text';
const button =
	'inline-flex items-center justify-center gap-2 rounded-xl bg-text px-4 py-2 font-medium text-bg hover:opacity-90 disabled:opacity-50';
const secondary =
	'inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-bg p-2 text-sm font-medium hover:bg-button-hover-bg disabled:opacity-40';
const panel = 'rounded-2xl border border-border bg-button-bg p-4 md:p-5';
const columns = [
	{ field: 'brand', headerName: 'Marka', width: 105 },
	{ field: 'model', headerName: 'Model', width: 135 },
	{ field: 'condition', headerName: 'Durum', width: 100 },
];
// Keep opaque references only. Request details and phone numbers stay on the server.
const storageKeys = {
	historyKey: 'hy.board.history',
	recovery: 'hy.board.recovery',
};
const temporary = new Map<string, string>();
function readKey(name: keyof typeof storageKeys) {
	const key = storageKeys[name];
	const fallback = temporary.get(key);
	if (fallback) return fallback;
	try {
		const value = localStorage.getItem(key);
		return value && /^[a-f0-9]{64}$/.test(value) ? value : undefined;
	} catch {
		return undefined;
	}
}
function remember(name: keyof typeof storageKeys, value: string) {
	const key = storageKeys[name];
	try {
		localStorage.setItem(key, value);
		temporary.delete(key);
	} catch {
		temporary.set(key, value);
	}
}
function useBoards() {
	return useQuery({
		queryKey: [path],
		queryFn: () => apiFetch<{ boards: Board[] }>(path),
	});
}

function BoardForm({ admin = false }: { admin?: boolean }) {
	const client = useQueryClient();
	const save = useMutation<
		{ historyKey?: string },
		ApiError,
		Record<string, string>
	>({
		mutationFn: (body) =>
			apiFetch(admin ? path : requestsPath, {
				method: 'POST',
				body: admin ? body : { ...body, historyKey: readKey('historyKey') },
			}),
		onSuccess: (result) => {
			if (!admin && result.historyKey)
				remember('historyKey', result.historyKey);
			toast.success(
				admin
					? 'Anakart listeye eklendi.'
					: 'Talebiniz alındı. Anakart temin edildiğinde sizi arayacağız.',
			);
			void client.invalidateQueries({
				queryKey: [admin ? path : requestsPath],
			});
		},
	});
	return (
		<form
			className={panel + ' grid gap-3'}
			onChange={() => {
				if (!save.isPending) save.reset();
			}}
			onSubmit={(e) => {
				e.preventDefault();
				const form = e.currentTarget;
				const phone = form.querySelector<HTMLInputElement>('[name=phone]');
				if (phone && !checkPhone(phone)) return;
				const data = new FormData(form);
				const body = Object.fromEntries(
					Array.from(data, ([k, v]) => [k, String(v).trim()]),
				);
				if (Object.values(body).some((v) => !v)) {
					const input = Array.from(form.querySelectorAll('input')).find(
						(i) => !i.value.trim(),
					);
					input?.focus();
					input?.setCustomValidity('Bu alanı doldurun.');
					input?.reportValidity();
					return;
				}
				save.mutate(body, { onSuccess: () => form.reset() });
			}}
		>
			<h2 className='flex items-center gap-2 text-lg font-semibold'>
				<CircuitBoard size={21} />
				{admin ? 'Anakart ekle' : 'Yeni talep'}
			</h2>
			{!admin && (
				<p>
					Listede olmayan modelleri de talep edebilirsiniz. Stokta bulunan
					ürünlerin fiyat ve satış bilgilerini telefonla ileteceğiz.
				</p>
			)}
			<fieldset
				disabled={save.isPending}
				className={
					'grid items-start gap-3 sm:grid-cols-2 ' +
					(admin ? 'xl:grid-cols-4' : 'xl:grid-cols-5')
				}
			>
				{(!admin ? ['phone', 'brand', 'model'] : ['brand', 'model']).map(
					(name) => (
						<label key={name} className='grid gap-1 text-sm font-medium'>
							{name === 'phone'
								? 'Telefon numarası'
								: name === 'brand'
									? 'Marka'
									: 'Model'}
							<input
								className={control}
								name={name}
								placeholder={
									name === 'phone'
										? '0532 123 45 67'
										: name === 'brand'
											? 'Örn. Samsung'
											: 'Örn. Galaxy S22'
								}
								autoComplete={name === 'phone' ? 'tel' : 'off'}
								type={name === 'phone' ? 'tel' : 'text'}
								required
								maxLength={200}
								onInput={(e) => e.currentTarget.setCustomValidity('')}
							/>
						</label>
					),
				)}
				<fieldset className='min-w-0'>
					<legend className='mb-1 text-sm font-medium'>Anakart durumu</legend>
					<div className='flex gap-1 rounded-xl border border-border bg-bg p-1'>
						{Object.entries(labels).map(([value, label]) => (
							<label
								key={value}
								className='relative flex h-8 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-medium hover:bg-button-hover-bg has-checked:bg-text has-checked:text-bg has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2'
							>
								<input
									className='sr-only'
									type='radio'
									name='condition'
									value={value}
									defaultChecked={!admin && value === 'working'}
									required
								/>
								<ConditionIcon value={value} />
								{label}
							</label>
						))}
					</div>
				</fieldset>
				<button className={button + ' sm:mt-6'}>
					{admin ? <Plus size={18} /> : <Send size={16} />}
					{save.isPending
						? 'Kaydediliyor…'
						: admin
							? 'Listeye ekle'
							: 'Talep gönder'}
				</button>
			</fieldset>
			{save.isError && (
				<p role='alert'>
					{save.error.status === 429
						? 'Çok fazla talep gönderdiniz. Lütfen daha sonra tekrar deneyin.'
						: 'Kaydedilemedi. Lütfen tekrar deneyin.'}
				</p>
			)}
		</form>
	);
}

const normalize = (value: string) =>
	value
		.toLowerCase()
		.replace(/[ıİ]/g, 'i')
		.replace(/[\s\u0307-]/g, '');
function RecoverHistory() {
	const client = useQueryClient();
	const recover = useMutation<{ recovery: string }, ApiError, string>({
		mutationFn: (phone) =>
			apiFetch(requestsPath + '/recover', { method: 'POST', body: { phone } }),
		onSuccess: ({ recovery }) => {
			remember('recovery', recovery);
			return client.invalidateQueries({ queryKey: [requestsPath, 'mine'] });
		},
		gcTime: 0,
	});
	return (
		<form
			className='grid gap-3'
			onSubmit={(e) => {
				e.preventDefault();
				const input = e.currentTarget.querySelector('input')!;
				if (checkPhone(input))
					recover.mutate(input.value, {
						onSuccess: () => {
							input.value = '';
						},
					});
			}}
		>
			<div className='flex flex-wrap items-center justify-between gap-2'>
				<label htmlFor='history-phone' className='text-sm font-semibold'>
					Telefonla geçmişi getir
				</label>
				<div className='flex items-center gap-1 text-xs font-medium'>
					Taleplerimi neden göremiyorum?
					<InfoTooltip
						label='Talep geçmişi hakkında bilgi'
						popupLabel='Taleplerimi neden göremiyorum?'
					>
						Tüm talepleriniz durumlarından bağımsız olarak listelenir. Tarayıcı
						verilerini temizlemek taleplerinizi silmez. Yalnızca bu cihazda
						saklanan erişim bilgisi silinir. Başka bir cihazda veya geçmişinizi
						temizledikten sonra talep oluşturduğunuz telefon numarasını girin.
						Geri getirilen talepler 24 saat boyunca bu tarayıcıda görünür.
					</InfoTooltip>
				</div>
			</div>
			<div className='grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]'>
				<label className={control + ' flex items-center gap-2'}>
					<Phone size={16} aria-hidden />
					<input
						id='history-phone'
						type='tel'
						placeholder='0532 123 45 67'
						required
						maxLength={200}
						autoComplete='tel'
						className='min-w-0 flex-1 bg-transparent'
						onInput={(e) => e.currentTarget.setCustomValidity('')}
					/>
				</label>
				<button className={button} disabled={recover.isPending}>
					<History size={16} />
					Taleplerimi getir
				</button>
			</div>
			{recover.isError && (
				<p role='alert'>
					{recover.error.status === 429
						? 'Çok fazla deneme yaptınız. Lütfen daha sonra tekrar deneyin.'
						: 'Geçmiş yüklenemedi. Lütfen tekrar deneyin.'}
				</p>
			)}
		</form>
	);
}
function RequestHistory() {
	const client = useQueryClient();
	useEffect(() => {
		function sync(event: StorageEvent) {
			if (!event.key || Object.values(storageKeys).includes(event.key))
				void client.invalidateQueries({ queryKey: [requestsPath, 'mine'] });
		}
		window.addEventListener('storage', sync);
		return () => window.removeEventListener('storage', sync);
	}, [client]);
	const history = useQuery({
		queryKey: [requestsPath, 'mine'],
		gcTime: 0,
		queryFn: () =>
			apiFetch<{ requests: Omit<Inquiry, 'phone'>[]; recovered: boolean }>(
				requestsPath + '/mine',
				{
					method: 'POST',
					body: {
						historyKey: readKey('historyKey'),
						recovery: readKey('recovery'),
					},
				},
			),
	});
	const rows = history.data?.requests ?? [];
	return (
		<details className='group overflow-hidden rounded-2xl border border-border bg-button-bg'>
			<summary className='flex cursor-pointer items-center gap-3 p-4 hover:bg-button-hover-bg md:p-5'>
				<History size={20} />
				<span className='font-semibold'>Taleplerim</span>
				<span className='rounded-full border border-border bg-bg px-2.5 py-0.5 text-xs font-semibold tabular-nums'>
					{rows.length}
				</span>
				<ChevronDown
					className='ml-auto transition-transform group-open:rotate-180'
					size={18}
				/>
			</summary>
			<div className='grid gap-4 border-t border-border p-4 md:gap-5 md:p-5'>
				{history.isError ? (
					<p role='alert'>Talepler yüklenemedi.</p>
				) : history.isPending ? (
					<p>Yükleniyor…</p>
				) : !rows.length ? (
					<div className='flex items-center gap-3 rounded-xl border border-dashed border-border p-4 text-sm'>
						<Inbox size={20} />
						{history.data.recovered
							? 'Bu numarayla kayıtlı talep bulunamadı.'
							: 'Bu tarayıcıda görüntülenecek talep yok.'}
					</div>
				) : (
					<div className='max-h-80 overflow-auto rounded-xl border border-border bg-modal-bg text-text'>
						<table
							aria-label='Geçmiş anakart talepleri'
							className='block w-full table-fixed text-left text-sm md:table'
						>
							<thead className='bg-button-focus-bg text-xs text-heading-text max-md:sr-only md:sticky md:top-0 md:z-10'>
								<tr>
									<th scope='col' className='px-4 py-3'>
										Marka
									</th>
									<th scope='col' className='px-4 py-3'>
										Model
									</th>
									<th scope='col' className='w-36 px-4 py-3'>
										Anakart durumu
									</th>
									<th scope='col' className='w-48 px-4 py-3 text-right'>
										Talep tarihi
									</th>
								</tr>
							</thead>
							<tbody className='block divide-y divide-border md:table-row-group'>
								{rows.map((r) => (
									<tr
										key={r._id}
										className='grid grid-cols-2 gap-3 p-4 md:table-row'
									>
										<td className='break-words font-medium md:px-4 md:py-3'>
											<span className='block text-xs opacity-70 md:hidden'>
												Marka
											</span>
											{r.brand}
										</td>
										<td className='break-words font-medium md:px-4 md:py-3'>
											<span className='block text-xs opacity-70 md:hidden'>
												Model
											</span>
											{r.model}
										</td>
										<td className='md:px-4 md:py-3'>
											<span className='block text-xs opacity-70 md:hidden'>
												Anakart durumu
											</span>
											<span className='flex items-center gap-2'>
												<ConditionIcon value={r.condition} />
												{labels[r.condition]}
											</span>
										</td>
										<td className='tabular-nums md:px-4 md:py-3 md:text-right'>
											<span className='block text-xs opacity-70 md:hidden'>
												Talep tarihi
											</span>
											<time dateTime={r.createdAt}>
												{new Date(r.createdAt).toLocaleString('tr-TR', {
													dateStyle: 'medium',
													timeStyle: 'short',
												})}
											</time>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
				<RecoverHistory />
			</div>
		</details>
	);
}
export function MotherboardsPage() {
	const [search, setSearch] = useState('');
	const { data, isError, isPending } = useBoards();
	const boards = data?.boards ?? [];
	const brands = useInventoryColumnFilter('brand', boards);
	const terms = search.split(/\s+/).map(normalize);
	const rows = boards
		.filter(
			(b) =>
				brands.matches(b) &&
				terms.every((t) => normalize(b.brand + ' ' + b.model).includes(t)),
		)
		.map((b) => ({ ...b, condition: labels[b.condition] }));
	return (
		<div className='gc-wrap gc-page gc-boards'>
			<CustomerHero
				label='Anakartlar'
				title='Anakart talebi'
				description='Aradığınız telefon modelini ve anakartın durumunu belirtin. Ürün temin edildiğinde sizi arayalım.'
			/>
			<div className='gc-request'>
				<BoardForm />
				<RequestHistory />
			</div>
			<section className='gc-paper gc-stock space-y-3'>
				<h2 className='flex items-center gap-2 text-lg font-semibold'>
					<Package size={20} />
					Stoktaki anakartlar ({rows.length})
				</h2>
				<label className={'flex items-center gap-2 ' + control}>
					<Search size={18} />
					<input
						type='search'
						aria-label='Anakart ara'
						placeholder='Marka veya model ara'
						className='min-w-0 flex-1'
						value={search}
						onChange={(e) => setSearch(e.target.value)}
					/>
				</label>
				<div className='grid items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]'>
					{brands.hasColumn && (
						<div className='max-h-[60vh] overflow-auto break-words rounded-xl'>
							<ColumnFilterPanel
								label='Telefon markası'
								uniqueValues={brands.uniqueValues}
								selectedValues={brands.selectedValues}
								valueCounts={brands.valueCounts}
								onChange={brands.setSelectedValues}
							/>
						</div>
					)}
					{isPending ? (
						<p>Yükleniyor…</p>
					) : isError ? (
						<p role='alert'>Liste yüklenemedi.</p>
					) : rows.length ? (
						<InventoryDataGrid rowData={rows} columnDefs={columns} />
					) : (
						<p className={panel}>
							Listede uygun anakart bulunamadı. Yine de talep gönderebilirsiniz.
						</p>
					)}
				</div>
			</section>
		</div>
	);
}

export function motherboardWhatsApp(
	board: Board,
	phone: string,
	stock: Board[],
) {
	const number = normalizeBayiPhone(phone);
	if (!number.startsWith('+90')) return;
	const available = stock.some(
		(item) =>
			item.condition === board.condition &&
			normalize(item.brand) === normalize(board.brand) &&
			normalize(item.model) === normalize(board.model),
	);
	const product = [board.brand, board.model].join(' ').replace(/\s+/g, ' ');
	const condition = labels[board.condition].toLocaleLowerCase('tr');
	const message =
		`Merhaba, HY Global Çöpçü’den yazıyoruz. ${product} için talep ettiğiniz ${condition} anakart ` +
		(available
			? 'şu anda stoklarımızda mevcut. Fiyat ve teslimat bilgilerini paylaşmamızı ister misiniz?'
			: 'şu anda stok listemizde görünmüyor. Talebiniz kayıtlı, temin ettiğimizde size haber vereceğiz.');
	return (
		'https://wa.me/' + number.slice(1) + '?text=' + encodeURIComponent(message)
	);
}

function BoardRow({
	board,
	date,
	phone,
	whatsapp,
	onDelete,
}: {
	board: Board;
	date?: string;
	phone?: string;
	whatsapp?: string;
	onDelete?: () => void;
}) {
	return (
		<div className='flex items-center gap-3 px-1 py-3'>
			<div className='min-w-0 flex-1 break-words'>
				<div className='flex flex-wrap items-center gap-2'>
					<strong className='break-all'>
						{board.brand} {board.model}
					</strong>
					<span className='inline-flex items-center gap-1.5 text-sm opacity-80'>
						<ConditionIcon value={board.condition} />
						{labels[board.condition]}
					</span>
				</div>
				{date && (
					<time className='text-xs opacity-70'>
						{new Date(date).toLocaleString('tr-TR')}
					</time>
				)}
				{phone && (
					<div className='mt-1 flex items-center gap-2 text-sm tabular-nums'>
						<Phone size={15} />
						{phone}
					</div>
				)}
			</div>
			{whatsapp && (
				<a
					href={whatsapp}
					target='_blank'
					rel='noopener noreferrer'
					className={secondary}
					aria-label={
						board.brand +
						' ' +
						board.model +
						' stok bilgisini WhatsApp’ta hazırla'
					}
					title='WhatsApp’ta stok mesajı hazırla'
				>
					<WhatsappIcon className='h-5 w-5' aria-hidden />
					<span className='hidden sm:inline'>WhatsApp</span>
				</a>
			)}
			{onDelete && (
				<button
					type='button'
					onClick={onDelete}
					aria-label={board.brand + ' ' + board.model + ' stoktan sil'}
					title='Stoktan sil'
					className={secondary}
				>
					<Trash2 size={17} />
				</button>
			)}
		</div>
	);
}
function BoardManagement() {
	const boards = useBoards();
	const inventory = boards.data?.boards;
	const [page, setPage] = useState(1);
	const client = useQueryClient();
	const requests = useQuery({
		queryKey: [requestsPath, page],
		gcTime: 0,
		queryFn: () =>
			apiFetch<{ requests: Inquiry[]; more: boolean }>(requestsPath, {
				params: { page },
			}),
	});
	const remove = useMutation({
		mutationFn: (id: string) => apiFetch(path + '/' + id, { method: 'DELETE' }),
		onSuccess: () => client.invalidateQueries({ queryKey: [path] }),
	});

	const [target, setTarget] = useState<Board | null>(null);
	return (
		<div className='mt-5 space-y-5'>
			<BoardForm admin />
			<div className='grid items-start gap-4 lg:grid-cols-2'>
				<section className='min-w-0 rounded-2xl border border-border p-4'>
					<h3 className='flex h-10 items-center gap-2 font-semibold'>
						<Package size={19} />
						Stoktaki anakartlar ({boards.data?.boards.length ?? 0})
					</h3>
					{boards.isError || remove.isError ? (
						<p role='alert'>Stok işlemi başarısız.</p>
					) : null}
					{boards.isPending && <p>Yükleniyor…</p>}
					{boards.data?.boards.length === 0 && (
						<p className={panel}>Henüz anakart eklenmedi.</p>
					)}
					<div className='max-h-[32rem] divide-y divide-border overflow-auto'>
						{boards.data?.boards.map((b) => (
							<BoardRow key={b._id} board={b} onDelete={() => setTarget(b)} />
						))}
					</div>
				</section>
				<section className='min-w-0 rounded-2xl border border-border p-4'>
					<div className='flex items-center justify-between gap-2'>
						<h3 className='flex items-center gap-2 font-semibold'>
							<Inbox size={19} />
							Gelen talepler
						</h3>
						<button
							className={secondary}
							disabled={requests.isFetching}
							onClick={() => void requests.refetch()}
						>
							<RefreshCw
								size={16}
								className={requests.isFetching ? 'animate-spin' : ''}
							/>
							Yenile
						</button>
					</div>
					{requests.isError ? (
						<p role='alert'>Talepler yüklenemedi.</p>
					) : requests.isPending ? (
						<p>Yükleniyor…</p>
					) : !requests.data.requests.length ? (
						<p className={panel}>Henüz talep yok.</p>
					) : (
						<div className='max-h-[32rem] divide-y divide-border overflow-auto'>
							{requests.data.requests.map((r) => (
								<BoardRow
									key={r._id}
									board={r}
									date={r.createdAt}
									phone={r.phone}
									whatsapp={
										inventory && !boards.isError
											? motherboardWhatsApp(r, r.phone, inventory)
											: undefined
									}
								/>
							))}
						</div>
					)}
					{(page > 1 || requests.data?.more) && (
						<div className='flex items-center justify-between gap-2 border-t border-border pt-3'>
							<button
								disabled={page === 1}
								className={secondary}
								onClick={() => setPage(page - 1)}
							>
								<ChevronLeft size={16} />
								Önceki
							</button>
							{page}
							<button
								disabled={!requests.data?.more}
								className={secondary}
								onClick={() => setPage(page + 1)}
							>
								Sonraki
								<ChevronRight size={16} />
							</button>
						</div>
					)}
				</section>
			</div>
			{target && (
				<ConfirmDialog
					title='Anakart stoktan silinsin mi?'
					message={
						target.brand +
						' ' +
						target.model +
						' (' +
						labels[target.condition] +
						') listeden kaldırılacak. Müşteri talepleri korunacak.'
					}
					confirmLabel='Stoktan sil'
					confirmDisabled={remove.isPending}
					onCancel={() => setTarget(null)}
					onConfirm={() =>
						remove.mutate(target._id, { onSettled: () => setTarget(null) })
					}
				/>
			)}
		</div>
	);
}
export function MotherboardPanel() {
	const [open, setOpen] = useState(false);
	return (
		<details
			className='group my-5 rounded-2xl border border-border p-4 text-text'
			onToggle={(e) => setOpen(e.currentTarget.open)}
		>
			<summary className='flex items-center gap-3 cursor-pointer text-lg font-semibold'>
				<CircuitBoard size={23} />
				Anakart stoku ve talepler
				<ChevronDown className='ml-auto group-open:rotate-180' />
			</summary>
			{open && <BoardManagement />}
		</details>
	);
}
