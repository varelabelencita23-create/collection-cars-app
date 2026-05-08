import React from 'react';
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
import { useProducts } from '../../src/hooks/useProducts';

const { width } = Dimensions.get('window');

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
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

export default function SellerHomeScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { products, total } = useProducts();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Bienvenido, {user?.name?.split(' ')[0] ?? 'Vendedor'}</Text>
          <Text style={styles.subGreeting}>Panel de vendedor</Text>
        </View>
        <View style={styles.avatarPlaceholder}>
          <Ionicons name="storefront" size={20} color={Colors.white} />
        </View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats row */}
        <View style={styles.statsRow}>
          <StatCard icon="cube-outline" label="Productos" value={`${total}`} color={Colors.accent} />
          <StatCard icon="eye-outline" label="Visitas hoy" value="—" color={Colors.primaryMid} />
          <StatCard icon="heart-outline" label="Favoritos" value="—" color={Colors.error} />
        </View>

        {/* Quick actions */}
        <Text style={styles.sectionTitle}>Acciones rápidas</Text>
        <View style={styles.actionsGrid}>
          {[
            { icon: 'add-circle-outline' as const, label: 'Publicar producto', route: '/(seller)/add-product' },
            { icon: 'cube-outline' as const, label: 'Mis productos', route: '/(seller)/my-products' },
            { icon: 'heart-outline' as const, label: 'Favoritos', route: '/(seller)/favorites' },
            { icon: 'person-outline' as const, label: 'Mi perfil', route: '/(seller)/profile' },
          ].map(action => (
            <TouchableOpacity
              key={action.label}
              style={styles.actionCard}
              onPress={() => router.push(action.route as any)}
              activeOpacity={0.8}
            >
              <View style={styles.actionIcon}>
                <Ionicons name={action.icon} size={24} color={Colors.accent} />
              </View>
              <Text style={styles.actionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Coming soon notice */}
        <View style={styles.comingSoon}>
          <Ionicons name="construct-outline" size={32} color={Colors.accent} />
          <Text style={styles.comingSoonTitle}>Panel completo próximamente</Text>
          <Text style={styles.comingSoonText}>
            Estadísticas, reportes de ventas y gestión avanzada de productos estarán disponibles pronto.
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
  sectionTitle: {
    fontSize: Math.min(width * 0.044, 16),
    fontWeight: '800',
    color: Colors.textPrimary,
  },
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
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  comingSoon: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  comingSoonTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  comingSoonText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
