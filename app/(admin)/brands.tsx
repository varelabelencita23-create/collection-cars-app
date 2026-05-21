import React, { useState, useCallback, useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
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
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { brandsService, Brand } from '../../src/services/brands.service';
import { Colors } from '../../src/constants/colors';

const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;
const BORDER = Colors.border;

type SortMode = 'az' | 'za' | 'custom';

// ─── Image picker helper ──────────────────────────────────────────────────────

async function pickImage(source: 'gallery' | 'camera'): Promise<string | null> {
  if (source === 'gallery') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    return result.canceled ? null : result.assets[0].uri;
  }

  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara.');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    allowsEditing: true,
    aspect: [1, 1],
  });
  return result.canceled ? null : result.assets[0].uri;
}

// ─── Brand form modal (create / edit) ────────────────────────────────────────

function BrandFormModal({
  editing,
  onClose,
  onSaved,
}: {
  editing: Brand | null;
  onClose: () => void;
  onSaved: (brand: Brand) => void;
}) {
  const insets = useSafeAreaInsets();
  const isEdit = editing !== null;

  const [name, setName] = useState(editing?.name ?? '');
  const [iconUri, setIconUri] = useState<string | null>(editing?.iconUrl ?? null);
  const [showSourceModal, setShowSourceModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!name.trim()) { setError('El nombre es obligatorio.'); return; }
    if (!isEdit && !iconUri) { setError('El logo es obligatorio.'); return; }
    setError(null);
    setSaving(true);
    try {
      let result: Brand;
      if (isEdit) {
        result = await brandsService.update(editing!._id, name.trim(), iconUri ?? undefined);
      } else {
        result = await brandsService.create(name.trim(), iconUri!);
      }
      onSaved(result);
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo guardar la marca.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[form.container, { paddingTop: insets.top }]}>
        <View style={form.header}>
          <TouchableOpacity onPress={onClose} style={form.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={form.headerTitle}>{isEdit ? 'Editar marca' : 'Nueva marca'}</Text>
          <View style={{ width: 34 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[form.scroll, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {error ? (
              <View style={form.errorBanner}>
                <Ionicons name="alert-circle-outline" size={15} color="#E53935" />
                <Text style={form.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={form.fieldGroup}>
              <Text style={form.label}>Nombre de la marca *</Text>
              <TextInput
                style={form.input}
                placeholder="ej. Hot Wheels"
                placeholderTextColor="#90A4AE"
                value={name}
                onChangeText={setName}
                editable={!saving}
              />
            </View>

            <View style={form.fieldGroup}>
              <Text style={form.label}>Logo {isEdit ? '' : '*'}</Text>
              <TouchableOpacity
                style={form.imagePicker}
                onPress={() => setShowSourceModal(true)}
                disabled={saving}
                activeOpacity={0.8}
              >
                {iconUri ? (
                  <>
                    <Image source={{ uri: iconUri }} style={form.imagePreview} resizeMode="cover" />
                    <View style={form.imageOverlay}>
                      <Ionicons name="camera" size={22} color="#fff" />
                      <Text style={form.imageOverlayText}>Cambiar</Text>
                    </View>
                  </>
                ) : (
                  <>
                    <Ionicons name="image-outline" size={32} color={ADMIN_BG} />
                    <Text style={form.imagePickerTitle}>Subir logo</Text>
                    <Text style={form.imagePickerSub}>Galería o cámara</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[form.submitBtn, saving && { opacity: 0.65 }]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color={ADMIN_BG} />
              ) : (
                <>
                  <Ionicons name={isEdit ? 'save-outline' : 'add-circle-outline'} size={20} color={ADMIN_BG} />
                  <Text style={form.submitText}>{isEdit ? 'Guardar cambios' : 'Registrar marca'}</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        {showSourceModal ? (
          <TouchableOpacity
            style={form.sourceOverlay}
            activeOpacity={1}
            onPress={() => setShowSourceModal(false)}
          >
            <View style={form.sourceSheet}>
              <Text style={form.sourceTitle}>Seleccionar imagen del logo</Text>
              <TouchableOpacity
                style={form.sourceAcceptBtn}
                activeOpacity={0.8}
                onPress={async () => {
                  setShowSourceModal(false);
                  const uri = await pickImage('gallery');
                  if (uri) setIconUri(uri);
                }}
              >
                <Ionicons name="images-outline" size={20} color={ADMIN_BG} />
                <Text style={form.sourceAcceptText}>Galería</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={form.sourceAcceptBtn}
                activeOpacity={0.8}
                onPress={async () => {
                  setShowSourceModal(false);
                  const uri = await pickImage('camera');
                  if (uri) setIconUri(uri);
                }}
              >
                <Ionicons name="camera-outline" size={20} color={ADMIN_BG} />
                <Text style={form.sourceAcceptText}>Cámara</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={form.sourceCancelBtn}
                activeOpacity={0.8}
                onPress={() => setShowSourceModal(false)}
              >
                <Text style={form.sourceCancelText}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        ) : null}
      </View>
    </Modal>
  );
}

const form = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: ADMIN_BG,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  closeBtn: { padding: 2 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  scroll: { padding: 16, gap: 16 },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF0F0',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#E53935',
  },
  errorText: { flex: 1, fontSize: 13, color: '#E53935' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '700', color: '#37474F' },
  input: {
    height: 50,
    backgroundColor: '#fff',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    paddingHorizontal: 14,
    fontSize: 14,
    color: '#37474F',
  },
  imagePicker: {
    height: 140,
    width: 140,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: BORDER,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    overflow: 'hidden',
    alignSelf: 'flex-start',
  },
  imagePickerTitle: { fontSize: 13, fontWeight: '600', color: '#37474F' },
  imagePickerSub: { fontSize: 11, color: '#546E7A' },
  imagePreview: { width: '100%', height: '100%', position: 'absolute' },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  imageOverlayText: { color: '#fff', fontSize: 12, fontWeight: '600' },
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
  sourceTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: ADMIN_BG,
    textAlign: 'center',
    marginBottom: 4,
  },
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
  submitBtn: {
    height: 54,
    backgroundColor: ADMIN_ACCENT,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
    shadowColor: ADMIN_ACCENT,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  submitText: { color: ADMIN_BG, fontSize: 15, fontWeight: '800' },
});

// ─── Brand row (list item) ────────────────────────────────────────────────────

function BrandRow({
  item,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
}: {
  item: Brand;
  onEdit: (brand: Brand) => void;
  onDelete: (brand: Brand) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const hasProducts = (item.productCount ?? 0) > 0;
  const showOrder = onMoveUp !== undefined || onMoveDown !== undefined;

  return (
    <View style={styles.row}>
      {showOrder ? (
        <View style={styles.orderBtns}>
          <TouchableOpacity
            onPress={onMoveUp}
            disabled={!onMoveUp}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons
              name="chevron-up"
              size={22}
              color={onMoveUp ? ADMIN_BG : BORDER}
            />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onMoveDown}
            disabled={!onMoveDown}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons
              name="chevron-down"
              size={22}
              color={onMoveDown ? ADMIN_BG : BORDER}
            />
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.logoWrap}>
        {item.iconUrl ? (
          <Image source={{ uri: item.iconUrl }} style={styles.logo} resizeMode="cover" />
        ) : (
          <Text style={styles.logoInitials}>{item.name.slice(0, 2).toUpperCase()}</Text>
        )}
      </View>

      <View style={styles.rowInfo}>
        <Text style={styles.brandName}>{item.name}</Text>
        {item.productCount !== undefined && (
          <Text style={styles.productCount}>
            {item.productCount} producto{item.productCount !== 1 ? 's' : ''}
          </Text>
        )}
      </View>

      <View style={[styles.countBadge, hasProducts && styles.countBadgeActive]}>
        <Text style={[styles.countText, hasProducts && styles.countTextActive]}>
          {item.productCount ?? 0}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.iconBtn}
        onPress={() => onEdit(item)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="pencil-outline" size={17} color={ADMIN_BG} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.iconBtn}
        onPress={() => onDelete(item)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="trash-outline" size={17} color="#E53935" />
      </TouchableOpacity>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

const SORT_OPTIONS: { key: SortMode; label: string }[] = [
  { key: 'az', label: 'A-Z' },
  { key: 'za', label: 'Z-A' },
  { key: 'custom', label: 'Personalizado' },
];

export default function BrandsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>('az');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [formVisible, setFormVisible] = useState(false);
  const [editingBrand, setEditingBrand] = useState<Brand | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);

  const loadBrands = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await brandsService.getAll();
      setBrands(data);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las marcas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadBrands(); }, [loadBrands]));

  const displayedBrands = useMemo(() => {
    if (sortMode === 'az') return [...brands].sort((a, b) => a.name.localeCompare(b.name));
    if (sortMode === 'za') return [...brands].sort((a, b) => b.name.localeCompare(a.name));
    return brands;
  }, [brands, sortMode]);

  const openCreate = () => { setEditingBrand(null); setFormVisible(true); };
  const openEdit = (brand: Brand) => { setEditingBrand(brand); setFormVisible(true); };

  const handleSaved = (saved: Brand) => {
    queryClient.invalidateQueries({ queryKey: ['brands'] });
    setBrands(prev => {
      const exists = prev.find(b => b._id === saved._id);
      return exists
        ? prev.map(b => b._id === saved._id ? { ...b, ...saved } : b)
        : [saved, ...prev];
    });
  };

  const handleDelete = (brand: Brand) => {
    Alert.alert(
      'Eliminar marca',
      `¿Eliminar "${brand.name}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await brandsService.deleteById(brand._id);
              setBrands(prev => prev.filter(b => b._id !== brand._id));
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la marca.');
            }
          },
        },
      ],
    );
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newBrands = [...brands];
    [newBrands[index - 1], newBrands[index]] = [newBrands[index], newBrands[index - 1]];
    setBrands(newBrands);
    setOrderDirty(true);
  };

  const handleMoveDown = (index: number) => {
    if (index === brands.length - 1) return;
    const newBrands = [...brands];
    [newBrands[index], newBrands[index + 1]] = [newBrands[index + 1], newBrands[index]];
    setBrands(newBrands);
    setOrderDirty(true);
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    try {
      await Promise.all(brands.map((b, i) => brandsService.reorder(b._id, i)));
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      setOrderDirty(false);
    } catch {
      Alert.alert('Error', 'No se pudo guardar el orden.');
    } finally {
      setSavingOrder(false);
    }
  };

  const totalProducts = brands.reduce((sum, b) => sum + (b.productCount ?? 0), 0);

  const SortBar = (
    <View style={styles.sortBar}>
      {SORT_OPTIONS.map(opt => (
        <TouchableOpacity
          key={opt.key}
          style={[styles.sortBtn, sortMode === opt.key && styles.sortBtnActive]}
          onPress={() => setSortMode(opt.key)}
          activeOpacity={0.75}
        >
          <Text style={[styles.sortBtnText, sortMode === opt.key && styles.sortBtnTextActive]}>
            {opt.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const ListHeader = brands.length > 0 ? (
    <View style={styles.summaryCard}>
      <View style={styles.summaryItem}>
        <Text style={styles.summaryValue}>{brands.length}</Text>
        <Text style={styles.summaryLabel}>Marcas</Text>
      </View>
      <View style={styles.summaryDivider} />
      <View style={styles.summaryItem}>
        <Text style={styles.summaryValue}>{totalProducts}</Text>
        <Text style={styles.summaryLabel}>Productos totales</Text>
      </View>
    </View>
  ) : null;

  const ListEmpty = (
    <View style={styles.empty}>
      <Ionicons name="pricetag-outline" size={64} color="rgba(55,71,79,0.15)" />
      <Text style={styles.emptyTitle}>Sin marcas registradas</Text>
      <Text style={styles.emptySubtitle}>Tocá el + para agregar la primera marca.</Text>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content" />

      {formVisible ? (
        <BrandFormModal
          editing={editingBrand}
          onClose={() => setFormVisible(false)}
          onSaved={handleSaved}
        />
      ) : null}

      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.navigate('/(admin)/profile')}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Administrar marcas</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={openCreate}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={26} color={ADMIN_ACCENT} />
        </TouchableOpacity>
      </View>

      {SortBar}

      {sortMode === 'custom' && orderDirty && (
        <View style={[styles.saveOrderContainer, { bottom: insets.bottom + 16 }]}>
          <TouchableOpacity
            style={[styles.saveOrderBtn, savingOrder && { opacity: 0.65 }]}
            onPress={handleSaveOrder}
            disabled={savingOrder}
            activeOpacity={0.8}
          >
            {savingOrder ? (
              <ActivityIndicator size="small" color={ADMIN_BG} />
            ) : (
              <>
                <Ionicons name="save-outline" size={20} color={ADMIN_BG} />
                <Text style={styles.saveOrderText}>Guardar orden</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : sortMode === 'custom' ? (
        <FlatList
          data={displayedBrands}
          keyExtractor={b => b._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={ListHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBrands(true)}
              tintColor={ADMIN_ACCENT}
              colors={[ADMIN_ACCENT]}
            />
          }
          renderItem={({ item, index }) => (
            <>
              <BrandRow
                item={item}
                onEdit={openEdit}
                onDelete={handleDelete}
                onMoveUp={index > 0 ? () => handleMoveUp(index) : undefined}
                onMoveDown={index < displayedBrands.length - 1 ? () => handleMoveDown(index) : undefined}
              />
              <View style={styles.separator} />
            </>
          )}
          ListEmptyComponent={ListEmpty}
        />
      ) : (
        <FlatList
          data={displayedBrands}
          keyExtractor={b => b._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={ListHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBrands(true)}
              tintColor={ADMIN_ACCENT}
              colors={[ADMIN_ACCENT]}
            />
          }
          renderItem={({ item }) => (
            <>
              <BrandRow item={item} onEdit={openEdit} onDelete={handleDelete} />
              <View style={styles.separator} />
            </>
          )}
          ListEmptyComponent={ListEmpty}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },

  header: {
    backgroundColor: ADMIN_BG,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    gap: 8,
  },
  backBtn: { padding: 2 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  addBtn: { padding: 2 },

  sortBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: BORDER,
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  sortBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: BORDER,
    backgroundColor: '#F5F5F5',
  },
  sortBtnActive: {
    backgroundColor: ADMIN_BG,
    borderColor: ADMIN_BG,
  },
  sortBtnText: { fontSize: 13, fontWeight: '600', color: '#546E7A' },
  sortBtnTextActive: { color: '#fff', fontWeight: '700' },

  list: { padding: 16, gap: 0 },

  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: BORDER,
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: 24, fontWeight: '800', color: ADMIN_BG },
  summaryLabel: { fontSize: 12, color: '#546E7A', marginTop: 2 },
  summaryDivider: { width: 1, backgroundColor: BORDER },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
  },

  orderBtns: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },

  logoWrap: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 46, height: 46 },
  logoInitials: { fontSize: 14, fontWeight: '800', color: '#fff' },
  rowInfo: { flex: 1 },
  brandName: { fontSize: 14, fontWeight: '700', color: '#37474F' },
  productCount: { fontSize: 12, color: '#546E7A', marginTop: 2 },

  countBadge: {
    minWidth: 30,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#F5F5F5',
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  countBadgeActive: { backgroundColor: '#FFFBEB', borderColor: ADMIN_ACCENT },
  countText: { fontSize: 12, fontWeight: '700', color: '#546E7A' },
  countTextActive: { color: ADMIN_BG },

  iconBtn: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },

  separator: {
    height: 1,
    backgroundColor: BORDER,
    marginLeft: 72,
  },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: '#37474F' },
  emptySubtitle: { fontSize: 14, color: '#546E7A', textAlign: 'center', lineHeight: 22 },

  saveOrderContainer: { position: 'absolute', left: 16, right: 16 },
  saveOrderBtn: {
    backgroundColor: ADMIN_ACCENT,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    height: 54,
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  saveOrderText: { color: ADMIN_BG, fontSize: 15, fontWeight: '800' },
});
