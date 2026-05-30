import api from './api';

export interface Brand {
  _id: string;
  name: string;
  iconUrl?: string;
  promoImageUrl?: string;
  productCount?: number;
  order?: number;
  isSystemBrand?: boolean;
}

const appendFile = (fd: FormData, key: string, uri: string) => {
  const ext = uri.split('.').pop()?.toLowerCase() ?? 'jpg';
  fd.append(key, {
    uri,
    name: `${key}.${ext}`,
    type: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
  } as any);
};

const isLocalUri = (uri: string) => !uri.startsWith('http');

export const brandsService = {
  getAll: async (): Promise<Brand[]> => {
    const { data } = await api.get<{ success: boolean; brands: Brand[] }>('/brands');
    return data.brands ?? [];
  },

  getById: async (id: string): Promise<Brand> => {
    const { data } = await api.get<{ success: boolean; brand: Brand }>(`/brands/${id}`);
    return data.brand;
  },

  create: async (name: string, iconUri: string, promoUri?: string): Promise<Brand> => {
    const fd = new FormData();
    fd.append('name', name);
    appendFile(fd, 'icon', iconUri);
    if (promoUri) appendFile(fd, 'promoImage', promoUri);
    const { data } = await api.post<{ success: boolean; brand: Brand }>('/brands', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.brand;
  },

  update: async (id: string, name: string, iconUri?: string, promoUri?: string): Promise<Brand> => {
    const fd = new FormData();
    fd.append('name', name);
    if (iconUri && isLocalUri(iconUri)) appendFile(fd, 'icon', iconUri);
    if (promoUri && isLocalUri(promoUri)) appendFile(fd, 'promoImage', promoUri);
    const { data } = await api.put<{ success: boolean; brand: Brand }>(`/brands/${id}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.brand;
  },

  reorder: async (id: string, order: number): Promise<void> => {
    const fd = new FormData();
    fd.append('order', String(order));
    await api.put(`/brands/${id}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  reorderBulk: async (items: Array<{ _id: string; order: number }>): Promise<void> => {
    await api.patch('/brands/reorder', { items });
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/brands/${id}`);
  },
};
