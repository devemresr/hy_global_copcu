import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { ModalCloseButton } from './ModalCloseButton';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { Link } from 'react-router';
import {
	ArrowRight,
	ArrowUpDown,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	ChevronsLeft,
	ChevronsRight,
	CircleHelp,
	CircuitBoard,
	Cpu,
} from 'lucide-react';
import type { InventoryItemRecord, ExcelRow } from '../types';
import { PAGE_PATHS } from '../constants/pagePaths.constant';
import {
	depolamaComparator,
	depolamaValueFormatter,
	fiyatComparator,
	ramComparator,
} from '../constants/columnDefinitons.constant';
import { useInventoryColumnFilter } from '../hooks/useInventoryColumnFilter';
import {
	FuseSearchBox,
	type FuseSearchBoxHandle,
	type FuseSearchResults,
} from './FuseSearchBox';
import { HighlightCellRenderer } from './HighlightCellRenderer';
import { InfoTooltip } from './InfoTooltip';
import { PRICE_UNIT_LABELS } from '../constants/priceUnits.constant';
import { CustomerHero } from './CustomerHero';

const pageSize = 12;
const columns = {
	model: 'Model kodu',
	uretici: 'Üretici',
	bellekTipi: 'Bellek tipi',
	depolama: 'Kapasite',
	fiyat: 'Alım fiyatı',
};
type Field = keyof typeof columns;
function compare(a: InventoryItemRecord, b: InventoryItemRecord, field: Field) {
	if (field === 'depolama')
		return depolamaComparator(a.depolama, b.depolama, { data: a }, { data: b });
	if (field === 'fiyat')
		return fiyatComparator(a.fiyat, b.fiyat, { data: a }, { data: b });
	return (a[field] ?? '').localeCompare(b[field] ?? '', 'tr', {
		numeric: true,
	});
}
function storage(row: ExcelRow) {
	return typeof row.depolama === 'number'
		? row.depolama + ' ' + (row.depolamaBirimi ?? 'GB')
		: null;
}

export function CustomerCatalog({
	items,
	loading,
}: {
	items: InventoryItemRecord[];
	loading: boolean;
}) {
	const rows: ExcelRow[] = items;
	const input = useRef<FuseSearchBoxHandle>(null);
	const catalog = useRef<HTMLElement>(null);
	const [matches, setMatches] = useState<FuseSearchResults>(null);
	const [page, setPage] = useState(1);
	const [sort, setSort] = useState<{
		field: Field;
		descending: boolean;
	} | null>(null);
	const [detail, setDetail] = useState<InventoryItemRecord | null>(null);
	const [menu, setMenu] = useState('');
	const filters = useRef<HTMLDivElement>(null);
	useEffect(() => {
		if (!menu) return;
		// A label can blur the trigger before its checkbox receives the click.
		function closeOutside(event: Event) {
			if (
				event.target instanceof Node &&
				!filters.current?.contains(event.target)
			)
				setMenu('');
		}
		document.addEventListener('pointerdown', closeOutside, true);
		document.addEventListener('focusin', closeOutside);
		return () => {
			document.removeEventListener('pointerdown', closeOutside, true);
			document.removeEventListener('focusin', closeOutside);
		};
	}, [menu]);
	const ready = items.length > 0;
	useLayoutEffect(() => {
		if (ready && document.activeElement === document.body)
			input.current?.focus({ preventScroll: true });
	}, [ready]);
	const onResults = useCallback((results: FuseSearchResults) => {
		setMatches(results);
		setPage(1);
	}, []);
	const type = useInventoryColumnFilter('bellekTipi', rows, ramComparator);
	const size = useInventoryColumnFilter('depolama', rows, ramComparator, {
		getValue: storage,
	});
	const results =
		matches === null
			? items.map((item, index) => ({ item, index, hit: undefined }))
			: matches.flatMap((hit) => {
					const item = items[hit.refIndex];
					return item === hit.item ? [{ item, index: hit.refIndex, hit }] : [];
				});
	const filtered = results.filter(
		({ item }) => type.matches(item) && size.matches(item),
	);
	if (sort)
		filtered.sort(
			(a, b) =>
				compare(a.item, b.item, sort.field) * (sort.descending ? -1 : 1),
		);
	const total = Math.max(1, Math.ceil(filtered.length / pageSize));
	const current = Math.min(page, total);
	const offset = (current - 1) * pageSize;
	function go(n: number) {
		setPage(n);
		catalog.current?.scrollIntoView({ block: 'start' });
	}
	return (
		<>
			<CustomerHero
				label='Hurda anakart alımı'
				title='Anakartınız ne kadar eder?'
				description='Bellek çipinin üzerindeki kodu yazın, kapasiteyi ve alım fiyatını öğrenin.'
			>
				<form
					className='gc-search'
					onSubmit={(e) => {
						e.preventDefault();
						go(1);
					}}
				>
					<FuseSearchBox
						ref={input}
						rows={rows}
						onResultsChange={onResults}
						placeholder='Anakartın üzerindeki kodu girin'
					/>
					<button className='gc-action'>
						Ara <ArrowRight size={17} />
					</button>
				</form>
				<div className='gc-help'>
					<Link to={PAGE_PATHS.INFO}>
						<CircleHelp size={17} /> Kodu nasıl bulurum?
					</Link>
					<Link to={PAGE_PATHS.MOTHERBOARDS}>
						<CircuitBoard size={19} /> Sağlam veya hurda anakart talep edin{' '}
						<ArrowRight size={16} />
					</Link>
				</div>
			</CustomerHero>
			<section ref={catalog} className='gc-catalog'>
				<div className='gc-bar'>
					<h2>
						Bellek kataloğu{' '}
						<small aria-live='polite'>
							{filtered.length.toLocaleString('tr-TR')} model
						</small>
					</h2>
					<label className='gc-mobile-sort'>
						<ArrowUpDown size={17} />
						<select
							aria-label='Sıralama'
							value={sort ? sort.field + Number(sort.descending) : ''}
							onChange={(e) => {
								const value = e.target.value;
								setPage(1);
								setSort(
									value
										? {
												field: value.slice(0, -1) as Field,
												descending: value.endsWith('1'),
											}
										: null,
								);
							}}
						>
							<option value=''>Varsayılan sıralama</option>
							{Object.entries(columns).map(([field, label]) => (
								<optgroup label={label} key={field}>
									<option value={field + '0'}>{label} ↑</option>
									<option value={field + '1'}>{label} ↓</option>
								</optgroup>
							))}
						</select>
					</label>
					<div
						className='gc-filters'
						ref={filters}
						onKeyDown={(e) => {
							if (e.key === 'Escape') setMenu('');
						}}
					>
						{[type, size].map((f) => {
							const all = f.uniqueValues.every((v) =>
								f.selectedValues.has(v.toLowerCase()),
							);
							const label = f === type ? 'Bellek tipi' : 'Kapasite';
							return (
								<div key={f.field}>
									<button
										type='button'
										aria-expanded={menu === f.field}
										onClick={() => setMenu(menu === f.field ? '' : f.field)}
									>
										{all
											? f === type
												? 'Tüm bellek tipleri'
												: 'Tüm kapasiteler'
											: label + ' (' + f.selectedValues.size + ')'}
										<ChevronDown size={16} />
									</button>
									{menu === f.field && (
										<fieldset className='gc-options' aria-label={label}>
											{f === size && (
												<legend className='gc-capacity-label'>
													{columns.depolama}
												</legend>
											)}
											<label>
												<input
													type='checkbox'
													checked={all}
													onChange={() => {
														f.setSelectedValues(
															new Set(
																all
																	? []
																	: f.uniqueValues.map((v) => v.toLowerCase()),
															),
														);
														setPage(1);
													}}
												/>
												Tümünü seç
											</label>
											{f.uniqueValues.map((v) => {
												const key = v.toLowerCase();
												return (
													<label key={key}>
														<input
															type='checkbox'
															checked={f.selectedValues.has(key)}
															onChange={(e) => {
																const next = new Set(f.selectedValues);
																if (e.target.checked) next.add(key);
																else next.delete(key);
																f.setSelectedValues(next);
																setPage(1);
															}}
														/>
														{v} ({f.valueCounts.get(key)})
													</label>
												);
											})}
										</fieldset>
									)}
								</div>
							);
						})}
					</div>
				</div>

				<div className='gc-table'>
					<table aria-label='Bellek kataloğu'>
						<thead>
							<tr>
								{(Object.keys(columns) as Field[]).map((field) => (
									<th
										key={field}
										aria-sort={
											sort?.field === field
												? sort.descending
													? 'descending'
													: 'ascending'
												: 'none'
										}
									>
										<button
											onClick={() => {
												setPage(1);
												setSort(
													sort?.field !== field
														? { field, descending: false }
														: sort.descending
															? null
															: { field, descending: true },
												);
											}}
										>
											{columns[field]}
											{sort?.field === field ? (
												sort.descending ? (
													' ↓'
												) : (
													' ↑'
												)
											) : (
												<ArrowUpDown size={13} />
											)}
										</button>
									</th>
								))}
							</tr>
						</thead>
						<tbody>
							{filtered
								.slice(offset, offset + pageSize)
								.map(({ item, index, hit }) => (
									<tr
										key={index}
										onClick={(e) => {
											if (!(e.target as Element).closest('button'))
												setDetail(item);
										}}
									>
										<td>
											<Cpu size={17} />
											<span>
												<HighlightCellRenderer
													value={item.model}
													data={hit}
													colDef={{ field: 'model' }}
												/>
											</span>
											{item.tooltipText?.trim() && (
												<InfoTooltip label={item.model + ' model bilgisi'}>
													{item.tooltipText}
												</InfoTooltip>
											)}
										</td>
										<td>{item.uretici || '—'}</td>
										<td>
											<span
												className='gc-type'
												data-type={item.bellekTipi?.toUpperCase()}
											>
												{item.bellekTipi?.replace(/^E(MMC|MCP)$/, 'e$1') || '—'}
											</span>
										</td>
										<td>
											<span className='gc-capacity-label'>
												{columns.depolama}
											</span>
											{depolamaValueFormatter({
												value: item.depolama,
												data: item,
											}) || '—'}
										</td>
										<td>
											{item.fiyat == null ? (
												'—'
											) : (
												<>
													{item.fiyat.toLocaleString('tr-TR')}{' '}
													{item.paraBirimi === 'TRY' ? '₺' : item.paraBirimi}{' '}
													<small>
														/ {PRICE_UNIT_LABELS[item.fiyatBirimi ?? 'piece']}
													</small>
												</>
											)}
											<button
												aria-label={item.model + ' ayrıntıları'}
												onClick={() => setDetail(item)}
											>
												<ChevronRight size={19} />
											</button>
										</td>
									</tr>
								))}
						</tbody>
					</table>
					{!filtered.length && (
						<p className='p-6'>
							{loading
								? 'Ürünler yükleniyor…'
								: 'Eşleşme bulunamadı. Model kodunu ve filtreleri kontrol edin.'}
						</p>
					)}
					{total > 1 && (
						<nav className='gc-pages' aria-label='Katalog sayfaları'>
							<button
								disabled={current === 1}
								onClick={() => go(1)}
								aria-label='İlk sayfa'
							>
								<ChevronsLeft />
							</button>
							<button
								disabled={current === 1}
								onClick={() => go(current - 1)}
								aria-label='Önceki sayfa'
							>
								<ChevronLeft />
							</button>
							<span aria-live='polite'>
								{current} / {total}
							</span>
							<button
								disabled={current === total}
								onClick={() => go(current + 1)}
								aria-label='Sonraki sayfa'
							>
								<ChevronRight />
							</button>
							<button
								disabled={current === total}
								onClick={() => go(total)}
								aria-label='Son sayfa'
							>
								<ChevronsRight />
							</button>
						</nav>
					)}
				</div>
			</section>
			{detail && <CatalogDetail item={detail} close={() => setDetail(null)} />}
		</>
	);
}

function CatalogDetail({
	item,
	close,
}: {
	item: InventoryItemRecord;
	close: () => void;
}) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [quantity, setQuantity] = useState('1');
	const dismiss = useModalDismiss(close);
	useLayoutEffect(() => {
		const el = dialog.current;
		el?.showModal();
		return () => el?.close();
	}, []);
	const unit = item.fiyatBirimi ?? 'piece';
	const amount = Number(quantity);
	const valid =
		amount > 0 &&
		Number.isFinite(amount) &&
		(unit !== 'piece' || Number.isInteger(amount));
	const currency = item.paraBirimi === 'TRY' ? '₺' : item.paraBirimi;
	return (
		<dialog
			ref={dialog}
			{...dismiss}
			aria-labelledby='gc-model'
			className='gc-paper gc-detail'
		>
			<header>
				<h2 id='gc-model'>{item.model}</h2>
				<ModalCloseButton onClick={close} />
			</header>
			<p>
				{[
					item.uretici,
					item.bellekTipi,
					depolamaValueFormatter({ value: item.depolama, data: item }),
					item.ram,
				]
					.filter(Boolean)
					.join(' · ')}
			</p>
			{item.tooltipText && <p>{item.tooltipText}</p>}
			{item.fiyat != null && (
				<>
					<p>
						{item.fiyat.toLocaleString('tr-TR')} {currency} /{' '}
						{PRICE_UNIT_LABELS[unit]}
					</p>
					<label>
						{unit === 'piece' ? 'Adet' : 'Ağırlık (' + unit + ')'}
						<input
							type='number'
							min={unit === 'piece' ? 1 : 0}
							step={unit === 'piece' ? 1 : 'any'}
							value={quantity}
							onChange={(e) => setQuantity(e.target.value)}
						/>
					</label>
					<div>
						Tahmini tutar{' '}
						<output>
							{valid && Number.isFinite(amount * item.fiyat)
								? (amount * item.fiyat).toLocaleString('tr-TR', {
										maximumFractionDigits: 2,
									}) +
									' ' +
									currency
								: '—'}
						</output>
					</div>
				</>
			)}
			<Link to={PAGE_PATHS.PRICING} className='gc-action'>
				Alım fiyatlarını incele <ArrowRight size={18} />
			</Link>
		</dialog>
	);
}
