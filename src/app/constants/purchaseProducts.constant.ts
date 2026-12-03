export const PURCHASE_MEMORY_SIZES = [
	8, 16, 32, 64, 128, 256, 512, 1024,
] as const;
export type ProductTypeDefinition = {
	label: string;
	requiresMemorySize: boolean;
	active?: boolean;
};
export const PURCHASE_PRODUCT_TYPES: Record<string, ProductTypeDefinition> = {
	EMMC: { label: 'eMMC', requiresMemorySize: true },
	EMCP: { label: 'eMCP', requiresMemorySize: true },
	IPHONE: { label: 'iPhone', requiresMemorySize: false },
	TABLET: { label: 'Tablet', requiresMemorySize: false },
};
export const PURCHASE_PRODUCT_TYPE_ORDER = Object.keys(PURCHASE_PRODUCT_TYPES);
export const PURCHASE_TYPE_LABELS: Record<string, string> = Object.fromEntries(
	Object.entries(PURCHASE_PRODUCT_TYPES).map(([type, product]) => [
		type,
		product.label,
	]),
);
export function setProductCatalog(
	products: Record<string, ProductTypeDefinition>,
) {
	for (const key of Object.keys(PURCHASE_PRODUCT_TYPES))
		delete PURCHASE_PRODUCT_TYPES[key];
	Object.assign(PURCHASE_PRODUCT_TYPES, products);
	PURCHASE_PRODUCT_TYPE_ORDER.splice(
		0,
		PURCHASE_PRODUCT_TYPE_ORDER.length,
		...Object.keys(products),
	);
	for (const key of Object.keys(PURCHASE_TYPE_LABELS))
		delete PURCHASE_TYPE_LABELS[key];
	Object.assign(
		PURCHASE_TYPE_LABELS,
		Object.fromEntries(
			Object.entries(products).map(([type, product]) => [type, product.label]),
		),
	);
}
export const PURCHASE_QUANTITY_UNIT_LABELS = {
	piece: 'adet',
	kg: 'kg',
	g: 'g',
} as const;
export type PurchaseQuantityUnit = keyof typeof PURCHASE_QUANTITY_UNIT_LABELS;
export type PurchaseUnitTotals = Record<PurchaseQuantityUnit, number>;
