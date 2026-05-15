import { createContext } from 'react';
import { Product } from '../services/products.service';

export interface FavoritesContextValue {
  favoriteIds: string[];
  favorites: Product[];
  toggleFavorite: (productId: string) => Promise<void>;
  isLoading: boolean;
  count: number;
  clearAll: () => Promise<void>;
  refetch: () => Promise<void>;
}

export const FavoritesContext = createContext<FavoritesContextValue>({
  favoriteIds: [],
  favorites: [],
  toggleFavorite: async () => {},
  isLoading: false,
  count: 0,
  clearAll: async () => {},
  refetch: async () => {},
});
