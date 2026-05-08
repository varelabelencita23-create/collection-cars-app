import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, ViewStyle, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
export const CARD_W = (width - 48) / 2;

interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
}

export function Skeleton({ width: w = '100%', height = 16, borderRadius = 8, style }: SkeletonProps) {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.85, duration: 650, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 650, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        { width: w as any, height, borderRadius, backgroundColor: '#E0E0E0', opacity },
        style,
      ]}
    />
  );
}

export function ProductCardSkeleton() {
  return (
    <View style={sk.card}>
      <Skeleton width="100%" height={CARD_W * 0.85} borderRadius={0} />
      <View style={sk.info}>
        <Skeleton width="78%" height={13} borderRadius={6} />
        <Skeleton width="45%" height={11} borderRadius={5} style={{ marginTop: 5 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          <Skeleton width="55%" height={13} borderRadius={6} />
          <Skeleton width={24} height={24} borderRadius={12} />
        </View>
      </View>
    </View>
  );
}

export function BrandCircleSkeleton() {
  return (
    <View style={sk.brandWrap}>
      <Skeleton width={56} height={56} borderRadius={28} />
      <Skeleton width={44} height={10} borderRadius={5} style={{ marginTop: 5 }} />
    </View>
  );
}

const sk = StyleSheet.create({
  card: {
    width: CARD_W,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  info: { padding: 10, gap: 4 },
  brandWrap: { alignItems: 'center', gap: 4 },
});
