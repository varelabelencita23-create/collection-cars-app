import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  ImageBackground,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Dimensions,
  StatusBar,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Colors } from '../../src/constants/colors';

const { width, height } = Dimensions.get('window');

const SLIDES = [
  { id: '1', headline: 'Tu marketplace de\ncoleccionables,\nsimple y rápido.' },
  { id: '2', headline: 'Descubrí modelos\nexclusivos y\nediciones limitadas.' },
  { id: '3', headline: 'Conectate con\nvendedores verificados\nal instante.' },
];

export default function WelcomeScreen() {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatRef = useRef<FlatList>(null);
  const glowAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(glowAnim, { toValue: 0, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const pressIn = () =>
    Animated.spring(scaleAnim, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();

  const pressOut = () =>
    Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const handleScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / width);
    setActiveIndex(idx);
  };

  const handleNext = () => {
    if (activeIndex < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      router.push('/(auth)/login');
    }
  };

  const btnLabel = activeIndex === SLIDES.length - 1 ? 'Comenzar' : 'Iniciar';

  return (
    <View style={styles.container}>
      <StatusBar hidden />
      <ImageBackground
        source={require('../../assets/welcome-bg.png')}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      <LinearGradient
        colors={['rgba(0,0,0,0.72)', 'rgba(0,0,0,0.15)', 'transparent']}
        style={styles.topGradient}
        pointerEvents="none"
      />
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.55)', 'rgba(0,0,0,0.82)']}
        style={styles.bottomGradient}
        pointerEvents="none"
      />

      <FlatList
        ref={flatRef}
        data={SLIDES}
        keyExtractor={(s) => s.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.slideList}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.headline}>{item.headline}</Text>
          </View>
        )}
      />

      <View style={styles.bottom}>
        {/* Pulsing glow CTA */}
        <View style={styles.btnWrapper}>
          <Animated.View
            style={[styles.glowLayer, { opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.8] }) }]}
            pointerEvents="none"
          />
          <Animated.View style={{ transform: [{ scale: scaleAnim }], width: '100%' }}>
            <TouchableOpacity
              style={styles.iniciarBtn}
              onPress={handleNext}
              onPressIn={pressIn}
              onPressOut={pressOut}
              activeOpacity={1}
            >
              <Text style={styles.iniciarText}>{btnLabel}</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>

        {/* Dots */}
        <View style={styles.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[styles.dot, i === activeIndex && styles.dotActive]} />
          ))}
        </View>

      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.splashBg,
  },
  topGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.42,
    zIndex: 1,
  },
  bottomGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: height * 0.38,
    zIndex: 1,
  },
  slideList: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
  },
  slide: {
    width,
    height,
    paddingTop: height * 0.1,
    paddingHorizontal: width * 0.075,
    justifyContent: 'flex-start',
  },
  headline: {
    fontSize: Math.min(width * 0.088, 34),
    fontWeight: '800',
    color: Colors.white,
    lineHeight: Math.min(width * 0.088, 34) * 1.15,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  bottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 3,
    paddingHorizontal: width * 0.075,
    paddingBottom: Math.max(height * 0.06, 36),
    gap: 18,
    alignItems: 'center',
  },
  btnWrapper: {
    width: '100%',
    position: 'relative',
  },
  glowLayer: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    borderRadius: 58,
    backgroundColor: '#FDC010',
    shadowColor: '#FDC010',
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 20,
    shadowOpacity: 0.9,
  },
  iniciarBtn: {
    width: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 48,
    paddingVertical: 16,
  },
  iniciarText: {
    color: Colors.primaryDark,
    fontSize: Math.min(width * 0.044, 17),
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  dotActive: {
    backgroundColor: Colors.white,
    width: 20,
  },
});
