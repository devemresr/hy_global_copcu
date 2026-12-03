import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '../core/api-client';
import {
	setProductCatalog,
	type ProductTypeDefinition,
} from '../../../constants/purchaseProducts.constant';

type Catalog = Record<string, ProductTypeDefinition>;
type CatalogResponse = { productTypes: Catalog };
export function useProductTypes() {
	return useQuery({
		queryKey: ['productTypes'],
		queryFn: async () => {
			const { productTypes } =
				await apiFetch<CatalogResponse>('/product-types');
			setProductCatalog(productTypes);
			return productTypes;
		},
	});
}
export function useSaveProductType() {
	const client = useQueryClient();
	return useMutation({
		mutationFn: (input: ProductTypeDefinition & { type: string }) =>
			apiFetch<CatalogResponse>('/product-types/' + input.type, {
				method: 'PUT',
				body: input,
			}),
		onSuccess: async ({ productTypes }) => {
			setProductCatalog(productTypes);
			client.setQueryData(['productTypes'], productTypes);
			await client.invalidateQueries({ queryKey: ['purchasePricing'] });
		},
	});
}
