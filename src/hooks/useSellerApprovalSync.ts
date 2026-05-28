import { useEffect, useCallback } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useAuthStore } from '../store/authStore';
import { authService } from '../services/auth.service';

const POLL_MS = 30_000;

/**
 * Silently polls GET /auth/me every 30 s (and on every foreground event)
 * while the signed-in user has sellerStatus === 'pending'.
 *
 * When the backend approves the request the fresh User object is merged
 * into the auth store.  Because the buyer layout guard reacts to store
 * changes it will automatically redirect to /onboarding (if needed) or
 * /(seller)/home — no forced logout or app restart required.
 *
 * The hook becomes a no-op as soon as sellerStatus leaves 'pending'
 * (approved, rejected, or paused) and cleans up its listeners.
 */
export function useSellerApprovalSync() {
  const updateUser = useAuthStore(s => s.updateUser);
  const sellerStatus = useAuthStore(s => s.user?.sellerStatus);
  const isAuthenticated = useAuthStore(s => s.isAuthenticated);

  const isPending = isAuthenticated && sellerStatus === 'pending';

  const check = useCallback(async () => {
    try {
      const fresh = await authService.me();
      if (fresh.sellerStatus !== 'pending') {
        updateUser(fresh);
      }
    } catch {
      // Network errors are non-fatal — next interval or foreground event will retry.
    }
  }, [updateUser]);

  useEffect(() => {
    if (!isPending) return;

    check();

    const id = setInterval(check, POLL_MS);

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (state === 'active') check();
    });

    return () => {
      clearInterval(id);
      sub.remove();
    };
  }, [isPending, check]);
}
