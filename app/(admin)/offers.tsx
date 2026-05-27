import React, { useState, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OFERTA_PALLETA_QUERY_KEY } from '../../src/hooks/useOfertasPalleta';

const bannerOfertasDefault = require('../../assets/OFERTAS_Palleta.png');
const OFERTA_PALLETA_ID = '__oferta_palleta__';
const OFERTA_PALLETA_ACTIVE_KEY = 'ofertas_palleta_active';
const OFERTA_PALLETA_POSITION_KEY = 'ofertas_palleta_position';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Image,
  Modal,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { offersService, Promotion } from '../../src/services/offers.service';
import { usersService, AdminSeller } from '../../src/services/users.service';
import { Colors } from '../../src/constants/colors';
import { ImagePickerSheet } from '../../src/components/ui/ImagePickerSheet';
import { useAuthStore } from '../../src/store/authStore';

const ACCENT = Colors.accent;
const DARK = Colors.tabBarBg;
const BORDER = Colors.border;
const MAX_OFFER_ADS = 11;
const MAX_STORE_ADS = 11;

const { width } = Dimensions.get('window');
const CARD_GAP = 12;
const STORE_CARD_W = (width - 32 - CARD_GAP) / 2;

type OfferType = 'offer' | 'new_store';

// ─── Image picker ─────────────────────────────────────────────────────────────

async function pickImage(
  type: OfferType,
  source: 'gallery' | 'camera',
): Promise<{ uri: string; mimeType: string } | null> {
  const aspect: [number, number] = type === 'offer' ? [16, 9] : [2, 3];

  if (source === 'camera') {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara.');
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    if (result.canceled) return null;
    const asset = result.assets[0];
    return { uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' };
  }

  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' };
}

// ─── Stories viewer (fullscreen swipeable store ads) ─────────────────────────

function StoriesViewer({
  items,
  initialIndex,
  onClose,
}: {
  items: Promotion[];
  initialIndex: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const onViewRef = useRef(({ viewableItems }: any) => {
    if (viewableItems[0]) setCurrentIndex(viewableItems[0].index ?? 0);
  }).current;

  return (
    <Modal visible animationType="fade" statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: '#000' }}>
        <TouchableOpacity
          style={[sv.closeBtn, { top: insets.top + 12 }]}
          onPress={onClose}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="close" size={26} color="#fff" />
        </TouchableOpacity>
        <View style={[sv.counterPill, { top: insets.top + 16 }]}>
          <Text style={sv.counterText}>{currentIndex + 1} / {items.length}</Text>
        </View>
        <FlatList
          data={items}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={initialIndex}
          keyExtractor={p => p._id}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onViewableItemsChanged={onViewRef}
          viewabilityConfig={{ itemVisiblePercentThreshold: 50 }}
          style={{ flex: 1 }}
          renderItem={({ item }) => {
            const storeName = item.linkedStoreId?.storeInfo?.storeName;
            return (
              <View style={{ width, flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <Image
                  source={{ uri: item.imageUrl }}
                  style={{ width, height: width * 1.5 }}
                  resizeMode="cover"
                />
                {storeName ? (
                  <View style={sv.storeNamePill}>
                    <Ionicons name="storefront-outline" size={13} color="#fff" />
                    <Text style={sv.storeName}>{storeName}</Text>
                  </View>
                ) : null}
              </View>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const sv = StyleSheet.create({
  closeBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterPill: {
    position: 'absolute',
    left: 16,
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counterText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  storeNamePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginTop: 16,
  },
  storeName: { color: '#fff', fontSize: 14, fontWeight: '700' },
});

// ─── Store ad card (vertical, 2-col grid) ─────────────────────────────────────

function StoreAdCard({
  item,
  onDelete,
  onPress,
  acting,
}: {
  item: Promotion;
  onDelete: () => void;
  onPress: () => void;
  acting: boolean;
}) {
  const storeName = item.linkedStoreId?.storeInfo?.storeName ?? 'Tienda';
  return (
    <View style={sc.card}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={sc.imgWrap}>
        <Image source={{ uri: item.imageUrl }} style={sc.img} resizeMode="cover" />
      </TouchableOpacity>
      <TouchableOpacity
        style={[sc.deleteBtn, acting && { opacity: 0.5 }]}
        onPress={onDelete}
        disabled={acting}
        hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
      >
        <Ionicons name="close" size={13} color="#fff" />
      </TouchableOpacity>
      <View style={sc.footer}>
        <Ionicons name="storefront-outline" size={11} color={DARK} />
        <Text style={sc.storeName} numberOfLines={1}>{storeName}</Text>
      </View>
    </View>
  );
}

const sc = StyleSheet.create({
  card: { width: STORE_CARD_W, marginBottom: 16 },
  imgWrap: {
    width: STORE_CARD_W,
    height: STORE_CARD_W * 1.5,
    borderRadius: 14,
    overflow: 'hidden',
  },
  img: { width: '100%', height: '100%' },
  deleteBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 4,
    paddingTop: 8,
    paddingBottom: 2,
  },
  storeName: { fontSize: 12, fontWeight: '600', color: DARK, flex: 1 },
});

// ─── Store picker modal ───────────────────────────────────────────────────────

function StorePickerModal({
  sellers,
  onSelect,
  onClose,
}: {
  sellers: AdminSeller[];
  onSelect: (s: AdminSeller) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible animationType="slide" transparent statusBarTranslucent>
      <View style={pk.backdrop}>
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[pk.sheet, { paddingBottom: insets.bottom + 12 }]}>
          <View style={pk.handle} />
          <View style={pk.header}>
            <Text style={pk.title}>Seleccionar tienda</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={22} color={DARK} />
            </TouchableOpacity>
          </View>
          {sellers.length === 0 ? (
            <View style={pk.empty}>
              <Ionicons name="storefront-outline" size={40} color={BORDER} />
              <Text style={pk.emptyText}>No hay vendedores aprobados.</Text>
            </View>
          ) : (
            <FlatList
              data={sellers}
              keyExtractor={s => s._id}
              style={{ maxHeight: 380 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={pk.row}
                  onPress={() => { onSelect(item); onClose(); }}
                  activeOpacity={0.7}
                >
                  <View style={pk.avatar}>
                    <Text style={pk.avatarText}>
                      {(item.storeInfo?.storeName ?? item.name).slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={pk.rowInfo}>
                    <Text style={pk.bizName} numberOfLines={1}>{item.storeInfo?.storeName ?? item.name}</Text>
                    <Text style={pk.contactName} numberOfLines={1}>{item.name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={BORDER} />
                </TouchableOpacity>
              )}
              ItemSeparatorComponent={() => <View style={pk.sep} />}
            />
          )}
        </View>
      </View>
    </Modal>
  );
}

const pk = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2, backgroundColor: BORDER,
    alignSelf: 'center', marginBottom: 12,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12,
  },
  title: { fontSize: 16, fontWeight: '800', color: DARK },
  empty: { paddingVertical: 36, alignItems: 'center', gap: 10 },
  emptyText: { fontSize: 14, color: '#546E7A' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 12 },
  avatar: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: `${DARK}12`, borderWidth: 1, borderColor: BORDER,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: DARK },
  rowInfo: { flex: 1 },
  bizName: { fontSize: 14, fontWeight: '700', color: DARK },
  contactName: { fontSize: 12, color: '#546E7A', marginTop: 1 },
  sep: { height: 1, backgroundColor: '#F0F0F0' },
});

// ─── Create modal ─────────────────────────────────────────────────────────────

function CreateModal({
  type,
  activeCount,
  onClose,
  onCreated,
}: {
  type: OfferType;
  activeCount: number;
  onClose: () => void;
  onCreated: (p: Promotion) => void;
}) {
  const insets = useSafeAreaInsets();
  const [imageAsset, setImageAsset] = useState<{ uri: string; mimeType: string } | null>(null);
  const [linkedStore, setLinkedStore] = useState<AdminSeller | null>(null);
  const [sellers, setSellers] = useState<AdminSeller[]>([]);
  const [sellersLoading, setSellersLoading] = useState(type === 'new_store');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Needed to inject the admin's own store into the picker.
  const { user } = useAuthStore();

  React.useEffect(() => {
    if (type !== 'new_store') return;

    usersService
      .getSellers()
      .then(data => {
        const activeSellers = data.filter(s => s.isActive);

        // Admins have stores too. If this admin has a configured store, inject
        // them at the top of the list so they can feature their own store.
        // Only add if not already present (defensive guard).
        if (user?.role === 'admin' && user.storeInfo?.storeName) {
          const adminEntry: AdminSeller = {
            _id: user.id,
            name: user.name,
            email: user.email,
            storeInfo: { storeName: user.storeInfo.storeName },
            isActive: true,
            sellerStatus: 'approved',
            createdAt: user.createdAt ?? new Date().toISOString(),
          };
          const alreadyInList = activeSellers.some(s => s._id === user.id);
          setSellers(alreadyInList ? activeSellers : [adminEntry, ...activeSellers]);
        } else {
          setSellers(activeSellers);
        }
      })
      .catch(() => setSellers([]))
      .finally(() => setSellersLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const handleSubmit = async () => {
    if (!imageAsset) { setError('La imagen es obligatoria.'); return; }
    if (type === 'new_store' && !linkedStore) { setError('Selecciona una tienda.'); return; }
    setError(null);
    setSaving(true);

    const fd = new FormData();
    fd.append('type', type);
    const ext = imageAsset.mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
    fd.append('image', {
      uri: imageAsset.uri,
      name: `promo.${ext}`,
      type: imageAsset.mimeType,
    } as any);
    if (linkedStore) fd.append('linkedStoreId', linkedStore._id);

    try {
      const result = await offersService.create(fd);
      onCreated(result);
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo publicar.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSaving(false);
    }
  };

  const typeLabel = type === 'offer' ? 'publicidad' : 'tienda destacada';
  const limit = type === 'new_store' ? MAX_STORE_ADS : MAX_OFFER_ADS;
  const atLimit = activeCount >= limit;

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      {pickerVisible ? (
        <StorePickerModal
          sellers={sellers}
          onSelect={setLinkedStore}
          onClose={() => setPickerVisible(false)}
        />
      ) : null}

      <View style={[cm.container, { paddingTop: insets.top }]}>
        <View style={cm.header}>
          <TouchableOpacity
            onPress={onClose}
            style={cm.closeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={cm.title}>Nueva {typeLabel}</Text>
          <View style={{ width: 34 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[cm.scroll, { paddingBottom: insets.bottom + 24 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {atLimit ? (
              <View style={cm.warnBanner}>
                <Ionicons name="warning-outline" size={15} color="#E65100" />
                <Text style={cm.warnText}>
                  Límite de {limit} activas. Esta publicidad se creará inactiva.
                </Text>
              </View>
            ) : null}

            {error ? (
              <View style={cm.errorBanner}>
                <Ionicons name="alert-circle-outline" size={15} color="#E53935" />
                <Text style={cm.errorText}>{error}</Text>
              </View>
            ) : null}

            {/* Image picker */}
            <View style={cm.fieldGroup}>
              <Text style={cm.label}>
                {type === 'offer' ? 'Imagen * (proporción 16:9)' : 'Imagen * (proporción 2:3)'}
              </Text>
              <TouchableOpacity
                style={[cm.imgPicker, type === 'new_store' && { aspectRatio: 2 / 3, height: undefined }]}
                onPress={() => setShowSourceModal(true)}
                disabled={saving}
                activeOpacity={0.8}
              >
                {imageAsset ? (
                  <>
                    <Image source={{ uri: imageAsset.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View style={cm.imgOverlay}>
                      <Ionicons name="camera" size={22} color="#fff" />
                      <Text style={cm.imgOverlayText}>Cambiar imagen</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Ionicons name="images-outline" size={38} color={DARK} />
                    <Text style={cm.imgPickerTitle}>Subir imagen</Text>
                    <Text style={cm.imgPickerSub}>
                      {type === 'offer' ? 'Proporción 16:9 recomendada' : 'Proporción 2:3 recomendada'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
              <Text style={cm.imgDimHint}>
                {type === 'offer'
                  ? '📐 Recomendado: 1200 × 675 px · Ratio 16:9 · JPG/PNG/WEBP · Máx 5 MB'
                  : '📐 Recomendado: 600 × 900 px · Ratio 2:3 vertical · JPG/PNG/WEBP · Máx 5 MB'}
              </Text>
            </View>

            {/* Store selector — only for new_store */}
            {type === 'new_store' ? (
              <View style={cm.fieldGroup}>
                <Text style={cm.label}>Tienda vinculada *</Text>
                {sellersLoading ? (
                  <ActivityIndicator color={ACCENT} style={{ marginVertical: 14 }} />
                ) : (
                  <TouchableOpacity
                    style={cm.storeSelector}
                    onPress={() => setPickerVisible(true)}
                    disabled={saving}
                    activeOpacity={0.8}
                  >
                    {linkedStore ? (
                      <>
                        <View style={cm.selectorAvatar}>
                          <Text style={cm.selectorAvatarText}>
                            {(linkedStore.storeInfo?.storeName ?? linkedStore.name).slice(0, 2).toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={cm.selectorName}>{linkedStore.storeInfo?.storeName ?? linkedStore.name}</Text>
                          <Text style={cm.selectorSub}>{linkedStore.name}</Text>
                        </View>
                        <Ionicons name="swap-horizontal-outline" size={18} color={DARK} />
                      </>
                    ) : (
                      <>
                        <Ionicons name="storefront-outline" size={22} color="#90A4AE" />
                        <Text style={cm.selectorPlaceholder}>Seleccionar tienda aprobada</Text>
                        <Ionicons name="chevron-down" size={16} color="#90A4AE" />
                      </>
                    )}
                  </TouchableOpacity>
                )}
                <Text style={cm.hint}>
                  Al presionar esta tarjeta en el inicio se abrirá el perfil de la tienda seleccionada.
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={[cm.submitBtn, saving && { opacity: 0.65 }]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color={DARK} />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={20} color={DARK} />
                  <Text style={cm.submitText}>Publicar</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        <ImagePickerSheet
          visible={showSourceModal}
          title="Seleccionar imagen"
          onGallery={async () => { setShowSourceModal(false); const asset = await pickImage(type, 'gallery'); if (asset) setImageAsset(asset); }}
          onCamera={async () => { setShowSourceModal(false); const asset = await pickImage(type, 'camera'); if (asset) setImageAsset(asset); }}
          onClose={() => setShowSourceModal(false)}
        />
      </View>
    </Modal>
  );
}

const cm = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: DARK,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  closeBtn: { padding: 2 },
  title: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  scroll: { padding: 16, gap: 16 },
  warnBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FFF3E0', borderRadius: 10, padding: 12,
    borderLeftWidth: 3, borderLeftColor: '#E65100',
  },
  warnText: { flex: 1, fontSize: 13, color: '#E65100', lineHeight: 18 },
  errorBanner: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FFF0F0', borderRadius: 10, padding: 12,
    borderLeftWidth: 3, borderLeftColor: '#E53935',
  },
  errorText: { flex: 1, fontSize: 13, color: '#E53935' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: DARK },
  hint: { fontSize: 11, color: '#546E7A', lineHeight: 16 },
  imgPicker: {
    width: '100%', height: 180, backgroundColor: '#fff',
    borderRadius: 14, borderWidth: 2, borderColor: BORDER,
    borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center',
    gap: 6, overflow: 'hidden',
  },
  imgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.38)',
    alignItems: 'center', justifyContent: 'center', gap: 4,
  },
  imgOverlayText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  imgPickerTitle: { fontSize: 13, fontWeight: '600', color: DARK },
  imgPickerSub: { fontSize: 11, color: '#546E7A' },
  imgDimHint: { fontSize: 11, color: '#546E7A', marginTop: 4 },
  storeSelector: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#fff', borderRadius: 12, borderWidth: 1.5,
    borderColor: BORDER, padding: 14, minHeight: 58,
  },
  selectorAvatar: {
    width: 38, height: 38, borderRadius: 10,
    backgroundColor: `${DARK}14`, borderWidth: 1, borderColor: BORDER,
    alignItems: 'center', justifyContent: 'center',
  },
  selectorAvatarText: { fontSize: 13, fontWeight: '800', color: DARK },
  selectorName: { fontSize: 14, fontWeight: '700', color: DARK },
  selectorSub: { fontSize: 12, color: '#546E7A', marginTop: 1 },
  selectorPlaceholder: { flex: 1, fontSize: 13, color: '#90A4AE' },
  submitBtn: {
    height: 54, backgroundColor: ACCENT, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    marginTop: 8,
    shadowColor: ACCENT, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  submitText: { color: DARK, fontSize: 15, fontWeight: '800' },
  sourceOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sourceSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
    gap: 12,
  },
  sourceTitle: { fontSize: 15, fontWeight: '700', color: DARK, textAlign: 'center', marginBottom: 4 },
  sourceAcceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FDC010',
    borderRadius: 12,
    paddingVertical: 14,
  },
  sourceAcceptText: { fontSize: 15, fontWeight: '700', color: '#37474F' },
  sourceCancelBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#CFD8DC',
    borderRadius: 12,
    paddingVertical: 14,
  },
  sourceCancelText: { fontSize: 15, color: '#37474F' },
});

// ─── Promotion card ───────────────────────────────────────────────────────────

function PromoCard({
  item,
  activeCount,
  onToggle,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
  reorderMode,
  acting,
}: {
  item: Promotion;
  activeCount: number;
  onToggle: (item: Promotion) => void;
  onDelete: (item: Promotion) => void;
  onMoveUp: (item: Promotion) => void;
  onMoveDown: (item: Promotion) => void;
  isFirst: boolean;
  isLast: boolean;
  reorderMode: boolean;
  acting: boolean;
}) {
  const storeName = item.linkedStoreId?.storeInfo?.storeName;
  const storeId = item.linkedStoreId?._id;

  return (
    <View style={[cd.container, !item.isActive && cd.inactive]}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={cd.image} resizeMode="cover" />
      ) : item.isDefault ? (
        <Image source={bannerOfertasDefault} style={cd.image} resizeMode="cover" />
      ) : (
        <View style={[cd.image, { backgroundColor: Colors.divider }]} />
      )}

      <View style={cd.footer}>
        <View style={cd.footerLeft}>
          {storeId ? (
            <View style={cd.storeChip}>
              <Ionicons name="storefront-outline" size={11} color={DARK} />
              <Text style={cd.storeChipText} numberOfLines={1}>
                {storeName ?? `ID: ${storeId.slice(-8)}`}
              </Text>
            </View>
          ) : null}

          {item.isDefault ? (
            <View style={[cd.badge, cd.badgeDefault]}>
              <Ionicons name="star" size={9} color="#B8860B" />
              <Text style={[cd.badgeText, cd.badgeTextDefault]}>Default</Text>
            </View>
          ) : (
            <View style={[cd.badge, item.isActive && cd.badgeActive]}>
              <View style={[cd.dot, item.isActive && cd.dotActive]} />
              <Text style={[cd.badgeText, item.isActive && cd.badgeTextActive]}>
                {item.isActive ? 'Activa' : 'Inactiva'}
              </Text>
            </View>
          )}
        </View>

        <View style={cd.actions}>
          {reorderMode ? (
            <>
              <TouchableOpacity
                style={[cd.btn, isFirst && { opacity: 0.3 }]}
                onPress={() => onMoveUp(item)}
                disabled={isFirst || acting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="arrow-up" size={18} color={DARK} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[cd.btn, isLast && { opacity: 0.3 }]}
                onPress={() => onMoveDown(item)}
                disabled={isLast || acting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="arrow-down" size={18} color={DARK} />
              </TouchableOpacity>
            </>
          ) : (
            <>
              <TouchableOpacity
                style={[cd.btn, acting && { opacity: 0.5 }]}
                onPress={() => onToggle(item)}
                disabled={acting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons
                  name={item.isActive ? 'eye-off-outline' : 'eye-outline'}
                  size={18}
                  color={item.isActive ? '#546E7A' : ACCENT}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[cd.btnRed, acting && { opacity: 0.5 }]}
                onPress={() => onDelete(item)}
                disabled={acting}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="trash-outline" size={17} color="#E53935" />
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const cd = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    overflow: 'hidden',
    shadowColor: DARK,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 2,
  },
  inactive: { opacity: 0.55 },
  image: { width: '100%', aspectRatio: 16 / 9 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  footerLeft: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  storeChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#F5F6FA', borderRadius: 8,
    paddingHorizontal: 7, paddingVertical: 4,
    borderWidth: 1, borderColor: BORDER,
    maxWidth: 140,
  },
  storeChipText: { fontSize: 11, fontWeight: '600', color: DARK },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4,
    backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: BORDER,
  },
  badgeActive: { backgroundColor: '#E1F5EE', borderColor: '#27AE60' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: BORDER },
  dotActive: { backgroundColor: '#27AE60' },
  badgeText: { fontSize: 11, fontWeight: '600', color: '#546E7A' },
  badgeTextActive: { color: '#085041' },
  badgeDefault: { backgroundColor: '#FFF9E6', borderColor: '#B8860B' },
  badgeTextDefault: { color: '#B8860B' },
  actions: { flexDirection: 'row', gap: 8 },
  btn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#F5F5F5', alignItems: 'center', justifyContent: 'center',
  },
  btnRed: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: '#FFF0F0', alignItems: 'center', justifyContent: 'center',
  },
});

// ─── Main screen ───────────────────────────────────────────────────────────────

const TABS: { key: OfferType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'offer', label: 'Publicidades', icon: 'images-outline' },
  { key: 'new_store', label: 'Tiendas destacadas', icon: 'storefront-outline' },
];

export default function AdminOffersScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<OfferType>('offer');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerInitialIndex, setViewerInitialIndex] = useState(0);
  const [reorderMode, setReorderMode] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const promos = await offersService.getAllAdmin();
      setPromotions(promos);
    } catch {
      setPromotions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = promotions.filter(p => p.type === tab);
  const offerActiveCount = promotions.filter(p => p.type === 'offer' && p.isActive && !p.isDefault).length;
  const storeCount = promotions.filter(p => p.type === 'new_store').length;
  const activeLimit = tab === 'new_store' ? MAX_STORE_ADS : MAX_OFFER_ADS;
  const currentCount = tab === 'new_store' ? storeCount : offerActiveCount;
  const canAdd = currentCount < activeLimit;

  const handleMoveUp = (item: Promotion) => {
    const list = filtered;
    const idx = list.findIndex(p => p._id === item._id);
    if (idx <= 0) return;
    const newList = [...list];
    [newList[idx - 1], newList[idx]] = [newList[idx], newList[idx - 1]];
    setPromotions(prev => {
      const others = prev.filter(p => p.type !== tab);
      return [...others, ...newList];
    });
  };

  const handleMoveDown = (item: Promotion) => {
    const list = filtered;
    const idx = list.findIndex(p => p._id === item._id);
    if (idx < 0 || idx >= list.length - 1) return;
    const newList = [...list];
    [newList[idx], newList[idx + 1]] = [newList[idx + 1], newList[idx]];
    setPromotions(prev => {
      const others = prev.filter(p => p.type !== tab);
      return [...others, ...newList];
    });
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    try {
      const synthIdx = filtered.findIndex(p => p._id === OFERTA_PALLETA_ID);
      const realItems = filtered.filter(p => p._id !== OFERTA_PALLETA_ID);

      await Promise.all(realItems.map((p, idx) => offersService.reorder(p._id, idx)));

      if (synthIdx >= 0) {
        await AsyncStorage.setItem(OFERTA_PALLETA_POSITION_KEY, String(synthIdx));
        queryClient.setQueryData(OFERTA_PALLETA_QUERY_KEY, filtered[synthIdx]?.isActive ?? true);
      }

      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      setReorderMode(false);
      Alert.alert('Orden guardado', 'El orden de los banners se guardó correctamente.');
    } catch {
      Alert.alert('Error', 'No se pudo guardar el orden.');
    } finally {
      setSavingOrder(false);
    }
  };

  const handleToggle = (item: Promotion) => {
    if (item._id === OFERTA_PALLETA_ID) {
      Alert.alert(
        item.isActive ? 'Desactivar publicidad' : 'Activar publicidad',
        `¿${item.isActive ? 'Ocultarla' : 'Mostrarla'} en la app?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: item.isActive ? 'Desactivar' : 'Activar',
            onPress: async () => {
              setActingId(item._id);
              const newVal = !item.isActive;
              try {
                await AsyncStorage.setItem(OFERTA_PALLETA_ACTIVE_KEY, newVal ? 'true' : 'false');
                queryClient.setQueryData(OFERTA_PALLETA_QUERY_KEY, newVal);
                setPromotions(prev => prev.map(p => p._id === OFERTA_PALLETA_ID ? { ...p, isActive: newVal } : p));
              } catch {
                Alert.alert('Error', 'No se pudo actualizar la publicidad.');
              } finally {
                setActingId(null);
              }
            },
          },
        ],
      );
      return;
    }
    if (!item.isActive && currentCount >= activeLimit) {
      Alert.alert(
        'Límite alcanzado',
        `Solo puedes tener ${activeLimit} publicidades activas en esta sección. Desactiva una primero.`,
      );
      return;
    }
    Alert.alert(
      item.isActive ? 'Desactivar publicidad' : 'Activar publicidad',
      `¿${item.isActive ? 'Ocultarla' : 'Mostrarla'} en la app?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: item.isActive ? 'Desactivar' : 'Activar',
          onPress: async () => {
            setActingId(item._id);
            try {
              const updated = await offersService.toggle(item._id, !item.isActive);
              setPromotions(prev => prev.map(p => p._id === item._id ? updated : p));
              queryClient.invalidateQueries({ queryKey: ['promotions'] });
            } catch {
              Alert.alert('Error', 'No se pudo actualizar la publicidad.');
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  const handleDelete = (item: Promotion) => {
    if (item._id === OFERTA_PALLETA_ID) {
      Alert.alert(
        'Desactivar banner por defecto',
        'Este banner es el fallback automático. Desactivarlo lo ocultará del carrusel cuando haya otros banners activos.',
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Desactivar',
            style: 'destructive',
            onPress: async () => {
              setActingId(item._id);
              try {
                await AsyncStorage.setItem(OFERTA_PALLETA_ACTIVE_KEY, 'false');
                queryClient.setQueryData(OFERTA_PALLETA_QUERY_KEY, false);
                setPromotions(prev => prev.map(p => p._id === OFERTA_PALLETA_ID ? { ...p, isActive: false } : p));
              } catch {} finally {
                setActingId(null);
              }
            },
          },
        ],
      );
      return;
    }
    Alert.alert(
      'Eliminar publicidad',
      '¿Eliminar esta publicidad? La acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setActingId(item._id);
            try {
              await offersService.remove(item._id);
              setPromotions(prev => prev.filter(p => p._id !== item._id));
              queryClient.invalidateQueries({ queryKey: ['promotions'] });
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la publicidad.');
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  const handleDeleteStoreAd = (item: Promotion) => {
    Alert.alert(
      'Eliminar publicidad de tienda',
      '¿Eliminar esta publicidad? Se liberará un lugar.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setActingId(item._id);
            try {
              await offersService.remove(item._id);
              setPromotions(prev => prev.filter(p => p._id !== item._id));
              queryClient.invalidateQueries({ queryKey: ['promotions'] });
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la publicidad.');
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  return (
    <View style={[s.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={DARK} barStyle="light-content" />

      {formVisible ? (
        <CreateModal
          type={tab}
          activeCount={currentCount}
          onClose={() => setFormVisible(false)}
          onCreated={p => {
            setPromotions(prev => [p, ...prev]);
            queryClient.invalidateQueries({ queryKey: ['promotions'] });
          }}
        />
      ) : null}

      {viewerVisible ? (
        <StoriesViewer
          items={filtered}
          initialIndex={viewerInitialIndex}
          onClose={() => setViewerVisible(false)}
        />
      ) : null}

      {/* Header */}
      <View style={s.header}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => router.navigate('/(admin)/profile')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Gestionar publicidades</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {tab === 'offer' ? (
            <TouchableOpacity
              style={s.addBtn}
              onPress={() => { setReorderMode(r => !r); }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name={reorderMode ? 'checkmark-done-outline' : 'swap-vertical-outline'} size={22} color={reorderMode ? ACCENT : '#fff'} />
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            style={[s.addBtn, !canAdd && { opacity: 0.35 }]}
            onPress={() => { if (canAdd) setFormVisible(true); }}
            disabled={!canAdd}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="add" size={28} color={canAdd ? ACCENT : '#90A4AE'} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={s.tabBar}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.key}
            style={[s.tab, tab === t.key && s.tabActive]}
            onPress={() => setTab(t.key)}
          >
            <Ionicons name={t.icon} size={14} color={tab === t.key ? DARK : '#546E7A'} />
            <Text style={[s.tabText, tab === t.key && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Counter */}
      <View style={s.counterRow}>
        <Text style={s.counterText}>
          <Text style={[s.counterNum, !canAdd && s.counterFull]}>
            {currentCount}
          </Text>
          {' / '}{activeLimit}{tab === 'new_store' ? ' tiendas' : ' activas'}
        </Text>
        {!canAdd ? (
          <View style={s.limitChip}>
            <Ionicons name="lock-closed-outline" size={11} color="#791F1F" />
            <Text style={s.limitChipText}>Límite alcanzado</Text>
          </View>
        ) : null}
      </View>

      {tab === 'offer' ? (
        <View style={s.sizeHintRow}>
          <Ionicons name="resize-outline" size={11} color="#90A4AE" />
          <Text style={s.sizeHintText}>Tamaño recomendado: 1280 × 720 px · relación 16:9</Text>
        </View>
      ) : null}

      {reorderMode && tab === 'offer' ? (
        <TouchableOpacity
          style={[s.saveOrderBtn, savingOrder && { opacity: 0.6 }]}
          onPress={handleSaveOrder}
          disabled={savingOrder}
          activeOpacity={0.8}
        >
          {savingOrder ? (
            <ActivityIndicator size="small" color={DARK} />
          ) : (
            <>
              <Ionicons name="save-outline" size={16} color={DARK} />
              <Text style={s.saveOrderText}>Guardar orden</Text>
            </>
          )}
        </TouchableOpacity>
      ) : null}

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          key={tab}
          data={filtered}
          keyExtractor={p => p._id}
          numColumns={tab === 'new_store' ? 2 : 1}
          columnWrapperStyle={tab === 'new_store' ? { gap: CARD_GAP, paddingHorizontal: 16 } : undefined}
          contentContainerStyle={[
            tab === 'new_store' ? s.storeList : s.list,
            { paddingBottom: insets.bottom + 80 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={ACCENT}
              colors={[ACCENT]}
            />
          }
          renderItem={({ item, index }) =>
            tab === 'new_store' ? (
              <StoreAdCard
                item={item}
                onDelete={() => handleDeleteStoreAd(item)}
                onPress={() => { setViewerInitialIndex(index); setViewerVisible(true); }}
                acting={actingId === item._id}
              />
            ) : (
              <PromoCard
                item={item}
                activeCount={currentCount}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onMoveUp={handleMoveUp}
                onMoveDown={handleMoveDown}
                isFirst={index === 0}
                isLast={index === filtered.length - 1}
                reorderMode={reorderMode}
                acting={actingId === item._id}
              />
            )
          }
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons
                name={tab === 'new_store' ? 'storefront-outline' : 'images-outline'}
                size={64}
                color="rgba(55,71,79,0.15)"
              />
              <Text style={s.emptyTitle}>
                {tab === 'new_store' ? 'No se encontraron tiendas destacadas' : 'No se encontró publicidad'}
              </Text>
              <Text style={s.emptySubtitle}>
                {tab === 'new_store'
                  ? 'No hay tiendas destacadas. Usa el botón + para agregar una.'
                  : 'No hay publicidades. Usa el botón + para agregar una.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },

  header: {
    backgroundColor: DARK,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    gap: 8,
  },
  backBtn: { padding: 2 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  addBtn: { padding: 4 },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 10,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  tabActive: { backgroundColor: ACCENT },
  tabText: { fontSize: 12, fontWeight: '600', color: '#546E7A' },
  tabTextActive: { color: DARK, fontWeight: '800' },

  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  counterText: { fontSize: 13, color: '#546E7A', fontWeight: '500' },
  counterNum: { fontSize: 15, fontWeight: '800', color: DARK },
  counterFull: { color: '#791F1F' },
  limitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FCEBEB',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#791F1F',
  },
  limitChipText: { fontSize: 11, fontWeight: '700', color: '#791F1F' },

  saveOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: ACCENT,
    paddingVertical: 10,
    marginHorizontal: 16,
    marginTop: 10,
    borderRadius: 12,
  },
  saveOrderText: { fontSize: 14, fontWeight: '700', color: DARK },

  sizeHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 7,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
  },
  sizeHintText: {
    fontSize: 11,
    color: '#90A4AE',
    fontWeight: '500',
    letterSpacing: 0.1,
  },

  list: { padding: 16, gap: 14 },
  storeList: { paddingTop: 16 },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySubtitle: { fontSize: 14, color: '#546E7A', textAlign: 'center', lineHeight: 22 },
});
