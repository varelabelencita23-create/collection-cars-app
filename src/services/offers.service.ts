import api from './api';

export interface LinkedStore {
  _id: string;
  storeInfo?: {
    storeName?: string;
    bannerImage?: string;
    whatsappNumber?: string;
    startDate?: string;
  };
}

export interface Promotion {
  _id: string;
  type: 'offer' | 'new_store';
  imageUrl: string;
  linkedStoreId?: LinkedStore;
  isActive: boolean;
  isDefault: boolean;
  order: number;
  createdAt: string;
}

export const offersService = {
  getAll: async (type?: 'offer' | 'new_store'): Promise<Promotion[]> => {
    const params = type ? { type } : {};
    const { data } = await api.get<{ promotions: Promotion[] }>('/promotions', { params });
    return data.promotions ?? [];
  },

  getAllAdmin: async (type?: 'offer' | 'new_store'): Promise<Promotion[]> => {
    try {
      const params = type ? { type } : {};
      const { data } = await api.get<{ promotions: Promotion[] }>('/promotions/admin/all', { params });
      return data.promotions ?? [];
    } catch (err) {
      console.error('[offers] getAllAdmin failed:', err);
      return [];
    }
  },

  /** Deletes ALL promotions linked to a given store (cascade). Expects the seller's User _id, NOT a promotion _id. */
  removeAllStoreAds: async (storeId: string): Promise<void> => {
    await api.delete(`/promotions/store/${storeId}`);
  },

  create: async (formData: FormData): Promise<Promotion> => {
    const { data } = await api.post<{ success: boolean; promotion: Promotion }>('/promotions', formData, {
      timeout: 60000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.promotion;
  },

  toggle: async (id: string, isActive: boolean): Promise<Promotion> => {
    const { data } = await api.patch<{ success: boolean; promotion: Promotion }>(`/promotions/${id}`, { isActive });
    return data.promotion;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/promotions/${id}`);
  },

  reorder: async (id: string, order: number): Promise<void> => {
    await api.patch(`/promotions/${id}`, { order });
  },

  setDefault: async (id: string, isDefault: boolean): Promise<Promotion> => {
    const { data } = await api.patch<{ success: boolean; promotion: Promotion }>(`/promotions/${id}`, { isDefault });
    return data.promotion;
  },
};
