import { useState } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { authService, LoginPayload, RegisterPayload } from '../services/auth.service';

export function useAuth() {
  const { setAuth, logout: storeLogout, isLoading, setLoading } = useAuthStore();
  const [error, setError] = useState<string | null>(null);

  const login = async (payload: LoginPayload) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.login(payload);
      console.log('[Auth] Login raw response:', JSON.stringify(response));
      console.log('[Auth] user.role:', response.user?.role);
      const { user, token } = response;
      setAuth(user, token);
      redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Credenciales incorrectas. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setLoading(true);
    setError(null);
    try {
      const { user, token } = await authService.register(payload);
      setAuth(user, token);
      redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Error al registrarse. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // Receives idToken from Google OAuth
  const loginWithGoogle = async (idToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const { user, token } = await authService.googleAuth(idToken);
      setAuth(user, token);
      redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Error al iniciar sesión con Google. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    await authService.logout();
    storeLogout();
    router.replace('/(auth)/welcome');
  };

  return { login, register, loginWithGoogle, logout, isLoading, error, setError };
}

function redirectByRole(role: string) {
  console.log('[Auth] redirectByRole called with role:', JSON.stringify(role));
  if (role === 'seller') router.replace('/(seller)/home');
  else if (role === 'admin') router.replace('/(admin)/home');
  else router.replace('/(buyer)/home');
}

function extractError(err: unknown): string | null {
  if (err && typeof err === 'object' && 'response' in err) {
    const resp = (err as { response?: { data?: { message?: string } } }).response;
    return resp?.data?.message ?? null;
  }
  return null;
}
