import React, { useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAuthStore } from '../../src/store/authStore';
import { useAdminNotifications } from '../../src/hooks/useAdminNotifications';

function TabIcon({
  name,
  outline,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  outline: keyof typeof Ionicons.glyphMap;
  focused: boolean;
}) {
  return (
    <View style={tabItemStyles.wrap}>
      <View style={[tabItemStyles.iconWrap, focused && tabItemStyles.iconWrapFocused]}>
        <Ionicons
          name={focused ? name : outline}
          size={24}
          color={focused ? Colors.accent : 'rgba(255,255,255,0.42)'}
        />
      </View>
      {focused && <View style={tabItemStyles.indicator} />}
    </View>
  );
}

const tabItemStyles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap: 3,
  },
  iconWrap: {
    width: 40,
    height: 32,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapFocused: {
    backgroundColor: 'rgba(255,255,255,0.13)',
  },
  indicator: {
    width: 20,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: Colors.accent,
  },
});

export default function AdminLayout() {
  const insets = useSafeAreaInsets();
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

  // Aggregate all admin notification categories into a single reactive total.
  // React Query deduplicates these queries with screens that use the same keys.
  const { total: notifTotal } = useAdminNotifications();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.tabBarBg,
          borderTopWidth: 1.5,
          borderTopColor: 'rgba(196,162,74,0.22)',
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom,
          elevation: 14,
          shadowColor: Colors.shadowGreen,
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.18,
          shadowRadius: 10,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.42)',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 2,
          color: Colors.white,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="home" outline="home-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          tabBarLabel: 'Favoritos',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="heart" outline="heart-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="add-product"
        options={{
          tabBarLabel: 'Añadir',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="add-circle" outline="add-circle-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="my-products"
        options={{
          tabBarLabel: 'Productos',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="grid" outline="grid-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="catalogs"
        options={{
          tabBarLabel: 'Catálogos',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="albums" outline="albums-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="person" outline="person-outline" focused={focused} />
          ),
          tabBarBadge: notifTotal > 0 ? notifTotal : undefined,
          tabBarBadgeStyle: { backgroundColor: Colors.error, fontSize: 10 },
        }}
      />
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
