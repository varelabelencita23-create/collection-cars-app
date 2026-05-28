import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useAuthStore } from '../src/store/authStore';
import { useOnboardingStore } from '../src/store/onboardingStore';
import OnboardingSlider, { OnboardingSlide } from '../src/components/onboarding/OnboardingSlider';
import { Colors } from '../src/constants/colors';

// Static require() calls — Metro bundler requires these to be literal strings.
const SLIDES_ADMIN: OnboardingSlide[] = [
  { id: 'admin-1', image: require('../assets/onboarding/1ADMIN.png') },
  { id: 'admin-2', image: require('../assets/onboarding/2ADMIN.png') },
  { id: 'admin-3', image: require('../assets/onboarding/3ADMIN.png') },
];

const SLIDES_SELLER: OnboardingSlide[] = [
  { id: 'seller-1', image: require('../assets/onboarding/1SELLER.png') },
  { id: 'seller-2', image: require('../assets/onboarding/2SELLER.png') },
  { id: 'seller-3', image: require('../assets/onboarding/3SELLER.png') },
];

function dashboardForRole(role: string) {
  if (role === 'admin') return '/(admin)/home';
  if (role === 'seller') return '/(seller)/home';
  return '/(buyer)/home';
}

export default function OnboardingScreen() {
  const { user } = useAuthStore();
  const { hasShownThisSession, markShownThisSession } = useOnboardingStore();

  useEffect(() => {
    // Buyers never see onboarding — redirect immediately.
    if (!user || user.role === 'buyer') {
      router.replace(dashboardForRole(user?.role ?? 'buyer') as any);
      return;
    }
    // Already shown this session (e.g. back navigation) — skip.
    if (hasShownThisSession(user.id)) {
      router.replace(dashboardForRole(user.role) as any);
    }
  }, [user, hasShownThisSession]);

  // Brief spinner while the useEffect redirect fires (one render cycle).
  // Also guards against ineligible users seeing slides.
  if (!user || user.role === 'buyer' || hasShownThisSession(user.id)) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.primaryDark} />
      </View>
    );
  }

  const slides = user.role === 'admin' ? SLIDES_ADMIN : SLIDES_SELLER;

  const handleComplete = () => {
    markShownThisSession(user.id);
    router.replace(dashboardForRole(user.role) as any);
  };

  return (
    <>
      <StatusBar style="dark" />
      <OnboardingSlider slides={slides} onComplete={handleComplete} />
    </>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
});
