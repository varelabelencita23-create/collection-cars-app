import api from './api';

export interface SellerRequestPayload {
  businessName: string;
  description: string;
  experience: string;
  contactName: string;
  email: string;
  phone: string;
}

export const sellerService = {
  submitRequest: async (payload: SellerRequestPayload): Promise<void> => {
    await api.post('/seller-requests', payload);
  },

  getRequests: async () => {
    const { data } = await api.get<{ success: boolean; requests: any[] }>('/seller-requests');
    return data.requests ?? [];
  },

  approveRequest: async (id: string) => {
    await api.put(`/seller-requests/${id}/approve`);
  },

  rejectRequest: async (id: string, comment?: string) => {
    await api.put(`/seller-requests/${id}/reject`, comment ? { comment } : undefined);
  },

  pauseSeller: async (requestId: string) => {
    await api.patch(`/seller-requests/${requestId}/pause`);
  },

  reactivateSeller: async (requestId: string) => {
    await api.patch(`/seller-requests/${requestId}/reactivate`);
  },

  deleteSeller: async (requestId: string) => {
    await api.delete(`/seller-requests/${requestId}`);
  },
};
