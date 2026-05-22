import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';

type BadgeVariant =
  | 'primary'
  | 'success'
  | 'successLight'
  | 'error'
  | 'errorLight'
  | 'warning'
  | 'warningLight'
  | 'gold'
  | 'info'
  | 'dark'
  | 'light';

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
    paddingVertical: 4,
    alignSelf: 'flex-start',
    shadowColor: Colors.shadowNeutral,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  // Solid variants
  primary:      { backgroundColor: Colors.primary },
  gold:         { backgroundColor: Colors.accent },
  success:      { backgroundColor: Colors.success },
  error:        { backgroundColor: Colors.error },
  warning:      { backgroundColor: Colors.warning },
  info:         { backgroundColor: Colors.info },
  dark:         { backgroundColor: Colors.primaryDark },
  // Light/tinted variants
  successLight: { backgroundColor: Colors.successBg, borderWidth: 1, borderColor: '#A8D5BD' },
  errorLight:   { backgroundColor: Colors.errorBg,   borderWidth: 1, borderColor: '#F1BCBC' },
  warningLight: { backgroundColor: Colors.warningBg,  borderWidth: 1, borderColor: '#E8D098' },
  light:        { backgroundColor: Colors.divider },
  // Text
  text:               { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  text_primary:       { color: Colors.white },
  text_gold:          { color: Colors.primaryDeep },
  text_success:       { color: Colors.white },
  text_successLight:  { color: Colors.success },
  text_error:         { color: Colors.white },
  text_errorLight:    { color: Colors.error },
  text_warning:       { color: Colors.white },
  text_warningLight:  { color: '#8A6A10' },
  text_info:          { color: Colors.white },
  text_dark:          { color: Colors.white },
  text_light:         { color: Colors.textSecondary },
});
