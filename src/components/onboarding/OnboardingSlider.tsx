import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';

export interface OnboardingSlide {
  id: string;
  image: ImageSourcePropType;
}

interface Props {
  slides: OnboardingSlide[];
  onComplete: () => void;
}

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

// Controls section fixed heights (no dynamic measurement needed)
const CTRL_PADDING_TOP = 16;
const DOT_H = 8;
const CTRL_GAP = 14;
const BTN_H = 52;
const CTRL_FIXED = CTRL_PADDING_TOP + DOT_H + CTRL_GAP + BTN_H; // 90px

export default function OnboardingSlider({ slides, onComplete }: Props) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(0);
  const flatListRef = useRef<FlatList<OnboardingSlide>>(null);
  const btnScale = useRef(new Animated.Value(1)).current;

  const isLast = currentIndex === slides.length - 1;

  // Compute IMAGE_H on first render — no onLayout wait, no blank flash.
  // insets are available synchronously from SafeAreaProvider.
  const bottomPad = Math.max(insets.bottom, 16);
  const IMAGE_H = SCREEN_H - insets.top - CTRL_FIXED - bottomPad;

  const pressIn = () =>
    Animated.spring(btnScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const pressOut = () =>
    Animated.spring(btnScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const handleNext = useCallback(() => {
    if (isLast) {
      onComplete();
      return;
    }
    const next = currentIndex + 1;
    flatListRef.current?.scrollToIndex({ index: next, animated: true });
    setCurrentIndex(next);
  }, [isLast, currentIndex, onComplete]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index: number | null }> }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setCurrentIndex(viewableItems[0].index);
      }
    },
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const renderItem = useCallback(
    ({ item }: { item: OnboardingSlide }) => (
      <View style={{ width: SCREEN_W, height: IMAGE_H, backgroundColor: Colors.surface }}>
        <Image
          source={item.image}
          style={{ width: SCREEN_W, height: IMAGE_H }}
          resizeMode="contain"
          fadeDuration={0}
        />
      </View>
    ),
    [IMAGE_H],
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      {/*
        Pre-render all images below the visible screen area.
        opacity:0 can be GPU-skipped; overflow:hidden clips the decode.
        Rendering off-screen (below viewport) forces full native decode.
      */}
      <View style={styles.preloadLayer} pointerEvents="none">
        {slides.map((s) => (
          <Image
            key={'pre_' + s.id}
            source={s.image}
            style={{ width: SCREEN_W, height: SCREEN_H }}
            resizeMode="contain"
            fadeDuration={0}
          />
        ))}
      </View>

      {/* Carousel — mounts on first render with correct height, no blank frame */}
      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        getItemLayout={(_, index) => ({
          length: SCREEN_W,
          offset: SCREEN_W * index,
          index,
        })}
        style={{ height: IMAGE_H, flexGrow: 0 }}
        initialNumToRender={slides.length}
        maxToRenderPerBatch={slides.length}
        windowSize={slides.length + 1}
        removeClippedSubviews={false}
      />

      {/* Controls — below image, never overlapping content */}
      <View style={[styles.controls, { paddingBottom: bottomPad }]}>
        <View style={styles.dotsRow}>
          {slides.map((_, i) => (
            <View
              key={i}
              style={[styles.dot, i === currentIndex ? styles.dotActive : styles.dotInactive]}
            />
          ))}
        </View>

        <Animated.View style={[styles.btnWrap, { transform: [{ scale: btnScale }] }]}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={handleNext}
            onPressIn={pressIn}
            onPressOut={pressOut}
          >
            <LinearGradient
              colors={
                isLast
                  ? [Colors.accentLight, Colors.accent, Colors.accentDeep]
                  : [Colors.primaryMid, Colors.primaryDark, Colors.primaryDeep]
              }
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.btn}
            >
              <Text style={[styles.btnText, isLast && styles.btnTextFinish]}>
                {isLast ? 'Comenzar' : 'Siguiente'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.surface,
  },

  // Off-screen layer below the viewport — forces full native image decode
  // without clipping (overflow:hidden clips decode) or opacity:0 (GPU skips render)
  preloadLayer: {
    position: 'absolute',
    top: SCREEN_H + 50,
    left: 0,
    width: SCREEN_W,
  },

  // ── Controls ───────────────────────────────────────────────────────────────
  controls: {
    paddingHorizontal: 28,
    paddingTop: CTRL_PADDING_TOP,
    gap: CTRL_GAP,
    backgroundColor: Colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderLight,
  },

  // ── Dots ───────────────────────────────────────────────────────────────────
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    borderRadius: 6,
  },
  dotActive: {
    width: 24,
    height: DOT_H,
    backgroundColor: Colors.primaryDark,
  },
  dotInactive: {
    width: DOT_H,
    height: DOT_H,
    backgroundColor: Colors.border,
  },

  // ── Button ─────────────────────────────────────────────────────────────────
  btnWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  btn: {
    height: BTN_H,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 0.4,
  },
  btnTextFinish: {
    color: Colors.primaryDark,
  },
});
