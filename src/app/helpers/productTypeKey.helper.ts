export function productTypeKey(
	label: string,
	existing: Record<string, unknown>,
) {
	const base = label
		.trim()
		.replace(/ı/g, 'i')
		.replace(/İ/g, 'I')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, '_')
		.replace(/^_+|_+$/g, '');
	const prefix =
		(/^[A-Z]/.test(base) ? base : 'URUN_' + base).slice(0, 35) || 'URUN';
	let key = prefix;
	for (let suffix = 2; Object.hasOwn(existing, key); suffix++)
		key = `${prefix}_${suffix}`;
	return key;
}
