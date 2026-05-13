import api from './api';
import { User } from '../store/authStore';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: 'buyer';
}

export interface AuthResponse {
  user: User;
  token: string;
}

export const authService = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    console.log('[authService] /auth/login raw data:', JSON.stringify(data));
    return data;
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  googleAuth: async (idToken: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/google', { idToken });
    return data;
  },

  logout: async (): Promise<void> => {
    try { await api.post('/auth/logout'); } catch {}
  },

  me: async (): Promise<User> => {
    const { data } = await api.get<User>('/auth/me');
    return data;
  },
};
