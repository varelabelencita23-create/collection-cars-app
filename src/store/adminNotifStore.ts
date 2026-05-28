import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AdminNotifState {
  lastSeenSuggestionsCount: number;
  archivedSuggestionIds: string[];
  archivedReportIds: string[];

  setLastSeenSuggestions: (count: number) => void;
  archiveSuggestion: (id: string) => void;
  unarchiveSuggestion: (id: string) => void;
  archiveReport: (id: string) => void;
  unarchiveReport: (id: string) => void;
}

export const useAdminNotifStore = create<AdminNotifState>()(
  persist(
    (set) => ({
      lastSeenSuggestionsCount: 0,
      archivedSuggestionIds: [],
      archivedReportIds: [],

      setLastSeenSuggestions: (count: number) =>
        set({ lastSeenSuggestionsCount: count }),

      archiveSuggestion: (id: string) =>
        set((s) => ({
          archivedSuggestionIds: s.archivedSuggestionIds.includes(id)
            ? s.archivedSuggestionIds
            : [...s.archivedSuggestionIds, id],
        })),

      unarchiveSuggestion: (id: string) =>
        set((s) => ({
          archivedSuggestionIds: s.archivedSuggestionIds.filter((x) => x !== id),
        })),

      archiveReport: (id: string) =>
        set((s) => ({
          archivedReportIds: s.archivedReportIds.includes(id)
            ? s.archivedReportIds
            : [...s.archivedReportIds, id],
        })),

      unarchiveReport: (id: string) =>
        set((s) => ({
          archivedReportIds: s.archivedReportIds.filter((x) => x !== id),
        })),
    }),
    {
      name: 'admin-notif-storage',
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
