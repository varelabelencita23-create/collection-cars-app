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
    const { data } = await api.get('/seller-requests');
    return data;
  },

  approveRequest: async (id: string) => {
    await api.patch(`/seller-requests/${id}/approve`);
  },

  rejectRequest: async (id: string, reason?: string) => {
    await api.patch(`/seller-requests/${id}/reject`, reason ? { reason } : undefined);
  },
};
