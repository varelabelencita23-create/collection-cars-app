import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Colors } from '../src/constants/colors';

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.code}>404</Text>
      <Text style={styles.title}>Pantalla no encontrada</Text>
      <TouchableOpacity style={styles.btn} onPress={() => router.replace('/(buyer)/home')}>
        <Text style={styles.btnText}>Ir al Inicio</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    gap: 14,
  },
  code: {
    fontSize: 64,
    fontWeight: '900',
    color: Colors.border,
  },
  title: {
    fontSize: 18,
    color: Colors.textSecondary,
  },
  btn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingHorizontal: 28,
    paddingVertical: 13,
  },
  btnText: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
});
