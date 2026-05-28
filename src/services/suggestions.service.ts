import api from './api';

export interface Suggestion {
  _id: string;
  user: { _id: string; name: string; email: string; role: string };
  message: string;
  createdAt: string;
}

export const suggestionsService = {
  create: async (message: string): Promise<void> => {
    await api.post('/suggestions', { message });
  },

  getAll: async (): Promise<Suggestion[]> => {
    const { data } = await api.get<{ suggestions: Suggestion[] }>('/suggestions');
    return data.suggestions ?? [];
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/suggestions/${id}`);
  },
};
