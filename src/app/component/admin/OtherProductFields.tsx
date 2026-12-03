import type { EditableInventoryItem } from '../../types';
import { PRICE_UNIT_OPTIONS } from '../../constants/priceUnits.constant';
import { CURRENCY_OPTIONS } from '../../constants/currency.constant';

export function OtherProductFields({
	value,
	onChange,
	disabled = false,
}: {
	value: EditableInventoryItem;
	onChange: (value: EditableInventoryItem) => void;
	disabled?: boolean;
}) {
	const input =
		'w-full min-w-0 rounded-lg border border-border bg-button-focus-bg px-2 py-1.5';
	return (
		<div className='grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-4'>
			<label className='min-w-0 text-sm'>
				Ürün adı
				<input
					required
					className={input}
					value={value.model}
					disabled={disabled}
					onChange={(event) =>
						onChange({ ...value, model: event.target.value })
					}
				/>
			</label>
			<label className='min-w-0 text-sm'>
				Liste alış fiyatı
				<input
					className={input}
					type='number'
					min='0'
					step='any'
					value={value.fiyat ?? ''}
					disabled={disabled}
					onChange={(event) =>
						onChange({
							...value,
							fiyat:
								event.target.value === '' ? null : Number(event.target.value),
						})
					}
				/>
			</label>
			<label className='min-w-0 text-sm'>
				Para birimi
				<select
					className={input}
					value={value.paraBirimi}
					disabled={disabled}
					onChange={(event) =>
						onChange({
							...value,
							paraBirimi: event.target
								.value as EditableInventoryItem['paraBirimi'],
						})
					}
				>
					{CURRENCY_OPTIONS.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
			</label>
			<label className='min-w-0 text-sm'>
				Fiyatlandırma birimi
				<select
					className={input}
					value={value.fiyatBirimi ?? 'piece'}
					disabled={disabled}
					onChange={(event) =>
						onChange({
							...value,
							fiyatBirimi: event.target
								.value as EditableInventoryItem['fiyatBirimi'],
						})
					}
				>
					{PRICE_UNIT_OPTIONS.map((option) => (
						<option key={option.value} value={option.value}>
							{option.label}
						</option>
					))}
				</select>
			</label>
			<label className='min-w-0 text-sm sm:col-span-2 lg:col-span-4'>
				Bilgi metni (isteğe bağlı)
				<textarea
					className={input}
					rows={3}
					maxLength={2000}
					value={value.tooltipText ?? ''}
					disabled={disabled}
					onChange={(event) =>
						onChange({ ...value, tooltipText: event.target.value || null })
					}
				/>
				<span className='mt-1 block text-xs opacity-60'>
					Boş bırakırsanız ürünün yanında bilgi simgesi gösterilmez.
				</span>
			</label>
		</div>
	);
}
