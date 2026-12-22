import {
	PRICE_UNIT_LABELS,
	PRICE_UNIT_OPTIONS,
} from '../constants/priceUnits.constant';
import type { PriceUnit } from '../schemas/item.schema';
import { HintBox } from './InfoTooltip';
import { flushSync } from 'react-dom';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
	ChevronDown,
	FileDown,
	ListPlus,
	Plus,
	Share2,
	Trash2,
} from 'lucide-react';
import whatsappIcon from '../assets/icons/icons8-whatsapp.svg';
import {
	customerQuote,
	bulkOfferNote,
	memoryQuotes,
	quoteCatalog,
	quotePdf,
	type QuoteDraft,
} from '../helpers/customerQuote';
import type { ProductTypeDefinition } from '../constants/purchaseProducts.constant';
import type { InventoryItemRecord } from '../types';
import {
	createPdfFile,
	downloadPdf,
	downloadPdfFile,
} from '../helpers/pdf.helper';

const pdfName = 'HY-Global-satis-listem.pdf';

const reminderInterval = 3 * 60 * 1000;
function QuoteReminder({
	anchor,
	onOpen,
}: {
	anchor: React.RefObject<HTMLButtonElement | null>;
	onOpen: () => void;
}) {
	const [visible, setVisible] = useState(false);
	const timeout = useRef<number | undefined>(undefined);
	const showReminder = useCallback(() => {
		if (
			document.hidden ||
			document.querySelector('dialog[open], [aria-modal="true"]')
		)
			return;
		window.clearTimeout(timeout.current);
		setVisible(true);
		timeout.current = window.setTimeout(() => setVisible(false), 8000);
	}, []);
	useEffect(() => {
		const interval = window.setInterval(showReminder, reminderInterval);
		function hide() {
			setVisible(false);
		}
		document.addEventListener('visibilitychange', hide);
		return () => {
			window.clearInterval(interval);
			window.clearTimeout(timeout.current);
			document.removeEventListener('visibilitychange', hide);
		};
	}, [showReminder]);
	if (!visible) {
		return import.meta.env.DEV && import.meta.env.MODE === 'dev' ? (
			<button
				type='button'
				className='min-h-8 border-t border-border bg-button-bg px-2 text-xs font-medium hover:bg-button-hover-bg'
				onClick={showReminder}
			>
				Hatırlatmayı göster
			</button>
		) : null;
	}
	return (
		<HintBox
			anchor={anchor}
			label='Fiyat teklifi'
			reminder
			onDismiss={() => setVisible(false)}
		>
			<button
				className='block max-w-56 text-left'
				type='button'
				onClick={onOpen}
			>
				<span className='block font-semibold text-emerald-700 dark:text-emerald-300'>
					Fiyat teklifi alın
				</span>
				Siparişinizi buradan başlatın, ürünlerinizi ekleyip bizden fiyat alın.
			</button>
		</HintBox>
	);
}
const storageKey = 'hy.customerQuote.v1';
function readList(): QuoteDraft {
	try {
		const saved = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
		return Object.fromEntries(
			Object.entries(saved).filter(
				([, value]) =>
					typeof value === 'string' ||
					(value &&
						typeof value === 'object' &&
						'raw' in value &&
						typeof value.raw === 'string' &&
						'unit' in value &&
						typeof value.unit === 'string' &&
						Object.hasOwn(PRICE_UNIT_LABELS, value.unit)),
			),
		) as QuoteDraft;
	} catch {
		return {};
	}
}
export function CustomerQuoteCard({
	items,
	types,
}: {
	items: InventoryItemRecord[];
	types?: Record<string, ProductTypeDefinition>;
}) {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState(readList);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState('');
	const trigger = useRef<HTMLButtonElement>(null);
	const catalog = useMemo(() => quoteCatalog(items, types), [items, types]);
	const memory = useMemo(() => memoryQuotes(catalog), [catalog]);
	const other = useMemo(
		() => catalog.filter((p) => p.requiresMemorySize === false),
		[catalog],
	);
	const [section, setSection] = useState<'memory' | 'other'>('memory');
	const [type, setType] = useState('');
	const memoryTypes = new Map(memory.map((p) => [p.type, p.typeLabel]));
	const selected = memoryTypes.has(type) ? type : memory[0]?.type;
	const sizes = memory.filter((p) => p.type === selected);
	const isOther = other.length > 0 && (section === 'other' || !memory.length);
	const quote = useMemo(
		() => customerQuote([...catalog, ...memory], draft),
		[catalog, memory, draft],
	);
	const [prepared, setPrepared] = useState<{
		quote: typeof quote;
		file: File;
	}>();
	const file = prepared?.quote === quote ? prepared.file : undefined;
	// Prepare before the tap so the native share sheet retains user activation.
	useEffect(() => {
		if (
			!open ||
			!quote.ready ||
			!quote.rows.length ||
			typeof navigator.share !== 'function' ||
			typeof navigator.canShare !== 'function'
		)
			return;
		let cancelled = false;
		const timer = window.setTimeout(async () => {
			try {
				const pdf = await createPdfFile(quotePdf(quote), pdfName);
				if (!cancelled && navigator.canShare({ files: [pdf] }))
					setPrepared({ quote, file: pdf });
			} catch {
				// The download button can still generate a fresh PDF on demand.
			}
		}, 350);
		return () => {
			cancelled = true;
			window.clearTimeout(timer);
		};
	}, [open, quote]);
	async function sharePdf(pdf: File) {
		setBusy(true);
		setError('');
		try {
			await navigator.share({
				files: [pdf],
				title: 'HY Global - Satış listem',
			});
		} catch (cause) {
			if ((cause as { name?: string } | null)?.name !== 'AbortError')
				setError(
					'PDF paylaşılamadı. PDF’yi indirip mesajınıza ekleyebilirsiniz.',
				);
		} finally {
			setBusy(false);
		}
	}
	function add(key: string) {
		const index = quote.rows.length;
		flushSync(() => {
			setDraft({ ...draft, [key]: '1' });
		});
		const input = document.getElementById(
			'quote-quantity-' + index,
		) as HTMLInputElement | null;
		input?.focus();
		input?.select();
	}
	const choiceClass =
		'min-h-8 flex-1 whitespace-nowrap rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-button-hover-bg aria-pressed:border-emerald-700 aria-pressed:bg-emerald-700 aria-pressed:text-white';

	const count = Object.keys(draft).length;
	useEffect(() => {
		try {
			sessionStorage.setItem(storageKey, JSON.stringify(draft));
		} catch {
			/* Browsers can block storage. Keep the in-memory list. */
		}
	}, [draft]);
	function remove(keys: string[]) {
		setDraft((current) =>
			Object.fromEntries(
				Object.entries(current).filter(([key]) => !keys.includes(key)),
			),
		);
	}
	async function download() {
		setBusy(true);
		setError('');
		try {
			if (file) downloadPdfFile(file);
			else await downloadPdf(quotePdf(quote), pdfName);
		} catch {
			setError('PDF hazırlanamadı. Lütfen tekrar deneyin.');
		} finally {
			setBusy(false);
		}
	}
	if (!catalog.length && !count) return null;
	return (
		<aside
			aria-label='Satış listem'
			onKeyDown={(e) => {
				if (e.key === 'Escape') {
					setOpen(false);
					trigger.current?.focus();
				}
			}}
			className={
				'fixed bottom-2 right-2 sm:bottom-4 sm:right-4 z-30 flex max-h-[min(80dvh,520px)] max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl border border-border bg-modal-bg text-sm text-text shadow-2xl ' +
				(open ? 'w-[344px]' : '')
			}
		>
			<button
				type='button'
				ref={trigger}
				aria-expanded={open}
				onClick={() => {
					setOpen(!open);
				}}
				className='flex shrink-0 items-center gap-1.5 bg-emerald-900 px-2.5 py-2 text-left text-white hover:bg-emerald-800'
			>
				<ListPlus size={21} />
				<span className='flex-1 font-semibold'>
					{open || count ? 'Satış listem' : 'Ürünlerimi sat'}
				</span>
				{count > 0 && (
					<span className='rounded-full bg-white/15 px-2 py-0.5 tabular-nums'>
						{count}
					</span>
				)}
				{open && <ChevronDown size={18} />}
			</button>
			{!open && (
				<QuoteReminder
					anchor={trigger}
					onOpen={() => {
						setOpen(true);
						trigger.current?.focus();
					}}
				/>
			)}
			{open && (
				<>
					<div className='min-h-0 overflow-y-auto overscroll-contain p-2'>
						<div
							className='flex flex-wrap gap-1'
							role='group'
							aria-label='Ürün türü'
						>
							{[...memoryTypes].map(([id, name]) => (
								<button
									key={id}
									type='button'
									className={choiceClass}
									aria-pressed={!isOther && selected === id}
									onClick={() => {
										setType(id);
										setSection('memory');
									}}
								>
									{name}
								</button>
							))}
							{other.length > 0 && (
								<button
									type='button'
									className={choiceClass}
									aria-pressed={isOther}
									onClick={() => setSection('other')}
								>
									Diğer ürünler
								</button>
							)}
						</div>
						<div
							className={
								'mt-1 grid max-h-44 gap-1 overflow-y-auto overscroll-contain ' +
								(isOther ? 'grid-cols-2' : 'grid-cols-3')
							}
						>
							{(isOther ? other : sizes).map((p) => {
								const added = Object.hasOwn(draft, p.key);
								return (
									<button
										key={p.key}
										type='button'
										onClick={() => add(p.key)}
										disabled={added}
										className='min-w-0 rounded-md border border-border bg-button-bg px-1.5 py-1 text-left text-xs hover:bg-button-hover-bg disabled:opacity-60'
									>
										<span className='flex items-center justify-between gap-1 font-semibold'>
											<span className='min-w-0 break-words'>
												{isOther ? p.label : p.memoryGb + ' GB'}
											</span>
											{added ? (
												'✓'
											) : (
												<Plus size={13} className='shrink-0' aria-hidden />
											)}
										</span>
										<span className='block break-words text-[11px] leading-tight opacity-85'>
											{p.priceLabel}
										</span>
									</button>
								);
							})}
						</div>
						{!isOther && sizes.some((p) => p.hasExceptions) && (
							<p className='mt-1 text-[11px] opacity-80'>
								Liste fiyatı modele göre değişebilir.
							</p>
						)}
						{quote.missing.length > 0 && (
							<p role='alert' className='mt-3'>
								{quote.missing.length} ürün artık fiyat listesinde yok.{' '}
								<button
									className='underline'
									onClick={() => remove(quote.missing)}
								>
									Listeden çıkar
								</button>
							</p>
						)}
						{quote.rows.length > 0 && (
							<h3 className='sr-only'>Listemdeki ürünler</h3>
						)}
						<ul className='mt-1 divide-y divide-border'>
							{quote.rows.map((row, i) => (
								<li key={row.key} className='py-1'>
									<div className='flex items-center gap-1 tabular-nums'>
										<div className='min-w-0 flex-1 break-words text-xs'>
											<div className='font-semibold'>{row.label}</div>
											<span className='text-[11px] opacity-80'>
												{row.price == null ? '' : row.priceLabel + ' '}
											</span>
											<strong className='whitespace-nowrap'>
												{row.amount}
											</strong>
										</div>
										<div className='flex items-center rounded-lg border border-border bg-button-bg'>
											<input
												id={'quote-quantity-' + i}
												aria-label={row.label + ' miktar'}
												inputMode={
													row.offeredUnit === 'piece' ? 'numeric' : 'decimal'
												}
												aria-invalid={!row.valid}
												className='h-8 w-14 bg-transparent px-1.5 text-base'
												value={row.raw}
												onChange={(e) =>
													setDraft({
														...draft,
														[row.key]: {
															raw: e.target.value,
															unit: row.offeredUnit,
														},
													})
												}
											/>
											<select
												aria-label={row.label + ' birim'}
												className='h-8 w-16 rounded-r-lg border-l border-border bg-button-bg pl-1.5 text-xs pe-5!'
												value={row.offeredUnit}
												onChange={(e) =>
													setDraft({
														...draft,
														[row.key]: {
															raw: row.raw,
															unit: e.target.value as PriceUnit,
														},
													})
												}
											>
												{PRICE_UNIT_OPTIONS.map(({ value }) => (
													<option key={value} value={value}>
														{PRICE_UNIT_LABELS[value]}
													</option>
												))}
											</select>
										</div>
										<button
											type='button'
											aria-label={row.label + ' listeden çıkar'}
											className='rounded-lg p-2 hover:bg-button-hover-bg'
											onClick={() => remove([row.key])}
										>
											<Trash2 size={16} />
										</button>
									</div>
									{row.warning && (
										<p
											role='status'
											className='mt-1 rounded-md bg-amber-100 px-2 py-1 text-xs text-amber-950 dark:bg-amber-200 dark:text-amber-950'
										>
											{row.warning} Bu satır toplama dahil değil.
										</p>
									)}
									{!row.valid && (
										<p
											role='alert'
											className='mt-1 text-xs text-red-600 dark:text-red-300'
										>
											{row.offeredUnit === 'piece'
												? '1 ile 1.000.000 arasında tam sayı girin.'
												: 'En fazla 1.000.000 olacak şekilde pozitif bir miktar girin (en çok 3 ondalık basamak).'}
										</p>
									)}
								</li>
							))}
						</ul>
					</div>
					<p className='shrink-0 bg-emerald-50 px-2 py-1 text-center text-[11px] font-medium text-emerald-900 dark:bg-emerald-900 dark:text-emerald-50'>
						{bulkOfferNote}
					</p>
					{count > 0 && (
						<div className='shrink-0 space-y-1 border-t border-border bg-button-bg px-2 py-1.5'>
							<div className='flex flex-wrap items-baseline justify-between gap-1'>
								<span>{quote.total ? quote.totalLabel : 'Tahmini toplam'}</span>
								<strong aria-live='polite' className='text-base tabular-nums'>
									{quote.ready ? quote.total || 'Fiyat sor' : '—'}
								</strong>
							</div>
							{quote.ready && quote.attach && (
								<p className='text-xs'>
									{file
										? 'Listeniz uzun. PDF’yi WhatsApp üzerinden paylaşabilirsiniz.'
										: 'Listeniz uzun. PDF’yi indirip WhatsApp mesajına ekleyin.'}
								</p>
							)}
							{error && <p role='alert'>{error}</p>}
							<div className='grid grid-cols-2 gap-1.5'>
								<button
									type='button'
									className='flex h-9 items-center justify-center gap-1 rounded-xl border border-border disabled:opacity-50'
									disabled={!quote.ready || busy}
									onClick={() => void download()}
								>
									<FileDown size={16} />
									PDF indir
								</button>
								{file && (
									<button
										type='button'
										className='flex h-9 items-center justify-center gap-1 rounded-xl border border-border disabled:opacity-50'
										disabled={busy}
										onClick={() => void sharePdf(file)}
									>
										<Share2 size={16} /> PDF paylaş
									</button>
								)}
								<a
									href={quote.ready ? quote.href : undefined}
									aria-disabled={!quote.ready}
									target='_blank'
									rel='noopener noreferrer'
									className={`flex min-h-9 items-center justify-center gap-2 rounded-xl bg-emerald-800 px-2 py-1 text-center font-semibold text-white hover:bg-emerald-700 aria-disabled:opacity-50 ${file ? 'col-span-2' : ''}`}
								>
									<img src={whatsappIcon} alt='' className='h-5 w-5 shrink-0' />
									WhatsApp’tan yaz
								</a>
							</div>
						</div>
					)}
				</>
			)}
		</aside>
	);
}
