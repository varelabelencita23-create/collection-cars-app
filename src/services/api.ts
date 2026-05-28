import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import { Config } from '../constants/config';
import { useAuthStore } from '../store/authStore';
import { queryClient, clearPersistedCache } from '../lib/queryClient';

const api = axios.create({
  baseURL: `${Config.API_BASE_URL}/api`,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Token refresh queue — holds pending requests while a refresh is in flight.
let isRefreshing = false;
let refreshQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

const processQueue = (error: unknown, token: string | null) => {
  refreshQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token!);
  });
  refreshQueue = [];
};

// Guard: prevents stacking multiple "session expired" alerts when several
// requests fail simultaneously after a single token refresh failure.
let sessionExpiredAlertShown = false;

const forceLogout = () => {
  clearPersistedCache();
  useAuthStore.getState().logout();

  if (!sessionExpiredAlertShown) {
    sessionExpiredAlertShown = true;
    Alert.alert(
      'Sesión expirada',
      'Tu sesión ha expirado. Volvé a iniciar sesión.',
      [{
        text: 'Aceptar',
        onPress: () => {
          sessionExpiredAlertShown = false;
          router.replace('/(auth)/welcome');
        },
      }],
      { cancelable: false }
    );
  }
};

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    if (error.response?.status !== 401) return Promise.reject(error);

    const store = useAuthStore.getState();

    // Not in an authenticated session — nothing to refresh
    if (!store.isAuthenticated) return Promise.reject(error);

    // Already retried this exact request — the new token didn't help, give up
    if (originalRequest._retry) {
      forceLogout();
      return Promise.reject(error);
    }

    const { refreshToken } = store;

    // No refresh token stored — logout immediately
    if (!refreshToken) {
      forceLogout();
      return Promise.reject(error);
    }

    // Another request is already refreshing — queue and wait
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        refreshQueue.push({ resolve, reject });
      }).then((newToken) => {
        originalRequest.headers.set('Authorization', `Bearer ${newToken}`);
        return api(originalRequest);
      }).catch((err) => Promise.reject(err));
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Use raw axios — not the intercepted `api` instance — to avoid a recursive 401 loop
      const { data } = await axios.post<{ token: string; refreshToken: string }>(
        `${Config.API_BASE_URL}/api/auth/refresh`,
        { refreshToken },
        { headers: { 'Content-Type': 'application/json' } }
      );

      store.setTokens(data.token, data.refreshToken);
      processQueue(null, data.token);

      originalRequest.headers.set('Authorization', `Bearer ${data.token}`);
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      forceLogout();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default api;
