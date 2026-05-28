import React, { useEffect, useRef } from 'react';
import { Stack, router } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';

export default function AuthLayout() {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  // Only redirect on initial hydration (app opened while already logged in).
  // Fresh logins are handled by redirectByRole in useAuth.ts → they navigate
  // to /onboarding before this effect would run again, so we must not override.
  const handledHydration = useRef(false);

  useEffect(() => {
    if (!_hasHydrated) return;
    if (handledHydration.current) return;
    handledHydration.current = true;

    if (isAuthenticated && user) {
      if (user.role === 'seller') router.replace('/(seller)/home');
      else if (user.role === 'admin') router.replace('/(admin)/home');
      else router.replace('/(buyer)/home');
    }
  }, [_hasHydrated, isAuthenticated, user]);

  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}
