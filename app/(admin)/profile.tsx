import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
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
const ADMIN_BG = '#37474F';
const ADMIN_ACCENT = '#FDC010';

function AdminActionBtn({
  icon,
  label,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.adminBtn} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.adminBtnIcon}>
        <Ionicons name={icon} size={22} color={ADMIN_BG} />
      </View>
      <View style={styles.adminBtnContent}>
        <Text style={styles.adminBtnLabel}>{label}</Text>
        <Text style={styles.adminBtnSub}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={ADMIN_ACCENT} />
    </TouchableOpacity>
  );
}

export default function AdminProfileScreen() {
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
      ],
    );
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'A';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mi Perfil</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
          showsVerticalScrollIndicator={false}
        >
          {/* Cuenta pausada banner */}
          {(user?.sellerStatus === 'paused' || user?.isActive === false) ? (
            <View style={styles.pausedBanner}>
              <Ionicons name="alert-circle-outline" size={18} color="#791F1F" />
              <Text style={styles.pausedText}>Tu cuenta fue pausada. Contactá al administrador.</Text>
            </View>
          ) : null}

          {/* Avatar section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            </View>
            <Text style={styles.userName}>{user?.name ?? 'Administrador'}</Text>
            <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
            <View style={styles.roleBadge}>
              <Ionicons name="shield-checkmark-outline" size={12} color={ADMIN_ACCENT} />
              <Text style={styles.roleText}>Administrador</Text>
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

          {/* Mi tienda */}
          <Text style={styles.sectionTitle}>Mi tienda</Text>
          <TouchableOpacity
            style={styles.tiendaCard}
            activeOpacity={0.8}
            onPress={() => router.push('/(admin)/my-products' as any)}
          >
            <View style={styles.tiendaIconWrap}>
              <Ionicons name="storefront-outline" size={22} color={ADMIN_BG} />
            </View>
            <View style={styles.tiendaContent}>
              <Text style={styles.tiendaLabel}>Tienda</Text>
              <Text style={styles.tiendaName} numberOfLines={1}>
                {user?.name ?? 'Mi tienda'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={ADMIN_ACCENT} />
          </TouchableOpacity>

          {/* Cuenta */}
          <Text style={styles.sectionTitle}>Cuenta</Text>
          <View style={styles.adminPanel}>
            <AdminActionBtn
              icon="heart-outline"
              label="Favoritos"
              subtitle="Productos que guardaste"
              onPress={() => router.push('/(admin)/favorites' as any)}
            />
          </View>

          {/* Panel de Administración */}
          <Text style={styles.sectionTitle}>Panel de Administración</Text>
          <View style={styles.adminPanel}>
            <AdminActionBtn
              icon="document-text-outline"
              label="Solicitudes de vendedor"
              subtitle="Revisá y gestioná solicitudes pendientes"
              onPress={() => router.push('/(admin)/requests')}
            />
            <View style={styles.panelDivider} />
            <AdminActionBtn
              icon="pricetag-outline"
              label="Administrar marcas"
              subtitle="Agregá, editá y eliminá marcas"
              onPress={() => router.push('/(admin)/brands')}
            />
            <View style={styles.panelDivider} />
            <AdminActionBtn
              icon="megaphone-outline"
              label="Gestionar publicidades"
              subtitle="Banners y tiendas destacadas en el home"
              onPress={() => router.push('/(admin)/offers' as any)}
            />
          </View>

          {/* Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={20} color="#E53935" />
            <Text style={styles.logoutText}>Cerrar sesión</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    backgroundColor: ADMIN_BG,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },

  scroll: { padding: 16, gap: 14 },

  avatarSection: { alignItems: 'center', paddingVertical: 22, gap: 6 },
  avatarRing: {
    padding: 3,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: ADMIN_ACCENT,
    marginBottom: 6,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: Colors.white },
  userName: {
    fontSize: Math.min(width * 0.05, 20),
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  userEmail: { fontSize: 13, color: Colors.textSecondary },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: `${ADMIN_BG}12`,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: ADMIN_ACCENT,
    marginTop: 4,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: ADMIN_ACCENT },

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
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 3 },
  statValue: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  statLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  statDivider: { width: 1, backgroundColor: Colors.border },

  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginLeft: 2,
  },

  tiendaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    gap: 14,
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  tiendaIconWrap: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: `${ADMIN_ACCENT}22`,
    borderWidth: 1.5,
    borderColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tiendaContent: { flex: 1 },
  tiendaLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  tiendaName: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginTop: 2 },

  adminPanel: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  panelDivider: { height: 1, backgroundColor: Colors.divider, marginLeft: 80 },

  adminBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  adminBtnIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: `${ADMIN_ACCENT}22`,
    borderWidth: 1.5,
    borderColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminBtnContent: { flex: 1 },
  adminBtnLabel: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  adminBtnSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, lineHeight: 16 },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    paddingVertical: 15,
    marginTop: 4,
  },
  logoutText: { fontSize: 15, fontWeight: '700', color: '#E53935' },
});
