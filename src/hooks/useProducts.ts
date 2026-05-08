import { useState, useEffect, useCallback } from 'react';
import { productsService, Product, ProductFilters, ProductsResponse } from '../services/products.service';

async function fetchWithRetry(
  fn: () => Promise<ProductsResponse>,
  retries = 2
): Promise<ProductsResponse> {
  try {
    return await fn();
  } catch (err) {
    if (retries > 0) return fetchWithRetry(fn, retries - 1);
    throw err;
  }
}

export function useProducts(initialFilters: ProductFilters = {}) {
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFiltersState] = useState<ProductFilters>(initialFilters);

  const fetch = useCallback(async (opts: { silent?: boolean } = {}) => {
    if (!opts.silent) setLoading(true);
    setError(null);
    try {
      const result = await fetchWithRetry(() => productsService.getAll(filters));
      setData(result);
    } catch {
      setError('No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [filters]);

  useEffect(() => { fetch(); }, [fetch]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const result = await fetchWithRetry(() => productsService.getAll(filters));
      setData(result);
    } catch {
      setError('No se pudieron cargar los productos.');
    } finally {
      setRefreshing(false);
    }
  }, [filters]);

  return {
    products: Array.isArray(data?.items) ? data!.items : (Array.isArray((data as any)?.products) ? (data as any).products : []),
    total: data?.total ?? 0,
    loading,
    refreshing,
    error,
    refetch: fetch,
    refresh,
    setFilters: (f: Partial<ProductFilters>) =>
      setFiltersState(prev => ({ ...prev, ...f })),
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
