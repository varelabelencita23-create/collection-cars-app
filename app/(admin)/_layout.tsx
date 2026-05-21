import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sellerService } from '../../src/services/seller.service';
import { Colors } from '../../src/constants/colors';

const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;
const ADMIN_INACTIVE = 'rgba(255,255,255,0.45)';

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
    <Ionicons
      name={focused ? name : outline}
      size={24}
      color={focused ? ADMIN_ACCENT : ADMIN_INACTIVE}
    />
  );
}

export default function AdminLayout() {
  const insets = useSafeAreaInsets();

  const { data: requestsData = [] } = useQuery({
    queryKey: ['sellerRequests'],
    queryFn: sellerService.getRequests,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
  const pendingCount = (requestsData as any[]).filter(r => r.status === 'pending').length;

  return (
    <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: ADMIN_BG,
            borderTopWidth: 0,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            elevation: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.10,
            shadowRadius: 6,
          },
          tabBarActiveTintColor: ADMIN_ACCENT,
          tabBarInactiveTintColor: ADMIN_INACTIVE,
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            marginBottom: 2,
            color: '#FFFFFF',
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
          name="profile"
          options={{
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ focused }) => (
              <TabIcon name="person" outline="person-outline" focused={focused} />
            ),
            tabBarBadge: pendingCount > 0 ? pendingCount : undefined,
            tabBarBadgeStyle: { backgroundColor: '#E53935', fontSize: 10 },
          }}
        />
        <Tabs.Screen name="requests" options={{ href: null }} />
        <Tabs.Screen name="brands" options={{ href: null }} />
        <Tabs.Screen name="offers" options={{ href: null }} />
        <Tabs.Screen name="stores" options={{ href: null }} />
        <Tabs.Screen name="users" options={{ href: null }} />

      </Tabs>
  );
}
