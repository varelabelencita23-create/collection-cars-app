import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAuthStore } from '../../src/store/authStore';
import { productsService } from '../../src/services/products.service';
import { useContext } from 'react';
import { FavoritesContext } from '../../src/context/FavoritesContext';

const { width } = Dimensions.get('window');

interface RowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}

function ProfileRow({ icon, label, value, onPress, danger }: RowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
      disabled={!onPress}
    >
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.error : Colors.primaryMid} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, danger && { color: Colors.error }]}>{label}</Text>
        {value ? <Text style={styles.rowValue} numberOfLines={1}>{value}</Text> : null}
      </View>
      {onPress && (
        <Ionicons name="chevron-forward" size={16} color={danger ? Colors.error : Colors.textLight} />
      )}
    </TouchableOpacity>
  );
}

export default function SellerProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuthStore();
  const [productCount, setProductCount] = useState<number | string>('…');
  const { count: favCount } = useContext(FavoritesContext);

  useEffect(() => {
    productsService
      .getMine()
      .then(res => setProductCount(res.total ?? res.products?.length ?? 0))
      .catch(() => setProductCount('—'));
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que querés cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Cerrar sesión',
          style: 'destructive',
          onPress: () => {
            logout();
            router.replace('/(auth)/welcome');
          },
        },
      ]
    );
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'V';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mi Perfil</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cuenta pausada banner */}
        {(user?.sellerStatus === 'paused' || user?.isActive === false) ? (
          <View style={styles.pausedBanner}>
            <Ionicons name="alert-circle-outline" size={18} color="#791F1F" />
            <Text style={styles.pausedText}>Tu cuenta fue pausada. Contactá al administrador.</Text>
          </View>
        ) : null}

        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <Text style={styles.userName}>{user?.name ?? 'Vendedor'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name="storefront-outline" size={12} color={Colors.accent} />
            <Text style={styles.roleText}>Vendedor</Text>
          </View>
        </View>

        {/* Stats strip */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{productCount}</Text>
            <Text style={styles.statLabel}>Mis productos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{favCount}</Text>
            <Text style={styles.statLabel}>Favoritos</Text>
          </View>
        </View>

        {/* Info section */}
        <Text style={styles.sectionTitle}>Información</Text>
        <View style={styles.card}>
          <ProfileRow icon="person-outline" label="Nombre" value={user?.name ?? '—'} />
          <View style={styles.rowDivider} />
          <ProfileRow icon="mail-outline" label="Email" value={user?.email ?? '—'} />
          {user?.phone ? (
            <>
              <View style={styles.rowDivider} />
              <ProfileRow icon="call-outline" label="Teléfono" value={user.phone} />
            </>
          ) : null}
        </View>

        {/* Account section */}
        <Text style={styles.sectionTitle}>Cuenta</Text>
        <View style={styles.card}>
          <ProfileRow
            icon="cube-outline"
            label="Mis productos"
            onPress={() => router.push('/(seller)/my-products')}
          />
          <View style={styles.rowDivider} />
          <ProfileRow
            icon="heart-outline"
            label="Favoritos"
            onPress={() => router.push('/(seller)/favorites')}
          />
          <View style={styles.rowDivider} />
          <ProfileRow
            icon="notifications-outline"
            label="Notificaciones"
            value="Próximamente"
          />
        </View>

        {/* Logout */}
        <View style={[styles.card, { marginTop: 8 }]}>
          <ProfileRow
            icon="log-out-outline"
            label="Cerrar sesión"
            onPress={handleLogout}
            danger
          />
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
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  scroll: { padding: 16, gap: 12 },

  avatarSection: { alignItems: 'center', paddingVertical: 20, gap: 6 },
  avatarRing: {
    padding: 3,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: Colors.accent,
    marginBottom: 4,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: Colors.white },
  userName: { fontSize: Math.min(width * 0.05, 20), fontWeight: '800', color: Colors.textPrimary },
  userEmail: { fontSize: 13, color: Colors.textSecondary },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.accent,
    marginTop: 4,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: Colors.accent },

  pausedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FCEBEB',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#791F1F',
  },
  pausedText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#791F1F', lineHeight: 18 },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  statLabel: { fontSize: 11, color: Colors.textSecondary },
  statDivider: { width: 1, backgroundColor: Colors.border },

  sectionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginTop: 4, marginLeft: 4 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: { backgroundColor: '#FFF0F0' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  rowValue: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  rowDivider: { height: 1, backgroundColor: Colors.divider, marginLeft: 60 },
});
