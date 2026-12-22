import { ProductSearch } from './ProductSearch';
import {
	PURCHASE_MEMORY_SIZES,
	PURCHASE_PRODUCT_TYPES,
} from '../../constants/purchaseProducts.constant';
import { formatPurchaseProduct } from '../../helpers/purchaseProduct.helper';
import {
	purchaseChoices,
	purchaseChoiceKey,
} from '../../helpers/purchaseChoices.helper';

export type PurchaseProductChoice = {
	type: keyof typeof PURCHASE_PRODUCT_TYPES;
	memoryGb: number | null;
	requiresMemorySize: boolean;
};
export function PurchaseProductSelect({
	value,
	onChange,
	disabled,
	rowNumber,
	id,
	className = '',
	productTypes = PURCHASE_PRODUCT_TYPES,
	memorySizes = [...PURCHASE_MEMORY_SIZES],
	excluded = [],
	requiresMemorySize,
	onSelectType,
}: {
	value: PurchaseProductChoice;
	onChange: (value: PurchaseProductChoice) => void;
	disabled: boolean;
	rowNumber: number;
	id?: string;
	className?: string;
	productTypes?: Record<
		PurchaseProductChoice['type'],
		{ label: string; requiresMemorySize: boolean; active?: boolean }
	>;
	memorySizes?: number[];
	excluded?: PurchaseProductChoice[];
	requiresMemorySize?: boolean;
	onSelectType?: (type: string) => void;
}) {
	const used = new Set(excluded.map(purchaseChoiceKey));
	const choices = purchaseChoices(productTypes, memorySizes).filter(
		(choice) =>
			(requiresMemorySize === undefined ||
				choice.requiresMemorySize === requiresMemorySize) &&
			(purchaseChoiceKey(choice) === purchaseChoiceKey(value) ||
				!used.has(purchaseChoiceKey(choice))),
	);
	const key = (choice: PurchaseProductChoice) =>
		choice.requiresMemorySize
			? `${choice.type}:${choice.memoryGb}`
			: choice.type;
	const groups = onSelectType
		? Object.keys(productTypes)
				.filter(
					(type) =>
						productTypes[type]?.active !== false &&
						productTypes[type]?.requiresMemorySize &&
						requiresMemorySize !== false,
				)
				.map((type) => ({
					value: 'all:' + type,
					label: 'Tüm ' + productTypes[type].label,
					disabled: !choices.some(
						(choice) =>
							choice.type === type &&
							!used.has(purchaseChoiceKey(choice)) &&
							purchaseChoiceKey(choice) !== purchaseChoiceKey(value),
					),
				}))
		: [];
	return (
		<ProductSearch
			id={id ?? 'type-' + (rowNumber - 1)}
			label={rowNumber + '. satır ürün ve bellek'}
			disabled={disabled}
			value={key(value)}
			className={
				'h-9 w-full min-w-0 rounded-lg border border-border bg-button-bg px-2 pe-6 text-xs text-text ' +
				className
			}
			options={[
				...groups,
				...choices.map((choice) => ({
					value: key(choice),
					label: formatPurchaseProduct(choice),
				})),
			]}
			onChange={(selected) => {
				if (selected.startsWith('all:')) {
					onSelectType?.(selected.slice(4));
					return;
				}
				const choice = choices.find((item) => key(item) === selected);
				if (choice) onChange(choice);
			}}
		/>
	);
}
