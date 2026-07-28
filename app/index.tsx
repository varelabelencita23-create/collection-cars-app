import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Animated,
  Dimensions,
  StatusBar,
  Easing,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import { useAuthStore } from '../src/store/authStore';
import { Colors } from '../src/constants/colors';
// import MaintenanceScreen from './maintenance';
// const MAINTENANCE_MODE = true;

const { width, height } = Dimensions.get('window');
const ICON_SIZE = Math.min(width * 0.38, 148);
const BORDER    = Math.round(ICON_SIZE * 0.052);

export default function SplashAnimationScreen() {
  const { isAuthenticated, user, _hasHydrated } = useAuthStore();
  const [minimumSplashElapsed, setMinimumSplashElapsed] = useState(false);

  // if (MAINTENANCE_MODE) {
  //   return <MaintenanceScreen />;
  // }

  // Parallax layer 0 — bg glow (travels most, deepest illusion of depth)
  const glowOpacity = useRef(new Animated.Value(0)).current;
  const glowTransY  = useRef(new Animated.Value(32)).current;

  // Parallax layer 1 — icon (scale reveal)
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoScale   = useRef(new Animated.Value(0.86)).current;

  // Parallax layer 2 — text (travels least, shallowest)
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTransY  = useRef(new Animated.Value(18)).current;

  // Layer 3 — bottom ornament
  const bottomOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    SplashScreen.hideAsync();

    // Layer 0: bg glow — float up + fade in
    Animated.parallel([
      Animated.timing(glowOpacity, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(glowTransY, {
        toValue: 0,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Layer 1: logo — 60ms delay, scale + fade, premium ease with micro overshoot
    Animated.sequence([
      Animated.delay(60),
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 680,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 700,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Layer 2: text — 270ms delay, float up + fade
    Animated.sequence([
      Animated.delay(270),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 560,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(textTransY, {
          toValue: 0,
          duration: 580,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Layer 3: bottom ornament — 700ms delay
    Animated.sequence([
      Animated.delay(700),
      Animated.timing(bottomOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start();

    const t = setTimeout(() => setMinimumSplashElapsed(true), 2500);

    return () => {
      clearTimeout(t);
    };
  }, []);

  // SecureStore restores Zustand asynchronously. Never clear it during boot:
  // doing so erased a valid session on every cold start before it could be used.
  useEffect(() => {
    if (!minimumSplashElapsed || !_hasHydrated) return;

    if (!isAuthenticated || !user) {
      router.replace('/(auth)/welcome');
      return;
    }

    if (user.role === 'seller') router.replace('/(seller)/home');
    else if (user.role === 'admin') router.replace('/(admin)/home');
    else router.replace('/(buyer)/home');
  }, [minimumSplashElapsed, _hasHydrated, isAuthenticated, user]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080B1A" translucent />

      {/* Deep navy gradient — brand-accurate */}
      <LinearGradient
        colors={['#080B1A', '#0D1228', '#1A213D']}
        start={{ x: 0.3, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle accent stripe top-right — architectural detail */}
      <LinearGradient
        colors={['rgba(240,172,0,0.07)', 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0.3, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      {/* Gold glow orb — parallax deepest, travels 32px on entry */}
      <Animated.View
        style={[
          styles.glowWrap,
          { opacity: glowOpacity, transform: [{ translateY: glowTransY }] },
        ]}
        pointerEvents="none"
      >
        <View style={styles.glowOuter} />
        <View style={styles.glowInner} />
      </Animated.View>

      {/* ── Content column ── */}
      <View style={styles.centerCol}>

        {/* Icon — parallax layer 1: scale from 0.86 → 1 with micro overshoot */}
        <Animated.View
          style={{ opacity: logoOpacity, transform: [{ scale: logoScale }], marginBottom: 32 }}
        >
          <View style={styles.iconShadow}>
            <LinearGradient
              colors={Colors.accentGradient}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={[
                styles.iconBorder,
                {
                  width: ICON_SIZE,
                  height: ICON_SIZE,
                  borderRadius: ICON_SIZE * 0.22,
                  padding: BORDER,
                },
              ]}
            >
              <View style={[styles.iconInner, { borderRadius: (ICON_SIZE - BORDER * 2) * 0.22 }]}>
                <Image
                  source={require('../assets/Icono_Collection_cars.png')}
                  style={styles.iconImage}
                  resizeMode="contain"
                />
              </View>
            </LinearGradient>
          </View>
        </Animated.View>

        {/* Text block — parallax layer 2: floats up 18px */}
        <Animated.View
          style={[
            styles.textBlock,
            { opacity: textOpacity, transform: [{ translateY: textTransY }] },
          ]}
        >
          <Text style={styles.title}>Cars Collections</Text>

          <View style={styles.dividerRow}>
            <View style={styles.dividerDot} />
            <View style={styles.dividerLine} />
            <View style={styles.dividerDot} />
          </View>

          <Text style={styles.tagline}>Tu colección, tu pasión</Text>
        </Animated.View>

      </View>

      {/* Bottom ornament — fades in last */}
      <Animated.View style={[styles.bottomArea, { opacity: bottomOpacity }]}>
        <View style={styles.bottomRow}>
          <View style={styles.bottomRule} />
          <Text style={styles.bottomLabel}>CARS COLLECTION</Text>
          <View style={styles.bottomRule} />
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B1A',
  },

  // ── Glow orb ──────────────────────────────────────────────────────────────
  glowWrap: {
    position: 'absolute',
    top: height * 0.22,        // sits behind the icon area
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  glowOuter: {
    position: 'absolute',
    width: width * 0.88,
    height: width * 0.88,
    borderRadius: (width * 0.88) / 2,
    backgroundColor: 'rgba(240,172,0,0.045)',
  },
  glowInner: {
    width: width * 0.52,
    height: width * 0.52,
    borderRadius: (width * 0.52) / 2,
    backgroundColor: 'rgba(240,172,0,0.085)',
  },

  // ── Content ───────────────────────────────────────────────────────────────
  centerCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Icon ──────────────────────────────────────────────────────────────────
  iconShadow: {
    shadowColor: Colors.accent,
    shadowOpacity: 0.58,
    shadowRadius: 34,
    shadowOffset: { width: 0, height: 10 },
    elevation: 24,
  },
  iconBorder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInner: {
    flex: 1,
    width: '100%',
    backgroundColor: '#0C1020',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: {
    width: '88%',
    height: '88%',
  },

  // ── Text block ────────────────────────────────────────────────────────────
  textBlock: {
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 27,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 2,
  },
  dividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent,
    opacity: 0.75,
  },
  dividerLine: {
    width: 44,
    height: 1.5,
    backgroundColor: Colors.accent,
    opacity: 0.65,
    borderRadius: 1,
  },
  tagline: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.48)',
    letterSpacing: 1.6,
    marginTop: 2,
  },

  // ── Bottom ornament ───────────────────────────────────────────────────────
  bottomArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingBottom: Math.max(height * 0.065, 38),
    paddingHorizontal: 40,
    alignItems: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  bottomRule: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  bottomLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.22)',
    letterSpacing: 2.8,
  },
});
