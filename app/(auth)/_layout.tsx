import React, { useEffect } from 'react';
import { Stack, router } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';

export default function AuthLayout() {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (isAuthenticated && user) {
      if (user.role === 'seller') router.replace('/(seller)/home');
      else if (user.role === 'admin') router.replace('/(admin)/home');
      else router.replace('/(buyer)/home');
    }
  }, [_hasHydrated, isAuthenticated, user]);

  return <Stack screenOptions={{ headerShown: false, animation: 'fade' }} />;
}
