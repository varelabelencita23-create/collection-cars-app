import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface UserStoreInfo {
  storeName?: string;
  description?: string;
  whatsappNumber?: string;
  instagramUrl?: string;
  facebookUrl?: string;
  bannerImage?: string;
  startDate?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'buyer' | 'seller' | 'admin';
  avatar?: string;
  phone?: string;
  createdAt?: string;
  sellerStatus?: 'none' | 'pending' | 'approved' | 'rejected' | 'paused';
  isActive?: boolean;
  storeInfo?: UserStoreInfo;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (partial: Partial<User>) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      setAuth: (user: User, token: string) =>
        set({ user, token, isAuthenticated: true, isLoading: false }),

      updateUser: (partial: Partial<User>) =>
        set(state => ({ user: state.user ? { ...state.user, ...partial } : null })),

      logout: () =>
        set({ user: null, token: null, isAuthenticated: false }),

      setLoading: (isLoading: boolean) => set({ isLoading }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }),
    }
  )
);
