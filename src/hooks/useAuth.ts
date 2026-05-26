import { useState } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { authService, LoginPayload, RegisterPayload } from '../services/auth.service';
import { usersService } from '../services/users.service';
import { clearPersistedCache } from '../lib/queryClient';

export function useAuth() {
  const { setAuth, logout: storeLogout, updateUser, isLoading, setLoading } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [pendingPhone, setPendingPhone] = useState(false);

  const login = async (payload: LoginPayload) => {
    setLoading(true);
    setError(null);
    try {
      const { user, token, refreshToken } = await authService.login(payload);
      setAuth(user, token, refreshToken);
      redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Credenciales incorrectas. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const register = async (payload: RegisterPayload) => {
    setLoading(true);
    setError(null);
    try {
      // register no devuelve JWT — el usuario debe verificar el email primero
      await authService.register(payload);
      router.push({
        pathname: '/(auth)/verify-email' as any,
        params: { email: payload.email.trim().toLowerCase() },
      });
    } catch (err: unknown) {
      // Timeout means account was likely created but email send was slow — go to verify anyway
      if (isAxiosTimeout(err)) {
        router.push({
          pathname: '/(auth)/verify-email' as any,
          params: { email: payload.email.trim().toLowerCase() },
        });
        return;
      }
      setError(extractError(err) ?? 'Error al registrarse. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (email: string, code: string) => {
    setLoading(true);
    setError(null);
    try {
      const { user, token, refreshToken } = await authService.verifyEmail(email, code);
      setAuth(user, token, refreshToken);
      redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Código inválido o expirado.');
    } finally {
      setLoading(false);
    }
  };

  const loginWithGoogle = async (idToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const { user, token, refreshToken, requiresPhone } = await authService.googleAuth(idToken);
      setAuth(user, token, refreshToken);
      if (requiresPhone) {
        setPendingPhone(true);
      } else {
        redirectByRole(user.role);
      }
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Error al iniciar sesión con Google. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const submitPhone = async (phone: string) => {
    setLoading(true);
    setError(null);
    try {
      await usersService.updateMe({ phone });
      updateUser({ phone });
      setPendingPhone(false);
      const { user } = useAuthStore.getState();
      if (user) redirectByRole(user.role);
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Error al guardar el teléfono. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const dismissPendingPhone = () => {
    setPendingPhone(false);
    const { user } = useAuthStore.getState();
    if (user) redirectByRole(user.role);
  };

  const logout = async () => {
    const { refreshToken } = useAuthStore.getState();
    try { await authService.logout(refreshToken); } catch {}
    clearPersistedCache();
    storeLogout();
    router.replace('/(auth)/welcome');
  };

  return {
    login,
    register,
    verifyEmail,
    loginWithGoogle,
    submitPhone,
    dismissPendingPhone,
    logout,
    isLoading,
    error,
    setError,
    pendingPhone,
  };
}

function redirectByRole(role: string) {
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

function isAxiosTimeout(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as Record<string, unknown>;
  return e.code === 'ECONNABORTED' || (!e.response && e.code === 'ERR_NETWORK');
}
