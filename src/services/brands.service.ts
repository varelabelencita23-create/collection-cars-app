import api from './api';

export interface Brand {
  _id: string;
  name: string;
  logo?: string;
  promoImage?: string;
  productCount?: number;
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
    const { data } = await api.get<{ brands: Brand[] }>('/brands');
    return data.brands ?? [];
  },

  getById: async (id: string): Promise<Brand> => {
    const { data } = await api.get<Brand>(`/brands/${id}`);
    return data;
  },

  create: async (name: string, logoUri: string, promoUri?: string): Promise<Brand> => {
    const fd = new FormData();
    fd.append('name', name);
    appendFile(fd, 'logo', logoUri);
    if (promoUri) appendFile(fd, 'promoImage', promoUri);
    const { data } = await api.post<Brand>('/brands', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  update: async (id: string, name: string, logoUri?: string, promoUri?: string): Promise<Brand> => {
    const fd = new FormData();
    fd.append('name', name);
    if (logoUri && isLocalUri(logoUri)) appendFile(fd, 'logo', logoUri);
    if (promoUri && isLocalUri(promoUri)) appendFile(fd, 'promoImage', promoUri);
    const { data } = await api.put<Brand>(`/brands/${id}`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  deleteById: async (id: string): Promise<void> => {
    await api.delete(`/brands/${id}`);
  },
};
