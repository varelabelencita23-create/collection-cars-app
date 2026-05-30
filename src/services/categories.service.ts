import api from './api';

export interface Category {
  _id: string;
  name: string;
  displayOrder?: number;
  isActive?: boolean;
}

export const categoriesService = {
  getAll: async (): Promise<Category[]> => {
    const { data } = await api.get<{ success: boolean; categories: Category[] }>('/categories');
    return data.categories ?? [];
  },

  reorderCategories: async (items: Array<{ _id: string; displayOrder: number }>): Promise<void> => {
    await api.patch('/categories/reorder', { items });
  },
};
