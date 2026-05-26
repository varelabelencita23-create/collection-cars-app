import React, { useState, useRef, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Animated,
  Pressable,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
  Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../constants/colors';
import { ImagePickerSheet } from '../components/ui/ImagePickerSheet';
import { productsService } from '../services/products.service';
import { brandsService, Brand } from '../services/brands.service';
import { useAuthStore } from '../store/authStore';

const CONDITIONS = ['nuevo', 'sin_uso', 'usado'] as const;
const CONDITION_LABELS: Record<string, string> = {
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

const MAX_PHOTOS = 3;

// ─── Image picker helpers ─────────────────────────────────────────────────────

async function pickFromGallery(): Promise<ImagePicker.ImagePickerAsset | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
  });
  return result.canceled ? null : result.assets[0];
}

async function pickFromCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la cámara.');
    return null;
  }
  const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
  return result.canceled ? null : result.assets[0];
}

// ─── Main screen ──────────────────────────────────────────────────────────────

interface Props {
  hideCondition?: boolean;
}

export default function AddProductScreen({ hideCondition = false }: Props) {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const submitScale = useRef(new Animated.Value(1)).current;
  const [focused, setFocused] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [condition, setCondition] = useState<'nuevo' | 'sin_uso' | 'usado'>('nuevo');

  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [category, setCategory] = useState<Category | null>(null);

  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPickerSheet, setShowPickerSheet] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setBrandsLoading(true);
      brandsService.getAll()
        .then(setBrands)
        .catch(() => {})
        .finally(() => setBrandsLoading(false));
    }, [])
  );

  const inputStyle = (field: string) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

  const pressIn = () =>
    Animated.spring(submitScale, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const pressOut = () =>
    Animated.spring(submitScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const openPhotoPicker = () => {
    if (photos.length >= MAX_PHOTOS) {
      Alert.alert('Límite alcanzado', `Puedes agregar hasta ${MAX_PHOTOS} fotos.`);
      return;
    }
    setShowPickerSheet(true);
  };

  const handlePhotoGallery = async () => {
    setShowPickerSheet(false);
    const asset = await pickFromGallery();
    if (asset) setPhotos(prev => [...prev, asset].slice(0, MAX_PHOTOS));
  };

  const handlePhotoCamera = async () => {
    setShowPickerSheet(false);
    const asset = await pickFromCamera();
    if (asset) setPhotos(prev => [...prev, asset].slice(0, MAX_PHOTOS));
  };

  const removePhoto = (index: number) => {
    setPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const validate = (): string | null => {
    if (photos.length === 0) return 'Agrega al menos una foto del producto.';
    if (!model.trim()) return 'El modelo es obligatorio.';
    if (!description.trim()) return 'La descripción es obligatoria.';
    if (!price.trim() || isNaN(Number(price)) || Number(price) <= 0)
      return 'Ingresa un precio válido mayor a 0.';
    if (!selectedBrand) return 'Selecciona una marca.';
    return null;
  };

  const resetForm = () => {
    setName('');
    setModel('');
    setDescription('');
    setPrice('');
    setStock('1');
    setCondition('nuevo');
    setCategory(null);
    setSelectedBrand(null);
    setPhotos([]);
    setError(null);
    setFocused(null);
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setError(null);
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', name.trim());
      fd.append('model', model.trim());
      fd.append('price', String(parseFloat(price)));
      fd.append('brand', selectedBrand!._id);
      fd.append('description', description.trim());
      fd.append('stock', String(Math.max(1, parseInt(stock, 10) || 1)));
      fd.append('condition', condition);
      if (category) fd.append('category', category);
      photos.forEach((asset, i) => {
        const ext = asset.uri.split('.').pop()?.toLowerCase() ?? 'jpg';
        fd.append('images', {
          uri: asset.uri,
          name: `photo${i}.${ext}`,
          type: `image/${ext === 'png' ? 'png' : 'jpeg'}`,
        } as any);
      });

      await productsService.create(fd);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      resetForm();
      Alert.alert(
        '¡Producto publicado!',
        'Tu producto ya está disponible en el catálogo.',
        [{ text: 'Ver mis productos', onPress: () => router.back() }],
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo publicar el producto. Intenta de nuevo.';
      setError(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Publicar Producto</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Photo section */}
        <View style={styles.photoSection}>
          {/* Thumbnails */}
          <View style={styles.photoRow}>
            {photos.map((asset, index) => (
              <View key={asset.uri + index} style={styles.photoThumb}>
                <Image source={{ uri: asset.uri }} style={styles.thumbImage} resizeMode="cover" />
                <TouchableOpacity
                  style={styles.removePhotoBtn}
                  onPress={() => removePhoto(index)}
                >
                  <Ionicons name="close-circle" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
            ))}

            {/* Add more button */}
            {photos.length < MAX_PHOTOS ? (
              <TouchableOpacity style={styles.addPhotoBtn} onPress={openPhotoPicker} activeOpacity={0.8}>
                <Ionicons name="camera-outline" size={26} color={Colors.primaryMid} />
                <Text style={styles.addPhotoBtnText}>
                  {photos.length === 0 ? 'Añadir\nfotos' : 'Agregar'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.photoHint}>
            {photos.length}/{MAX_PHOTOS} fotos · Requerido para publicar
          </Text>
          <Text style={styles.photoDimHint}>Recomendado: cuadrada 800×800 px o más · JPG/PNG</Text>
        </View>

        <Text style={styles.sectionTitle}>Información del Producto</Text>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle-outline" size={16} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Modelo *</Text>
          <TextInput
            style={inputStyle('model')}
            placeholder="ej. Ferrari F40, Civic Type R, Supra MK4..."
            placeholderTextColor={Colors.textLight}
            value={model}
            onChangeText={setModel}
            onFocus={() => setFocused('model')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Título personalizado (opcional)</Text>
          <TextInput
            style={inputStyle('name')}
            placeholder="ej. Edición especial 2024, variante custom..."
            placeholderTextColor={Colors.textLight}
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused('name')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Descripción *</Text>
          <TextInput
            style={[inputStyle('description'), styles.textArea]}
            placeholder="Describe el estado, serie, características especiales..."
            placeholderTextColor={Colors.textLight}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            onFocus={() => setFocused('description')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.twoCol}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Precio (USD) *</Text>
            <TextInput
              style={inputStyle('price')}
              placeholder="0.00"
              placeholderTextColor={Colors.textLight}
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
              onFocus={() => setFocused('price')}
              onBlur={() => setFocused(null)}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Stock</Text>
            <TextInput
              style={inputStyle('stock')}
              placeholder="1"
              placeholderTextColor={Colors.textLight}
              keyboardType="number-pad"
              value={stock}
              onChangeText={setStock}
              onFocus={() => setFocused('stock')}
              onBlur={() => setFocused(null)}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Marca *</Text>
          <TouchableOpacity
            style={[styles.input, styles.pickerBtn]}
            onPress={() => setPickerVisible(true)}
            activeOpacity={0.8}
          >
            {brandsLoading ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <>
                <Text style={[styles.pickerText, !selectedBrand && { color: Colors.textLight }]}>
                  {selectedBrand
                    ? (selectedBrand.isSystemBrand ? 'Otra marca / No está en la lista' : selectedBrand.name)
                    : 'Selecciona una marca'}
                </Text>
                <Ionicons name="chevron-down" size={18} color={Colors.textLight} />
              </>
            )}
          </TouchableOpacity>
        </View>

        {!hideCondition && (
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Condición</Text>
            <View style={styles.conditionRow}>
              {CONDITIONS.map(c => (
                <TouchableOpacity
                  key={c}
                  style={[styles.conditionBtn, condition === c && styles.conditionBtnActive]}
                  onPress={() => setCondition(c)}
                >
                  <Text style={[styles.conditionBtnText, condition === c && styles.conditionBtnTextActive]}>
                    {CONDITION_LABELS[c]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Categoría <Text style={styles.labelOptional}>(opcional)</Text></Text>
          <View style={styles.categoryGrid}>
            {CATEGORIES.map(cat => (
              <TouchableOpacity
                key={cat}
                style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
                onPress={() => setCategory(prev => (prev === cat ? null : cat))}
                activeOpacity={0.75}
              >
                <Text style={[styles.categoryChipText, category === cat && styles.categoryChipTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Animated.View style={{ transform: [{ scale: submitScale }] }}>
          <Pressable
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            onPressIn={pressIn}
            onPressOut={pressOut}
            disabled={submitting}
            android_ripple={{ color: 'rgba(0,0,0,0.1)', borderless: false }}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={Colors.primaryDark} />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={18} color={Colors.primaryDark} />
                <Text style={styles.submitText}>Publicar Producto</Text>
              </>
            )}
          </Pressable>
        </Animated.View>
      </ScrollView>

      <ImagePickerSheet
        visible={showPickerSheet}
        title="Añadir foto del producto"
        onGallery={handlePhotoGallery}
        onCamera={handlePhotoCamera}
        onClose={() => setShowPickerSheet(false)}
      />

      {/* Brand picker modal */}
      <Modal visible={pickerVisible} animationType="slide" transparent>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Selecciona una marca</Text>
              <TouchableOpacity onPress={() => setPickerVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Ionicons name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {brands.length === 0 ? (
              <View style={styles.noBrands}>
                <Text style={styles.noBrandsText}>No hay marcas disponibles</Text>
              </View>
            ) : (
              <FlatList
                data={brands.filter(b => !b.isSystemBrand)}
                keyExtractor={b => b._id}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.brandRow, selectedBrand?._id === item._id && styles.brandRowActive]}
                    onPress={() => { setSelectedBrand(item); setPickerVisible(false); }}
                  >
                    <Text style={[styles.brandRowText, selectedBrand?._id === item._id && styles.brandRowTextActive]}>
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
                        style={[styles.brandRow, isSelected && styles.brandRowActive]}
                        onPress={() => { setSelectedBrand(othersBrand); setPickerVisible(false); }}
                      >
                        <Text style={[styles.brandRowText, styles.brandRowOther, isSelected && styles.brandRowTextActive]}>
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
    </KeyboardAvoidingView>
  );
}

const THUMB_SIZE = 88;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },

  scroll: { padding: 16, gap: 16 },

  photoSection: { gap: 8 },
  photoRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  photoThumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 12,
    overflow: 'visible',
    position: 'relative',
  },
  thumbImage: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  removePhotoBtn: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#fff',
    borderRadius: 10,
    zIndex: 10,
  },
  addPhotoBtn: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoBtnText: { fontSize: 11, color: Colors.primaryMid, textAlign: 'center', fontWeight: '600' },
  photoHint: { fontSize: 12, color: Colors.textSecondary },
  photoDimHint: { fontSize: 11, color: Colors.textLight, textAlign: 'center', marginTop: 2 },

  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginTop: 4 },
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
  inputFocused: { borderColor: Colors.accent, borderWidth: 2 },
  textArea: { height: 110, paddingTop: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },
  pickerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerText: { fontSize: 14, color: Colors.textPrimary, flex: 1 },
  labelOptional: { fontWeight: '400', color: Colors.textLight, fontSize: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  categoryChipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  categoryChipText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  categoryChipTextActive: { color: Colors.primaryDark, fontWeight: '700' },
  conditionRow: { flexDirection: 'row', gap: 10 },
  conditionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  conditionBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  conditionBtnTextActive: { color: Colors.primaryDark, fontWeight: '700' },
  submitBtn: {
    height: 54,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
    marginTop: 8,
  },
  submitBtnDisabled: { opacity: 0.65 },
  submitText: { color: Colors.primaryDark, fontSize: 16, fontWeight: '800' },
  overlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
    paddingBottom: 24,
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
  brandRowText: { fontSize: 14, color: Colors.textPrimary },
  brandRowTextActive: { fontWeight: '700', color: Colors.primaryDark },
  brandRowOther: { fontStyle: 'italic', color: Colors.textSecondary },
  noBrands: { padding: 32, alignItems: 'center' },
  noBrandsText: { fontSize: 14, color: Colors.textSecondary },
});
