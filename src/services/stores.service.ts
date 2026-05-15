import api from './api';
import { Product } from './products.service';

export interface StoreInfo {
  storeName?: string;
  description?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  bannerImage?: string;
  startDate?: string;
}

export interface Store {
  _id: string;
  name: string;
  email?: string;
  avatar?: string;
  storeInfo?: StoreInfo;
  createdAt?: string;
}

export const storesService = {
  getAll: async (): Promise<Store[]> => {
    const { data } = await api.get<{ success: boolean; stores: Store[] }>('/stores');
    return data.stores ?? [];
  },

  getById: async (id: string): Promise<{ store: Store; products: Product[] }> => {
    const { data } = await api.get<{ success: boolean; store: Store; products: Product[] }>(`/stores/${id}`);
    return { store: data.store, products: data.products ?? [] };
  },
};
