import { useState } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { authService, LoginPayload, RegisterPayload } from '../services/auth.service';
import { usersService } from '../services/users.service';

export function useAuth() {
  const { setAuth, logout: storeLogout, updateUser, isLoading, setLoading } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [pendingPhone, setPendingPhone] = useState(false);

  const login = async (payload: LoginPayload) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.login(payload);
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

  const loginWithGoogle = async (idToken: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authService.googleAuth(idToken);
      const { user, token, requiresPhone } = response;
      setAuth(user, token);
      if (requiresPhone) {
        // Token is saved; show phone modal before redirecting
        setPendingPhone(true);
      } else {
        redirectByRole(user.role);
      }
    } catch (err: unknown) {
      setError(extractError(err) ?? 'Error al iniciar sesión con Google. Intentá de nuevo.');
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
      setError(extractError(err) ?? 'Error al guardar el teléfono. Intentá de nuevo.');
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
    await authService.logout();
    storeLogout();
    router.replace('/(auth)/welcome');
  };

  return {
    login,
    register,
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
