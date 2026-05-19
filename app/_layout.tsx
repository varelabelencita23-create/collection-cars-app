import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary';
import { FavoritesContext } from '../src/context/FavoritesContext';
import { useFavorites } from '../src/hooks/useFavorites';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const favHook = useFavorites();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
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
            name="product/[id]"
            options={{ animation: 'slide_from_right' }}
          />
          <Stack.Screen
            name="store/[id]"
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
    </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
