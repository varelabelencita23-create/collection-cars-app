import { QueryClient } from '@tanstack/react-query';
import type { PersistedClient } from '@tanstack/react-query-persist-client';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEY = 'RQPC';

/**
 * Singleton QueryClient shared across the app.
 *
 * Cache strategy by data type:
 * - Brands:     10 min stale — catalog changes are admin-driven and rare
 * - Promotions:  5 min stale — updated by admin, moderate frequency
 * - Products:    2 min stale — content changes are the most frequent
 * - Profile:     2 min stale (default) — personal data, rarely changes mid-session
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 2 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      retry: 1,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      refetchOnMount: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

/** AsyncStorage-backed persister — compatible with Expo Go. */
export const persister = {
  persistClient: async (client: PersistedClient): Promise<void> => {
    try {
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(client));
    } catch {}
  },
  restoreClient: async (): Promise<PersistedClient | undefined> => {
    try {
      const data = await AsyncStorage.getItem(CACHE_KEY);
      return data ? JSON.parse(data) as PersistedClient : undefined;
    } catch {
      return undefined;
    }
  },
  removeClient: async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem(CACHE_KEY);
    } catch {}
  },
};

/**
 * Clears both the in-memory QueryClient cache and the AsyncStorage persisted snapshot.
 * Called on logout and on auth failure — ensures no stale data survives across sessions.
 */
export const clearPersistedCache = (): void => {
  queryClient.clear();
  AsyncStorage.removeItem(CACHE_KEY).catch(() => {});
};
