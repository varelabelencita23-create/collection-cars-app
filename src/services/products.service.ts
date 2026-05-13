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

export interface CreateProductPayload {
  title: string;
  model: string;
  price: number;
  brand: string;
  description?: string;
  stock?: number;
  condition?: 'nuevo' | 'usado' | 'sin_uso';
}

export const productsService = {
  getAll: async (filters: ProductFilters = {}): Promise<ProductsResponse> => {
    const params = { page: 1, limit: 20, ...filters };
    const { data } = await api.get<ProductsResponse>('/products', { params });
    return data;
  },

  getMine: async (): Promise<ProductsResponse> => {
    const { data } = await api.get<{ success: boolean; products: Product[] }>('/products/mine');
    const products = data.products ?? [];
    return { items: products, total: products.length, page: 1, limit: products.length };
  },

  create: async (payload: CreateProductPayload | FormData): Promise<Product> => {
    if (payload instanceof FormData) {
      const { data } = await api.post<Product>('/products', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }
    const { data } = await api.post<Product>('/products', payload);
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

  update: async (id: string, payload: FormData): Promise<Product> => {
    const { data } = await api.put<Product>(`/products/${id}`, payload, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },
};
