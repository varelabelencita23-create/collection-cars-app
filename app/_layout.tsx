import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from '../src/components/ui/ErrorBoundary';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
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
  );
}
