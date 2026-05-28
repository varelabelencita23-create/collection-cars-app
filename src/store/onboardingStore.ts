import { create } from 'zustand';

interface OnboardingState {
  /** userId for whom onboarding has been shown in the current in-memory session.
   *  Resets automatically on every app restart (no AsyncStorage).
   *  Set to the userId after the user completes the slides.  */
  shownForUserId: string | null;
  hasShownThisSession: (userId: string) => boolean;
  markShownThisSession: (userId: string) => void;
  /** Call on explicit logout so a subsequent in-session re-login triggers onboarding again. */
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>()((set, get) => ({
  shownForUserId: null,
  hasShownThisSession: (userId) => get().shownForUserId === userId,
  markShownThisSession: (userId) => set({ shownForUserId: userId }),
  reset: () => set({ shownForUserId: null }),
}));
