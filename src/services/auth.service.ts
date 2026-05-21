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
  phone: string;
  role: 'buyer';
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface GoogleAuthResponse extends AuthResponse {
  requiresPhone?: boolean;
}

export const authService = {
  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  register: async (payload: RegisterPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/register', payload);
    return data;
  },

  googleAuth: async (idToken: string): Promise<GoogleAuthResponse> => {
    const { data } = await api.post<GoogleAuthResponse>('/auth/google', { idToken });
    return data;
  },

  logout: async (): Promise<void> => {
    try { await api.post('/auth/logout'); } catch {}
  },

  me: async (): Promise<User> => {
    const { data } = await api.get<User>('/auth/me');
    return data;
  },

  forgotPassword: async (email: string): Promise<void> => {
    await api.post('/auth/forgot-password', { email });
  },

  resetPassword: async (email: string, code: string, newPassword: string): Promise<void> => {
    await api.post('/auth/reset-password', { email, code, newPassword });
  },
};
