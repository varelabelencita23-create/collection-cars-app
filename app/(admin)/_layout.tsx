import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useAdminNotifications } from '../../src/hooks/useAdminNotifications';
import { CustomTabBar } from '../../src/components/ui/CustomTabBar';

export default function AdminLayout() {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
    } else if (user.role === 'buyer') {
      router.replace('/(buyer)/home');
    } else if (user.role === 'seller') {
      router.replace('/(seller)/home');
    }
  }, [_hasHydrated, isAuthenticated, user]);

  const { total: notifTotal } = useAdminNotifications();

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <CustomTabBar {...props} profileBadge={notifTotal > 0 ? notifTotal : undefined} />
      )}
    >
      <Tabs.Screen name="home"        options={{ title: 'Inicio' }} />
      <Tabs.Screen name="catalogs"    options={{ title: 'Catálogo' }} />
      <Tabs.Screen name="add-product" options={{ title: 'Añadir' }} />
      <Tabs.Screen name="my-products" options={{ title: 'Productos' }} />
      <Tabs.Screen name="profile"     options={{ title: 'Perfil' }} />
      <Tabs.Screen name="favorites"   options={{ href: null }} />
      <Tabs.Screen name="requests"    options={{ href: null }} />
      <Tabs.Screen name="brands"      options={{ href: null }} />
      <Tabs.Screen name="offers"      options={{ href: null }} />
      <Tabs.Screen name="stores"      options={{ href: null }} />
      <Tabs.Screen name="users"       options={{ href: null }} />
      <Tabs.Screen name="reports"     options={{ href: null }} />
      <Tabs.Screen name="suggestions" options={{ href: null }} />
      <Tabs.Screen name="stats"       options={{ href: null }} />
    </Tabs>
  );
}
