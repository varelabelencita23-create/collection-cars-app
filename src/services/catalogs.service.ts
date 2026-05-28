import api from './api';
import { Product, SellerRef } from './products.service';

export interface CatalogSummary {
  _id: string;
  title: string;
  description?: string;
  bannerImage?: string;
  seller: SellerRef;
  productCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CatalogDetail extends CatalogSummary {
  products: Product[];
}

export const catalogsService = {
  getBySeller: async (sellerId: string): Promise<CatalogSummary[]> => {
    const { data } = await api.get<{ success: boolean; catalogs: CatalogSummary[] }>(
      '/catalogs',
      { params: { seller: sellerId } }
    );
    return data.catalogs ?? [];
  },

  getMine: async (): Promise<CatalogSummary[]> => {
    const { data } = await api.get<{ success: boolean; catalogs: CatalogSummary[] }>(
      '/catalogs/mine'
    );
    return data.catalogs ?? [];
  },

  getById: async (id: string): Promise<CatalogDetail> => {
    const { data } = await api.get<{ success: boolean; catalog: CatalogDetail }>(
      `/catalogs/${id}`
    );
    return data.catalog;
  },

  create: async (formData: FormData): Promise<CatalogSummary> => {
    const { data } = await api.post<{ success: boolean; catalog: CatalogSummary }>(
      '/catalogs',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 }
    );
    return data.catalog;
  },

  update: async (id: string, formData: FormData): Promise<CatalogSummary> => {
    const { data } = await api.put<{ success: boolean; catalog: CatalogSummary }>(
      `/catalogs/${id}`,
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 30000 }
    );
    return data.catalog;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/catalogs/${id}`);
  },
};
