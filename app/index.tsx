import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../src/store/authStore';
import { authService } from '../src/services/auth.service';
import { Colors } from '../src/constants/colors';

const { width } = Dimensions.get('window');
const ICON_SIZE = Math.min(width * 0.28, 110);
const BORDER = ICON_SIZE * 0.07;

function redirectByRole(role: string) {
  if (role === 'seller') router.replace('/(seller)/home');
  else if (role === 'admin') router.replace('/(admin)/home');
  else router.replace('/(buyer)/home');
}

export default function SplashAnimationScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.78)).current;

  useEffect(() => {
    SplashScreen.hideAsync();

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        tension: 40,
        friction: 7,
      }),
    ]).start();

    let cancelled = false;

    // Run animation minimum (2.5s) AND auth check in parallel
    const animDone = new Promise<void>(r => setTimeout(r, 2500));

    const checkAuth = async (): Promise<string | null> => {
      // Brief pause for Zustand AsyncStorage hydration
      await new Promise(r => setTimeout(r, 120));
      const { token } = useAuthStore.getState();
      if (!token) return null;
      try {
        const user = await authService.me();
        useAuthStore.getState().setAuth(user, token);
        return user.role;
      } catch {
        useAuthStore.getState().logout();
        return null;
      }
    };

    Promise.all([animDone, checkAuth()]).then(([, role]) => {
      if (cancelled) return;
      if (role) redirectByRole(role);
      else router.replace('/(auth)/welcome');
    });

    return () => { cancelled = true; };
  }, []);

  return (
    <View style={styles.container}>
      <StatusBar hidden />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Icon with rainbow gradient border */}
        <LinearGradient
          colors={Colors.iconGradient}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={[
            styles.iconGradient,
            {
              width: ICON_SIZE,
              height: ICON_SIZE,
              borderRadius: ICON_SIZE * 0.22,
              padding: BORDER,
            },
          ]}
        >
          <View
            style={[
              styles.iconInner,
              { borderRadius: (ICON_SIZE - BORDER * 2) * 0.22 },
            ]}
          >
            <Image
              source={require('../assets/icon.png')}
              style={styles.iconImage}
              resizeMode="contain"
            />
          </View>
        </LinearGradient>

        <Text style={styles.title}>Cars Collections</Text>
        <Text style={styles.tagline}>Tu marketplace de coleccionables</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.splashBg,
  },
  content: {
    alignItems: 'center',
    gap: 20,
  },
  iconGradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInner: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.splashBg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: {
    width: '90%',
    height: '90%',
  },
  title: {
    fontSize: Math.min(width * 0.075, 32),
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 0.5,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
  },
  tagline: {
    fontSize: Math.min(width * 0.035, 14),
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 0.4,
    marginTop: -8,
  },
});
