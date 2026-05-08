import { useState, useEffect } from 'react';
import { storesService, Store } from '../services/stores.service';

export function useStore(id: string) {
  const [store, setStore] = useState<Store | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    storesService.getById(id)
      .then(setStore)
      .catch(() => setError('No se pudo cargar la tienda.'))
      .finally(() => setLoading(false));
  }, [id]);

  return { store, loading, error };
}
