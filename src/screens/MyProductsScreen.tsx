import React, {
  useState,
  useCallback,
  useRef,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  FlatList,
  SectionList,
  RefreshControl,
  Image,
  Alert,
  Modal,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import DraggableFlatList, {
  ScaleDecorator,
  RenderItemParams,
} from 'react-native-draggable-flatlist';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../constants/colors';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ImagePickerSheet } from '../components/ui/ImagePickerSheet';
import { productsService, Product } from '../services/products.service';
import { Brand } from '../services/brands.service';
import { useBrands } from '../hooks/useBrands';
import { optimizeCloudinaryUrl } from '../utils/cloudinary';
import { formatPrice } from '../utils/formatPrice';
import { useAuthStore } from '../store/authStore';
import { extractApiError } from '../utils/extractApiError';
import { parsePriceInput, sanitizePriceInput } from '../utils/priceInput';
import { SearchBar } from '../components/ui/SearchBar';

const SCREEN_H = Dimensions.get('window').height;

// Internal database IDs (24 hex chars) must never be shown to the user.
const isInternalId = (value: unknown): boolean =>
  typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value);

/** Returns a readable brand label, or '' — never a raw ID. */
const brandLabelOf = (brand: unknown): string => {
  if (brand && typeof brand === 'object') return (brand as any).name ?? '';
  if (typeof brand === 'string' && !isInternalId(brand)) return brand;
  return '';
};

/**
 * The API may return `brand` as a plain ID after an update. Resolve it back to
 * the brand object (from the brand list or the previous value) so the UI keeps
 * showing the brand name.
 */
const withResolvedBrand = (updated: Product, previous: Product, brands: Brand[]): Product => {
  const b = (updated as any).brand;
  if (b === undefined || (b && typeof b === 'object')) return updated;
  const prevBrand = (previous as any).brand;
  const resolved =
    brands.find(x => x._id === b) ??
    (prevBrand && typeof prevBrand === 'object' && prevBrand._id === b ? prevBrand : undefined);
  return { ...updated, brand: resolved ?? prevBrand } as Product;
};

async function pickImageFromSource(source: 'library' | 'camera'): Promise<ImagePicker.ImagePickerAsset | null> {
  if (source === 'library') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permiso necesario', 'Permitir acceso a la galería.'); return null; }
    // allowsEditing opens the native editor so the seller can zoom in/out and frame the photo
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
    return r.canceled ? null : r.assets[0];
  } else {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') { Alert.alert('Permiso necesario', 'Permitir acceso a la cámara.'); return null; }
    const r = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [1, 1],
    });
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
    : brandLabelOf(raw.brand) || 'Selecciona una marca';

  const initialBrandId = typeof raw.brand === 'object' ? raw.brand?._id : raw.brand;

  const formHasChanges = () =>
    title !== (product.title ?? '') ||
    model !== (raw.model ?? '') ||
    priceStr !== String(raw.price ?? '') ||
    stockStr !== String(raw.stock ?? 1) ||
    description !== (raw.description ?? product.description ?? '') ||
    selectedBrand?._id !== initialBrandId ||
    newPhotos.length > 0 ||
    keptImages.length !== (product.images ?? []).length;

  const resetToOriginal = () => {
    setTitle(product.title ?? '');
    setModel(raw.model ?? '');
    setPriceStr(String(raw.price ?? ''));
    setStockStr(String(raw.stock ?? 1));
    setDescription(raw.description ?? product.description ?? '');
    setSelectedBrand(brands.find(b => b._id === initialBrandId) ?? null);
    setKeptImages(product.images ?? []);
    setNewPhotos([]);
    setError(null);
  };

  const handleCancel = () => {
    if (!formHasChanges()) return;
    Alert.alert(
      'Descartar cambios',
      '¿Descartás los cambios realizados? El producto volverá a sus valores originales.',
      [
        { text: 'Seguir editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: resetToOriginal },
      ],
    );
  };

  const handleSubmit = async () => {
    if (!title.trim()) { setError('El modelo es obligatorio.'); return; }
    const numPrice = parsePriceInput(priceStr);
    if (isNaN(numPrice) || numPrice <= 0) { setError('Ingresa un precio válido.'); return; }
    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('model', model.trim());
      fd.append('price', String(numPrice));
      fd.append('stock', String(Math.max(0, parseInt(stockStr, 10) || 0)));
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
    } catch (err: unknown) {
      console.error('[MyProducts/EditModal] save failed:', err);
      setError(extractApiError(err));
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
                value={title}
                onChangeText={setTitle}
                placeholder="Ej. Ferrari F40, Mustang GTD, Skyline GT-R..."
                placeholderTextColor={Colors.textLight}
                editable={!saving}
              />
              <Text style={em.fieldHint}>
                Ej. Ferrari F40, Ford Mustang GTD, Nissan Skyline GT-R 33, etc.
              </Text>
            </View>

            <View style={em.fieldGroup}>
              <Text style={em.label}>Marca</Text>
              <TextInput
                style={em.input}
                value={model}
                onChangeText={setModel}
                placeholder="Ej. Hot Wheels, Matchbox, Bburago..."
                placeholderTextColor={Colors.textLight}
                editable={!saving}
              />
              <Text style={em.fieldHint}>
                Ej. Hot Wheels, Matchbox, Bburago, etc.
              </Text>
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
                  onChangeText={t => setPriceStr(sanitizePriceInput(t))}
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

            {/* Photos */}
            <View style={em.fieldGroup}>
              <View style={em.photosHeader}>
                <Text style={em.label}>Fotos</Text>
                <Text style={em.photoCounter}>{totalPhotos}/3</Text>
              </View>
              <View style={em.photosRow}>
                {keptImages.map((uri, i) => (
                  <View key={uri} style={em.photoThumb}>
                    <Image source={{ uri: optimizeCloudinaryUrl(uri, 200) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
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
              <Text style={em.photoNote}>
                Al agregar una foto podrás acercarla, alejarla y encuadrarla. Para reencuadrar una foto ya subida, quítala y vuelve a agregarla.
              </Text>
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
              <Text style={em.fieldHint}>
                Ej. Hot Wheels, Matchbox, Bburago, etc.
              </Text>
            </View>

            <TouchableOpacity
              style={[em.submitBtn, saving && { opacity: 0.65 }]}
              onPress={handleSubmit}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <>
                  <ActivityIndicator size="small" color={Colors.primaryDark} />
                  <Text style={[em.submitText, { fontSize: 13 }]}>
                    {newPhotos.length > 0 ? 'Subiendo fotos...' : 'Guardando...'}
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color={Colors.primaryDark} />
                  <Text style={em.submitText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[em.cancelBtn, saving && { opacity: 0.65 }]}
              onPress={handleCancel}
              disabled={saving}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh-outline" size={16} color={Colors.textSecondary} />
              <Text style={em.cancelBtnText}>Descartar cambios</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

      {/* Brand picker sheet */}
      <Modal visible={pickerVisible} transparent animationType="slide" statusBarTranslucent>
        <View style={em.overlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setPickerVisible(false)} activeOpacity={1} />
          <View style={[em.sheet, { maxHeight: SCREEN_H * 0.78, paddingBottom: insets.bottom + 8 }]}>
            <View style={em.sheetHandle} />
            <View style={em.sheetHeader}>
              <Text style={em.sheetTitle}>Selecciona una marca</Text>
              <TouchableOpacity
                onPress={() => setPickerVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[em.brandRow, selectedBrand?._id === item._id && em.brandRowActive]}
                    onPress={() => { setSelectedBrand(item); setPickerVisible(false); }}
                    activeOpacity={0.7}
                  >
                    <Text style={[em.brandName, selectedBrand?._id === item._id && em.brandNameActive]}>
                      {item.name}
                    </Text>
                    {selectedBrand?._id === item._id && (
                      <Ionicons name="checkmark" size={18} color={Colors.accent} />
                    )}
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={em.separator} />}
                ListFooterComponent={() => {
                  const othersBrand = brands.find(b => b.isSystemBrand);
                  if (!othersBrand) return null;
                  const isSelected = selectedBrand?.isSystemBrand === true;
                  return (
                    <>
                      <View style={em.separator} />
                      <TouchableOpacity
                        style={[em.brandRow, isSelected && em.brandRowActive]}
                        onPress={() => { setSelectedBrand(othersBrand); setPickerVisible(false); }}
                        activeOpacity={0.7}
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
  fieldHint: { fontSize: 11, color: Colors.textLight, lineHeight: 16 },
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
  cancelBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  sheetTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  brandRowActive: { backgroundColor: '#FFFBEB' },
  brandName: { fontSize: 15, color: Colors.textPrimary, flex: 1 },
  brandNameActive: { fontWeight: '700', color: Colors.primaryDark },
  brandNameOther: { fontStyle: 'italic', color: Colors.textSecondary },
  separator: { height: 1, backgroundColor: Colors.divider },
  noBrands: { padding: 40, alignItems: 'center' },
  noBrandsText: { fontSize: 14, color: Colors.textSecondary },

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
  onToggleVisibility,
  reorderMode,
  drag,
  isActive,
  visibilityBusy,
}: {
  item: Product;
  onEdit: (p: Product) => void;
  onDelete: (p: Product) => void;
  onToggleVisibility: (p: Product) => void;
  reorderMode: boolean;
  drag?: () => void;
  isActive?: boolean;
  visibilityBusy?: boolean;
}) {
  const raw = item as any;
  const displayName = item.title?.trim() || raw.model?.trim() || 'Sin nombre';
  const rawBrandName = brandLabelOf(item.brand);
  const brandName = rawBrandName === 'Otros' ? '' : rawBrandName;
  const stock = raw.stock ?? item.stock ?? 0;

  return (
    <View style={[styles.item, isActive && styles.itemDragging]}>
      {reorderMode ? (
        <TouchableOpacity
          onPressIn={drag}
          style={styles.dragHandle}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.6}
        >
          <Ionicons name="reorder-two-outline" size={22} color={Colors.textLight} />
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        style={styles.itemPressable}
        onPress={() => !reorderMode && router.push(`/product/${item._id}` as any)}
        activeOpacity={reorderMode ? 1 : 0.75}
      >
        <View style={styles.itemImgWrap}>
          {item.images?.[0] ? (
            <Image
              source={{ uri: optimizeCloudinaryUrl(item.images[0], 160) }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
            />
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
      {!reorderMode ? (
          <>
            <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => onToggleVisibility(item)}
                disabled={visibilityBusy}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {visibilityBusy ? (
                <ActivityIndicator size="small" color={Colors.textSecondary} />
              ) : (
                <Ionicons
                    name={item.hidden ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={
                      !item.hidden
                          ? Colors.textSecondary
                          : Colors.error
                    }
                />
              )}
            </TouchableOpacity>

            <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => onEdit(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                  name="pencil-outline"
                  size={18}
                  color={Colors.headerBg}
              />
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.actionBtn, styles.actionBtnDanger]}
                onPress={() => onDelete(item)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                  name="trash-outline"
                  size={18}
                  color={Colors.error}
              />
            </TouchableOpacity>
          </>
      ) : null}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function MyProductsScreen({ addRoute, backRoute }: Props) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { brands } = useBrands();
  const homeRoute = user?.role === 'admin' ? '/(admin)/home' : '/(seller)/home';
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [visibilityUpdatingId, setVisibilityUpdatingId] = useState<string | null>(null);

  // Reorder mode state
  const [reorderMode, setReorderMode] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const [search, setSearch] = useState('');


  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await productsService.getMine();
      setProducts(res.products ?? []);
      setTotal(res.total ?? res.products?.length ?? 0);
    } catch (err) {
      console.error('[MyProducts] load failed:', err);
      setError(extractApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
    queryClient.invalidateQueries({ queryKey: ['brands'] });
    setReorderMode(false);
  }, [load, queryClient]));

  const filteredProducts = products.filter(product => {
    const raw = product as any;

    const title = product.title?.toLowerCase() || '';
    const model = raw.model?.toLowerCase() || '';
    const brand = brandLabelOf(product.brand).toLowerCase();

    const query = search.toLowerCase().trim();

    return (
        title.includes(query) ||
        model.includes(query) ||
        brand.includes(query)
    );
  });  const groupedProducts = filteredProducts.reduce((acc, product) => {
    const raw = product as any;

    const name =
        product.title ||
        raw.model ||
        '';

    const letter = name.charAt(0).toUpperCase();

    if (!acc[letter]) {
      acc[letter] = [];
    }

    acc[letter].push(product);

    return acc;
  }, {} as Record<string, Product[]>);

  const sections = Object.keys(groupedProducts)
      .sort()
      .map(letter => ({
        letter,
        data: groupedProducts[letter],
      }));


  const handleDelete = (item: Product) => {
    const raw = item as any;
    const name = item.title?.trim() || raw.model?.trim() || 'este producto';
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
            } catch (err) {
              console.error('[MyProducts] delete failed:', err);
              Alert.alert('No se pudo eliminar el producto', extractApiError(err));
            }
          },
        },
      ],
    );
  };

  const handleBulkDelete = () => {
    if (products.length === 0 || bulkDeleting) return;
    Alert.alert(
      'Eliminar todos los productos',
      `¿Eliminar los ${products.length} producto${products.length !== 1 ? 's' : ''} publicados? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar todos',
          style: 'destructive',
          onPress: async () => {
            setBulkDeleting(true);
            try {
              await Promise.all(products.map(p => productsService.deleteById(p._id)));
              queryClient.invalidateQueries({ queryKey: ['products'] });
              setProducts([]);
              setTotal(0);
            } catch (err) {
              console.error('[MyProducts] bulk delete failed:', err);
              Alert.alert('No se pudieron eliminar los productos', extractApiError(err));
              load();
            } finally {
              setBulkDeleting(false);
            }
          },
        },
      ],
    );
  };

  const handleSaved = (updated: Product) => {
    queryClient.invalidateQueries({ queryKey: ['products'] });
    setProducts(prev =>
      prev.map(p => p._id === updated._id ? { ...p, ...withResolvedBrand(updated, p, brands) } : p)
    );
  };
  const toggleVisibility = useCallback(async (product: Product) => {
    if (visibilityUpdatingId) return;
    const nextHidden = !product.hidden;
    setVisibilityUpdatingId(product._id);

    try {
      const updated = await productsService.setHidden(product._id, nextHidden);

      setProducts(prev =>
          prev.map(p =>
              p._id === product._id
                  ? { ...p, ...withResolvedBrand(updated, p, brands), hidden: updated.hidden ?? nextHidden }
                  : p
          )
      );
      await queryClient.invalidateQueries({ queryKey: ['products'] });
      await queryClient.refetchQueries({ queryKey: ['products'], type: 'active' });
      load(true);
    } catch (err) {
      console.error('[MyProducts] visibility toggle failed:', err);
      Alert.alert(
          'Error',
          extractApiError(err)
      );
    } finally {
      setVisibilityUpdatingId(null);
    }
  }, [load, queryClient, visibilityUpdatingId, brands]);

  const handleDragEnd = ({ data }: { data: Product[] }) => {
    setProducts(data);
  };

  const handleSaveOrder = async () => {
    setSavingOrder(true);
    try {
      const items = products.map((p, i) => ({ _id: p._id, displayOrder: i }));
      await productsService.reorderProducts(items);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      setReorderMode(false);
      Alert.alert('¡Orden guardado!', 'El orden de tus productos fue actualizado.');
    } catch (err) {
      console.error('[MyProducts] reorder failed:', err);
      Alert.alert('No se pudo guardar el orden', extractApiError(err));
    } finally {
      setSavingOrder(false);
    }
  };

  const handleCancelReorder = () => {
    setReorderMode(false);
    load(); // restore original order from backend
  };

  const renderDraggableItem = useCallback(
    ({ item, drag, isActive }: RenderItemParams<Product>) => (
      <ScaleDecorator>
        <ProductItem
          item={item}
          onEdit={setEditingProduct}
          onDelete={handleDelete}
          onToggleVisibility={toggleVisibility}
          reorderMode={reorderMode}
          drag={drag}
          isActive={isActive}
          visibilityBusy={visibilityUpdatingId === item._id}
        />
        <View style={styles.separator} />
      </ScaleDecorator>
    ),
    [reorderMode, toggleVisibility, visibilityUpdatingId]
  );

  const renderStaticItem = useCallback(
    ({ item }: { item: Product }) => (
      <>
        <ProductItem
          item={item}
          onEdit={setEditingProduct}
          onDelete={handleDelete}
          onToggleVisibility={toggleVisibility}
          reorderMode={false}
          visibilityBusy={visibilityUpdatingId === item._id}
        />
        <View style={styles.separator} />
      </>
    ),
    [toggleVisibility, visibilityUpdatingId]
  );

  const listHeader = total > 0 ? (
    <View style={styles.listHeaderWrap}>
      {/* Reorder entry — visible only in normal mode with 2+ products */}
      {!reorderMode && products.length > 1 ? (
        <TouchableOpacity
          style={styles.reorderEntryBtn}
          onPress={() => setReorderMode(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="swap-vertical-outline" size={16} color={Colors.primaryMid} />
          <Text style={styles.reorderEntryText}>Reordenar productos</Text>
        </TouchableOpacity>
      ) : null}

      {/* Counter + bulk delete row */}
      <View style={styles.listHeader}>
        <View style={styles.totalChip}>
          <Ionicons name="cube-outline" size={13} color={Colors.textSecondary} />
          <Text style={styles.totalText}>
            {total} producto{total !== 1 ? 's' : ''} publicado{total !== 1 ? 's' : ''}
          </Text>
        </View>
        {!reorderMode ? (
          <TouchableOpacity
            style={[styles.bulkDeleteBtn, bulkDeleting && styles.bulkDeleteBtnDisabled]}
            onPress={handleBulkDelete}
            disabled={bulkDeleting}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {bulkDeleting ? (
              <ActivityIndicator size="small" color={Colors.error} />
            ) : (
              <>
                <Ionicons name="trash-outline" size={14} color={Colors.error} />
                <Text style={styles.bulkDeleteText}>Eliminar todos</Text>
              </>
            )}
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  ) : null;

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
            style={styles.homeBtn}
            onPress={() => router.navigate(backRoute as any)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={22} color={Colors.white} />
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
        {!reorderMode ? (
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => router.push(addRoute as any)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="add" size={24} color={Colors.accent} />
          </TouchableOpacity>
        ) : (
          <View style={styles.addBtn} />
        )}
      </View>

      {/* Reorder mode action bar */}
      {reorderMode ? (
        <View style={styles.reorderBar}>
          <TouchableOpacity
            style={styles.reorderCancelBtn}
            onPress={handleCancelReorder}
            disabled={savingOrder}
          >
            <Text style={styles.reorderCancelText}>Cancelar</Text>
          </TouchableOpacity>
          <View style={styles.reorderHint}>
            <Ionicons name="reorder-two-outline" size={15} color={Colors.textSecondary} />
            <Text style={styles.reorderHintText}>Arrastra para reordenar</Text>
          </View>
          <TouchableOpacity
            style={[styles.reorderSaveBtn, savingOrder && { opacity: 0.6 }]}
            onPress={handleSaveOrder}
            disabled={savingOrder}
          >
            {savingOrder ? (
              <ActivityIndicator size="small" color={Colors.primaryDark} />
            ) : (
              <Text style={styles.reorderSaveText}>Guardar</Text>
            )}
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: 16, paddingTop: 12 }}>
        <SearchBar
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar producto..."
        />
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
      ) : reorderMode ? (
        <DraggableFlatList
            data={reorderMode ? products : filteredProducts}
          keyExtractor={p => p._id}
          onDragEnd={handleDragEnd}
          renderItem={renderDraggableItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin productos publicados</Text>
              <Text style={styles.emptySubtitle}>
                Publica tu primer coleccionable y comienza a vender.
              </Text>
            </View>
          }
        />
      ) : (
          <>
            <SectionList
                sections={sections}
                keyExtractor={(item) => item._id}
                contentContainerStyle={[
                  styles.list,
                  { paddingBottom: insets.bottom + 80 }
                ]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                  <RefreshControl
                      refreshing={refreshing}
                      onRefresh={() => load(true)}
                      tintColor={Colors.accent}
                      colors={[Colors.accent]}
                  />
                }
                ListHeaderComponent={listHeader}
                renderItem={({ item }) => renderStaticItem({ item })}
                renderSectionHeader={({ section }) => (
                    <View style={styles.letterHeader}>
                      <Text style={styles.letterHeaderText}>
                        {section.letter}
                      </Text>
                    </View>
                )}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <Ionicons
                        name="search-outline"
                        size={64}
                        color={Colors.border}
                    />

                    <Text style={styles.emptyTitle}>
                      Producto no encontrado
                    </Text>

                    <Text style={styles.emptySubtitle}>
                      No hay coincidencias para "{search}"
                    </Text>
                  </View>
                }
            />
          </>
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
  list: { paddingHorizontal: 16, paddingTop: 12 },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: 0 },

  listHeaderWrap: {
    gap: 10,
    marginBottom: 12,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  totalText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  bulkDeleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#FFF0F0',
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  bulkDeleteBtnDisabled: { opacity: 0.5 },
  bulkDeleteText: { fontSize: 12, fontWeight: '700', color: Colors.error },

  // Reorder mode
  reorderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  reorderCancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reorderCancelText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  reorderHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  reorderHintText: { fontSize: 12, color: Colors.textSecondary },
  reorderSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.accent,
  },
  reorderSaveText: { fontSize: 13, fontWeight: '700', color: Colors.primaryDark },

  // Drag handle
  dragHandle: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  itemDragging: {
    backgroundColor: '#FFFBEB',
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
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

  // Reorder entry button (footer)
  reorderEntryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 8,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  reorderEntryText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },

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
  letterOverlay: {
    position: 'absolute',
    top: '42%',
    alignSelf: 'center',
    width: 120,
    height: 120,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },

  letterOverlayText: {
    fontSize: 60,
    fontWeight: '800',
    color: '#fff',
  },
  letterHeader: {
    paddingTop: 8,
    paddingBottom: 2,
    backgroundColor: Colors.background,
  },

  letterHeaderText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textSecondary,
    paddingLeft: 2,
  },
});
