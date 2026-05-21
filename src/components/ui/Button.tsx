import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  Animated,
  Pressable,
} from 'react-native';
import { Colors } from '../../constants/colors';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'success' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}: ButtonProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const pressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, friction: 8, tension: 130 }).start();

  const pressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 8, tension: 130 }).start();

  const isPrimary = variant === 'primary';
  const isSecondary = variant === 'secondary';

  return (
    <Animated.View
      style={[
        styles.outerWrap,
        styles[variant],
        isPrimary && styles.primaryShadow,
        isSecondary && styles.secondaryShadow,
        (disabled || loading) && styles.disabled,
        style,
        { transform: [{ scale }] },
      ]}
    >
      <View style={[styles.innerWrap, styles[variant]]}>
        <Pressable
          onPress={onPress}
          onPressIn={pressIn}
          onPressOut={pressOut}
          disabled={disabled || loading}
          android_ripple={{
            color: isPrimary
              ? 'rgba(0,0,0,0.12)'
              : variant === 'outline' || variant === 'ghost'
              ? 'rgba(0,0,0,0.06)'
              : 'rgba(255,255,255,0.18)',
            borderless: false,
          }}
          style={[styles.pressable, styles[`size_${size}`]]}
        >
          {loading ? (
            <ActivityIndicator
              color={
                variant === 'outline' || variant === 'ghost'
                  ? Colors.primary
                  : variant === 'primary'
                  ? Colors.textPrimary
                  : Colors.white
              }
              size="small"
            />
          ) : (
            <>
              {icon}
              <Text
                style={[
                  styles.text,
                  styles[`text_${variant}`],
                  styles[`textSize_${size}`],
                  textStyle,
                ]}
              >
                {label}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  outerWrap: {
    borderRadius: 14,
  },
  innerWrap: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryShadow: {
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.38,
    shadowRadius: 10,
    elevation: 5,
  },
  secondaryShadow: {
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  // Variants
  primary:   { backgroundColor: Colors.primary },
  secondary: { backgroundColor: Colors.headerBg },
  outline:   { backgroundColor: Colors.transparent, borderWidth: 1.5, borderColor: Colors.border },
  ghost:     { backgroundColor: Colors.transparent },
  success:   { backgroundColor: Colors.success },
  danger:    { backgroundColor: Colors.error },
  disabled:  { opacity: 0.5 },
  // Sizes (applied to Pressable)
  size_sm: { height: 38, paddingHorizontal: 16 },
  size_md: { height: 52, paddingHorizontal: 22 },
  size_lg: { height: 58, paddingHorizontal: 26 },
  // Text
  text:          { fontWeight: '700', letterSpacing: 0.1 },
  text_primary:  { color: Colors.textPrimary },
  text_secondary:{ color: Colors.white },
  text_outline:  { color: Colors.textPrimary },
  text_ghost:    { color: Colors.primary },
  text_success:  { color: Colors.white },
  text_danger:   { color: Colors.white },
  textSize_sm:   { fontSize: 13 },
  textSize_md:   { fontSize: 15 },
  textSize_lg:   { fontSize: 16, letterSpacing: 0.3 },
});
