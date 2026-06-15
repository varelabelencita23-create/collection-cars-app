import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { useAuthStore } from '../../src/store/authStore';
import { CustomTabBar } from '../../src/components/ui/CustomTabBar';

export default function SellerLayout() {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
    } else if (user.role === 'buyer') {
      router.replace('/(buyer)/home');
    } else if (user.role === 'admin') {
      router.replace('/(admin)/home');
    }
  }, [_hasHydrated, isAuthenticated, user]);

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <CustomTabBar {...props} />}
    >
      <Tabs.Screen name="home"        options={{ title: 'Inicio' }} />
      <Tabs.Screen name="catalogs"    options={{ title: 'Catálogo' }} />
      <Tabs.Screen name="add-product" options={{ title: 'Añadir' }} />
      <Tabs.Screen name="my-products" options={{ title: 'Productos' }} />
      <Tabs.Screen name="profile"     options={{ title: 'Perfil' }} />
      <Tabs.Screen name="favorites"   options={{ href: null }} />
    </Tabs>
  );
}
