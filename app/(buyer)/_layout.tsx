import React, { useContext, useEffect } from 'react';
import { Tabs, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { useAuthStore } from '../../src/store/authStore';

export { FavoritesContext };

function TabIcon({
  name,
  outlineName,
  focused,
}: {
  name: keyof typeof Ionicons.glyphMap;
  outlineName: keyof typeof Ionicons.glyphMap;
  focused: boolean;
}) {
  return (
    <View style={tabItemStyles.wrap}>
      <Ionicons
        name={focused ? name : outlineName}
        size={24}
        color={focused ? Colors.white : 'rgba(255,255,255,0.42)'}
      />
      {focused && <View style={tabItemStyles.indicator} />}
    </View>
  );
}

function FavIcon({ focused }: { focused: boolean }) {
  const { count } = useContext(FavoritesContext);
  return (
    <View style={tabItemStyles.wrap}>
      <View>
        <Ionicons
          name={focused ? 'heart' : 'heart-outline'}
          size={24}
          color={focused ? Colors.white : 'rgba(255,255,255,0.42)'}
        />
        {count > 0 && (
          <View style={badge.wrap}>
            <Text style={badge.text}>{count > 9 ? '9+' : count}</Text>
          </View>
        )}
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
  indicator: {
    width: 22,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.accent,
  },
});

const badge = StyleSheet.create({
  wrap: {
    position: 'absolute',
    top: -5,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  text: {
    color: Colors.white,
    fontSize: 9,
    fontWeight: '700',
  },
});

export default function BuyerLayout() {
  const insets = useSafeAreaInsets();
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();

  useEffect(() => {
    if (!_hasHydrated) return;
    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
    } else if (user.role === 'seller') {
      router.replace('/(seller)/home');
    } else if (user.role === 'admin') {
      router.replace('/(admin)/home');
    }
  }, [_hasHydrated, isAuthenticated, user]);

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
        tabBarActiveTintColor: Colors.white,
        tabBarInactiveTintColor: 'rgba(255,255,255,0.42)',
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginBottom: 2,
        },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="home" outlineName="home-outline" focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="favorites"
        options={{
          tabBarLabel: 'Favoritos',
          tabBarIcon: ({ focused }) => <FavIcon focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <TabIcon name="person" outlineName="person-outline" focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}
