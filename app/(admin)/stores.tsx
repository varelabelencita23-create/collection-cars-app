import React, { useState, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  View,
  Text,
  Image,
  StyleSheet,
  StatusBar,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { usersService, AdminSeller } from '../../src/services/users.service';
import { productsService, Product } from '../../src/services/products.service';
import { storesService } from '../../src/services/stores.service';
import { formatPrice } from '../../src/utils/formatPrice';
import { Colors } from '../../src/constants/colors';

const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;
const ACTIVE_COLOR = '#2E7D32';
const ACTIVE_BG = '#E8F5E9';
const SUSPENDED_COLOR = '#C62828';
const SUSPENDED_BG = '#FFEBEE';

// ─── Store detail modal ───────────────────────────────────────────────────────

function StoreDetailModal({
  seller,
  promoCount,
  onClose,
  onStatusChanged,
  onPromoChanged,
}: {
  seller: AdminSeller;
  promoCount: number;
  onClose: () => void;
  onStatusChanged: (id: string, isActive: boolean) => void;
  onPromoChanged: (id: string, promoImage: string | null) => void;
}) {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [acting, setActing] = useState(false);
  const [localPromoImage, setLocalPromoImage] = useState<string | null>(
    seller.storeInfo?.promoImage ?? null
  );
  const [uploadingPromo, setUploadingPromo] = useState(false);
  const [deletingPromo, setDeletingPromo] = useState(false);

  useFocusEffect(useCallback(() => {
    setLoadingProducts(true);
    productsService
      .getAll({ seller: seller._id, limit: 50 })
      .then(res => setProducts(res.products ?? []))
      .catch(() => setProducts([]))
      .finally(() => setLoadingProducts(false));
  }, [seller._id]));

  const handleToggle = () => {
    const action = seller.isActive ? 'suspender' : 'activar';
    Alert.alert(
      `${seller.isActive ? 'Suspender' : 'Activar'} tienda`,
      `¿Estás seguro de que querés ${action} la tienda de ${seller.name}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: seller.isActive ? 'Suspender' : 'Activar',
          style: seller.isActive ? 'destructive' : 'default',
          onPress: async () => {
            setActing(true);
            try {
              const newActive = await usersService.suspendToggle(seller._id);
              onStatusChanged(seller._id, newActive);
              onClose();
            } catch {
              Alert.alert('Error', 'No se pudo cambiar el estado.');
            } finally {
              setActing(false);
            }
          },
        },
      ]
    );
  };

  const handlePickPromoImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
      allowsEditing: true,
      aspect: [4, 5],
    });
    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    setUploadingPromo(true);
    try {
      const url = await storesService.setPromoImage(seller._id, {
        uri: asset.uri,
        mimeType: asset.mimeType ?? 'image/jpeg',
      });
      setLocalPromoImage(url);
      onPromoChanged(seller._id, url);
    } catch (e: any) {
      Alert.alert('Error', e?.response?.data?.message ?? 'No se pudo subir la imagen.');
    } finally {
      setUploadingPromo(false);
    }
  };

  const handleDeletePromoImage = () => {
    Alert.alert(
      'Eliminar imagen',
      '¿Eliminar la imagen promocional de esta tienda?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setDeletingPromo(true);
            try {
              await storesService.deletePromoImage(seller._id);
              setLocalPromoImage(null);
              onPromoChanged(seller._id, null);
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la imagen.');
            } finally {
              setDeletingPromo(false);
            }
          },
        },
      ]
    );
  };

  const initials = seller.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const storeName = seller.storeInfo?.storeName ?? seller.name;

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[dm.container, { paddingTop: insets.top }]}>
        <View style={dm.header}>
          <TouchableOpacity onPress={onClose} style={dm.closeBtn}>
            <Ionicons name="chevron-back" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={dm.headerTitle}>Detalle de tienda</Text>
          <View style={{ width: 38 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[dm.scroll, { paddingBottom: insets.bottom + 32 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* Store hero */}
            <View style={dm.heroCard}>
              <View style={dm.heroAvatar}>
                <Text style={dm.heroAvatarText}>{initials}</Text>
              </View>
              <Text style={dm.heroStoreName}>{storeName}</Text>
              <Text style={dm.heroSellerName}>{seller.name}</Text>
              {(() => {
                const isPaused = !seller.isActive && (seller as any).sellerStatus === 'paused';
                const statusColor = seller.isActive ? ACTIVE_COLOR : isPaused ? '#E65100' : SUSPENDED_COLOR;
                const statusLabel = seller.isActive ? 'Activa' : isPaused ? 'Pausada' : 'Suspendida';
                const statusIcon = seller.isActive ? 'checkmark-circle' : isPaused ? 'pause-circle' : 'ban';
                return (
                  <View style={[dm.statusBadge, seller.isActive ? dm.statusActive : dm.statusSuspended]}>
                    <Ionicons name={statusIcon as any} size={14} color={statusColor} />
                    <Text style={[dm.statusText, { color: statusColor }]}>{statusLabel}</Text>
                  </View>
                );
              })()}
            </View>

            {/* Info rows */}
            <View style={dm.infoCard}>
              <View style={dm.infoRow}>
                <Ionicons name="mail-outline" size={16} color={ADMIN_BG} />
                <View style={dm.infoContent}>
                  <Text style={dm.infoLabel}>Email del vendedor</Text>
                  <Text style={dm.infoValue}>{seller.email}</Text>
                </View>
              </View>
              <View style={dm.infoDivider} />
              <View style={dm.infoRow}>
                <Ionicons name="storefront-outline" size={16} color={ADMIN_BG} />
                <View style={dm.infoContent}>
                  <Text style={dm.infoLabel}>Nombre de tienda</Text>
                  <Text style={dm.infoValue}>{storeName}</Text>
                </View>
              </View>
            </View>

            {/* Action button */}
            <TouchableOpacity
              style={[dm.actionBtn, seller.isActive ? dm.actionSuspend : dm.actionActivate, acting && { opacity: 0.6 }]}
              onPress={handleToggle}
              disabled={acting}
              activeOpacity={0.85}
            >
              {acting ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons
                    name={seller.isActive ? 'pause-circle-outline' : 'checkmark-circle-outline'}
                    size={20}
                    color="#fff"
                  />
                  <Text style={dm.actionText}>
                    {seller.isActive ? 'Suspender tienda' : 'Activar tienda'}
                  </Text>
                </>
              )}
            </TouchableOpacity>

            {/* Promo image section */}
            <Text style={dm.sectionLabel}>IMAGEN PROMOCIONAL</Text>
            <View style={dm.promoSection}>
              {localPromoImage ? (
                <Image source={{ uri: localPromoImage }} style={dm.promoPreview} resizeMode="cover" />
              ) : null}
              <Text style={dm.promoCount}>
                {localPromoImage ? 'Activa' : 'Sin imagen'} · {promoCount}/10 tiendas con promo
              </Text>
              <TouchableOpacity
                style={[
                  dm.promoBtn,
                  !localPromoImage && promoCount >= 10 && { opacity: 0.45 },
                  uploadingPromo && { opacity: 0.6 },
                ]}
                onPress={handlePickPromoImage}
                disabled={uploadingPromo || (!localPromoImage && promoCount >= 10)}
                activeOpacity={0.8}
              >
                {uploadingPromo ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <>
                    <Ionicons name="image-outline" size={16} color="#fff" />
                    <Text style={dm.promoBtnText}>
                      {localPromoImage ? 'Cambiar imagen' : 'Asignar imagen'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              {localPromoImage ? (
                <TouchableOpacity
                  style={[dm.promoDeleteBtn, deletingPromo && { opacity: 0.6 }]}
                  onPress={handleDeletePromoImage}
                  disabled={deletingPromo}
                  activeOpacity={0.8}
                >
                  {deletingPromo ? (
                    <ActivityIndicator size="small" color={SUSPENDED_COLOR} />
                  ) : (
                    <>
                      <Ionicons name="trash-outline" size={16} color={SUSPENDED_COLOR} />
                      <Text style={dm.promoDeleteText}>Eliminar imagen</Text>
                    </>
                  )}
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Products section */}
            <Text style={dm.sectionLabel}>PRODUCTOS DE ESTA TIENDA</Text>
            {loadingProducts ? (
              <ActivityIndicator color={ADMIN_ACCENT} style={{ marginVertical: 24 }} />
            ) : products.length === 0 ? (
              <View style={dm.emptyProducts}>
                <Ionicons name="cube-outline" size={40} color="#CFD8DC" />
                <Text style={dm.emptyProductsText}>Sin productos publicados</Text>
              </View>
            ) : (
              products.map(p => (
                <View key={p._id} style={dm.productRow}>
                  <View style={dm.productThumb}>
                    {p.images?.[0] ? (
                      <View style={{ flex: 1 }}>
                        <Ionicons name="car-sport-outline" size={20} color="#90A4AE" style={{ display: 'none' }} />
                      </View>
                    ) : (
                      <Ionicons name="car-sport-outline" size={20} color="#90A4AE" />
                    )}
                  </View>
                  <View style={dm.productInfo}>
                    <Text style={dm.productName} numberOfLines={1}>{p.title}</Text>
                    <Text style={dm.productPrice}>{formatPrice(p.price)}</Text>
                  </View>
                </View>
              ))
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const dm = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: ADMIN_BG, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 14,
  },
  closeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  scroll: { padding: 16, gap: 14 },
  heroCard: {
    backgroundColor: ADMIN_BG, borderRadius: 18, alignItems: 'center',
    paddingVertical: 28, paddingHorizontal: 20, gap: 8,
  },
  heroAvatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: `${ADMIN_ACCENT}30`,
    borderWidth: 3, borderColor: ADMIN_ACCENT,
    alignItems: 'center', justifyContent: 'center',
  },
  heroAvatarText: { fontSize: 28, fontWeight: '800', color: ADMIN_ACCENT },
  heroStoreName: { fontSize: 18, fontWeight: '800', color: '#fff', textAlign: 'center' },
  heroSellerName: { fontSize: 13, color: 'rgba(255,255,255,0.65)' },
  statusBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5,
  },
  statusActive: { backgroundColor: ACTIVE_BG },
  statusSuspended: { backgroundColor: SUSPENDED_BG },
  statusText: { fontSize: 13, fontWeight: '700' },
  infoCard: {
    backgroundColor: '#fff', borderRadius: 14, overflow: 'hidden',
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  infoDivider: { height: 1, backgroundColor: '#F5F5F5', marginLeft: 42 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#90A4AE', fontWeight: '600', marginBottom: 2 },
  infoValue: { fontSize: 14, fontWeight: '600', color: '#37474F' },
  actionBtn: {
    height: 52, borderRadius: 14, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10,
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25,
    shadowRadius: 8, elevation: 4,
  },
  actionSuspend: { backgroundColor: '#C62828', shadowColor: '#C62828' },
  actionActivate: { backgroundColor: '#2E7D32', shadowColor: '#2E7D32' },
  actionText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  sectionLabel: {
    fontSize: 10, fontWeight: '700', color: '#90A4AE',
    letterSpacing: 0.8, marginTop: 6,
  },
  promoSection: { backgroundColor: '#fff', borderRadius: 14, padding: 14, gap: 10, borderWidth: 1, borderColor: '#E0E0E0' },
  promoPreview: { width: '100%', height: 160, borderRadius: 10 },
  promoCount: { fontSize: 12, color: '#90A4AE', fontWeight: '600' },
  promoBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: ADMIN_BG, borderRadius: 10, height: 44,
  },
  promoBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  promoDeleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    borderRadius: 10, height: 40, borderWidth: 1, borderColor: `${SUSPENDED_COLOR}60`,
    backgroundColor: '#FFEBEE',
  },
  promoDeleteText: { color: SUSPENDED_COLOR, fontSize: 14, fontWeight: '600' },
  emptyProducts: { alignItems: 'center', paddingVertical: 24, gap: 8 },
  emptyProductsText: { fontSize: 14, color: '#90A4AE' },
  productRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: '#fff', borderRadius: 10, padding: 10,
    borderWidth: 1, borderColor: '#E0E0E0', marginBottom: 6,
  },
  productThumb: {
    width: 44, height: 44, borderRadius: 8,
    backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center',
  },
  productInfo: { flex: 1 },
  productName: { fontSize: 13, fontWeight: '600', color: '#37474F' },
  productPrice: { fontSize: 12, fontWeight: '800', color: ADMIN_ACCENT, marginTop: 2 },
});

// ─── Store card ───────────────────────────────────────────────────────────────

function StoreCard({ seller, onPress }: { seller: AdminSeller; onPress: () => void }) {
  const initials = seller.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const storeName = seller.storeInfo?.storeName ?? '—';

  return (
    <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.cardAvatar}>
        <Text style={styles.cardAvatarText}>{initials}</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.cardStoreName} numberOfLines={1}>{storeName}</Text>
        <Text style={styles.cardSellerName} numberOfLines={1}>{seller.name}</Text>
        <Text style={styles.cardEmail} numberOfLines={1}>{seller.email}</Text>
      </View>
      {(() => {
        const isPaused = !seller.isActive && (seller as any).sellerStatus === 'paused';
        const label = seller.isActive ? 'Activa' : isPaused ? 'Pausada' : 'Suspendida';
        const textColor = seller.isActive ? ACTIVE_COLOR : isPaused ? '#E65100' : SUSPENDED_COLOR;
        return (
          <View style={[styles.statusPill, seller.isActive ? styles.statusPillActive : styles.statusPillOff]}>
            <Text style={[styles.statusPillText, { color: textColor }]}>{label}</Text>
          </View>
        );
      })()}
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function AdminStoresScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<AdminSeller | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const data = await usersService.getSellers();
      setSellers(data.sort((a, b) => (b.isActive ? 1 : 0) - (a.isActive ? 1 : 0)));
    } catch {
      setError('No se pudieron cargar las tiendas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const handleStatusChanged = (id: string, isActive: boolean) => {
    queryClient.invalidateQueries({ queryKey: ['stores'] });
    setSellers(prev =>
      prev.map(s => s._id === id ? { ...s, isActive } : s)
        .sort((a, b) => (b.isActive ? 1 : 0) - (a.isActive ? 1 : 0))
    );
  };

  const handlePromoChanged = (id: string, promoImage: string | null) => {
    queryClient.invalidateQueries({ queryKey: ['stores'] });
    setSellers(prev =>
      prev.map(s =>
        s._id === id
          ? { ...s, storeInfo: { ...s.storeInfo, promoImage: promoImage ?? undefined } }
          : s
      )
    );
  };

  const activeCount = sellers.filter(s => s.isActive).length;
  const suspendedCount = sellers.length - activeCount;
  const promoCount = sellers.filter(s => !!s.storeInfo?.promoImage).length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content" />

      {selected ? (
        <StoreDetailModal
          seller={selected}
          promoCount={promoCount}
          onClose={() => setSelected(null)}
          onStatusChanged={handleStatusChanged}
          onPromoChanged={handlePromoChanged}
        />
      ) : null}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.navigate('/(admin)/profile')}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Gestionar Tiendas</Text>
        <View style={{ width: 38 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={ADMIN_ACCENT} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color="#EF5350" />
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={sellers}
          keyExtractor={s => s._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={ADMIN_ACCENT}
              colors={[ADMIN_ACCENT]}
            />
          }
          ListHeaderComponent={
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: ACTIVE_COLOR }]}>{activeCount}</Text>
                <Text style={styles.statLbl}>Activas</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: SUSPENDED_COLOR }]}>{suspendedCount}</Text>
                <Text style={styles.statLbl}>Suspendidas</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={[styles.statNum, { color: ADMIN_BG }]}>{sellers.length}</Text>
                <Text style={styles.statLbl}>Total</Text>
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <StoreCard seller={item} onPress={() => setSelected(item)} />
          )}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          ListEmptyComponent={
            <View style={styles.center}>
              <Ionicons name="storefront-outline" size={56} color="#CFD8DC" />
              <Text style={styles.emptyText}>No hay tiendas registradas</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: ADMIN_BG, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 8, paddingVertical: 14,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 32 },
  errorText: { fontSize: 15, fontWeight: '600', color: '#37474F', textAlign: 'center' },
  retryBtn: {
    backgroundColor: ADMIN_ACCENT, borderRadius: 12,
    paddingHorizontal: 24, paddingVertical: 10,
  },
  retryText: { color: ADMIN_BG, fontWeight: '700', fontSize: 14 },
  emptyText: { fontSize: 15, color: '#90A4AE', fontWeight: '600' },

  list: { padding: 16 },

  statsRow: {
    flexDirection: 'row', backgroundColor: '#fff', borderRadius: 16,
    padding: 16, marginBottom: 16, borderWidth: 1, borderColor: '#E0E0E0',
  },
  statBox: { flex: 1, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 22, fontWeight: '800' },
  statLbl: { fontSize: 11, color: '#90A4AE', fontWeight: '500' },
  statDivider: { width: 1, backgroundColor: '#E0E0E0' },

  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    borderRadius: 14, padding: 14, gap: 12,
    borderWidth: 1, borderColor: '#E0E0E0',
    shadowColor: ADMIN_BG, shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3, elevation: 1,
  },
  cardAvatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: `${ADMIN_ACCENT}22`,
    borderWidth: 2, borderColor: ADMIN_ACCENT,
    alignItems: 'center', justifyContent: 'center',
  },
  cardAvatarText: { fontSize: 18, fontWeight: '800', color: ADMIN_BG },
  cardInfo: { flex: 1 },
  cardStoreName: { fontSize: 14, fontWeight: '700', color: '#37474F' },
  cardSellerName: { fontSize: 12, color: '#546E7A', marginTop: 1 },
  cardEmail: { fontSize: 11, color: '#90A4AE', marginTop: 1 },
  statusPill: {
    borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4,
    borderWidth: 1,
  },
  statusPillActive: { backgroundColor: ACTIVE_BG, borderColor: `${ACTIVE_COLOR}40` },
  statusPillOff: { backgroundColor: SUSPENDED_BG, borderColor: `${SUSPENDED_COLOR}40` },
  statusPillText: { fontSize: 11, fontWeight: '700' },
});
