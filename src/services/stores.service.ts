import api from './api';
import { Product } from './products.service';

export interface Store {
  id: string;
  name: string;
  description: string;
  avatar?: string;
  phone?: string;
  rating?: number;
  ratingCount?: number;
  since?: string;
  verified?: boolean;
  products: Product[];
}

export const storesService = {
  getById: async (id: string): Promise<Store> => {
    const { data } = await api.get<Store>(`/stores/${id}`);
    return data;
  },
};
