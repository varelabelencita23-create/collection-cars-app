import { useState } from 'react';
import { router } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useOnboardingStore } from '../store/onboardingStore';
import { authService, AuthResponse, LoginPayload, RegisterPayload } from '../services/auth.service';
import { usersService } from '../services/users.service';
import { clearPersistedCache } from '../lib/queryClient';
import { Config } from '../constants/config';

/**
 * After setAuth() the token is stored but the login response may omit fields
 * like createdAt (or return stale cached values). This helper fires GET /auth/me
 * in the background and merges the full server profile into the store so that
 * screens like "Miembro desde" always have the real join date.
 *
 * Errors are swallowed intentionally — a failed hydration must not block navigation.
 */
export async function hydrateUserProfile(updateUser: (partial: Partial<import('../store/authStore').User>) => void) {
  try {
    const fullUser = await authService.me();
    // Spread all optional fields explicitly so any stale cached value in SecureStore
    // is overwritten even when the server response omits the key (e.g. after avatar deletion).
    updateUser({
      ...fullUser,
      avatar: fullUser.avatar,
      phone: fullUser.phone,
      storeInfo: fullUser.storeInfo,
      isActive: fullUser.isActive,
      sellerStatus: fullUser.sellerStatus,
    });
  } catch {
    // Non-fatal — profile fields will populate on next successful call
  }
}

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
      // Hydrate full profile (including createdAt) from the server in the background.
      hydrateUserProfile(updateUser);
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
      const result = await authService.register(payload);
      if (Config.EMAIL_VERIFICATION_REQUIRED) {
        router.push({
          pathname: '/(auth)/verify-email' as any,
          params: { email: payload.email.trim().toLowerCase() },
        });
      } else {
        const { user, token, refreshToken } = result as AuthResponse;
        setAuth(user, token, refreshToken);
        redirectByRole(user.role);
        hydrateUserProfile(updateUser);
      }
    } catch (err: unknown) {
      // Timeout + verification required: account likely created but email send was slow
      if (Config.EMAIL_VERIFICATION_REQUIRED && isAxiosTimeout(err)) {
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
      hydrateUserProfile(updateUser);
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
      hydrateUserProfile(updateUser);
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
    useOnboardingStore.getState().reset();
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

export function redirectByRole(role: string) {
  if (role === 'admin' || role === 'seller') {
    const { user } = useAuthStore.getState();
    const userId = user?.id ?? '';
    const { hasShownThisSession } = useOnboardingStore.getState();
    if (!hasShownThisSession(userId)) {
      router.replace('/onboarding' as any);
      return;
    }
  }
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
