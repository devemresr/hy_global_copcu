import { useId, useState } from 'react';
import Fuse from 'fuse.js';
type Option = { value: string; label: string; disabled?: boolean };
const compact = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]/gu, '');
export function ProductSearch({
	id,
	label,
	value,
	options,
	onChange,
	disabled,
	className,
}: {
	id: string;
	label: string;
	value: string;
	options: Option[];
	onChange: (key: string) => void;
	disabled?: boolean;
	className: string;
}) {
	const list = useId();
	const [query, setQuery] = useState<string | null>(null);
	const [active, setActive] = useState(0);
	const search = compact(query ?? '');
	const exact = options.filter((item) => compact(item.label).includes(search));
	const matches =
		exact.length || !search
			? exact
			: new Fuse(options, {
					keys: ['label'],
					threshold: 0.35,
					ignoreLocation: true,
				})
					.search(query ?? '')
					.map((result) => result.item);
	const selected = options.find((item) => item.value === value);
	function choose(option: Option) {
		if (option.disabled) return;
		onChange(option.value);
		setQuery(null);
		const count = document.getElementById(
			id.replace(/^type-/, 'count-'),
		) as HTMLInputElement | null;
		if (count && !count.disabled && !option.value.startsWith('all:')) {
			count.focus();
			count.select();
		} else document.getElementById(id + '-search')?.blur();
	}
	const open = () => {
		setQuery('');
		setActive(0);
	};
	return (
		<div className='relative min-w-0 rounded-lg focus-within:ring-2 focus-within:ring-blue-500'>
			<select
				id={id}
				className='absolute inset-y-0 right-0 z-10 h-full w-7 cursor-pointer opacity-0'
				aria-label={label}
				value={value}
				disabled={disabled}
				onChange={(e) => {
					const option = options.find((item) => item.value === e.target.value);
					if (option) choose(option);
				}}
			>
				{options.map((item) => (
					<option key={item.value} value={item.value} disabled={item.disabled}>
						{item.label}
					</option>
				))}
			</select>
			<input
				id={id + '-search'}
				role='combobox'
				autoComplete='off'
				aria-label={label + ' ara'}
				aria-expanded={query !== null}
				aria-controls={list}
				aria-autocomplete='list'
				aria-activedescendant={
					query !== null && matches[active] ? list + '-' + active : undefined
				}
				className={className}
				placeholder='Ürün ara…'
				disabled={disabled}
				value={query ?? selected?.label ?? ''}
				onFocus={open}
				onClick={() => {
					if (query === null) open();
				}}
				onBlur={() => setQuery(null)}
				onChange={(e) => {
					setQuery(e.target.value);
					setActive(0);
				}}
				onKeyDown={(e) => {
					if (e.key === 'Escape') {
						setQuery(null);
						e.stopPropagation();
						return;
					}
					if (e.key === 'Enter' && query !== null) {
						e.preventDefault();
						if (matches[active]) choose(matches[active]);
						return;
					}
					if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
					e.preventDefault();
					if (query === null) {
						open();
						return;
					}
					const next = Math.max(
						0,
						Math.min(
							matches.length - 1,
							active + (e.key === 'ArrowDown' ? 1 : -1),
						),
					);
					setActive(next);
					document
						.getElementById(list + '-' + next)
						?.scrollIntoView?.({ block: 'nearest' });
				}}
			/>
			<span
				aria-hidden
				className='pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-xs'
			>
				▾
			</span>
			{query !== null && (
				<div
					role='listbox'
					id={list}
					className='absolute z-50 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-border bg-button-bg text-sm text-text shadow-lg'
				>
					{matches.map((item, i) => (
						<div
							key={item.value}
							id={list + '-' + i}
							role='option'
							aria-selected={active === i}
							aria-disabled={item.disabled}
							className={
								'cursor-pointer px-2 py-2 hover:bg-button-hover-bg ' +
								(active === i ? 'bg-button-hover-bg font-semibold ' : '') +
								(item.disabled ? 'opacity-50' : '')
							}
							onMouseDown={(e) => e.preventDefault()}
							onClick={() => choose(item)}
						>
							{item.label}
						</div>
					))}
					{!matches.length && <div className='p-2'>Ürün bulunamadı</div>}
				</div>
			)}
		</div>
	);
}
