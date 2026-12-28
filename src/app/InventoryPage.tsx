import { CustomerBenefits } from './component/CustomerBenefits';
import { useGetItems, useItemsSnapshot } from './hooks/api/endpoints/useItems';
import { CustomerPriceEditor } from './component/CustomerPriceEditor';
import { CustomerCatalog } from './component/CustomerCatalog';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { CustomerQuoteCard } from './component/CustomerQuoteCard';
import './App.css';
import { PAGE_PATHS } from './constants/pagePaths.constant';
import { HomepagePromotion } from './component/PromotionPopup';

import { inventoryPageContent } from './constants/inventoryPageContent.constant';
import { isDisplayedBellekTipi } from './constants/bellekTipi.constant';
import { PURCHASE_PRODUCT_TYPES } from './constants/purchaseProducts.constant';
import { useProductTypes } from './hooks/api/endpoints/useProductTypes';
import { NonMemoryProducts } from './component/NonMemoryProducts';
import { whatsappUrl } from './constants/url.constant';
import WhatsappIcon from './assets/icons/icons8-whatsapp.svg?react';

function SnapshotWarning({ exportedAt }: { exportedAt: string }) {
	const date = new Date(exportedAt).toLocaleDateString('tr-TR', {
		dateStyle: 'long',
	});
	return (
		<div
			role='status'
			className='mb-3 flex items-start gap-3 rounded-xl border border-border bg-button-bg p-4 text-sm text-text'
		>
			<TriangleAlert
				className='mt-0.5 h-4 w-4 shrink-0 text-amber-500'
				aria-hidden
			/>
			<p>
				Sunucuya şu an ulaşılamıyor. Aşağıdaki liste {date} tarihli bir
				kopyadır; ürünler ve fiyatlar güncel olmayabilir.
			</p>
		</div>
	);
}

function InventoryPage() {
	const { data, failureCount, isPending } = useGetItems();
	const { data: snapshot } = useItemsSnapshot(!data && failureCount > 0);
	// Live data replaces the snapshot as soon as a later refetch succeeds.
	const showingSnapshot = !data && !!snapshot;
	const items = data?.items ?? snapshot?.items;
	const catalog = useProductTypes();
	const displayedItems = useMemo(
		() =>
			(items ?? []).filter((item) => {
				const product =
					PURCHASE_PRODUCT_TYPES[item.bellekTipi?.trim().toUpperCase() ?? ''];
				return product
					? product.active !== false && product.requiresMemorySize
					: isDisplayedBellekTipi(item.bellekTipi);
			}),
		[items, catalog.data],
	);
	const { contact } = inventoryPageContent;
	return (
		<div className='gc-wrap gc-home'>
			<HomepagePromotion />
			{data && <CustomerQuoteCard items={data.items} types={catalog.data} />}
			{showingSnapshot && <SnapshotWarning exportedAt={snapshot.exportedAt} />}
			<CustomerCatalog items={displayedItems} loading={isPending && !items} />
			<div className='gc-links'>
				<CustomerPriceEditor
					items={displayedItems}
					disabled={showingSnapshot}
				/>
				<Link to={PAGE_PATHS.PRICING}>Tüm alım fiyatları →</Link>
			</div>
			<CustomerBenefits />

			<section className='gc-paper gc-contact'>
				<div>
					<h2 className='text-lg font-semibold text-heading-text'>
						{contact.heading}
					</h2>
					<p className='text-sm text-text opacity-75'>{contact.body}</p>
				</div>
				<a
					href={whatsappUrl}
					data-umami-event='whatsapp-click'
					data-umami-event-location='inventory-page'
					className='gc-action'
				>
					<WhatsappIcon className='h-6 w-6' />
					{contact.cta}
				</a>
			</section>
			<NonMemoryProducts items={items ?? []} />
		</div>
	);
}

export default InventoryPage;
