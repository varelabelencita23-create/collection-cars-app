import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';

function TabIcon({ name, outline, focused }: { name: keyof typeof Ionicons.glyphMap; outline: keyof typeof Ionicons.glyphMap; focused: boolean }) {
  return (
    <Ionicons
      name={focused ? name : outline}
      size={24}
      color={focused ? Colors.accent : 'rgba(255,255,255,0.45)'}
    />
  );
}

export default function AdminLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: Colors.tabBarBg,
          borderTopWidth: 0,
          height: 54 + insets.bottom,
          paddingBottom: insets.bottom,
        },
        tabBarActiveTintColor: Colors.accent,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.45)',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ focused }) => <TabIcon name="grid" outline="grid-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="requests"
        options={{
          tabBarLabel: 'Solicitudes',
          tabBarIcon: ({ focused }) => <TabIcon name="document-text" outline="document-text-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="brands"
        options={{
          tabBarLabel: 'Marcas',
          tabBarIcon: ({ focused }) => <TabIcon name="pricetag" outline="pricetag-outline" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ focused }) => <TabIcon name="person" outline="person-outline" focused={focused} />,
        }}
      />
    </Tabs>
  );
}
