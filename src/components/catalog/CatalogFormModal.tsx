import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  FlatList,
  Alert,
  ActivityIndicator,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { productsService, Product } from '../../services/products.service';
import { CatalogSummary } from '../../services/catalogs.service';
import { formatPrice } from '../../utils/formatPrice';

interface Props {
  visible: boolean;
  editing?: CatalogSummary | null;
  saving: boolean;
  onClose: () => void;
  onSave: (formData: FormData) => void;
}

interface BannerAsset {
  uri: string;
  fileName: string;
  type: string;
}

async function pickImage(source: 'library' | 'camera'): Promise<ImagePicker.ImagePickerAsset | null> {
  if (source === 'library') {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permite acceso a la galería para agregar un banner.');
      return null;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
      allowsEditing: true,
      aspect: [16, 9],
    });
    return result.canceled ? null : result.assets[0];
  } else {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permite acceso a la cámara.');
      return null;
    }
    const result = await ImagePicker.launchCameraAsync({ quality: 0.85 });
    return result.canceled ? null : result.assets[0];
  }
}

// ─── Product row ───────────────────────────────────────────────────────────────

function ProductSelectRow({
  product,
  selected,
  onToggle,
}: {
  product: Product;
  selected: boolean;
  onToggle: (id: string) => void;
}) {
  const label = product.title?.trim() || product.model?.trim() || 'Sin título';
  const thumb = product.images?.[0];

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      onPress={() => onToggle(product._id)}
      style={[styles.productRow, selected && styles.productRowSelected]}
    >
      <View style={styles.productThumbWrap}>
        {thumb ? (
          <Image source={{ uri: thumb }} style={styles.productThumb} resizeMode="cover" />
        ) : (
          <View style={styles.productThumbPlaceholder}>
            <Ionicons name="car-outline" size={18} color={Colors.textLight} />
          </View>
        )}
      </View>
      <View style={styles.productInfo}>
        <Text style={styles.productLabel} numberOfLines={2}>{label}</Text>
        <Text style={styles.productPrice}>{formatPrice(product.price)}</Text>
      </View>
      <View style={[styles.checkbox, selected && styles.checkboxSelected]}>
        {selected && <Ionicons name="checkmark" size={14} color="#fff" />}
      </View>
    </TouchableOpacity>
  );
}

// ─── Main modal ────────────────────────────────────────────────────────────────

export function CatalogFormModal({ visible, editing, saving, onClose, onSave }: Props) {
  const insets = useSafeAreaInsets();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bannerAsset, setBannerAsset] = useState<BannerAsset | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Populate fields when editing
  useEffect(() => {
    if (!visible) return;
    if (editing) {
      setTitle(editing.title);
      setDescription(editing.description ?? '');
      setBannerAsset(null);
    } else {
      setTitle('');
      setDescription('');
      setBannerAsset(null);
      setSelectedIds(new Set());
    }
  }, [visible, editing]);

  // Fetch seller's products on open
  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoadingProducts(true);
    productsService
      .getMine()
      .then(({ products: mine }) => {
        if (cancelled) return;
        setProducts(mine);
        // Pre-select editing catalog's products
        if (editing) {
          const existingIds = new Set(
            (editing as unknown as { products?: Array<{ _id: string } | string> }).products
              ?.map((p) => (typeof p === 'string' ? p : p._id)) ?? []
          );
          setSelectedIds(existingIds);
        }
      })
      .catch(() => {
        if (!cancelled) Alert.alert('Error', 'No se pudieron cargar tus productos');
      })
      .finally(() => {
        if (!cancelled) setLoadingProducts(false);
      });

    return () => { cancelled = true; };
  }, [visible, editing]);

  const toggleProduct = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handlePickBanner = useCallback(() => {
    Alert.alert('Banner del catálogo', 'Selecciona la fuente', [
      {
        text: 'Galería',
        onPress: () =>
          pickImage('library').then((asset) => {
            if (!asset) return;
            setBannerAsset({
              uri: asset.uri,
              fileName: asset.fileName ?? `banner_${Date.now()}.jpg`,
              type: asset.mimeType ?? 'image/jpeg',
            });
          }),
      },
      {
        text: 'Cámara',
        onPress: () =>
          pickImage('camera').then((asset) => {
            if (!asset) return;
            setBannerAsset({
              uri: asset.uri,
              fileName: asset.fileName ?? `banner_${Date.now()}.jpg`,
              type: asset.mimeType ?? 'image/jpeg',
            });
          }),
      },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  }, []);

  const resetForm = useCallback(() => {
    if (editing) {
      setTitle(editing.title);
      setDescription(editing.description ?? '');
      setBannerAsset(null);
      const originalIds = new Set(
        (editing as unknown as { products?: Array<{ _id: string } | string> }).products
          ?.map((p) => (typeof p === 'string' ? p : p._id)) ?? []
      );
      setSelectedIds(originalIds);
    } else {
      setTitle('');
      setDescription('');
      setBannerAsset(null);
      setSelectedIds(new Set());
    }
  }, [editing]);

  const formHasData = useCallback(() => {
    if (editing) {
      const originalIds = new Set(
        (editing as unknown as { products?: Array<{ _id: string } | string> }).products
          ?.map((p) => (typeof p === 'string' ? p : p._id)) ?? []
      );
      const sameIds =
        selectedIds.size === originalIds.size &&
        [...selectedIds].every((id) => originalIds.has(id));
      return (
        title !== editing.title ||
        description !== (editing.description ?? '') ||
        bannerAsset !== null ||
        !sameIds
      );
    }
    return title.trim() !== '' || description.trim() !== '' || bannerAsset !== null || selectedIds.size > 0;
  }, [editing, title, description, bannerAsset, selectedIds]);

  const handleCancel = useCallback(() => {
    if (!formHasData()) return;
    Alert.alert(
      editing ? 'Descartar cambios' : 'Cancelar catálogo',
      editing
        ? '¿Descartás los cambios? El catálogo volverá a sus valores originales.'
        : '¿Descartás los datos ingresados? Esta acción no se puede deshacer.',
      [
        { text: 'Seguir editando', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: resetForm },
      ],
    );
  }, [editing, formHasData, resetForm]);

  const handleSave = useCallback(() => {
    if (!title.trim()) {
      Alert.alert('Campo requerido', 'El título del catálogo es obligatorio');
      return;
    }

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('description', description.trim());
    formData.append('productsJson', JSON.stringify(Array.from(selectedIds)));

    if (bannerAsset) {
      formData.append('banner', {
        uri: bannerAsset.uri,
        name: bannerAsset.fileName,
        type: bannerAsset.type,
      } as unknown as Blob);
    }

    onSave(formData);
  }, [title, description, selectedIds, bannerAsset, onSave]);

  // Determine the current banner URI to preview
  const bannerPreviewUri = bannerAsset?.uri ?? (editing?.bannerImage ?? null);

  const selectedCount = selectedIds.size;

  // ── Render sections as FlatList header + footer to avoid nested scroll ───────

  const listHeader = useMemo(
    () => (
      <View>
        {/* Handle */}
        <View style={styles.handle} />

        {/* Header bar */}
        <LinearGradient colors={Colors.headerGradient} style={styles.headerBar}>
          <TouchableOpacity onPress={onClose} style={styles.headerClose}>
            <Ionicons name="close" size={22} color="rgba(255,255,255,0.7)" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {editing ? 'Editar catálogo' : 'Nuevo catálogo'}
          </Text>
          <TouchableOpacity onPress={handleSave} style={styles.headerSave} disabled={saving}>
            {saving ? (
              <ActivityIndicator size="small" color={Colors.accent} />
            ) : (
              <Text style={styles.headerSaveText}>Guardar</Text>
            )}
          </TouchableOpacity>
        </LinearGradient>

        {/* Form fields */}
        <View style={styles.formSection}>
          <Text style={styles.fieldLabel}>Título *</Text>
          <TextInput
            style={styles.input}
            value={title}
            onChangeText={setTitle}
            placeholder="Ej: Autos Ferrari, Hot Wheels Premium…"
            placeholderTextColor={Colors.textLight}
            maxLength={100}
          />

          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Descripción</Text>
          <TextInput
            style={[styles.input, styles.inputMulti]}
            value={description}
            onChangeText={setDescription}
            placeholder="Describe tu catálogo (opcional)"
            placeholderTextColor={Colors.textLight}
            multiline
            numberOfLines={3}
            maxLength={500}
          />

          {/* Banner picker */}
          <Text style={[styles.fieldLabel, { marginTop: 14 }]}>Banner (opcional)</Text>
          <TouchableOpacity onPress={handlePickBanner} style={styles.bannerPicker} activeOpacity={0.8}>
            {bannerPreviewUri ? (
              <>
                <Image source={{ uri: bannerPreviewUri }} style={styles.bannerPreview} resizeMode="cover" />
                <View style={styles.bannerOverlayEdit}>
                  <Ionicons name="camera" size={22} color="#fff" />
                  <Text style={styles.bannerOverlayText}>Cambiar</Text>
                </View>
              </>
            ) : (
              <View style={styles.bannerEmpty}>
                <Ionicons name="image-outline" size={28} color={Colors.textLight} />
                <Text style={styles.bannerEmptyText}>Toca para agregar un banner</Text>
                <Text style={styles.bannerEmptyHint}>Recomendado: 16:9</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Products section header */}
        <View style={styles.productsHeader}>
          <Text style={styles.productsTitle}>Productos del catálogo</Text>
          {selectedCount > 0 && (
            <View style={styles.selectedBadge}>
              <Text style={styles.selectedBadgeText}>{selectedCount} selec.</Text>
            </View>
          )}
        </View>

        {loadingProducts && (
          <View style={styles.loadingProducts}>
            <ActivityIndicator size="small" color={Colors.primaryMid} />
            <Text style={styles.loadingText}>Cargando productos…</Text>
          </View>
        )}

        {!loadingProducts && products.length === 0 && (
          <View style={styles.emptyProducts}>
            <Ionicons name="cube-outline" size={32} color={Colors.textLight} />
            <Text style={styles.emptyProductsText}>Aún no tienes productos publicados</Text>
          </View>
        )}
      </View>
    ),
    [
      editing, saving, title, description, bannerPreviewUri,
      loadingProducts, products.length, selectedCount,
      onClose, handleSave, handlePickBanner,
    ]
  );

  const listFooter = useMemo(
    () => (
      <View style={[styles.footerWrap, { paddingBottom: insets.bottom + 24 }]}>
        <TouchableOpacity
          style={[styles.cancelBtn, saving && { opacity: 0.65 }]}
          onPress={handleCancel}
          disabled={saving}
          activeOpacity={0.7}
        >
          <Ionicons
            name={editing ? 'refresh-outline' : 'trash-outline'}
            size={16}
            color={Colors.textSecondary}
          />
          <Text style={styles.cancelBtnText}>
            {editing ? 'Descartar cambios' : 'Cancelar y limpiar formulario'}
          </Text>
        </TouchableOpacity>
      </View>
    ),
    [insets.bottom, editing, saving, handleCancel]
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView
        style={styles.root}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <FlatList
          data={loadingProducts ? [] : products}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          renderItem={({ item }) => (
            <ProductSelectRow
              product={item}
              selected={selectedIds.has(item._id)}
              onToggle={toggleProduct}
            />
          )}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.listContent}
          style={styles.list}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
  },

  // ── Handle ─────────────────────────────────────────────────────────────────
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.borderLight,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 0,
  },

  // ── Header bar ─────────────────────────────────────────────────────────────
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(196,162,74,0.12)',
  },
  headerClose: { padding: 4 },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  headerSave: { padding: 4, minWidth: 60, alignItems: 'flex-end' },
  headerSaveText: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.accent,
  },

  // ── Form ───────────────────────────────────────────────────────────────────
  formSection: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  inputMulti: {
    minHeight: 80,
    textAlignVertical: 'top',
  },

  // ── Banner picker ──────────────────────────────────────────────────────────
  bannerPicker: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    height: 130,
    backgroundColor: Colors.surfaceElevated,
  },
  bannerPreview: {
    ...StyleSheet.absoluteFillObject,
  },
  bannerOverlayEdit: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10,14,38,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bannerOverlayText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  bannerEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  bannerEmptyText: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  bannerEmptyHint: {
    fontSize: 11,
    color: Colors.textLight,
  },

  // ── Products section ───────────────────────────────────────────────────────
  productsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
  },
  productsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
  selectedBadge: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  selectedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.accent,
  },
  loadingProducts: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  loadingText: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  emptyProducts: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyProductsText: {
    fontSize: 14,
    color: Colors.textLight,
  },

  // ── Product row ────────────────────────────────────────────────────────────
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
    backgroundColor: Colors.surface,
  },
  productRowSelected: {
    backgroundColor: '#EEF1FA',
  },
  productThumbWrap: {
    width: 52,
    height: 52,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  productThumb: { width: '100%', height: '100%' },
  productThumbPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  productInfo: { flex: 1, gap: 3 },
  productLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 17,
  },
  productPrice: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primaryMid,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surface,
  },
  checkboxSelected: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },

  // ── Cancel button ──────────────────────────────────────────────────────────
  footerWrap: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  cancelBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
});
