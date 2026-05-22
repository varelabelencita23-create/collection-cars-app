import api from './api';
import { Product } from './products.service';

export interface StoreInfo {
  storeName?: string;
  description?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  bannerImage?: string;
  catalogPdfUrl?: string;
  startDate?: string;
}

export interface Store {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  storeInfo?: StoreInfo;
  createdAt?: string;
  products?: Product[];
  averageRating?: number;
  totalReviews?: number;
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

  updateMyStore: async (params: {
    storeName?: string;
    description?: string;
    whatsappNumber?: string;
    instagramUrl?: string;
    facebookUrl?: string;
    bannerUri?: string;
    bannerType?: string;
    bannerName?: string;
  }): Promise<StoreInfo> => {
    const fd = new FormData();
    const textFields = ['storeName', 'description', 'whatsappNumber', 'instagramUrl', 'facebookUrl'] as const;
    for (const key of textFields) {
      if (params[key] !== undefined) fd.append(key, params[key]!);
    }
    if (params.bannerUri) {
      fd.append('banner', {
        uri: params.bannerUri,
        type: params.bannerType ?? 'image/jpeg',
        name: params.bannerName ?? 'banner.jpg',
      } as any);
    }
    const { data } = await api.put<{ success: boolean; storeInfo: StoreInfo }>('/stores/me', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.storeInfo;
  },
};
