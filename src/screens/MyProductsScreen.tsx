import React, { useState, useCallback, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  Image,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../constants/colors';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ImagePickerSheet } from '../components/ui/ImagePickerSheet';
import { productsService, Product } from '../services/products.service';
import { brandsService, Brand } from '../services/brands.service';
import { formatPrice } from '../utils/formatPrice';
import { useAuthStore } from '../store/authStore';

const CONDITIONS = ['nuevo', 'sin_uso', 'usado'] as const;
type Condition = typeof CONDITIONS[number];
const CONDITION_LABELS: Record<Condition, string> = {
  nuevo: 'Nuevo',
  sin_uso: 'Sin uso',
  usado: 'Usado',
};

const CATEGORIES = [
  'Mainline',
  'Premium',
  'Treasure Hunt',
  'Super Treasure Hunt',
  'Rare',
  'JDM',
  'Muscle Cars',
] as const;
type Category = typeof CATEGORIES[number];

async function pickImageFromSource(source: 'library' | 'camera'): Promise<ImagePicker.ImagePickerAsset | null> {
  if (source === 'library') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permiso necesario', 'Permitir acceso a la galería.'); return null; }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    return r.canceled ? null : r.assets[0];
  } else {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permiso necesario', 'Permitir acceso a la cámara.'); return null; }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    return r.canceled ? null : r.assets[0];
  }
}

interface Props {
  addRoute: string;
  backRoute?: string;
}

// ─── Edit modal ───────────────────────────────────────────────────────────────

function EditProductModal({
  product,
  brands,
  onClose,
  onSaved,
}: {
  product: Product;
  brands: Brand[];
  onClose: () => void;
  onSaved: (updated: Product) => void;
}) {
  const insets = useSafeAreaInsets();
  const raw = product as any;

  const [title, setTitle] = useState<string>(product.title ?? '');
  const [model, setModel] = useState<string>(raw.model ?? '');
  const [priceStr, setPriceStr] = useState<string>(String(raw.price ?? ''));
  const [stockStr, setStockStr] = useState<string>(String(raw.stock ?? 1));
  const [description, setDescription] = useState<string>(raw.description ?? product.description ?? '');
  const [condition, setCondition] = useState<Condition>(product.condition ?? 'nuevo');
  const [category, setCategory] = useState<Category | null>(
    (CATEGORIES as readonly string[]).includes(raw.category ?? '') ? raw.category as Category : null
  );
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(
    brands.find(b => b._id === (typeof raw.brand === 'object' ? raw.brand?._id : raw.brand)) ?? null
  );
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPickerSheet, setShowPickerSheet] = useState(false);

  // Photo state
  const [keptImages, setKeptImages] = useState<string[]>(product.images ?? []);
  const [newPhotos, setNewPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const totalPhotos = keptImages.length + newPhotos.length;

  const pickNewPhoto = () => setShowPickerSheet(true);

  const handlePhotoGallery = async () => {
    setShowPickerSheet(false);
    const asset = await pickImageFromSource('library');
    if (asset) setNewPhotos(prev => [...prev, asset]);
  };

  const handlePhotoCamera = async () => {
    setShowPickerSheet(false);
    const asset = await pickImageFromSource('camera');
    if (asset) setNewPhotos(prev => [...prev, asset]);
  };

  const currentBrandLabel = selectedBrand
    ? (selectedBrand.isSystemBrand ? 'Otra marca / No está en la lista' : selectedBrand.name)
    : raw.brand?.name ?? (typeof raw.brand === 'string' ? raw.brand : 'Selecciona una marca');

  const handleSubmit = async () => {
    if (!model.trim()) { setError('El modelo es obligatorio.'); return; }
    const numPrice = parseFloat(priceStr);
    if (isNaN(numPrice) || numPrice <= 0) { setError('Ingresa un precio válido.'); return; }
    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('model', model.trim());
      fd.append('price', String(numPrice));
      fd.append('stock', String(Math.max(0, parseInt(stockStr, 10) || 0)));
      fd.append('condition', condition);
      if (category) fd.append('category', category);
      if (description.trim()) fd.append('description', description.trim());
      if (selectedBrand) fd.append('brand', selectedBrand._id);

      // Tell the backend which existing Cloudinary URLs to keep
      keptImages.forEach(url => fd.append('keptImages', url));

      // Append new photos as multipart files — these are uploaded and appended after kept images
      newPhotos.forEach((photo, i) => {
        fd.append('images', {
          uri: photo.uri,
          type: photo.mimeType ?? 'image/jpeg',
          name: photo.fileName ?? `img_${i}.jpg`,
        } as any);
      });

      const updated = await productsService.update(product._id, fd);
      onSaved(updated);
      onClose();
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo guardar el producto.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[em.container, { paddingTop: insets.top }]}>
        <View style={em.header}>
          <TouchableOpacity
            onPress={onClose}
            style={em.closeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={em.headerTitle}>Editar producto</Text>
          <View style={{ width: 34 }} />
        </View>

        <ImagePickerSheet
          visible={showPickerSheet}
          title="Añadir foto del producto"
          onGallery={handlePhotoGallery}
          onCamera={handlePhotoCamera}
          onClose={() => setShowPickerSheet(false)}
        />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[em.scroll, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {error ? (
              <View style={em.errorBanner}>
                <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                <Text style={em.errorText}>{error}</Text>
              </View>
            ) : null}

            <View style={em.fieldGroup}>
              <Text style={em.label}>Modelo *</Text>
              <TextInput
                style={em.input}
                value={model}
                onChangeText={setModel}
                placeholder="ej. Ferrari F40, Civic Type R..."
                placeholderTextColor={Colors.textLight}
                editable={!saving}
              />
            </View>

            <View style={em.fieldGroup}>
              <Text style={em.label}>Título personalizado (opcional)</Text>
              <TextInput
                style={em.input}
                value={title}
                onChangeText={setTitle}
                placeholder="ej. Edición especial, variante custom..."
                placeholderTextColor={Colors.textLight}
                editable={!saving}
              />
            </View>

            <View style={em.fieldGroup}>
              <Text style={em.label}>Descripción</Text>
              <TextInput
                style={[em.input, em.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Descripción del producto"
                placeholderTextColor={Colors.textLight}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!saving}
              />
            </View>

            <View style={em.twoCol}>
              <View style={[em.fieldGroup, { flex: 1 }]}>
                <Text style={em.label}>Precio (USD) *</Text>
                <TextInput
                  style={em.input}
                  value={priceStr}
                  onChangeText={setPriceStr}
                  placeholder="0.00"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="decimal-pad"
                  editable={!saving}
                />
              </View>
              <View style={[em.fieldGroup, { flex: 1 }]}>
                <Text style={em.label}>Stock</Text>
                <TextInput
                  style={em.input}
                  value={stockStr}
                  onChangeText={setStockStr}
                  placeholder="0"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="number-pad"
                  editable={!saving}
                />
              </View>
            </View>

            {/* Condition */}
            <View style={em.fieldGroup}>
              <Text style={em.label}>Condición</Text>
              <View style={em.conditionRow}>
                {CONDITIONS.map(c => (
                  <TouchableOpacity
                    key={c}
                    style={[em.conditionBtn, condition === c && em.conditionBtnActive]}
                    onPress={() => setCondition(c)}
                    disabled={saving}
                    activeOpacity={0.75}
                  >
                    <Text style={[em.conditionText, condition === c && em.conditionTextActive]}>
                      {CONDITION_LABELS[c]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Category */}
            <View style={em.fieldGroup}>
              <Text style={em.label}>Categoría <Text style={em.labelOptional}>(opcional)</Text></Text>
              <View style={em.categoryGrid}>
                {CATEGORIES.map(cat => (
                  <TouchableOpacity
                    key={cat}
                    style={[em.categoryChip, category === cat && em.categoryChipActive]}
                    onPress={() => setCategory(prev => prev === cat ? null : cat)}
                    disabled={saving}
                    activeOpacity={0.75}
                  >
                    <Text style={[em.categoryChipText, category === cat && em.categoryChipTextActive]}>
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Photos */}
            <View style={em.fieldGroup}>
              <View style={em.photosHeader}>
                <Text style={em.label}>Fotos</Text>
                <Text style={em.photoCounter}>{totalPhotos}/3</Text>
              </View>
              <View style={em.photosRow}>
                {keptImages.map((uri, i) => (
                  <View key={uri} style={em.photoThumb}>
                    <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <TouchableOpacity
                      style={em.photoRemoveBtn}
                      onPress={() => setKeptImages(prev => prev.filter((_, idx) => idx !== i))}
                      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    >
                      <Ionicons name="close-circle" size={20} color="#fff" />
                    </TouchableOpacity>
                  </View>
                ))}
                {newPhotos.map((photo, i) => (
                  <View key={i} style={[em.photoThumb, em.photoThumbNew]}>
                    <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <TouchableOpacity
                      style={em.photoRemoveBtn}
                      onPress={() => setNewPhotos(prev => prev.filter((_, idx) => idx !== i))}
                      hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
                    >
                      <Ionicons name="close-circle" size={20} color="#fff" />
                    </TouchableOpacity>
                    <View style={em.newBadge}>
                      <Text style={em.newBadgeText}>Nueva</Text>
                    </View>
                  </View>
                ))}
                {totalPhotos < 3 && !saving && (
                  <TouchableOpacity style={em.photoAdd} onPress={pickNewPhoto} activeOpacity={0.75}>
                    <Ionicons name="add" size={26} color={Colors.accent} />
                  </TouchableOpacity>
                )}
              </View>
              {newPhotos.length > 0 && (
                <Text style={em.photoNote}>Las fotos marcadas como "Nueva" se añadirán al guardar</Text>
              )}
            </View>

            <View style={em.fieldGroup}>
              <Text style={em.label}>Marca</Text>
              <TouchableOpacity
                style={[em.input, em.pickerBtn]}
                onPress={() => setPickerVisible(true)}
                disabled={saving}
                activeOpacity={0.8}
              >
                <Text style={em.pickerText}>{currentBrandLabel}</Text>
                <Ionicons name="chevron-down" size={18} color={Colors.textLight} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[em.submitBtn, saving && { opacity: 0.65 }]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.primaryDark} />
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color={Colors.primaryDark} />
                  <Text style={em.submitText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Brand picker sheet */}
      <Modal visible={pickerVisible} transparent animationType="slide">
        <View style={em.overlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setPickerVisible(false)} />
          <View style={[em.sheet, { paddingBottom: insets.bottom + 8 }]}>
            <View style={em.sheetHeader}>
              <Text style={em.sheetTitle}>Selecciona una marca</Text>
              <TouchableOpacity
                onPress={() => setPickerVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {brands.length === 0 ? (
              <View style={em.noBrands}>
                <Text style={em.noBrandsText}>No hay marcas disponibles</Text>
              </View>
            ) : (
              <FlatList
                data={brands.filter(b => !b.isSystemBrand)}
                keyExtractor={b => b._id}
                style={{ maxHeight: 350 }}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[em.brandRow, selectedBrand?._id === item._id && em.brandRowActive]}
                    onPress={() => { setSelectedBrand(item); setPickerVisible(false); }}
                  >
                    <Text style={[em.brandName, selectedBrand?._id === item._id && em.brandNameActive]}>
                      {item.name}
                    </Text>
                    {selectedBrand?._id === item._id && (
                      <Ionicons name="checkmark" size={18} color={Colors.accent} />
                    )}
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: Colors.divider }} />}
                ListFooterComponent={() => {
                  const othersBrand = brands.find(b => b.isSystemBrand);
                  if (!othersBrand) return null;
                  const isSelected = selectedBrand?.isSystemBrand === true;
                  return (
                    <>
                      <View style={{ height: 1, backgroundColor: Colors.divider }} />
                      <TouchableOpacity
                        style={[em.brandRow, isSelected && em.brandRowActive]}
                        onPress={() => { setSelectedBrand(othersBrand); setPickerVisible(false); }}
                      >
                        <Text style={[em.brandName, em.brandNameOther, isSelected && em.brandNameActive]}>
                          Otra marca / No está en la lista
                        </Text>
                        {isSelected && <Ionicons name="checkmark" size={18} color={Colors.accent} />}
                      </TouchableOpacity>
                    </>
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const em = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: Colors.headerBg,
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
    borderLeftColor: Colors.error,
  },
  errorText: { flex: 1, fontSize: 13, color: Colors.error },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  input: {
    height: 50,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  textArea: { height: 100, paddingTop: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: { fontSize: 14, color: Colors.textPrimary, flex: 1 },
  submitBtn: {
    height: 54,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  submitText: { color: Colors.primaryDark, fontSize: 15, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '65%',
    paddingBottom: 8,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  brandRowActive: { backgroundColor: '#FFFBEB' },
  brandName: { fontSize: 14, color: Colors.textPrimary },
  brandNameActive: { fontWeight: '700', color: Colors.primaryDark },
  brandNameOther: { fontStyle: 'italic', color: Colors.textSecondary },
  noBrands: { padding: 32, alignItems: 'center' },
  noBrandsText: { fontSize: 14, color: Colors.textSecondary },

  labelOptional: { fontSize: 12, fontWeight: '400', color: Colors.textSecondary },

  // Category chips
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  categoryChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  categoryChipText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  categoryChipTextActive: { color: Colors.primaryDark, fontWeight: '700' },

  // Condition chips
  conditionRow: { flexDirection: 'row', gap: 8 },
  conditionBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.background, alignItems: 'center',
  },
  conditionBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  conditionText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  conditionTextActive: { color: Colors.primaryDark, fontWeight: '700' },

  // Photos
  photosHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photoCounter: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  photosRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  photoThumb: {
    width: 80, height: 80, borderRadius: 10,
    backgroundColor: Colors.background, overflow: 'hidden',
    position: 'relative', borderWidth: 1, borderColor: Colors.border,
  },
  photoThumbNew: { borderColor: Colors.accent, borderWidth: 2 },
  photoRemoveBtn: {
    position: 'absolute', top: 2, right: 2,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 10,
  },
  newBadge: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    backgroundColor: Colors.accent, paddingVertical: 2, alignItems: 'center',
  },
  newBadgeText: { fontSize: 9, fontWeight: '800', color: Colors.primaryDark },
  photoAdd: {
    width: 80, height: 80, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.accent, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFFBEB',
  },
  photoNote: {
    fontSize: 11, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 4,
  },
});

// ─── Product list item ────────────────────────────────────────────────────────

function ProductItem({
  item,
  onEdit,
  onDelete,
}: {
  item: Product;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
}) {
  const raw = item as any;
  const displayName = item.title ?? 'Sin nombre';
  const rawBrandName = typeof item.brand === 'object' ? item.brand?.name : (item.brand as string) ?? '';
  const brandName = rawBrandName === 'Otros' ? '' : rawBrandName;
  const stock = raw.stock ?? item.stock ?? 0;

  return (
    <View style={styles.item}>
      <TouchableOpacity
        style={styles.itemPressable}
        onPress={() => router.push(`/product/${item._id}` as any)}
        activeOpacity={0.75}
      >
        <View style={styles.itemImgWrap}>
          {item.images?.[0] ? (
            <Image source={{ uri: item.images[0] }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          ) : (
            <Ionicons name="car-sport-outline" size={24} color={Colors.border} />
          )}
        </View>
        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={2}>{displayName}</Text>
          <Text style={styles.itemPrice}>{formatPrice(item.price)}</Text>
          <Text style={styles.itemMeta}>
            {stock} en stock{brandName ? ` · ${brandName}` : ''}
          </Text>
        </View>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.actionBtn}
        onPress={() => onEdit(item)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="pencil-outline" size={18} color={Colors.headerBg} />
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.actionBtn, styles.actionBtnDanger]}
        onPress={() => onDelete(item)}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="trash-outline" size={18} color={Colors.error} />
      </TouchableOpacity>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function MyProductsScreen({ addRoute, backRoute }: Props) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const homeRoute = user?.role === 'admin' ? '/(admin)/home' : '/(seller)/home';
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await productsService.getMine();
      setProducts(res.products ?? []);
      setTotal(res.total ?? res.products?.length ?? 0);
    } catch {
      setError('No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    brandsService.getAll().then(setBrands).catch(() => {});
  }, []);

  const handleDelete = (item: Product) => {
    const raw = item as any;
    const name = item.title ?? 'este producto';
    Alert.alert(
      'Eliminar producto',
      `¿Eliminar "${name}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await productsService.deleteById(item._id);
              queryClient.invalidateQueries({ queryKey: ['products'] });
              setProducts(prev => prev.filter(p => p._id !== item._id));
              setTotal(prev => Math.max(0, prev - 1));
            } catch {
              Alert.alert('Error', 'No se pudo eliminar el producto.');
            }
          },
        },
      ],
    );
  };

  const handleSaved = (updated: Product) => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    setProducts(prev =>
      prev.map(p => p._id === updated._id ? { ...p, ...updated } : p)
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {editingProduct ? (
        <EditProductModal
          product={editingProduct}
          brands={brands}
          onClose={() => setEditingProduct(null)}
          onSaved={p => { handleSaved(p); setEditingProduct(null); }}
        />
      ) : null}

      <View style={styles.header}>
        {backRoute ? (
          <TouchableOpacity
            style={styles.backChip}
            onPress={() => router.navigate(backRoute as any)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={16} color={Colors.white} />
            <Text style={styles.backChipText}>Perfil</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.homeBtn}
            onPress={() => router.navigate(homeRoute as any)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="home-outline" size={22} color={Colors.white} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>Mis Productos</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push(addRoute as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={24} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : error ? (
        <View style={styles.errorState}>
          <Ionicons name="alert-circle-outline" size={52} color={Colors.error} />
          <Text style={styles.errorTitle}>No se pudo cargar</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={p => p._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={Colors.accent}
              colors={[Colors.accent]}
            />
          }
          ListHeaderComponent={
            total > 0 ? (
              <View style={styles.totalChip}>
                <Ionicons name="cube-outline" size={13} color={Colors.textSecondary} />
                <Text style={styles.totalText}>
                  {total} producto{total !== 1 ? 's' : ''} publicado{total !== 1 ? 's' : ''}
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <ProductItem
              item={item}
              onEdit={setEditingProduct}
              onDelete={handleDelete}
            />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin productos publicados</Text>
              <Text style={styles.emptySubtitle}>
                Publica tu primer coleccionable y comienza a vender.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push(addRoute as any)}
              >
                <Text style={styles.emptyBtnText}>Publicar producto</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
  },
  homeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  addBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  backChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.white,
    letterSpacing: 0.1,
  },

  list: { paddingHorizontal: 16, paddingTop: 12 },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: 0 },

  totalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  totalText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  itemImgWrap: {
    width: 60,
    height: 60,
    borderRadius: 10,
    backgroundColor: Colors.background,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemPressable: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, lineHeight: 20 },
  itemPrice: { fontSize: 14, fontWeight: '800', color: Colors.accent, marginTop: 2 },
  itemMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },

  actionBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  actionBtnDanger: { backgroundColor: '#FFF0F0', borderColor: '#FFCDD2' },

  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  errorTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  errorSub: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 24,
    marginTop: 4,
  },
  retryText: { color: Colors.primaryDark, fontWeight: '700', fontSize: 14 },

  empty: { alignItems: 'center', paddingVertical: 48, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 28,
    marginTop: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyBtnText: { color: Colors.primaryDark, fontWeight: '800', fontSize: 14 },
});
