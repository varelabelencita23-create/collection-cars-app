import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <QueryClientProvider client={queryClient}>
    <ErrorBoundary>
      <SafeAreaProvider>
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
      </SafeAreaProvider>
    </ErrorBoundary>
    </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
