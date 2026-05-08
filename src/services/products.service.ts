import api from './api';

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  images: string[];
  brand: string;
  brandId: string;
  condition: 'nuevo' | 'usado' | 'sin_uso';
  stock: number;
  seller: {
    _id: string;
    name: string;
    avatar?: string;
    phone?: string;
    verified?: boolean;
  };
  isFavorite?: boolean;
  createdAt?: string;
}

export interface ProductsResponse {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  brand?: string;
  search?: string;
}

export const productsService = {
  getAll: async (filters: ProductFilters = {}): Promise<ProductsResponse> => {
    const params = { page: 1, limit: 20, ...filters };
    const { data } = await api.get<ProductsResponse>('/products', { params });
    return data;
  },

  getById: async (id: string): Promise<Product> => {
    const { data } = await api.get<Product>(`/products/${id}`);
    return data;
  },

  getSimilar: async (id: string): Promise<Product[]> => {
    const { data } = await api.get<Product[]>(`/products/${id}/similar`);
    return data;
  },
};
