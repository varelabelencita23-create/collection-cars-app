import api from './api';

/**
 * Retries a network call up to `maxRetries` times on transient failures.
 * Only retries on: timeout (ECONNABORTED), no-response network errors, and
 * 5xx server errors. Never retries 4xx client errors.
 * Backoff: 2 s → 4 s between attempts.
 */
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const e = err as Record<string, any>;
      const status: number | undefined = e?.response?.status;
      const code: string | undefined = e?.code;

      // Client errors are final — don't retry (400, 401, 403, 404, 413, 422…)
      if (status && status >= 400 && status < 500) throw err;

      // Only retry on retriable conditions
      const isRetriable =
        code === 'ECONNABORTED' ||   // timeout
        code === 'ERR_NETWORK' ||    // network down
        !e?.response;                // no response at all

      if (!isRetriable) throw err;
      if (attempt === maxRetries) break;

      // Exponential backoff: 2 s, 4 s
      await new Promise<void>(resolve => setTimeout(resolve, 2000 * (attempt + 1)));
    }
  }
  throw lastError;
}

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
  condition?: string; // legacy field — kept for backward compat with existing DB records
  isFavorite?: boolean;
  createdAt?: string;
  displayOrder?: number;
  hidden?: boolean;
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
      return withRetry(async () => {
        const { data } = await api.post<{ success: boolean; product: Product }>('/products', payload, {
          timeout: 120_000,
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return data.product;
      });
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
    return withRetry(async () => {
      const { data } = await api.put<{ success: boolean; product: Product }>(`/products/${id}`, payload, {
        timeout: 120_000,
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data.product;
    });
  },

  setHidden: async (id: string, hidden: boolean): Promise<Product> => {
    const fd = new FormData();
    fd.append('hidden', String(hidden));

    return productsService.update(id, fd);
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  },

  reorderProducts: async (items: Array<{ _id: string; displayOrder: number }>): Promise<void> => {
    await api.patch('/products/reorder', { items });
  },

  getCount: async (): Promise<number> => {
    const { data } = await api.get<{ success: boolean; total: number }>('/products/count');
    return typeof data.total === 'number' ? data.total : 0;
  },
};
