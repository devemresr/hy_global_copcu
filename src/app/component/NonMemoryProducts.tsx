import type { InventoryItemRecord } from '../types';
import { OtherProductsList } from './OtherProductsList';

export function NonMemoryProducts({ items }: { items: InventoryItemRecord[] }) {
	return <OtherProductsList items={items} />;
}
