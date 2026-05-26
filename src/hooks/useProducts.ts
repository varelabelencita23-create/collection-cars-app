import { useInfiniteQuery } from '@tanstack/react-query';
import { useState, useCallback, useEffect } from 'react';
import { productsService, Product, ProductFilters, ProductsResponse } from '../services/products.service';

export function useProducts(initialFilters: Omit<ProductFilters, 'page'> = {}) {
  const [filters, setFiltersState] = useState<Omit<ProductFilters, 'page'>>(initialFilters);

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    error,
    refetch,
    fetchNextPage,
    hasNextPage,
  } = useInfiniteQuery({
    queryKey: ['products', filters],
    queryFn: ({ pageParam }) =>
      productsService.getAll({ ...filters, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: ProductsResponse) =>
      lastPage.page < lastPage.pages ? lastPage.page + 1 : undefined,
    staleTime: 2 * 60 * 1000, // 2 min — fresh enough without hammering the API on every navigation
  });

  const products = data?.pages.flatMap((p) => p.products) ?? [];
  const total = data?.pages[data.pages.length - 1]?.total ?? 0;

  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const fetchMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  return {
    products,
    total,
    loading: isLoading,
    refreshing: isFetching && !isLoading && !isFetchingNextPage,
    loadingMore: isFetchingNextPage,
    hasMore: hasNextPage ?? false,
    error: error ? 'No se pudieron cargar los productos.' : null,
    refetch: () => { refetch(); },
    refresh,
    fetchMore,
    setFilters: (f: Partial<Omit<ProductFilters, 'page'>>) =>
      setFiltersState((prev) => ({ ...prev, ...f })),
  };
}

async function fetchProductWithRetry(
  fn: () => Promise<Product>,
  retries = 2
): Promise<Product> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0) return fetchProductWithRetry(fn, retries - 1);
    throw err;
  }
}

export function useProduct(id: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [similar, setSimilar] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetchProductWithRetry(() => productsService.getById(id)),
      productsService.getSimilar(id).catch(() => [] as Product[]),
    ])
      .then(([p, sim]) => {
        if (!cancelled) {
          setProduct(p);
          setSimilar(sim);
        }
      })
      .catch(() => {
        if (!cancelled) setError('No se pudo cargar el producto.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [id]);

  return { product, similar, loading, error };
}
