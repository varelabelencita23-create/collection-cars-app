import { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { Query, focusManager } from '@tanstack/react-query';
import { queryClient, persister } from '../src/lib/queryClient';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary';
import { FavoritesContext } from '../src/context/FavoritesContext';
import { useFavorites } from '../src/hooks/useFavorites';

import { correrDiagnosticoRed } from '../src/services/diagnostico';
SplashScreen.preventAutoHideAsync();

// Persist public catalog data so Home can render immediately on app launch or
// reload while its normal background refresh checks for newer products.
const persistOptions = {
  persister,
  dehydrateOptions: {
    shouldDehydrateQuery: (query: Query) => {
      const key = query.queryKey[0];
      if (key === 'brands' || key === 'promotions') return true;
      if (key !== 'products') return false;

      const filters = query.queryKey[1];
      const page = query.queryKey[2];
      const isUnfilteredCatalogPage =
        page === 1 &&
        (!filters || typeof filters !== 'object' ||
          !Object.values(filters as Record<string, unknown>).some(Boolean));

      return isUnfilteredCatalogPage;
    },
  },
};



export default function RootLayout() {
  const favHook = useFavorites();

  useEffect(() => {
    correrDiagnosticoRed();
    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      focusManager.setFocused(state === 'active');
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
    <ErrorBoundary>
      <SafeAreaProvider>
        <FavoritesContext.Provider value={favHook}>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false, animation: 'fade' }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(buyer)" />
          <Stack.Screen name="(seller)" />
          <Stack.Screen name="(admin)" />
          <Stack.Screen
            name="onboarding"
            options={{ animation: 'fade', gestureEnabled: false }}
          />
          <Stack.Screen
            name="product/[id]"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="store/[id]"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="store-catalogs/[id]"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="seller-request"
            options={{ animation: 'slide_from_bottom' }}
          />
        </Stack>
        </FavoritesContext.Provider>
      </SafeAreaProvider>
    </ErrorBoundary>
    </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}
