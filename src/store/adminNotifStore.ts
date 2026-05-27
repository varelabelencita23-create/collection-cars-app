/**
 * adminNotifStore.ts
 *
 * Centralized, persisted store for admin notification state.
 * Replaces the previous direct AsyncStorage usage for tracking
 * which suggestions have been seen. Using Zustand ensures that
 * any component subscribing to this store (layout badge, profile
 * screen) reacts immediately when the suggestions screen marks
 * items as read — no polling, no stale cache.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AdminNotifState {
  /**
   * The total number of suggestions the admin had already seen
   * the last time they visited the Suggestions screen.
   * newSuggestions = max(0, totalSuggestions - lastSeenSuggestionsCount)
   */
  lastSeenSuggestionsCount: number;

  /** Called by the Suggestions screen after loading and displaying all suggestions. */
  setLastSeenSuggestions: (count: number) => void;
}

export const useAdminNotifStore = create<AdminNotifState>()(
  persist(
    (set) => ({
      lastSeenSuggestionsCount: 0,

      setLastSeenSuggestions: (count: number) =>
        set({ lastSeenSuggestionsCount: count }),
    }),
    {
      name: 'admin-notif-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
