import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Colors } from '../../constants/colors';
import { shareApp } from '../../utils/appStore';
import { RateAppModal, useRateAppPrompt } from './RateAppModal';

interface GlobalHeaderProps {
  user: { name?: string; avatar?: string } | null;
  profileRoute: string;
}

function getGreeting(): string {
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const hour = new Date(utcMs - 5 * 3_600_000).getHours();
  if (hour >= 6 && hour < 12) return 'Buenos días';
  if (hour >= 12 && hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export function GlobalHeader({ user, profileRoute }: GlobalHeaderProps) {
  const firstName = (user?.name ?? 'Usuario').split(' ')[0];
  const greeting = getGreeting();
  const [rateVisible, setRateVisible] = useRateAppPrompt();

  return (
    <LinearGradient
      colors={Colors.headerGradient}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={styles.container}
    >
      {/* Gold accent line at bottom */}
      <View style={styles.accentBar} />

      <View style={styles.left}>
        <Text style={styles.greeting}>{greeting},</Text>
        <Text style={styles.name} numberOfLines={1}>{firstName}</Text>
      </View>

      {/* Share app & rate app */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={shareApp}
          style={styles.actionBtn}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          accessibilityLabel="Compartir app"
        >
          <Ionicons name="share-social-outline" size={18} color={Colors.white} />
          <Text style={styles.actionText}>Compartir</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setRateVisible(true)}
          style={styles.rateBtn}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
          accessibilityLabel="Puntuar app"
        >
          <Ionicons name="star" size={18} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => router.push(profileRoute as any)}
        style={styles.avatarBtn}
        activeOpacity={0.8}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {user?.avatar ? (
          <Image source={{ uri: user.avatar }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Ionicons name="person" size={20} color={Colors.white} />
          </View>
        )}
        {/* Small gold dot indicator */}
        <View style={styles.onlineDot} />
      </TouchableOpacity>

      <RateAppModal visible={rateVisible} onClose={() => setRateVisible(false)} />
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
  },
  accentBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.accent,
    opacity: 0.32,
  },
  left: {
    flex: 1,
    gap: 2,
    paddingRight: 12,
  },
  greeting: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(255,255,255,0.60)',
    letterSpacing: 0.3,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 17,
    backgroundColor: Colors.glassWhite,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  actionText: { fontSize: 12, fontWeight: '700', color: Colors.white },
  rateBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.glassWhite,
    borderWidth: 1,
    borderColor: 'rgba(240,172,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    borderRadius: 24,
    borderWidth: 2.5,
    borderColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 5,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  avatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: Colors.glassWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.success,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
  },
});
