import api from './api';

export interface Brand {
  _id: string;
  name: string;
  logo?: string;
  productCount?: number;
}

export const brandsService = {
  getAll: async (): Promise<Brand[]> => {
    const { data } = await api.get<{ brands: Brand[] }>('/brands');
    return data.brands ?? [];
  },

  getById: async (id: string): Promise<Brand> => {
    const { data } = await api.get<Brand>(`/brands/${id}`);
    return data;
  },
};
