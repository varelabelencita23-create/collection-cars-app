import api from './api';

export interface BrandRef {
  _id: string;
  name: string;
  iconUrl?: string;
}

export interface SellerRef {
  _id: string;
  name: string;
  avatar?: string;
  phone?: string;
  isActive?: boolean;
  sellerStatus?: string;
  averageRating?: number;
  totalReviews?: number;
  storeInfo?: {
    storeName: string;
    bannerImage?: string;
    whatsappNumber?: string;
    description?: string;
    instagramUrl?: string;
    facebookUrl?: string;
    catalogPdfUrl?: string;
    startDate?: string;
  };
}

export interface Product {
  _id: string;
  title?: string;
  model?: string;
  description: string;
  price: number;
  images: string[];
  brand: BrandRef | string;
  stock: number;
  seller: SellerRef;
  category?: string;
  condition?: 'nuevo' | 'sin_uso' | 'usado';
  isFavorite?: boolean;
  createdAt?: string;
}

export interface ProductsResponse {
  products: Product[];
  total: number;
  page: number;
  pages: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  brand?: string;
  search?: string;
  seller?: string;
  category?: string;
  minRating?: number;
}

export interface CreateProductPayload {
  title: string;
  model: string;
  price: number;
  brand: string;
  description?: string;
  category?: string;
  stock?: number;
  condition?: 'nuevo' | 'sin_uso' | 'usado';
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
    return { products, total: products.length, page: 1, pages: 1 };
  },

  create: async (payload: CreateProductPayload | FormData): Promise<Product> => {
    if (payload instanceof FormData) {
      const { data } = await api.post<{ success: boolean; product: Product }>('/products', payload, {
        timeout: 60000,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.product;
    }
    const { data } = await api.post<{ success: boolean; product: Product }>('/products', payload);
    return data.product;
  },

  getById: async (id: string): Promise<Product> => {
    const { data } = await api.get<{ success: boolean; product: Product }>(`/products/${id}`);
    return data.product;
  },

  getSimilar: async (id: string): Promise<Product[]> => {
    const { data } = await api.get<{ success: boolean; products: Product[] }>(`/products/similar/${id}`);
    return data.products ?? [];
  },

  update: async (id: string, payload: FormData): Promise<Product> => {
    const { data } = await api.put<{ success: boolean; product: Product }>(`/products/${id}`, payload, {
      timeout: 60000,
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.product;
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },
};
