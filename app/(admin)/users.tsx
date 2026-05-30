import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { usersService, AdminSeller, AdminUser } from '../../src/services/users.service';

type UserListItem =
  | { kind: 'seller'; data: AdminSeller }
  | { kind: 'admin'; data: AdminUser };

const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;
const ACTIVE_COLOR = '#2E7D32';
const PAUSED_COLOR = '#E65100';
const SUSPENDED_COLOR = '#C62828';

function getInitials(name: string) {
  return name
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function getSellerStatus(seller: AdminSeller): { label: string; bg: string; dot: string } {
  if (!seller.isActive && seller.sellerStatus === 'paused') {
    return { label: 'Pausado', bg: '#FFF3E0', dot: PAUSED_COLOR };
  }
  if (!seller.isActive) {
    return { label: 'Suspendido', bg: '#FFEBEE', dot: SUSPENDED_COLOR };
  }
  return { label: 'Activo', bg: '#E8F5E9', dot: ACTIVE_COLOR };
}

function SellerCard({
  seller,
  onAction,
}: {
  seller: AdminSeller;
  onAction: (seller: AdminSeller) => void;
}) {
  const initials = getInitials(seller.name);
  const storeName = seller.storeInfo?.storeName;
  const status = getSellerStatus(seller);

  return (
    <TouchableOpacity style={styles.card} onPress={() => onAction(seller)} activeOpacity={0.85}>
      <View style={styles.cardAvatar}>
        <Text style={styles.cardAvatarText}>{initials}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardName} numberOfLines={1}>{seller.name}</Text>
        {storeName ? (
          <Text style={styles.cardStore} numberOfLines={1}>{storeName}</Text>
        ) : null}
        <Text style={styles.cardEmail} numberOfLines={1}>{seller.email}</Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: status.bg }]}>
        <View style={[styles.statusDot, { backgroundColor: status.dot }]} />
        <Text style={[styles.statusText, { color: status.dot }]}>{status.label}</Text>
      </View>
    </TouchableOpacity>
  );
}

function AdminUserCard({ admin }: { admin: AdminUser }) {
  const initials = getInitials(admin.name);
  return (
    <View style={styles.card}>
      <View style={styles.cardAvatar}>
        <Text style={styles.cardAvatarText}>{initials}</Text>
      </View>
      <View style={styles.cardContent}>
        <Text style={styles.cardName} numberOfLines={1}>{admin.name}</Text>
        <Text style={styles.cardEmail} numberOfLines={1}>{admin.email}</Text>
      </View>
      <View style={[styles.statusPill, { backgroundColor: `${ADMIN_BG}18` }]}>
        <Ionicons name="shield-checkmark-outline" size={11} color={ADMIN_BG} />
        <Text style={[styles.statusText, { color: ADMIN_BG }]}>Admin</Text>
      </View>
    </View>
  );
}

export default function AdminUsersScreen() {
  const insets = useSafeAreaInsets();
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionSheetSeller, setActionSheetSeller] = useState<AdminSeller | null>(null);

  const load = useCallback(async () => {
    try {
      const [sellersData, adminsData] = await Promise.all([
        usersService.getSellers(),
        usersService.getAdmins(),
      ]);
      setSellers(sellersData);
      setAdmins(adminsData);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar los usuarios.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      load();
    }, [load]),
  );

  const onRefresh = () => {
    setRefreshing(true);
    load();
  };

  const closeActionSheet = () => setActionSheetSeller(null);

  const handleAction = (seller: AdminSeller) => {
    setActionSheetSeller(seller);
  };

  const confirmSuspend = (seller: AdminSeller) => {
    const isActive = seller.isActive;
    Alert.alert(
      isActive ? 'Suspender vendedor' : 'Reactivar vendedor',
      isActive
        ? `¿Suspender la cuenta de ${seller.name}? No podrá acceder al sistema.`
        : `¿Reactivar la cuenta de ${seller.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: isActive ? 'Suspender' : 'Reactivar',
          style: isActive ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const newActive = await usersService.suspendToggle(seller._id);
              setSellers(prev =>
                prev.map(s => (s._id === seller._id ? { ...s, isActive: newActive } : s)),
              );
            } catch {
              Alert.alert('Error', 'No se pudo actualizar el estado del vendedor.');
            }
          },
        },
      ],
    );
  };

  const confirmPause = (seller: AdminSeller) => {
    Alert.alert(
      'Pausar tienda',
      `¿Pausar la tienda de ${seller.name}? Su sellerStatus quedará en pausa.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Pausar',
          style: 'destructive',
          onPress: async () => {
            try {
              await usersService.pauseSeller(seller._id);
              setSellers(prev =>
                prev.map(s => (s._id === seller._id ? { ...s, isActive: false, sellerStatus: 'paused' } : s)),
              );
            } catch {
              Alert.alert('Error', 'No se pudo pausar la tienda.');
            }
          },
        },
      ],
    );
  };

  const confirmReactivate = (seller: AdminSeller) => {
    Alert.alert(
      'Reactivar tienda',
      `¿Reactivar la tienda de ${seller.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reactivar',
          onPress: async () => {
            try {
              await usersService.reactivateSeller(seller._id);
              setSellers(prev =>
                prev.map(s => (s._id === seller._id ? { ...s, isActive: true, sellerStatus: 'approved' } : s)),
              );
            } catch {
              Alert.alert('Error', 'No se pudo reactivar la tienda.');
            }
          },
        },
      ],
    );
  };

  const confirmDegrade = (seller: AdminSeller) => {
    Alert.alert(
      'Degradar a comprador',
      `¿Degradar a ${seller.name} a comprador? Se eliminarán su rol de vendedor, sellerStatus y storeInfo. Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Degradar',
          style: 'destructive',
          onPress: async () => {
            try {
              await usersService.degradeSeller(seller._id);
              setSellers(prev => prev.filter(s => s._id !== seller._id));
            } catch {
              Alert.alert('Error', 'No se pudo degradar al vendedor.');
            }
          },
        },
      ],
    );
  };

  const activeSellers = sellers.filter(s => s.isActive);
  const pausedSellers = sellers.filter(s => !s.isActive && s.sellerStatus === 'paused');
  const suspendedSellers = sellers.filter(s => !s.isActive && s.sellerStatus !== 'paused');
  const sorted = [...activeSellers, ...pausedSellers, ...suspendedSellers];

  const listItems: UserListItem[] = [
    ...sorted.map(s => ({ kind: 'seller' as const, data: s })),
    ...admins.map(a => ({ kind: 'admin' as const, data: a })),
  ];

  // ── Derived values for the action sheet ─────────────────────────────────────
  const as = actionSheetSeller;
  const asIsActive = as?.isActive ?? false;
  const asIsPaused = !asIsActive && as?.sellerStatus === 'paused';
  const asIsSuspended = !asIsActive && as?.sellerStatus !== 'paused';
  const asStoreName = as?.storeInfo?.storeName ?? as?.name ?? '';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content" />

      {/* ── Action bottom sheet ─────────────────────────────────────────────── */}
      <Modal
        visible={!!as}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeActionSheet}
      >
        {/* Backdrop — tap to cancel */}
        <TouchableOpacity
          style={sh.backdrop}
          activeOpacity={1}
          onPress={closeActionSheet}
        />

        <View style={[sh.sheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          {/* Handle */}
          <View style={sh.handle} />

          {/* Title */}
          <Text style={sh.title} numberOfLines={1}>{asStoreName}</Text>
          <Text style={sh.subtitle}>Seleccioná una acción</Text>

          <View style={sh.divider} />

          {/* Contextual actions */}
          {asIsActive && (
            <>
              <TouchableOpacity
                style={sh.actionRow}
                onPress={() => { closeActionSheet(); confirmPause(as!); }}
                activeOpacity={0.75}
              >
                <View style={[sh.actionIcon, { backgroundColor: '#FFF3E0' }]}>
                  <Ionicons name="pause-circle-outline" size={20} color={PAUSED_COLOR} />
                </View>
                <Text style={[sh.actionText, { color: PAUSED_COLOR }]}>Pausar tienda</Text>
                <Ionicons name="chevron-forward" size={16} color={PAUSED_COLOR} />
              </TouchableOpacity>

              <TouchableOpacity
                style={sh.actionRow}
                onPress={() => { closeActionSheet(); confirmSuspend(as!); }}
                activeOpacity={0.75}
              >
                <View style={[sh.actionIcon, { backgroundColor: '#FFEBEE' }]}>
                  <Ionicons name="ban-outline" size={20} color={SUSPENDED_COLOR} />
                </View>
                <Text style={[sh.actionText, { color: SUSPENDED_COLOR }]}>Suspender vendedor</Text>
                <Ionicons name="chevron-forward" size={16} color={SUSPENDED_COLOR} />
              </TouchableOpacity>
            </>
          )}

          {asIsPaused && (
            <>
              <TouchableOpacity
                style={sh.actionRow}
                onPress={() => { closeActionSheet(); confirmReactivate(as!); }}
                activeOpacity={0.75}
              >
                <View style={[sh.actionIcon, { backgroundColor: '#E8F5E9' }]}>
                  <Ionicons name="play-circle-outline" size={20} color={ACTIVE_COLOR} />
                </View>
                <Text style={[sh.actionText, { color: ACTIVE_COLOR }]}>Reactivar tienda</Text>
                <Ionicons name="chevron-forward" size={16} color={ACTIVE_COLOR} />
              </TouchableOpacity>

              <TouchableOpacity
                style={sh.actionRow}
                onPress={() => { closeActionSheet(); confirmSuspend(as!); }}
                activeOpacity={0.75}
              >
                <View style={[sh.actionIcon, { backgroundColor: '#FFEBEE' }]}>
                  <Ionicons name="ban-outline" size={20} color={SUSPENDED_COLOR} />
                </View>
                <Text style={[sh.actionText, { color: SUSPENDED_COLOR }]}>Suspender vendedor</Text>
                <Ionicons name="chevron-forward" size={16} color={SUSPENDED_COLOR} />
              </TouchableOpacity>
            </>
          )}

          {asIsSuspended && (
            <TouchableOpacity
              style={sh.actionRow}
              onPress={() => { closeActionSheet(); confirmSuspend(as!); }}
              activeOpacity={0.75}
            >
              <View style={[sh.actionIcon, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="checkmark-circle-outline" size={20} color={ACTIVE_COLOR} />
              </View>
              <Text style={[sh.actionText, { color: ACTIVE_COLOR }]}>Reactivar vendedor</Text>
              <Ionicons name="chevron-forward" size={16} color={ACTIVE_COLOR} />
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[sh.actionRow, sh.actionRowDestructive]}
            onPress={() => { closeActionSheet(); confirmDegrade(as!); }}
            activeOpacity={0.75}
          >
            <View style={[sh.actionIcon, { backgroundColor: '#FFEBEE' }]}>
              <Ionicons name="person-remove-outline" size={20} color={SUSPENDED_COLOR} />
            </View>
            <Text style={[sh.actionText, { color: SUSPENDED_COLOR }]}>Degradar a comprador</Text>
            <Ionicons name="chevron-forward" size={16} color={SUSPENDED_COLOR} />
          </TouchableOpacity>

          <View style={sh.divider} />

          {/* Cancelar — siempre visible, prominente */}
          <TouchableOpacity
            style={sh.cancelBtn}
            onPress={closeActionSheet}
            activeOpacity={0.8}
          >
            <Text style={sh.cancelText}>Cancelar</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.navigate('/(admin)/profile' as any)} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gestión de Vendedores</Text>
        <View style={{ width: 38 }} />
      </View>

      {/* Stats strip */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{sellers.length}</Text>
          <Text style={styles.statLabel}>Vendedores</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: ACTIVE_COLOR }]}>{activeSellers.length}</Text>
          <Text style={styles.statLabel}>Activos</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: PAUSED_COLOR }]}>{pausedSellers.length}</Text>
          <Text style={styles.statLabel}>Pausados</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: SUSPENDED_COLOR }]}>{suspendedSellers.length}</Text>
          <Text style={styles.statLabel}>Suspendidos</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color={ADMIN_ACCENT} size="large" style={{ marginTop: 40 }} />
      ) : listItems.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="people-outline" size={48} color={Colors.textSecondary} />
          <Text style={styles.emptyText}>No hay usuarios registrados.</Text>
        </View>
      ) : (
        <FlatList
          data={listItems}
          keyExtractor={item => `${item.kind}-${item.data._id}`}
          renderItem={({ item }) =>
            item.kind === 'seller'
              ? <SellerCard seller={item.data} onAction={handleAction} />
              : <AdminUserCard admin={item.data} />
          }
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 20 }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[ADMIN_ACCENT]} tintColor={ADMIN_ACCENT} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  header: {
    backgroundColor: ADMIN_BG,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    elevation: 2,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  statLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  statDivider: { width: 1, backgroundColor: Colors.border },

  list: { padding: 16, gap: 10 },

  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 12,
    elevation: 2,
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  cardAvatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: ADMIN_BG,
    borderWidth: 2,
    borderColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAvatarText: { fontSize: 16, fontWeight: '800', color: Colors.white },
  cardContent: { flex: 1 },
  cardName: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  cardStore: { fontSize: 12, fontWeight: '600', color: ADMIN_ACCENT, marginTop: 1 },
  cardEmail: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontWeight: '700' },

  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyText: { fontSize: 15, color: Colors.textSecondary, fontWeight: '500' },

  noteText: {
    fontSize: 11,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
});

// ── Action bottom sheet styles ────────────────────────────────────────────────
const sh = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderColor: Colors.border,
    gap: 2,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    marginBottom: 4,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginVertical: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 4,
    borderRadius: 12,
  },
  actionRowDestructive: {
    marginTop: 2,
  },
  actionIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  cancelBtn: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    marginTop: 4,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
});
