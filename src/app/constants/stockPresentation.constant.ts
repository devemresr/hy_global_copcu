// Palette values live in styles/stockColors.css.
export const STOCK_PRODUCT_COLORS: Record<string, string> = {
	EMMC: 'stock-product stock-emmc',
	EMCP: 'stock-product stock-emcp',
	IPHONE: 'stock-product stock-iphone',
	TABLET: 'stock-product stock-tablet',
} as const;
export const STOCK_VALUE_COLORS = {
	neutral: 'border-border bg-button-bg/40 text-text',
	quantity: 'stock-value stock-quantity',
	cost: 'stock-value stock-cost',
	income: 'stock-value stock-income',
	loss: 'stock-value stock-loss',
} as const;
