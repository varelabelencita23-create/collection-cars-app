import React from 'react';
import { View, ActivityIndicator, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../../constants/colors';

interface LoadingSpinnerProps {
  fullscreen?: boolean;
  color?: string;
  size?: 'small' | 'large';
  style?: ViewStyle;
}

export function LoadingSpinner({
  fullscreen = false,
  color = Colors.primary,
  size = 'large',
  style,
}: LoadingSpinnerProps) {
  if (fullscreen) {
    return (
      <View style={[styles.fullscreen, style]}>
        <ActivityIndicator color={color} size={size} />
      </View>
    );
  }
  return <ActivityIndicator color={color} size={size} style={style} />;
}

const styles = StyleSheet.create({
  fullscreen: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
