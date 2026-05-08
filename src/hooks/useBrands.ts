import { useState, useEffect } from 'react';
import { brandsService, Brand } from '../services/brands.service';

// Module-level cache (brands rarely change)
let _cache: Brand[] | null = null;
let _cacheTime = 0;
const CACHE_TTL = 1000 * 60 * 5;

async function fetchWithRetry(retries = 2): Promise<Brand[]> {
  try {
    return await brandsService.getAll();
  } catch (err) {
    if (retries > 0) return fetchWithRetry(retries - 1);
    throw err;
  }
}

export function useBrands() {
  const isFresh = _cache && Date.now() - _cacheTime < CACHE_TTL;
  const [brands, setBrands] = useState<Brand[]>(_cache ?? []);
  const [loading, setLoading] = useState(!isFresh);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isFresh) return;
    fetchWithRetry()
      .then((result) => {
        _cache = result;
        _cacheTime = Date.now();
        setBrands(result);
      })
      .catch(() => setError('No se pudieron cargar las marcas.'))
      .finally(() => setLoading(false));
  }, []);

  return { brands: Array.isArray(brands) ? brands : [], loading, error };
}
