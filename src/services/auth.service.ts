import axios from 'axios';
import api from './api';
import { User } from '../store/authStore';
import { Config } from '../constants/config';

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
  refreshToken: string;
}

export interface GoogleAuthResponse extends AuthResponse {
  requiresPhone?: boolean;
}

export const authService = {
  // Returns AuthResponse (token + user) when EMAIL_VERIFICATION_REQUIRED=false,
  // or { message } when verification is required.
  register: async (payload: RegisterPayload): Promise<AuthResponse | { message: string }> => {
    const { data } = await api.post<AuthResponse | { message: string }>('/auth/register', payload);
    return data;
  },

  verifyEmail: async (email: string, code: string): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/verify-email', { email, code });
    return data;
  },

  resendCode: async (email: string): Promise<{ message: string }> => {
    const { data } = await api.post<{ message: string }>('/auth/resend-code', { email });
    return data;
  },

  login: async (payload: LoginPayload): Promise<AuthResponse> => {
    const { data } = await api.post<AuthResponse>('/auth/login', payload);
    return data;
  },

  googleAuth: async (idToken: string): Promise<GoogleAuthResponse> => {
    const { data } = await api.post<GoogleAuthResponse>('/auth/google', { idToken });
    return data;
  },

  // Logout uses raw axios to bypass the auth interceptor — token may already be expired
  logout: async (refreshToken?: string | null): Promise<void> => {
    try {
      await axios.post(
        `${Config.API_BASE_URL}/api/auth/logout`,
        { refreshToken: refreshToken ?? undefined },
        { headers: { 'Content-Type': 'application/json' } }
      );
    } catch (err) {
      // Best-effort: proceed with local logout even if the server call fails.
      console.warn('[auth] server-side logout failed:', err);
    }
  },

  me: async (): Promise<User> => {
    const { data } = await api.get<{ success: boolean; user: User }>('/auth/me');
    return data.user;
  },

  forgotPassword: async (email: string): Promise<{ temporaryPassword: string }> => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  verifyResetCode: async (email: string, code: string): Promise<void> => {
    await api.post('/auth/verify-reset-code', { email, code });
  },

  resetPassword: async (email: string, code: string, newPassword: string): Promise<void> => {
    await api.post('/auth/reset-password', { email, code, newPassword });
  },
};
