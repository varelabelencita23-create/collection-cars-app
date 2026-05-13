import React, { useState, useCallback } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { offersService, Promotion } from '../../src/services/offers.service';
import { sellerService } from '../../src/services/seller.service';

const ACCENT = '#FDC010';
const DARK = '#37474F';
const BORDER = '#CFD8DC';
const MAX_ACTIVE = 4;

type OfferType = 'offer' | 'new_store';

interface ApprovedSeller {
  _id: string;
  businessName: string;
  contactName: string;
}

// ─── Image picker ─────────────────────────────────────────────────────────────

async function pickImage(): Promise<string | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsEditing: true,
    aspect: [16, 9],
  });
  return result.canceled ? null : result.assets[0].uri;
}

// ─── Store picker modal ───────────────────────────────────────────────────────

function StorePickerModal({
  sellers,
  onSelect,
  onClose,
}: {
  sellers: ApprovedSeller[];
  onSelect: (s: ApprovedSeller) => void;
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
                      {item.businessName.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                  <View style={pk.rowInfo}>
                    <Text style={pk.bizName} numberOfLines={1}>{item.businessName}</Text>
                    <Text style={pk.contactName} numberOfLines={1}>{item.contactName}</Text>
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
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [linkedStore, setLinkedStore] = useState<ApprovedSeller | null>(null);
  const [sellers, setSellers] = useState<ApprovedSeller[]>([]);
  const [sellersLoading, setSellersLoading] = useState(type === 'new_store');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (type !== 'new_store') return;
    sellerService
      .getRequests()
      .then((data: any) => {
        const list = (Array.isArray(data) ? data : [])
          .filter((r: any) => r.status === 'approved')
          .map((r: any) => ({
            _id: r._id,
            businessName: r.businessName,
            contactName: r.contactName,
          }));
        setSellers(list);
      })
      .catch(() => setSellers([]))
      .finally(() => setSellersLoading(false));
  }, [type]);

  const handleSubmit = async () => {
    if (!imageUri) { setError('La imagen es obligatoria.'); return; }
    if (type === 'new_store' && !linkedStore) { setError('Seleccioná una tienda.'); return; }
    setError(null);
    setSaving(true);

    const fd = new FormData();
    fd.append('type', type);
    const ext = imageUri.split('.').pop()?.toLowerCase() ?? 'jpg';
    fd.append('image', {
      uri: imageUri,
      name: `promo.${ext}`,
      type: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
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
  const atLimit = activeCount >= MAX_ACTIVE;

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
                  Límite de {MAX_ACTIVE} activas. Esta publicidad se creará inactiva.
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
              <Text style={cm.label}>Imagen * (proporción 16:9)</Text>
              <TouchableOpacity
                style={cm.imgPicker}
                onPress={async () => { const uri = await pickImage(); if (uri) setImageUri(uri); }}
                disabled={saving}
                activeOpacity={0.8}
              >
                {imageUri ? (
                  <>
                    <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <View style={cm.imgOverlay}>
                      <Ionicons name="camera" size={22} color="#fff" />
                      <Text style={cm.imgOverlayText}>Cambiar imagen</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Ionicons name="images-outline" size={38} color={DARK} />
                    <Text style={cm.imgPickerTitle}>Subir imagen</Text>
                    <Text style={cm.imgPickerSub}>Proporción 16:9 recomendada</Text>
                  </>
                )}
              </TouchableOpacity>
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
                            {linkedStore.businessName.slice(0, 2).toUpperCase()}
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={cm.selectorName}>{linkedStore.businessName}</Text>
                          <Text style={cm.selectorSub}>{linkedStore.contactName}</Text>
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
                  Al tocar esta card en el home se abrirá el perfil de la tienda seleccionada.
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
});

// ─── Promotion card ───────────────────────────────────────────────────────────

function PromoCard({
  item,
  activeCount,
  sellers,
  onToggle,
  onDelete,
  acting,
}: {
  item: Promotion;
  activeCount: number;
  sellers: ApprovedSeller[];
  onToggle: (item: Promotion) => void;
  onDelete: (item: Promotion) => void;
  acting: boolean;
}) {
  const linkedSeller = sellers.find(s => s._id === item.linkedStoreId);

  return (
    <View style={[cd.container, !item.isActive && cd.inactive]}>
      <Image source={{ uri: item.imageUrl }} style={cd.image} resizeMode="cover" />

      <View style={cd.footer}>
        <View style={cd.footerLeft}>
          {linkedSeller ? (
            <View style={cd.storeChip}>
              <Ionicons name="storefront-outline" size={11} color={DARK} />
              <Text style={cd.storeChipText} numberOfLines={1}>{linkedSeller.businessName}</Text>
            </View>
          ) : item.linkedStoreId ? (
            <View style={cd.storeChip}>
              <Ionicons name="link-outline" size={11} color="#546E7A" />
              <Text style={cd.storeChipText} numberOfLines={1}>
                ID: {item.linkedStoreId.slice(-8)}
              </Text>
            </View>
          ) : null}

          <View style={[cd.badge, item.isActive && cd.badgeActive]}>
            <View style={[cd.dot, item.isActive && cd.dotActive]} />
            <Text style={[cd.badgeText, item.isActive && cd.badgeTextActive]}>
              {item.isActive ? 'Activa' : 'Inactiva'}
            </Text>
          </View>
        </View>

        <View style={cd.actions}>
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
  image: { width: '100%', height: 140 },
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
  badgeActive: { backgroundColor: '#F1F8E9', borderColor: '#A5D6A7' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: BORDER },
  dotActive: { backgroundColor: '#43A047' },
  badgeText: { fontSize: 11, fontWeight: '600', color: '#546E7A' },
  badgeTextActive: { color: '#2E7D32' },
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
  const [tab, setTab] = useState<OfferType>('offer');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [sellers, setSellers] = useState<ApprovedSeller[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const [promos, requests] = await Promise.all([
        offersService.getAll(),
        sellerService.getRequests().catch(() => []),
      ]);
      setPromotions(promos);
      const approved = (Array.isArray(requests) ? requests : [])
        .filter((r: any) => r.status === 'approved')
        .map((r: any) => ({
          _id: r._id,
          businessName: r.businessName,
          contactName: r.contactName,
        }));
      setSellers(approved);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las publicidades.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = promotions.filter(p => p.type === tab);
  const activeCount = filtered.filter(p => p.isActive).length;

  const handleToggle = (item: Promotion) => {
    if (!item.isActive && activeCount >= MAX_ACTIVE) {
      Alert.alert(
        'Límite alcanzado',
        `Solo podés tener ${MAX_ACTIVE} publicidades activas en esta sección. Desactivá una primero.`,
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
          activeCount={activeCount}
          onClose={() => setFormVisible(false)}
          onCreated={p => setPromotions(prev => [p, ...prev])}
        />
      ) : null}

      {/* Header */}
      <View style={s.header}>
        <View>
          <Text style={s.headerTitle}>Publicidades</Text>
          <Text style={s.headerSub}>Banners y tiendas destacadas</Text>
        </View>
        <TouchableOpacity
          style={s.addBtn}
          onPress={() => setFormVisible(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={28} color={ACCENT} />
        </TouchableOpacity>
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
          <Text style={[s.counterNum, activeCount >= MAX_ACTIVE && s.counterFull]}>
            {activeCount}
          </Text>
          {' / '}{MAX_ACTIVE} activas
        </Text>
        {activeCount >= MAX_ACTIVE ? (
          <View style={s.limitChip}>
            <Ionicons name="lock-closed-outline" size={11} color="#E65100" />
            <Text style={s.limitChipText}>Límite alcanzado</Text>
          </View>
        ) : null}
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={p => p._id}
          contentContainerStyle={[s.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={ACCENT}
              colors={[ACCENT]}
            />
          }
          renderItem={({ item }) => (
            <PromoCard
              item={item}
              activeCount={activeCount}
              sellers={sellers}
              onToggle={handleToggle}
              onDelete={handleDelete}
              acting={actingId === item._id}
            />
          )}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="images-outline" size={64} color="rgba(55,71,79,0.15)" />
              <Text style={s.emptyTitle}>Sin publicidades</Text>
              <Text style={s.emptySubtitle}>Tocá el + para agregar la primera.</Text>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '800' },
  headerSub: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 2 },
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
  counterFull: { color: '#E65100' },
  limitChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#FFCC80',
  },
  limitChipText: { fontSize: 11, fontWeight: '700', color: '#E65100' },

  list: { padding: 16, gap: 14 },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySubtitle: { fontSize: 14, color: '#546E7A', textAlign: 'center', lineHeight: 22 },
});
