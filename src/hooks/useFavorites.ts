import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { Product } from '../services/products.service';
import { useAuthStore } from '../store/authStore';

export function useFavorites() {
  const { isAuthenticated } = useAuthStore();
  const [favorites, setFavorites] = useState<Product[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncFromList = (list: Product[]) => {
    setFavorites(list);
    setFavoriteIds(list.map(f => f._id));
  };

  const fetch = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get<{ success: boolean; favorites: Product[] }>('/favorites');
      syncFromList(Array.isArray(data?.favorites) ? data.favorites : []);
    } catch {
      setError('No se pudieron cargar los favoritos.');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => { fetch(); }, [fetch]);

  const toggleFavorite = async (productId: string) => {
    const isFav = favoriteIds.includes(productId);

    // Optimistic update
    if (isFav) {
      setFavoriteIds(prev => prev.filter(id => id !== productId));
      setFavorites(prev => prev.filter(f => f._id !== productId));
    } else {
      setFavoriteIds(prev => [...prev, productId]);
    }

    try {
      if (isFav) {
        const { data } = await api.delete<{ success: boolean; favorites: Product[] }>(`/favorites/${productId}`);
        if (Array.isArray(data?.favorites)) syncFromList(data.favorites);
      } else {
        const { data } = await api.post<{ success: boolean; favorites: Product[] }>(`/favorites/${productId}`);
        if (Array.isArray(data?.favorites)) syncFromList(data.favorites);
        else fetch();
      }
    } catch {
      // Revert optimistic update
      if (isFav) {
        setFavoriteIds(prev => [...prev, productId]);
        fetch();
      } else {
        setFavoriteIds(prev => prev.filter(id => id !== productId));
      }
    }
  };

  const clearAll = async () => {
    const prev = favorites;
    syncFromList([]);
    try {
      await Promise.all(prev.map(f => api.delete(`/favorites/${f._id}`)));
    } catch {
      syncFromList(prev);
    }
  };

  return {
    favorites,
    favoriteIds,
    count: favoriteIds.length,
    isLoading,
    error,
    toggleFavorite,
    clearAll,
    refetch: fetch,
  };
}
