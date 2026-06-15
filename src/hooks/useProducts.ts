import { useQuery } from '@tanstack/react-query';
import { useState, useCallback, useEffect } from 'react';
import { productsService, Product, ProductFilters, ProductsResponse } from '../services/products.service';

export function useProducts(initialFilters: Omit<ProductFilters, 'page'> = {}) {
  const [filters, setFiltersState] = useState<Omit<ProductFilters, 'page'>>(initialFilters);
  const [page, setPage] = useState(1);

  const {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    queryKey: ['products', filters, page],
    queryFn: () => productsService.getAll({ ...filters, page }),
    staleTime: 2 * 60 * 1000,
    // Keep previous page data visible while the new page loads (no blank flash)
    placeholderData: (prev: ProductsResponse | undefined) => prev,
  });

  const products = data?.products ?? [];
  const total   = data?.total   ?? 0;
  const pages   = data?.pages   ?? 0;

  const refresh = useCallback(async () => {
    await refetch();
  }, [refetch]);

  const goToPage = useCallback((p: number) => {
    setPage(p);
  }, []);

  return {
    products,
    total,
    pages,
    page,
    loading:    isLoading,
    refreshing: isFetching && !isLoading,
    error:      error ? 'No se pudieron cargar los productos.' : null,
    refetch:    () => { refetch(); },
    refresh,
    goToPage,
    /**
     * Update query filters.
     * @param resetPage – pass false when clearing filters on screen focus so the
     *                    current page is preserved (navigation persistence).
     *                    Defaults to true (resets to page 1 when user changes a filter).
     */
    setFilters: (f: Partial<Omit<ProductFilters, 'page'>>, resetPage = true) => {
      setFiltersState(prev => ({ ...prev, ...f }));
      if (resetPage) setPage(1);
    },
  };
}

// ─── Single-product hook (unchanged) ─────────────────────────────────────────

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
