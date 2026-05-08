import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAuthStore } from '../../src/store/authStore';
import { sellerService } from '../../src/services/seller.service';
import { useBrands } from '../../src/hooks/useBrands';

const { width } = Dimensions.get('window');

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string | number;
  color?: string;
}

function StatCard({ icon, label, value, color = Colors.accent }: StatCardProps) {
  return (
    <View style={[stat.card, { borderTopColor: color }]}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={stat.value}>{value}</Text>
      <Text style={stat.label}>{label}</Text>
    </View>
  );
}

const stat = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    gap: 4,
    borderTopWidth: 3,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  value: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  label: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },
});

export default function AdminHomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { brands } = useBrands();
  const [pendingCount, setPendingCount] = useState<number | string>('…');

  useEffect(() => {
    sellerService.getRequests()
      .then((reqs: any[]) => {
        const pending = Array.isArray(reqs) ? reqs.filter((r: any) => r.status === 'pending').length : 0;
        setPendingCount(pending);
      })
      .catch(() => setPendingCount('—'));
  }, []);

  const actions = [
    { icon: 'document-text-outline' as const, label: 'Solicitudes', route: '/(admin)/requests', badge: typeof pendingCount === 'number' && pendingCount > 0 ? pendingCount : undefined },
    { icon: 'pricetag-outline' as const, label: 'Marcas', route: '/(admin)/brands' },
    { icon: 'person-outline' as const, label: 'Mi perfil', route: '/(admin)/profile' },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hola, {user?.name?.split(' ')[0] ?? 'Admin'}</Text>
          <Text style={styles.subGreeting}>Panel de administración</Text>
        </View>
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="shield-checkmark" size={20} color={Colors.white} />
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsRow}>
          <StatCard
            icon="document-text-outline"
            label="Solicitudes pendientes"
            value={pendingCount}
            color={Colors.accent}
          />
          <StatCard
            icon="pricetag-outline"
            label="Marcas"
            value={brands.length || '…'}
            color={Colors.primaryMid}
          />
          <StatCard
            icon="people-outline"
            label="Vendedores"
            value="—"
            color={Colors.success}
          />
        </View>

        <Text style={styles.sectionTitle}>Acciones rápidas</Text>
        <View style={styles.actionsGrid}>
          {actions.map(action => (
            <TouchableOpacity
              key={action.label}
              style={styles.actionCard}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.8}
            >
              <View style={styles.actionIconWrap}>
                <Ionicons name={action.icon} size={24} color={Colors.accent} />
                {action.badge ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{action.badge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="shield-checkmark-outline" size={32} color={Colors.accent} />
          <Text style={styles.infoTitle}>Panel de administración</Text>
          <Text style={styles.infoText}>
            Gestioná solicitudes de vendedores, marcas y contenido de la plataforma.
          </Text>
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  greeting: { color: Colors.white, fontSize: 18, fontWeight: '800' },
  subGreeting: { color: 'rgba(255,255,255,0.6)', fontSize: 12, marginTop: 2 },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent,
  },
  scroll: { padding: 16, gap: 18 },
  statsRow: { flexDirection: 'row', gap: 10 },
  sectionTitle: { fontSize: Math.min(width * 0.044, 16), fontWeight: '800', color: Colors.textPrimary },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  actionCard: {
    width: (width - 44) / 2,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  actionIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: Colors.white, fontSize: 10, fontWeight: '800' },
  actionLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  infoCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  infoTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  infoText: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
