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
  Dimensions,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../constants/colors';
import { ImagePickerSheet } from '../components/ui/ImagePickerSheet';
import { productsService } from '../services/products.service';
import { Brand } from '../services/brands.service';
import { useBrands } from '../hooks/useBrands';
import { useAuthStore } from '../store/authStore';
import { extractApiError } from '../utils/extractApiError';
import { parsePriceInput, sanitizePriceInput } from '../utils/priceInput';

const MAX_PHOTOS = 3;
const SCREEN_H = Dimensions.get('window').height;

async function pickFromGallery(): Promise<ImagePicker.ImagePickerAsset | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    Alert.alert('Permiso denegado', 'Se necesita acceso a la galería.');
    return null;
  }
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.85,
    // Opens the native editor so the seller can zoom in/out and frame the photo
    allowsEditing: true,
    aspect: [1, 1],
  });
  return result.canceled ? null : result.assets[0];
}

async function pickFromCamera(): Promise<ImagePicker.ImagePickerAsset | null> {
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
  return result.canceled ? null : result.assets[0];
}

export default function AddProductScreen() {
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

  const { brands, loading: brandsLoading } = useBrands();
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);

  const [photos, setPhotos] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showPickerSheet, setShowPickerSheet] = useState(false);

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['brands'] });
    }, [queryClient])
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
    if (!name.trim()) return 'El modelo es obligatorio.';
    if (!description.trim()) return 'La descripción es obligatoria.';
    const numPrice = parsePriceInput(price);
    if (!price.trim() || isNaN(numPrice) || numPrice <= 0)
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
    setSelectedBrand(null);
    setPhotos([]);
    setError(null);
    setUploadMsg(null);
    setFocused(null);
  };

  const formHasData = () =>
    photos.length > 0 ||
    name.trim().length > 0 ||
    model.trim().length > 0 ||
    description.trim().length > 0 ||
    price.trim().length > 0 ||
    selectedBrand !== null;

  const handleCancel = () => {
    if (!formHasData()) { resetForm(); return; }
    Alert.alert(
      'Cancelar producto',
      '¿Descartás los datos ingresados? Esta acción no se puede deshacer.',
      [
        { text: 'Seguir editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: resetForm },
      ],
    );
  };

  const handleSubmit = async () => {
    const validationError = validate();
    if (validationError) { setError(validationError); return; }
    setError(null);
    setSubmitting(true);
    setUploadMsg(photos.length > 1 ? `Subiendo ${photos.length} fotos...` : 'Subiendo foto...');
    try {
      const fd = new FormData();
      fd.append('title', name.trim());
      fd.append('model', model.trim());
      fd.append('price', String(parsePriceInput(price)));
      fd.append('brand', selectedBrand!._id);
      fd.append('description', description.trim());
      fd.append('stock', String(Math.max(1, parseInt(stock, 10) || 1)));
      photos.forEach((asset, i) => {
        // Use the picker's reported MIME type — never guess from file extension.
        // Android content:// URIs and iOS HEIC files would produce wrong types otherwise.
        const mimeType = asset.mimeType ?? 'image/jpeg';
        const ext = mimeType === 'image/png' ? 'png' : 'jpg';
        fd.append('images', {
          uri: asset.uri,
          name: `photo${i}.${ext}`,
          type: mimeType,
        } as any);
      });

      setUploadMsg('Procesando producto...');
      await productsService.create(fd);
      queryClient.invalidateQueries({ queryKey: ['products'] });
      resetForm();
      Alert.alert(
        '¡Producto publicado!',
        'Tu producto ya está disponible en el catálogo.',
        [{ text: 'Ver mis productos', onPress: () => router.back() }],
      );
    } catch (err: unknown) {
      console.error('[AddProduct] submit failed:', err);
      setError(extractApiError(err));
    } finally {
      setSubmitting(false);
      setUploadMsg(null);
    }
  };

  // System brand ("Otros") is shown last as "Other" option
  const regularBrands = brands.filter(b => !b.isSystemBrand);
  const systemBrand = brands.find(b => b.isSystemBrand) ?? null;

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
          <Text style={styles.photoDimHint}>
            Al elegir la foto podrás acercarla, alejarla y encuadrarla antes de subirla
          </Text>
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
            style={inputStyle('name')}
            placeholder="Ej. Ferrari F40, Mustang GTD, Skyline GT-R..."
            placeholderTextColor={Colors.textLight}
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused('name')}
            onBlur={() => setFocused(null)}
          />
          <Text style={styles.fieldHint}>
            Ej. Ferrari F40, Ford Mustang GTD, Nissan Skyline GT-R 33, etc.
          </Text>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Marca</Text>
          <TextInput
            style={inputStyle('model')}
            placeholder="Ej. Hot Wheels, Matchbox, Bburago..."
            placeholderTextColor={Colors.textLight}
            value={model}
            onChangeText={setModel}
            onFocus={() => setFocused('model')}
            onBlur={() => setFocused(null)}
          />
          <Text style={styles.fieldHint}>
            Ej. Hot Wheels, Matchbox, Bburago, etc.
          </Text>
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
              onChangeText={t => setPrice(sanitizePriceInput(t))}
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
          <Text style={styles.fieldHint}>
            Ej. Hot Wheels, Matchbox, Bburago, etc.
          </Text>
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
              <>
                <ActivityIndicator size="small" color={Colors.primaryDark} />
                <Text style={[styles.submitText, { fontSize: 13 }]}>
                  {uploadMsg ?? 'Publicando...'}
                </Text>
              </>
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={18} color={Colors.primaryDark} />
                <Text style={styles.submitText}>Publicar Producto</Text>
              </>
            )}
          </Pressable>
        </Animated.View>

        <TouchableOpacity
          style={[styles.cancelBtn, submitting && styles.submitBtnDisabled]}
          onPress={handleCancel}
          disabled={submitting}
          activeOpacity={0.7}
        >
          <Ionicons name="trash-outline" size={16} color={Colors.textSecondary} />
          <Text style={styles.cancelBtnText}>Cancelar y limpiar formulario</Text>
        </TouchableOpacity>
      </ScrollView>

      <ImagePickerSheet
        visible={showPickerSheet}
        title="Añadir foto del producto"
        onGallery={handlePhotoGallery}
        onCamera={handlePhotoCamera}
        onClose={() => setShowPickerSheet(false)}
      />

      {/* Brand picker bottom sheet */}
      <Modal visible={pickerVisible} animationType="slide" transparent statusBarTranslucent>
        <View style={styles.overlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={() => setPickerVisible(false)}
            activeOpacity={1}
          />
          <View style={[styles.sheet, { maxHeight: SCREEN_H * 0.78, paddingBottom: insets.bottom + 8 }]}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Selecciona una marca</Text>
              <TouchableOpacity
                onPress={() => setPickerVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={22} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>
            {brands.length === 0 ? (
              <View style={styles.noBrands}>
                <Text style={styles.noBrandsText}>No hay marcas disponibles</Text>
              </View>
            ) : (
              <FlatList
                data={regularBrands}
                keyExtractor={b => b._id}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.brandRow, selectedBrand?._id === item._id && styles.brandRowActive]}
                    onPress={() => { setSelectedBrand(item); setPickerVisible(false); }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.brandRowText, selectedBrand?._id === item._id && styles.brandRowTextActive]}>
                      {item.name}
                    </Text>
                    {selectedBrand?._id === item._id && (
                      <Ionicons name="checkmark" size={18} color={Colors.accent} />
                    )}
                  </TouchableOpacity>
                )}
                ItemSeparatorComponent={() => <View style={styles.separator} />}
                ListFooterComponent={
                  systemBrand ? (
                    <>
                      <View style={styles.separator} />
                      <TouchableOpacity
                        style={[styles.brandRow, selectedBrand?.isSystemBrand === true && styles.brandRowActive]}
                        onPress={() => { setSelectedBrand(systemBrand); setPickerVisible(false); }}
                        activeOpacity={0.7}
                      >
                        <Text style={[styles.brandRowText, styles.brandRowOther, selectedBrand?.isSystemBrand === true && styles.brandRowTextActive]}>
                          Otra marca / No está en la lista
                        </Text>
                        {selectedBrand?.isSystemBrand === true && (
                          <Ionicons name="checkmark" size={18} color={Colors.accent} />
                        )}
                      </TouchableOpacity>
                    </>
                  ) : null
                }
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
  inputFocused: { borderColor: Colors.accent, borderWidth: 2 },
  textArea: { height: 110, paddingTop: 12 },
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

  // ── Brand bottom sheet ────────────────────────────────────────────────────
  overlay: {
    flex: 1,
    backgroundColor: Colors.overlay,
    justifyContent: 'flex-end',
  },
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
  brandRowText: { fontSize: 15, color: Colors.textPrimary, flex: 1 },
  brandRowTextActive: { fontWeight: '700', color: Colors.primaryDark },
  brandRowOther: { fontStyle: 'italic', color: Colors.textSecondary },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: 0 },
  noBrands: { padding: 40, alignItems: 'center' },
  noBrandsText: { fontSize: 14, color: Colors.textSecondary },
});
