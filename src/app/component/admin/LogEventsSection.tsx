import { PartyName } from './PartyName';
import { useBayiler } from '../../hooks/api/endpoints/useBayiler';
import { useInvestors } from '../../hooks/api/endpoints/useInvestors';
import { STOCK_CONTROL } from '../../constants/stockStyles.constant';
import { AdminCollapseButton } from './AdminCollapseHeading';
import { useState } from 'react';
import {
	Plus,
	Pencil,
	Trash2,
	Layers,
	Wrench,
	Megaphone,
	CaseSensitive,
	type LucideIcon,
} from 'lucide-react';
import {
	useGetLogEvents,
	type LogEntityType,
	type LogEventDto,
	type LogEventFieldChange,
} from '../../hooks/api/endpoints/useLogEvents';
import { FIELD_REGISTRY } from '../../constants/fieldRegistry.constant';
import { PUBLIC_PAGES } from '../../constants/publicPages.constant';
import { DisplayValue } from './DisplayValue';
import { Pagination } from './Pagination';

// Items and site settings log to the same collection (see the server's
// LogEvent model comment), so this covers both action sets rather than
// assuming every entry is an item edit.
const ACTION_LABELS: Record<string, string> = {
	'stock:conversion_create': 'Stok birimi dönüştürüldü',
	'bayi:create': 'Bayi eklendi',
	'bayi:update': 'Bayi güncellendi',
	'finance:investor_create': 'Yatırımcı eklendi',
	'finance:investor_update': 'Yatırımcı güncellendi',
	'finance:entry_create': 'Gelir / gider eklendi',
	'finance:entry_void': 'Gelir / gider iptal edildi',
	'finance:category_create': 'Bakiye alt türü eklendi',
	'finance:category_update': 'Bakiye alt türü güncellendi',
	'stock:purchase_create': 'Alım / stok girişi kaydedildi',
	'stock:purchase_update': 'Alış düzenlendi',
	'stock:purchase_delete': 'Alış silindi',
	'stock:sale_update': 'Satış düzenlendi',
	'stock:sale_delete': 'Satış silindi',
	'stock:restock_complete': 'Tam satış kaydedildi',
	'stock:restock_partial': 'Kısmi satış kaydedildi',
	'stock:price_update': 'Satış fiyatı güncellendi',
	'items:add_rule': 'Kural oluşturuldu',
	'items:edit_rule': 'Kural güncellendi',
	'items:delete_rule': 'Kural silindi',
	'items:create': 'Ürün oluşturuldu',
	'items:update': 'Ürün güncellendi',
	'items:delete': 'Ürün silindi',
	'site:maintenance_update': 'Bakım modu güncellendi',
	'site:notice_update': 'Duyuru güncellendi',
	'site:promotion_update': 'Tanıtım güncellendi',
};

// Site-settings changes get their own kinds (and colors) so they stand out
// from routine catalog edits.
type ActionKind = 'create' | 'update' | 'delete' | 'maintenance' | 'notice';

const ACTION_KIND: Record<string, ActionKind> = {
	'stock:conversion_create': 'update',
	'bayi:create': 'create',
	'bayi:update': 'update',
	'finance:investor_create': 'create',
	'finance:investor_update': 'update',
	'finance:entry_create': 'create',
	'finance:entry_void': 'delete',
	'finance:category_create': 'create',
	'finance:category_update': 'update',
	'stock:purchase_create': 'create',
	'stock:purchase_update': 'update',
	'stock:purchase_delete': 'delete',
	'stock:sale_update': 'update',
	'stock:sale_delete': 'delete',
	'stock:restock_complete': 'create',
	'stock:restock_partial': 'create',
	'stock:price_update': 'update',
	'items:add_rule': 'create',
	'items:edit_rule': 'update',
	'items:delete_rule': 'delete',
	'items:create': 'create',
	'items:update': 'update',
	'items:delete': 'delete',
	'site:maintenance_update': 'maintenance',
	'site:notice_update': 'notice',
	'site:promotion_update': 'notice',
};

const ACTION_STYLE: Record<ActionKind, { icon: LucideIcon; badge: string }> = {
	create: {
		icon: Plus,
		badge: 'bg-green-500/15 text-green-600 dark:text-green-400',
	},
	update: {
		icon: Pencil,
		badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
	},
	delete: {
		icon: Trash2,
		badge: 'bg-red-500/15 text-red-600 dark:text-red-400',
	},
	maintenance: {
		icon: Wrench,
		badge: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-400',
	},
	notice: {
		icon: Megaphone,
		badge: 'bg-teal-500/15 text-teal-600 dark:text-teal-400',
	},
};

const SITE_ENTITY_TYPES: LogEntityType[] = [
	'site_maintenance',
	'site_notice',
	'site_promotion',
];

const SITE_FIELD_LABELS: Record<string, string> = {
	brandLabel: 'Üst marka yazısı',
	title: 'Başlık',
	tagline: 'Kısa tanıtım yazısı',
	description: 'Açıklama',
	showEveryVisit: 'Her ziyarette göster',
	enabled: 'Durum',
	message: 'Mesaj',
	from: 'Başlangıç',
	until: 'Bitiş',
	type: 'Tür',
	pages: 'Sayfalar',
	dismissible: 'Ziyaretçi kapatabilir',
};

const PAGE_LABELS: Record<string, string> = Object.fromEntries(
	PUBLIC_PAGES.map((page) => [page.path, page.label]),
);

// Site-settings values are stored raw (booleans, ISO dates, comma-joined
// paths) - this turns them into what the admin panel shows.
function formatSiteValue(
	field: string,
	value: LogEventFieldChange['newValue'],
): string | null {
	switch (field) {
		case 'enabled':
			return value ? 'Açık' : 'Kapalı';
		case 'dismissible':
			return value ? 'Evet' : 'Hayır';
		case 'from':
			return value ? new Date(String(value)).toLocaleString('tr-TR') : 'Hemen';
		case 'until':
			return value
				? new Date(String(value)).toLocaleString('tr-TR')
				: 'Süresiz';
		case 'type':
			return value === 'warning' ? 'Uyarı' : 'Bilgi';
		case 'pages':
			return value
				? String(value)
						.split(', ')
						.map((path) => PAGE_LABELS[path] ?? path)
						.join(', ')
				: 'Tüm sayfalar';
		default:
			return value === null ? null : String(value);
	}
}

function formatValue(
	event: LogEventDto,
	field: string,
	value: LogEventFieldChange['newValue'],
): string | number | null {
	if (SITE_ENTITY_TYPES.includes(event.entityType)) {
		return formatSiteValue(field, value);
	}
	return typeof value === 'boolean' ? String(value) : value;
}

// A toggled `enabled` reads better as "opened"/"closed" than "updated".
function actionLabel(event: LogEventDto): string {
	const enabled = event.fields.find((f) => f.field === 'enabled');
	if (enabled && SITE_ENTITY_TYPES.includes(event.entityType)) {
		const subject =
			event.entityType === 'site_maintenance' ? 'Bakım modu' : 'Duyuru';
		return `${subject} ${enabled.newValue ? 'açıldı' : 'kapatıldı'}`;
	}
	return ACTION_LABELS[event.action] ?? event.action;
}

const LOG_FILTERS: { types: LogEntityType[]; label: string }[] = [
	{ types: ['bayi'], label: 'Bayiler' },
	{
		types: ['finance_entry', 'finance_category', 'investor'],
		label: 'Bakiye işlemleri',
	},
	{
		types: [
			'stock_restock',
			'stock_price',
			'stock_purchase',
			'stock_conversion',
		],
		label: 'Stok işlemleri',
	},
	{ types: ['item_rule'], label: 'Kurallar' },
	{ types: ['item'], label: 'Ürünler' },
	{ types: ['site_maintenance'], label: 'Bakım modu' },
	{ types: ['site_notice'], label: 'Duyuru' },
	{ types: ['site_promotion'], label: 'Tanıtım' },
];

// A field outside FIELD_REGISTRY (none currently, but any future one) falls
// back to its raw name instead of throwing.
function fieldLabel(field: string, entityType?: LogEntityType): string {
	if (entityType === 'bayi')
		return (
			(
				{ name: 'Bayi adı', phone: 'Telefon numarası' } as Record<
					string,
					string
				>
			)[field] ?? field
		);
	if (
		entityType === 'finance_entry' ||
		entityType === 'finance_category' ||
		entityType === 'investor'
	)
		return (
			(
				{
					amount: 'Tutar (TL)',
					investor: 'Yatırımcı',
					name: 'Yatırımcı adı',
					phone: 'Telefon numarası',
					description: 'Açıklama',
					group: 'Ana tür',
				} as Record<string, string>
			)[field] ?? field
		);
	if (
		entityType === 'stock_restock' ||
		entityType === 'stock_price' ||
		entityType === 'stock_purchase' ||
		entityType === 'stock_conversion'
	)
		return (
			(
				{
					bayiName: 'Bayi',
					totalPurchaseCost: 'Toplam alış maliyeti (TL)',
					operationId: 'İşlem kimliği',
					totalRevenue: 'Toplam satış geliri (TL)',
					costOfGoods: 'Satılan ürün maliyeti (TL)',
					sellingPrice: 'Satış fiyatı (TL)',
				} as Record<string, string>
			)[field] ?? field
		);
	if (entityType && SITE_ENTITY_TYPES.includes(entityType)) {
		return SITE_FIELD_LABELS[field] ?? field;
	}
	return (
		(FIELD_REGISTRY as Record<string, { label: string } | undefined>)[field]
			?.label ?? field
	);
}

// A cluster of adjacent entries from the same admin, setting the same field
// to the same value, within a tight time window is what a bulk edit's log
// looked like before the server started tagging bulk rows with a shared
// batchId (see listLogEvents/LogEvent's own comments) - kept here only as a
// fallback for rows recorded before that existed, which have no batchId to
// group by. A coincidence of that size happening within BULK_GROUP_WINDOW_MS
// of each other is vanishingly unlikely, so MIN_BULK_GROUP_SIZE+ of them is
// treated as one bulk event instead of that many separate ones.
const BULK_GROUP_WINDOW_MS = 15_000;
const MIN_BULK_GROUP_SIZE = 3;

type LogGroup =
	| { kind: 'single'; event: LogEventDto }
	| { kind: 'bulk'; events: LogEventDto[] };

function groupLogEvents(events: LogEventDto[]): LogGroup[] {
	const groups: LogGroup[] = [];
	const seenBatchIds = new Set<string>();
	let i = 0;

	while (i < events.length) {
		const event = events[i];

		// The server groups a bulk edit's rows under one batchId (see
		// listLogEvents), so this is exact - a single-row "batch" (every
		// matched row filtered down to no actual change but one) still renders
		// as a plain single entry since there's nothing to collapse.
		if (event.batchId) {
			if (seenBatchIds.has(event.batchId)) {
				i += 1;
				continue;
			}
			seenBatchIds.add(event.batchId);
			const batchEvents = events.filter((e) => e.batchId === event.batchId);
			groups.push(
				batchEvents.length > 1
					? { kind: 'bulk', events: batchEvents }
					: { kind: 'single', event: batchEvents[0] },
			);
			i += 1;
			continue;
		}

		const field = event.fields.length === 1 ? event.fields[0] : null;
		if (event.action !== 'items:update' || !field) {
			groups.push({ kind: 'single', event });
			i += 1;
			continue;
		}

		const startTime = new Date(event.createdAt).getTime();
		let j = i + 1;
		while (j < events.length) {
			const next = events[j];
			const nextField = next.fields.length === 1 ? next.fields[0] : null;
			const sameChange =
				!next.batchId &&
				next.action === event.action &&
				next.adminUsername === event.adminUsername &&
				nextField !== null &&
				nextField.field === field.field &&
				nextField.newValue === field.newValue;
			const withinWindow =
				Math.abs(new Date(next.createdAt).getTime() - startTime) <=
				BULK_GROUP_WINDOW_MS;
			if (!sameChange || !withinWindow) break;
			j += 1;
		}

		if (j - i >= MIN_BULK_GROUP_SIZE) {
			groups.push({ kind: 'bulk', events: events.slice(i, j) });
			i = j;
		} else {
			groups.push({ kind: 'single', event });
			i += 1;
		}
	}

	return groups;
}

function LogEventCard({ event }: { event: LogEventDto }) {
	const kind = ACTION_KIND[event.action] ?? 'update';
	const { icon: Icon, badge } = ACTION_STYLE[kind];
	// A create/delete entry logs every field, including ones left blank on
	// both sides - only a field that actually carries a value somewhere is
	// worth showing.
	const changedFields = event.fields.filter(
		(f) => f.previousValue !== null || f.newValue !== null,
	);

	return (
		<div className='flex flex-col gap-2 rounded-xl bg-button-bg px-3 py-2.5'>
			<div className='flex flex-wrap items-center gap-2'>
				<span
					className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${badge}`}
				>
					<Icon className='h-3.5 w-3.5' />
					{actionLabel(event)}
				</span>
				{!SITE_ENTITY_TYPES.includes(event.entityType) && (
					<span className='font-medium'>
						{event.entityType === 'bayi'
							? (event.currentBayiName ?? event.entityKey)
							: event.entityType === 'investor'
								? (event.currentInvestorName ?? event.entityKey)
								: event.entityKey}
					</span>
				)}
				<span className='opacity-60'>{event.adminUsername}</span>
				<span className='ml-auto text-xs opacity-50'>
					{new Date(event.createdAt).toLocaleString('tr-TR')}
				</span>
			</div>

			<div className='flex flex-wrap gap-3 text-sm'>
				<PartyName
					label='Bayi'
					name={event.bayiName}
					currentName={event.currentBayiName}
				/>
				<PartyName
					label='Yatırımcı'
					name={event.investorName}
					currentName={event.currentInvestorName}
				/>
				{event.bayis?.map((bayi, index) => (
					<PartyName
						key={(bayi.bayiId ?? 'legacy') + ':' + index}
						label='Bayi'
						name={bayi.bayiName}
						currentName={bayi.currentBayiName}
					/>
				))}
			</div>
			{changedFields.length > 0 && (
				<div className='flex flex-col gap-1 pl-1 text-xs'>
					{changedFields.map((f, i) => (
						<div key={i} className='flex items-center gap-1.5 opacity-80'>
							<span className='font-medium'>
								{fieldLabel(f.field, event.entityType)}:
							</span>
							<DisplayValue
								value={formatValue(event, f.field, f.previousValue)}
							/>
							<span className='opacity-50'>→</span>
							<DisplayValue value={formatValue(event, f.field, f.newValue)} />
						</div>
					))}
				</div>
			)}
		</div>
	);
}

// Collapsed by default, same as BulkEditPanel itself - a bulk change's log is
// one card with a count instead of N indistinguishable "Ürün güncellendi"
// entries, expandable to the individual rows it actually touched.
function BulkGroupCard({
	events,
	expanded,
	onToggle,
}: {
	events: LogEventDto[];
	expanded: boolean;
	onToggle: () => void;
}) {
	const first = events[0];
	const field = first.fields[0];
	// A bulk insert/delete logs every field per row, so there's no one shared change to summarize.
	const kind = ACTION_KIND[first.action];
	const isRowSnapshot = kind === 'create' || kind === 'delete';
	const latestCreatedAt = events.reduce(
		(latest, e) => (e.createdAt > latest ? e.createdAt : latest),
		first.createdAt,
	);

	return (
		<div className='flex flex-col gap-2 rounded-xl bg-button-bg px-3 py-2.5'>
			<AdminCollapseButton expanded={expanded} onClick={onToggle}>
				<span
					className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
						isRowSnapshot
							? ACTION_STYLE[kind].badge
							: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
					}`}
				>
					<Layers className='h-3.5 w-3.5' />
					{kind === 'create'
						? 'Toplu ekleme'
						: kind === 'delete'
							? 'Toplu silme'
							: 'Toplu güncelleme'}
				</span>
				<span className='rounded-full bg-button-focus-bg px-2 py-0.5 text-xs opacity-70'>
					{events.length} öğe
				</span>
				{!isRowSnapshot && (
					<span className='flex items-center gap-1.5'>
						<span className='font-medium'>{fieldLabel(field.field)}:</span>
						<DisplayValue
							value={formatValue(first, field.field, field.newValue)}
						/>
					</span>
				)}
				<span className='opacity-60'>· {first.adminUsername}</span>
				<span className='ml-auto flex items-center gap-1 text-xs opacity-50'>
					{new Date(latestCreatedAt).toLocaleString('tr-TR')}
				</span>
			</AdminCollapseButton>

			{expanded && (
				<ul className='flex flex-col gap-1 pl-1 text-xs'>
					{events.slice(0, 50).map((e) =>
						isRowSnapshot ? (
							<li key={e._id} className='font-medium opacity-80'>
								{e.entityKey}
							</li>
						) : (
							<li key={e._id} className='flex items-center gap-1.5 opacity-80'>
								<span className='font-medium'>{e.entityKey}:</span>
								<DisplayValue
									value={formatValue(
										e,
										e.fields[0].field,
										e.fields[0].previousValue,
									)}
								/>
								<span className='opacity-50'>→</span>
								<DisplayValue
									value={formatValue(
										e,
										e.fields[0].field,
										e.fields[0].newValue,
									)}
								/>
							</li>
						),
					)}
					{events.length > 50 && (
						<li className='opacity-50'>+{events.length - 50} diğer</li>
					)}
				</ul>
			)}
		</div>
	);
}

export function LogEventsSection() {
	const bayiler = useBayiler();
	const investors = useInvestors();
	const [bayiId, setBayiId] = useState('');
	const [investorId, setInvestorId] = useState('');
	const [modelDraft, setModelDraft] = useState('');
	const [modelSearch, setModelSearch] = useState('');
	const [caseSensitive, setCaseSensitive] = useState(false);
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(20);
	// Which bulk groups (keyed by their first event's id) are expanded -
	// collapsed by default, same as BulkEditPanel itself.
	const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

	// Empty means every type ("Tümü").
	const [types, setTypes] = useState<LogEntityType[]>([]);
	const showModelSearch = types.length === 1 && types[0] === 'item';

	const { data, status, isPlaceholderData } = useGetLogEvents(
		page,
		pageSize,
		types,
		showModelSearch ? modelSearch : '',
		caseSensitive,
		{ bayiId: bayiId || undefined, investorId: investorId || undefined },
	);
	const events = data?.events ?? [];
	const totalPages = data?.totalPages ?? 1;

	function toggleFilter(filterTypes: LogEntityType[]) {
		setModelDraft('');
		setModelSearch('');
		setTypes((current) => {
			const isOn = filterTypes.every((t) => current.includes(t));
			const next = isOn
				? current.filter((t) => !filterTypes.includes(t))
				: [...current, ...filterTypes];
			// Every filter on is the same as "Tümü".
			return next.length === LOG_FILTERS.flatMap((f) => f.types).length
				? []
				: next;
		});
		setPage(1);
	}

	const chipClass = (selected: boolean) =>
		`rounded-full px-3 py-1 text-xs ${
			selected ? 'bg-text text-bg' : 'bg-button-bg hover:bg-button-hover-bg'
		}`;

	function toggleGroup(id: string) {
		setExpandedGroups((prev) => {
			const next = new Set(prev);
			if (next.has(id)) {
				next.delete(id);
			} else {
				next.add(id);
			}
			return next;
		});
	}

	return (
		<>
			<h2 className='text-lg font-semibold mt-8 mb-2'>Değişiklik Geçmişi</h2>
			<div className='mb-3 flex flex-wrap gap-3'>
				<label className='flex flex-col gap-1 text-xs'>
					Bayi
					<select
						aria-label='Kayıt bayi filtresi'
						className={STOCK_CONTROL}
						value={bayiId}
						onChange={(event) => {
							setBayiId(event.target.value);
							setInvestorId('');
							setPage(1);
						}}
					>
						<option value=''>Tüm bayiler</option>
						{(bayiler.data?.bayiler ?? []).map((row) => (
							<option key={row._id} value={row._id}>
								{row.name}
							</option>
						))}
					</select>
				</label>
				<label className='flex flex-col gap-1 text-xs'>
					Yatırımcı
					<select
						aria-label='Kayıt yatırımcı filtresi'
						className={STOCK_CONTROL}
						value={investorId}
						onChange={(event) => {
							setInvestorId(event.target.value);
							setBayiId('');
							setPage(1);
						}}
					>
						<option value=''>Tüm yatırımcılar</option>
						{(investors.data?.investors ?? []).map((row) => (
							<option key={row._id} value={row._id}>
								{row.name}
							</option>
						))}
					</select>
				</label>
			</div>
			{showModelSearch && (
				<form
					className='mb-3 flex flex-wrap items-center gap-2 text-sm'
					onSubmit={(event) => {
						event.preventDefault();
						setModelSearch(modelDraft.trim());
						setPage(1);
						setExpandedGroups(new Set());
					}}
				>
					<label className='flex flex-col gap-1'>
						<span className='text-xs opacity-70'>
							Ürün modeli ara · Yalnızca ürün kayıtları
						</span>
						<div className='flex gap-2'>
							<input
								type='search'
								maxLength={500}
								value={modelDraft}
								onChange={(event) => setModelDraft(event.target.value)}
								placeholder='Model adı (örn. KMQE6006M)'
								className='rounded-xl bg-button-bg px-3 py-1.5 outline-none'
							/>
							<button
								type='button'
								aria-label='Büyük/küçük harfe duyarlı'
								title='Büyük/küçük harfe duyarlı'
								aria-pressed={caseSensitive}
								onClick={() => {
									setCaseSensitive((value) => !value);
									setPage(1);
									setExpandedGroups(new Set());
								}}
								className={`rounded-xl p-2 ${caseSensitive ? 'bg-text text-bg' : 'bg-button-bg hover:bg-button-hover-bg'}`}
							>
								<CaseSensitive size={16} aria-hidden='true' />
							</button>
							<button
								type='submit'
								className='rounded-xl bg-button-bg px-3 py-1.5'
							>
								Ara
							</button>
						</div>
					</label>
				</form>
			)}

			<div
				className='mb-3 flex flex-wrap gap-2'
				role='group'
				aria-label='Kayıt filtresi'
			>
				<button
					type='button'
					aria-pressed={types.length === 0}
					onClick={() => {
						setTypes([]);
						setPage(1);
					}}
					className={chipClass(types.length === 0)}
				>
					Tümü
				</button>
				{LOG_FILTERS.map((filter) => {
					const selected = filter.types.every((t) => types.includes(t));
					return (
						<button
							key={filter.label}
							type='button'
							aria-pressed={selected}
							onClick={() => toggleFilter(filter.types)}
							className={chipClass(selected)}
						>
							{filter.label}
						</button>
					);
				})}
			</div>

			{status === 'pending' && (
				<p className='text-sm opacity-70'>Yükleniyor...</p>
			)}
			{status === 'error' && (
				<p className='text-sm text-red-500'>Geçmiş yüklenemedi</p>
			)}

			{status === 'success' && (
				<div className='flex flex-col gap-3 text-sm'>
					<div
						className='flex flex-col gap-2'
						style={{ opacity: isPlaceholderData ? 0.6 : 1 }}
					>
						{events.length === 0 && (
							<p className='opacity-70'>Henüz kayıt yok</p>
						)}
						{groupLogEvents(events).map((group) =>
							group.kind === 'single' ? (
								<LogEventCard key={group.event._id} event={group.event} />
							) : (
								<BulkGroupCard
									key={group.events[0]._id}
									events={group.events}
									expanded={expandedGroups.has(group.events[0]._id)}
									onToggle={() => toggleGroup(group.events[0]._id)}
								/>
							),
						)}
					</div>

					<Pagination
						page={page}
						totalPages={totalPages}
						onPageChange={setPage}
						pageSize={pageSize}
						onPageSizeChange={(size) => {
							setPageSize(size);
							setPage(1);
						}}
						summary={`${data?.total ?? 0} kayıt`}
					/>
				</div>
			)}
		</>
	);
}
