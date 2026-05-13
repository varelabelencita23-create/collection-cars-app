import { createContext } from 'react';

export const FavoritesContext = createContext<{
  favorites: string[];
  toggleFavorite: (id: string) => void;
}>({ favorites: [], toggleFavorite: () => {} });
