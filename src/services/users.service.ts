import api from './api';
import { User } from '../store/authStore';

export interface AdminSeller {
  _id: string;
  name: string;
  email: string;
  storeInfo?: { storeName?: string; promoImage?: string };
  isActive: boolean;
  sellerStatus?: string;
  createdAt: string;
}

export const usersService = {
  updateMe: async (params: {
    name?: string;
    email?: string;
    phone?: string;
    whatsappNumber?: string;
    avatarUri?: string;
    avatarType?: string;
    avatarName?: string;
  }): Promise<User> => {
    const fd = new FormData();
    if (params.name !== undefined) fd.append('name', params.name);
    if (params.email !== undefined) fd.append('email', params.email);
    if (params.phone !== undefined) fd.append('phone', params.phone);
    if (params.whatsappNumber !== undefined) fd.append('whatsappNumber', params.whatsappNumber);
    if (params.avatarUri) {
      fd.append('avatar', {
        uri: params.avatarUri,
        type: params.avatarType ?? 'image/jpeg',
        name: params.avatarName ?? 'avatar.jpg',
      } as any);
    }
    const { data } = await api.put<{ success: boolean; user: User }>('/users/me', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      transformRequest: (body, headers) => {
        // Dejar que React Native XHR setee el boundary correcto
        if (headers) delete (headers as Record<string, unknown>)['Content-Type'];
        return body;
      },
    });
    return data.user;
  },

  // ── Admin-only ────────────────────────────────────────────────────────────

  getSellers: async (): Promise<AdminSeller[]> => {
    const { data } = await api.get<{ success: boolean; sellers: AdminSeller[] }>('/users/sellers');
    return data.sellers ?? [];
  },

  // Toggles isActive for any user (buyers, sellers, admins)
  suspendToggle: async (id: string): Promise<boolean> => {
    const { data } = await api.put<{ success: boolean; isActive: boolean }>(`/users/${id}/suspend`);
    return data.isActive;
  },

  // Sets sellerStatus='paused' + isActive=false. Seller-only.
  pauseSeller: async (id: string): Promise<void> => {
    await api.patch(`/users/${id}/pause`);
  },

  // Restores sellerStatus='approved' + isActive=true. Seller-only.
  reactivateSeller: async (id: string): Promise<void> => {
    await api.patch(`/users/${id}/reactivate`);
  },

  // Degrades seller to buyer: clears role, sellerStatus, and storeInfo.
  degradeSeller: async (id: string): Promise<void> => {
    await api.delete(`/users/${id}/seller`);
  },
};
