import React, { useState } from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, Pressable, View, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FavoritesContext } from '../../src/context/FavoritesContext';

const ADMIN_BG = '#37474F';
const ADMIN_ACCENT = '#FDC010';
const ADMIN_INACTIVE = '#CFD8DC';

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
  const [favorites, setFavorites] = useState<string[]>([]);

  const toggleFavorite = (id: string) => {
    setFavorites(prev =>
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  return (
    <FavoritesContext.Provider value={{ favorites, toggleFavorite }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: ADMIN_BG,
            borderTopWidth: 0,
            height: 60 + insets.bottom,
            paddingBottom: insets.bottom,
            overflow: 'visible',
            ...Platform.select({
              ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: -2 },
                shadowOpacity: 0.10,
                shadowRadius: 6,
              },
              android: { elevation: 0 },
            }),
          },
          tabBarActiveTintColor: ADMIN_ACCENT,
          tabBarInactiveTintColor: ADMIN_INACTIVE,
          tabBarLabelStyle: { fontSize: 11, fontWeight: '600', marginBottom: 2 },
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
          name="my-products"
          options={{
            tabBarLabel: 'Productos',
            tabBarIcon: ({ focused }) => (
              <TabIcon name="grid" outline="grid-outline" focused={focused} />
            ),
          }}
        />
        <Tabs.Screen
          name="add-product"
          options={{
            tabBarShowLabel: false,
            tabBarButton: ({ onPress }) => (
              <Pressable
                onPress={onPress}
                android_ripple={{ color: 'transparent' }}
                style={styles.fabWrapper}
              >
                <View style={styles.fabCircle}>
                  <Ionicons name="add" size={30} color={ADMIN_BG} />
                </View>
              </Pressable>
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
        <Tabs.Screen name="favorites" options={{ href: null }} />
        <Tabs.Screen name="requests" options={{ href: null }} />
        <Tabs.Screen name="brands" options={{ href: null }} />
        <Tabs.Screen name="offers" options={{ href: null }} />
      </Tabs>
    </FavoritesContext.Provider>
  );
}

const styles = StyleSheet.create({
  fabWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    top: -16,
  },
  fabCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
  },
});
