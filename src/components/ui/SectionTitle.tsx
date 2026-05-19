import React from 'react';
import { Text, StyleSheet } from 'react-native';

interface Props {
  children: string;
}

export function SectionTitle({ children }: Props) {
  return <Text style={styles.title}>{children}</Text>;
}

const styles = StyleSheet.create({
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#37474F',
    letterSpacing: 0.3,
  },
});
