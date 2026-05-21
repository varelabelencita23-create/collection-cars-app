import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';

const SELLER_BG = Colors.tabBarBg;
const SELLER_ACCENT = Colors.accent;
const SELLER_INACTIVE = 'rgba(255,255,255,0.45)';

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
      color={focused ? SELLER_ACCENT : SELLER_INACTIVE}
    />
  );
}

export default function SellerLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: SELLER_BG,
            borderTopWidth: 0,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            elevation: 8,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.10,
            shadowRadius: 6,
          },
          tabBarActiveTintColor: SELLER_ACCENT,
          tabBarInactiveTintColor: SELLER_INACTIVE,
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
          }}
        />
      </Tabs>
  );
}
