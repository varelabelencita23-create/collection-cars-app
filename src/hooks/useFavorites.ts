import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { Product } from '../services/products.service';

export function useFavorites() {
  const [favorites, setFavorites] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<any>('/favorites');
      const arr: Product[] = Array.isArray(data) ? data : (Array.isArray(data?.favorites) ? data.favorites : []);
      setFavorites(arr);
    } catch {
      setError('No se pudieron cargar los favoritos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetch(); }, [fetch]);

  const toggleFavorite = async (productId: string) => {
    const isFav = favorites.some(f => f._id === productId);
    // Optimistic update
    if (isFav) {
      setFavorites(prev => prev.filter(f => f._id !== productId));
    }
    try {
      if (isFav) {
        await api.delete(`/favorites/${productId}`);
      } else {
        const { data } = await api.post<Product>('/favorites', { productId });
        setFavorites(prev => [...prev, data]);
      }
    } catch {
      fetch(); // revert on error
    }
  };

  const removeFavorite = async (productId: string) => {
    setFavorites(prev => prev.filter(f => f._id !== productId));
    try {
      await api.delete(`/favorites/${productId}`);
    } catch {
      fetch();
    }
  };

  const clearAll = async () => {
    const prev = [...favorites];
    setFavorites([]);
    try {
      await api.delete('/favorites');
    } catch {
      setFavorites(prev);
    }
  };

  return {
    favorites,
    count: favorites.length,
    loading,
    error,
    toggleFavorite,
    removeFavorite,
    clearAll,
    refetch: fetch,
    isFavorite: (id: string) => favorites.some(f => f._id === id),
  };
}
