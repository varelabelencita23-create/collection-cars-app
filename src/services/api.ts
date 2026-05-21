import axios, { AxiosError, AxiosResponse, InternalAxiosRequestConfig } from 'axios';
import { Config } from '../constants/config';
import { useAuthStore } from '../store/authStore';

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

api.interceptors.response.use(
  (response: AxiosResponse) => response,
  (error: AxiosError) => {
    console.log('=== API ERROR ===');
    console.log('URL:', error.config?.url);
    console.log('Status:', error.response?.status);
    console.log('Data:', JSON.stringify(error.response?.data));
    console.log('Message:', error.message);
    console.log('================');
    if (error.response?.status === 401) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  }
);

export default api;
