import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../src/store/authStore';
import { authService } from '../src/services/auth.service';
import { Colors } from '../src/constants/colors';

const { width, height } = Dimensions.get('window');
const ICON_SIZE = Math.min(width * 0.46, 180);
const BORDER = ICON_SIZE * 0.055;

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

    const animDone = new Promise<void>(r => setTimeout(r, 2500));

    const checkAuth = async (): Promise<string | null> => {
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
      <StatusBar barStyle="light-content" backgroundColor="#0D0D0D" />

      {/* Background: vertical dark-to-primaryDark gradient */}
      <LinearGradient
        colors={['#0D0D0D', '#37474F']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle radial glow behind the logo */}
      <View style={styles.glowOuter} pointerEvents="none">
        <View style={styles.glowInner} />
      </View>

      {/* Animated logo + brand block */}
      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        {/* Icon with gradient border + golden shadow */}
        <View style={styles.iconShadow}>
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
                source={require('../assets/Icono_Collection_cars.png')}
                style={styles.iconImage}
                resizeMode="contain"
              />
            </View>
          </LinearGradient>
        </View>

        <Text style={styles.title}>Cars Collections</Text>

        <View style={styles.decorLine} />

        <Text style={styles.tagline}>Tu colección, tu pasión</Text>
      </Animated.View>

      {/* Bottom loading indicator */}
      <View style={styles.loaderArea}>
        <ActivityIndicator size="small" color="#FDC010" />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D0D0D',
  },

  // Glow: two concentric circles simulate a soft radial bloom
  glowOuter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  glowInner: {
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(253, 192, 16, 0.08)',
    marginTop: -(height * 0.06), // align with logo center
  },

  content: {
    alignItems: 'center',
  },

  // Wrapper provides the golden drop-shadow on Android + iOS
  iconShadow: {
    shadowColor: '#FDC010',
    shadowOpacity: 0.45,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
    elevation: 20,
    marginBottom: 24,
  },
  iconGradient: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInner: {
    flex: 1,
    width: '100%',
    backgroundColor: '#1C2830',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: {
    width: '90%',
    height: '90%',
  },

  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  decorLine: {
    width: 60,
    height: 2,
    backgroundColor: '#FDC010',
    borderRadius: 2,
    marginTop: 12,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1,
    marginTop: 8,
  },

  loaderArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Math.max(height * 0.07, 40),
    alignItems: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.40)',
    letterSpacing: 0.5,
  },
});
