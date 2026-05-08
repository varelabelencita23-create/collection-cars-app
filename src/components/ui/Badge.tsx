import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';

type BadgeVariant = 'primary' | 'success' | 'error' | 'warning' | 'dark' | 'light';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  style?: ViewStyle;
}

export function Badge({ label, variant = 'primary', style }: BadgeProps) {
  return (
    <View style={[styles.base, styles[variant], style]}>
      <Text style={[styles.text, styles[`text_${variant}`]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 100,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: 'flex-start',
  },
  primary: { backgroundColor: Colors.primary },
  success: { backgroundColor: Colors.success },
  error: { backgroundColor: Colors.error },
  warning: { backgroundColor: Colors.warning },
  dark: { backgroundColor: Colors.headerBg },
  light: { backgroundColor: Colors.divider },
  text: { fontSize: 11, fontWeight: '700', letterSpacing: 0.3 },
  text_primary: { color: Colors.white },
  text_success: { color: Colors.white },
  text_error: { color: Colors.white },
  text_warning: { color: Colors.white },
  text_dark: { color: Colors.white },
  text_light: { color: Colors.textSecondary },
});
