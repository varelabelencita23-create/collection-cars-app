import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/colors';
import { ImagePickerSheet } from '../ui/ImagePickerSheet';
import { storesService, StoreInfo } from '../../services/stores.service';
import type { UserStoreInfo } from '../../store/authStore';
import { extractApiError } from '../../utils/extractApiError';

interface Props {
  initialData?: UserStoreInfo | null;
  onClose: () => void;
  onSaved: (info: StoreInfo) => void;
}

export function StoreEditModal({ initialData, onClose, onSaved }: Props) {
  const insets = useSafeAreaInsets();
  const [storeName, setStoreName] = useState(initialData?.storeName ?? '');
  const [whatsapp, setWhatsapp] = useState(initialData?.whatsappNumber ?? '');
  const [instagram, setInstagram] = useState(initialData?.instagramUrl ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');
  const [banner, setBanner] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [showBannerSheet, setShowBannerSheet] = useState(false);

  const f = (field: string) => [styles.input, focused === field && styles.inputFocused];

  const handleBannerGallery = async () => {
    setShowBannerSheet(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!r.canceled && r.assets[0]) setBanner(r.assets[0]);
  };

  const handleBannerCamera = async () => {
    setShowBannerSheet(false);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') return;
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!r.canceled && r.assets[0]) setBanner(r.assets[0]);
  };

  const handleSave = async () => {
    if (!storeName.trim()) { setError('El nombre de la tienda es obligatorio.'); return; }
    if (whatsapp.trim()) {
      const digits = whatsapp.replace(/\D/g, '');
      if (digits.length < 7 || digits.length > 15) {
        setError('Ingresa un número de WhatsApp válido (ej. +593 99 999 9999).');
        return;
      }
    }
    setError(null);
    setSaving(true);
    try {
      const updated = await storesService.updateMyStore({
        storeName: storeName.trim(),
        description: description.trim(),
        whatsappNumber: whatsapp.trim(),
        instagramUrl: instagram.trim(),
        bannerUri: banner?.uri,
        bannerType: banner?.mimeType ?? undefined,
        bannerName: banner?.fileName ?? 'banner.jpg',
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      console.error('[StoreEditModal] save failed:', err);
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const bannerUri = banner ? banner.uri : initialData?.bannerImage ?? null;

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar tienda</Text>
          <View style={{ width: 34 }} />
        </View>

        <ImagePickerSheet
          visible={showBannerSheet}
          title="Imagen de la tienda"
          onGallery={handleBannerGallery}
          onCamera={handleBannerCamera}
          onClose={() => setShowBannerSheet(false)}
        />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {error ? (
              <View style={styles.errorBox}>
                <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={styles.bannerPicker} onPress={() => setShowBannerSheet(true)} activeOpacity={0.85}>
              {bannerUri ? (
                <Image source={{ uri: bannerUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <View style={styles.bannerEmpty}>
                  <Ionicons name="image-outline" size={32} color={Colors.textLight} />
                  <Text style={styles.bannerEmptyText}>Imagen de la tienda (opcional)</Text>
                </View>
              )}
              <View style={styles.bannerBadge}>
                <Ionicons name="camera" size={14} color="#fff" />
                <Text style={styles.bannerBadgeText}>{bannerUri ? 'Cambiar' : 'Agregar'}</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.bannerHint}>Recomendado: 1200 × 400 px · JPG/PNG · Máx 5 MB</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nombre de la tienda *</Text>
              <TextInput
                style={f('storeName')}
                value={storeName}
                onChangeText={setStoreName}
                placeholder="ej. Skyline Collectibles"
                placeholderTextColor={Colors.textLight}
                editable={!saving}
                onFocus={() => setFocused('storeName')}
                onBlur={() => setFocused(null)}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>WhatsApp</Text>
              <View style={[styles.inputRow, focused === 'whatsapp' && styles.inputFocused]}>
                <Ionicons
                  name="logo-whatsapp"
                  size={18}
                  color={focused === 'whatsapp' ? Colors.whatsapp : Colors.textLight}
                />
                <TextInput
                  style={styles.inputRowText}
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  placeholder="+593 99 999 9999"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="phone-pad"
                  editable={!saving}
                  onFocus={() => setFocused('whatsapp')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Instagram <Text style={styles.optional}>(opcional)</Text></Text>
              <View style={[styles.inputRow, focused === 'instagram' && styles.inputFocused]}>
                <Ionicons
                  name="logo-instagram"
                  size={18}
                  color={focused === 'instagram' ? '#E1306C' : Colors.textLight}
                />
                <TextInput
                  style={styles.inputRowText}
                  value={instagram}
                  onChangeText={setInstagram}
                  placeholder="https://instagram.com/tutienda"
                  placeholderTextColor={Colors.textLight}
                  autoCapitalize="none"
                  editable={!saving}
                  onFocus={() => setFocused('instagram')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Descripción <Text style={styles.optional}>(opcional)</Text></Text>
              <TextInput
                style={[styles.input, styles.textArea, focused === 'desc' && styles.inputFocused]}
                value={description}
                onChangeText={setDescription}
                placeholder="Cuéntanos sobre tu tienda y lo que vendes..."
                placeholderTextColor={Colors.textLight}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!saving}
                onFocus={() => setFocused('desc')}
                onBlur={() => setFocused(null)}
              />
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.primaryDark} />
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color={Colors.primaryDark} />
                  <Text style={styles.saveBtnText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
  errorBox: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: '#FFF0F0', borderRadius: 10, padding: 12,
    borderLeftWidth: 3, borderLeftColor: Colors.error,
  },
  errorText: { flex: 1, fontSize: 13, color: Colors.error },
  bannerPicker: {
    height: 130, borderRadius: 14, backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.border, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  bannerEmpty: { alignItems: 'center', gap: 6 },
  bannerEmptyText: { fontSize: 13, color: Colors.textLight },
  bannerHint: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  bannerBadge: {
    position: 'absolute', bottom: 8, right: 8,
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 8,
    paddingHorizontal: 10, paddingVertical: 5,
  },
  bannerBadgeText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  optional: { fontWeight: '400', color: Colors.textSecondary },
  input: {
    height: 50, backgroundColor: Colors.surface, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, fontSize: 14, color: Colors.textPrimary,
  },
  inputFocused: { borderColor: Colors.accent, borderWidth: 2 },
  inputRow: {
    height: 50, backgroundColor: Colors.surface, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  inputRowText: { flex: 1, fontSize: 14, color: Colors.textPrimary, height: '100%' },
  textArea: { height: 110, paddingTop: 12 },
  saveBtn: {
    height: 54, backgroundColor: Colors.accent, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, marginTop: 8,
    shadowColor: Colors.accent, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  saveBtnText: { color: Colors.primaryDark, fontSize: 15, fontWeight: '800' },
});
