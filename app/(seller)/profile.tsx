import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
  Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../src/constants/colors';
import { ImagePickerSheet } from '../../src/components/ui/ImagePickerSheet';
import { useAuthStore, UserStoreInfo, User } from '../../src/store/authStore';
import { storesService, StoreInfo } from '../../src/services/stores.service';
import { productsService } from '../../src/services/products.service';
import { usersService } from '../../src/services/users.service';
import { suggestionsService } from '../../src/services/suggestions.service';
import { useContext } from 'react';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { formatMemberSince } from '../../src/utils/formatDate';
import { useAuth, hydrateUserProfile } from '../../src/hooks/useAuth';
import { extractApiError } from '../../src/utils/extractApiError';

const { width } = Dimensions.get('window');

// ─── Store edit modal ─────────────────────────────────────────────────────────

function StoreEditModal({
  initialData,
  onClose,
  onSaved,
}: {
  initialData?: UserStoreInfo | null;
  onClose: () => void;
  onSaved: (info: StoreInfo) => void;
}) {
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

  const f = (field: string) => [
    sm.input,
    focused === field && sm.inputFocused,
  ];

  const pickBanner = () => setShowBannerSheet(true);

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
      console.error('[seller/StoreEditModal] save failed:', err);
      setError(extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const bannerUri = banner ? banner.uri : initialData?.bannerImage ?? null;

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[sm.container, { paddingTop: insets.top }]}>
        <View style={sm.header}>
          <TouchableOpacity onPress={onClose} style={sm.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={sm.headerTitle}>Editar tienda</Text>
          <View style={{ width: 34 }} />
        </View>

        <ImagePickerSheet
          visible={showBannerSheet}
          title="Imagen de la tienda"
          onGallery={handleBannerGallery}
          onCamera={handleBannerCamera}
          onClose={() => setShowBannerSheet(false)}
        />

        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={[sm.scroll, { paddingBottom: insets.bottom + 32 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {error ? (
              <View style={sm.errorBox}>
                <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                <Text style={sm.errorText}>{error}</Text>
              </View>
            ) : null}

            <TouchableOpacity style={sm.bannerPicker} onPress={pickBanner} activeOpacity={0.85}>
              {bannerUri ? (
                <Image source={{ uri: bannerUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              ) : (
                <View style={sm.bannerEmpty}>
                  <Ionicons name="image-outline" size={32} color={Colors.textLight} />
                  <Text style={sm.bannerEmptyText}>Imagen de la tienda (opcional)</Text>
                </View>
              )}
              <View style={sm.bannerBadge}>
                <Ionicons name="camera" size={14} color="#fff" />
                <Text style={sm.bannerBadgeText}>{bannerUri ? 'Cambiar' : 'Agregar'}</Text>
              </View>
            </TouchableOpacity>
            <Text style={sm.bannerHint}>Recomendado: 1200 × 400 px (3:1) · JPG/PNG · Máx 5 MB</Text>

            <View style={sm.fieldGroup}>
              <Text style={sm.label}>Nombre de la tienda *</Text>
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

            <View style={sm.fieldGroup}>
              <Text style={sm.label}>WhatsApp</Text>
              <View style={[sm.inputRow, focused === 'whatsapp' && sm.inputFocused]}>
                <Ionicons name="logo-whatsapp" size={18} color={focused === 'whatsapp' ? Colors.whatsapp : Colors.textLight} />
                <TextInput
                  style={sm.inputRowText}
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

            <View style={sm.fieldGroup}>
              <Text style={sm.label}>Instagram <Text style={sm.optional}>(opcional)</Text></Text>
              <View style={[sm.inputRow, focused === 'instagram' && sm.inputFocused]}>
                <Ionicons name="logo-instagram" size={18} color={focused === 'instagram' ? '#E1306C' : Colors.textLight} />
                <TextInput
                  style={sm.inputRowText}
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

            <View style={sm.fieldGroup}>
              <Text style={sm.label}>Descripción <Text style={sm.optional}>(opcional)</Text></Text>
              <TextInput
                style={[sm.input, sm.textArea, focused === 'desc' && sm.inputFocused]}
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
              style={[sm.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.primaryDark} />
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color={Colors.primaryDark} />
                  <Text style={sm.saveBtnText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const sm = StyleSheet.create({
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

// ─── Profile edit modal ───────────────────────────────────────────────────────

function ProfileEditModal({
  initialName,
  initialEmail,
  initialWhatsapp,
  initialAvatar,
  onClose,
  onSaved,
}: {
  initialName: string;
  initialEmail: string;
  initialWhatsapp: string;
  initialAvatar?: string;
  onClose: () => void;
  onSaved: (updated: User) => void;
}) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [avatar, setAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [sourcePicker, setSourcePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);
  const [focused, setFocused] = useState<string | null>(null);

  useEffect(() => {
    if (status?.type !== 'success') return;
    const t = setTimeout(() => onClose(), 1600);
    return () => clearTimeout(t);
  }, [status]);

  const pickFromGallery = async () => {
    setSourcePicker(false);
    const { status: perm } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (perm !== 'granted') return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!r.canceled && r.assets[0]) setAvatar(r.assets[0]);
  };

  const pickFromCamera = async () => {
    setSourcePicker(false);
    const { status: perm } = await ImagePicker.requestCameraPermissionsAsync();
    if (perm !== 'granted') return;
    const r = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.85 });
    if (!r.canceled && r.assets[0]) setAvatar(r.assets[0]);
  };

  const handleSave = async () => {
    if (!name.trim()) { setStatus({ type: 'error', msg: 'El nombre no puede estar vacío.' }); return; }
    const waDigits = whatsapp.replace(/\D/g, '');
    if (!waDigits || waDigits.length < 7 || waDigits.length > 15) {
      setStatus({ type: 'error', msg: 'Ingresa un número de WhatsApp válido (ej. +593 99 999 9999).' });
      return;
    }

    setStatus(null);
    setSaving(true);
    try {
      const updated = await usersService.updateMe({
        name: name.trim(),
        email: email.trim() || undefined,
        whatsappNumber: whatsapp.trim(),
        removeAvatar: removeAvatar || undefined,
        avatarUri: removeAvatar ? undefined : avatar?.uri,
        avatarType: avatar?.mimeType ?? undefined,
        avatarName: avatar?.fileName ?? 'avatar.jpg',
      });
      onSaved(updated);
      setStatus({ type: 'success', msg: '¡Perfil actualizado correctamente!' });
    } catch (err) {
      console.error('[seller/ProfileEditModal] save failed:', err);
      setStatus({ type: 'error', msg: extractApiError(err) });
    } finally {
      setSaving(false);
    }
  };

  const avatarUri = removeAvatar ? undefined : (avatar?.uri ?? initialAvatar);

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      <View style={[pm.container, { paddingTop: insets.top }]}>
        <View style={pm.header}>
          <TouchableOpacity onPress={onClose} style={pm.closeBtn}>
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={pm.headerTitle}>Editar perfil</Text>
          <View style={{ width: 34 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={[pm.scroll, { paddingBottom: insets.bottom + 32 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Status banner */}
            {status ? (
              <View style={[pm.banner, status.type === 'success' ? pm.bannerSuccess : pm.bannerError]}>
                <Ionicons
                  name={status.type === 'success' ? 'checkmark-circle' : 'alert-circle-outline'}
                  size={16}
                  color={status.type === 'success' ? Colors.success : Colors.error}
                />
                <Text style={[pm.bannerText, { color: status.type === 'success' ? Colors.success : Colors.error }]}>
                  {status.msg}
                </Text>
              </View>
            ) : null}

            {/* Avatar picker */}
            <TouchableOpacity style={pm.avatarWrapper} onPress={() => setSourcePicker(true)} activeOpacity={0.8}>
              {avatarUri ? (
                <Image source={{ uri: avatarUri }} style={pm.avatar} />
              ) : (
                <View style={pm.avatarFallback}>
                  <Ionicons name="person" size={38} color={Colors.white} />
                </View>
              )}
              <View style={pm.avatarBadge}>
                <Ionicons name="camera" size={14} color={Colors.white} />
              </View>
            </TouchableOpacity>
            <Text style={pm.avatarHint}>Toca para cambiar la foto</Text>
            {(initialAvatar || avatar) && !removeAvatar ? (
              <TouchableOpacity onPress={() => { setAvatar(null); setRemoveAvatar(true); }} style={pm.removeAvatarBtn}>
                <Ionicons name="trash-outline" size={13} color={Colors.error} />
                <Text style={pm.removeAvatarText}>Eliminar foto</Text>
              </TouchableOpacity>
            ) : null}

            {/* Nombre */}
            <View style={pm.fieldGroup}>
              <Text style={pm.label}>Nombre *</Text>
              <TextInput
                style={[pm.input, focused === 'name' && pm.inputFocused]}
                value={name}
                onChangeText={setName}
                placeholder="Tu nombre completo"
                placeholderTextColor={Colors.textLight}
                autoCapitalize="words"
                maxLength={60}
                editable={!saving}
                onFocus={() => setFocused('name')}
                onBlur={() => setFocused(null)}
              />
            </View>

            {/* Email */}
            <View style={pm.fieldGroup}>
              <Text style={pm.label}>Email</Text>
              <TextInput
                style={[pm.input, focused === 'email' && pm.inputFocused]}
                value={email}
                onChangeText={setEmail}
                placeholder="tu@email.com"
                placeholderTextColor={Colors.textLight}
                keyboardType="email-address"
                autoCapitalize="none"
                maxLength={100}
                editable={!saving}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
              />
            </View>

            {/* WhatsApp */}
            <View style={pm.fieldGroup}>
              <Text style={pm.label}>Número de WhatsApp *</Text>
              <View style={[pm.inputRow, focused === 'whatsapp' && pm.inputFocused]}>
                <Ionicons
                  name="logo-whatsapp"
                  size={18}
                  color={focused === 'whatsapp' ? Colors.whatsapp : (whatsapp ? Colors.whatsapp : '#E53935')}
                />
                <TextInput
                  style={pm.inputRowText}
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  placeholder="Sin número registrado"
                  placeholderTextColor="#E53935"
                  keyboardType="phone-pad"
                  maxLength={20}
                  editable={!saving}
                  onFocus={() => setFocused('whatsapp')}
                  onBlur={() => setFocused(null)}
                />
              </View>
            </View>

            {/* Save */}
            <TouchableOpacity
              style={[pm.saveBtn, saving && { opacity: 0.6 }]}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color={Colors.primaryDark} />
              ) : (
                <>
                  <Ionicons name="save-outline" size={20} color={Colors.primaryDark} />
                  <Text style={pm.saveBtnText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>

        <ImagePickerSheet
          visible={sourcePicker}
          title="Foto de perfil"
          onGallery={pickFromGallery}
          onCamera={pickFromCamera}
          onClose={() => setSourcePicker(false)}
        />
      </View>
    </Modal>
  );
}

const pm = StyleSheet.create({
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

  banner: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    borderRadius: 10, padding: 12, borderLeftWidth: 3,
  },
  bannerSuccess: { backgroundColor: '#E8F5E9', borderLeftColor: Colors.success },
  bannerError: { backgroundColor: '#FFF0F0', borderLeftColor: Colors.error },
  bannerText: { flex: 1, fontSize: 13 },

  avatarWrapper: { alignSelf: 'center', position: 'relative', marginVertical: 8 },
  avatar: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: Colors.accent },
  avatarFallback: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: Colors.primaryMid, alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: Colors.accent,
  },
  avatarBadge: {
    position: 'absolute', bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: Colors.surface,
  },
  avatarHint: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: -4 },
  removeAvatarBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    alignSelf: 'center', paddingVertical: 4, paddingHorizontal: 10,
  },
  removeAvatarText: { fontSize: 12, color: Colors.error, fontWeight: '600' },

  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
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

  saveBtn: {
    height: 54, backgroundColor: Colors.accent, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 10, marginTop: 8,
    shadowColor: Colors.accent, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 10, elevation: 4,
  },
  saveBtnText: { color: Colors.primaryDark, fontSize: 15, fontWeight: '800' },

  sourceOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sourceSheet: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, paddingBottom: 36, gap: 12,
  },
  sourceTitle: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark, textAlign: 'center', marginBottom: 4 },
  sourceAcceptBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    backgroundColor: Colors.accent, borderRadius: 12, paddingVertical: 14,
  },
  sourceAcceptText: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
  sourceCancelBtn: {
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#CFD8DC', borderRadius: 12, paddingVertical: 14,
  },
  sourceCancelText: { fontSize: 15, color: Colors.primaryDark },
});

// ─── Profile row ──────────────────────────────────────────────────────────────

interface RowProps {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string;
  onPress?: () => void;
  danger?: boolean;
}

function ProfileRow({ icon, label, value, onPress, danger }: RowProps) {
  return (
    <TouchableOpacity
      style={styles.row}
      onPress={onPress}
      activeOpacity={onPress ? 0.75 : 1}
      disabled={!onPress}
    >
      <View style={[styles.rowIcon, danger && styles.rowIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.error : Colors.primaryMid} />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, danger && { color: Colors.error }]}>{label}</Text>
        {value ? <Text style={styles.rowValue} numberOfLines={1}>{value}</Text> : null}
      </View>
      {onPress && (
        <Ionicons name="chevron-forward" size={16} color={danger ? Colors.error : Colors.textLight} />
      )}
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

export default function SellerProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();
  const { logout } = useAuth();
  const [productCount, setProductCount] = useState<number | string>('…');
  const { count: favCount } = useContext(FavoritesContext);
  const [storeEditVisible, setStoreEditVisible] = useState(false);
  const [editVisible, setEditVisible] = useState(false);
  const [suggestionVisible, setSuggestionVisible] = useState(false);
  const [suggestionText, setSuggestionText] = useState('');
  const [sendingSuggestion, setSendingSuggestion] = useState(false);

  const handleSendSuggestion = async () => {
    if (!suggestionText.trim()) return;
    setSendingSuggestion(true);
    try {
      await suggestionsService.create(suggestionText.trim());
      setSuggestionVisible(false);
      setSuggestionText('');
      Alert.alert('¡Gracias!', 'Tu sugerencia fue enviada correctamente.');
    } catch (err) {
      console.error('[seller/suggestion] send failed:', err);
      Alert.alert('No se pudo enviar la sugerencia', extractApiError(err));
    } finally {
      setSendingSuggestion(false);
    }
  };

  const handleProfileSaved = (updated: User) => {
    updateUser({
      name: updated.name,
      avatar: updated.avatar,
      storeInfo: updated.storeInfo as UserStoreInfo | undefined,
    });
  };

  useEffect(() => { hydrateUserProfile(updateUser); }, []);

  useFocusEffect(useCallback(() => {
    productsService
      .getMine()
      .then(res => setProductCount(res.total ?? res.products?.length ?? 0))
      .catch((err) => { console.warn('[seller] product count fetch failed:', err); setProductCount('—'); });
  }, []));

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que quieres cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
      ]
    );
  };

  const handleStoreSaved = (storeInfo: StoreInfo) => {
    updateUser({ storeInfo: storeInfo as UserStoreInfo });
  };

  const initials = user?.name
    ? user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'V';

  const storeInfo = user?.storeInfo;
  const memberSince = formatMemberSince(user?.createdAt);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {storeEditVisible ? (
        <StoreEditModal
          initialData={storeInfo}
          onClose={() => setStoreEditVisible(false)}
          onSaved={handleStoreSaved}
        />
      ) : null}

      {editVisible ? (
        <ProfileEditModal
          initialName={user?.name ?? ''}
          initialEmail={user?.email ?? ''}
          initialWhatsapp={user?.storeInfo?.whatsappNumber ?? ''}
          initialAvatar={user?.avatar}
          onClose={() => setEditVisible(false)}
          onSaved={handleProfileSaved}
        />
      ) : null}

      <Modal visible={suggestionVisible} animationType="slide" transparent onRequestClose={() => setSuggestionVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior="padding">
          <View style={styles.sheetCard}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Enviar sugerencia</Text>
            <TextInput
              style={[styles.input, { height: 110, textAlignVertical: 'top', paddingTop: 12 }]}
              value={suggestionText}
              onChangeText={setSuggestionText}
              placeholder="Cuéntanos qué mejorarías o qué te gustaría ver en la app..."
              placeholderTextColor={Colors.textLight}
              multiline
              maxLength={1000}
              editable={!sendingSuggestion}
            />
            <View style={{ flexDirection: 'row', gap: 12, marginTop: 8 }}>
              <TouchableOpacity style={[styles.cancelBtn]} onPress={() => { setSuggestionVisible(false); setSuggestionText(''); }} disabled={sendingSuggestion}>
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveBtn, sendingSuggestion && { opacity: 0.6 }]} onPress={handleSendSuggestion} disabled={sendingSuggestion}>
                {sendingSuggestion ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveBtnText}>Enviar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.navigate('/(seller)/home' as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="home-outline" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mi Perfil</Text>
        <View style={styles.homeBtn} />
      </View>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Cuenta pausada banner */}
        {(user?.sellerStatus === 'paused' || user?.isActive === false) ? (
          <View style={styles.pausedBanner}>
            <Ionicons name="alert-circle-outline" size={18} color="#791F1F" />
            <Text style={styles.pausedText}>Tu cuenta fue pausada. Contacta al administrador.</Text>
          </View>
        ) : null}

        {/* Avatar */}
        <LinearGradient colors={Colors.headerGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.avatarSection}>
          <TouchableOpacity style={styles.avatarRing} onPress={() => setEditVisible(true)} activeOpacity={0.85}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatarImg} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.avatarEditBadge}>
              <Ionicons name="pencil" size={22} color={Colors.textPrimary} />
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{user?.name ?? 'Vendedor'}</Text>
          <Text style={styles.userEmail}>{user?.email ?? ''}</Text>
          <View style={styles.roleBadge}>
            <Ionicons name="storefront-outline" size={12} color={Colors.accent} />
            <Text style={styles.roleText}>Vendedor</Text>
          </View>
          {storeInfo?.storeName ? (
            <Text style={styles.storeName}>{storeInfo.storeName}</Text>
          ) : null}
          {memberSince ? (
            <Text style={styles.memberSince}>Miembro desde {memberSince}</Text>
          ) : null}
        </LinearGradient>

        {/* Stats strip */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{productCount}</Text>
            <Text style={styles.statLabel}>Mis productos</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{favCount}</Text>
            <Text style={styles.statLabel}>Favoritos</Text>
          </View>
        </View>

        {/* Mi tienda section */}
        <Text style={styles.sectionTitle}>Mi Tienda</Text>
        <View style={styles.card}>
          <ProfileRow
            icon="storefront-outline"
            label="Información de la tienda"
            value={storeInfo?.storeName ?? 'Configurar tienda'}
            onPress={() => setStoreEditVisible(true)}
          />
          {storeInfo?.whatsappNumber ? (
            <>
              <View style={styles.rowDivider} />
              <ProfileRow
                icon="logo-whatsapp"
                label="WhatsApp"
                value={storeInfo.whatsappNumber}
              />
            </>
          ) : null}
        </View>
        <View style={styles.storeQuickActions}>
          <TouchableOpacity
            style={styles.storeQuickBtn}
            onPress={() => router.push(`/store/${user?.id}` as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="eye-outline" size={15} color={Colors.primaryMid} />
            <Text style={styles.storeQuickBtnText}>Ver tienda</Text>
          </TouchableOpacity>
          <View style={styles.storeQuickDivider} />
          <TouchableOpacity
            style={styles.storeQuickBtn}
            onPress={() => router.push(`/store-catalogs/${user?.id}` as any)}
            activeOpacity={0.8}
          >
            <Ionicons name="albums-outline" size={15} color={Colors.primaryMid} />
            <Text style={styles.storeQuickBtnText}>Ver catálogos</Text>
          </TouchableOpacity>
        </View>

        {/* Info section */}
        <Text style={styles.sectionTitle}>Información Personal</Text>
        <View style={styles.card}>
          <ProfileRow
            icon="person-outline"
            label="Nombre"
            value={user?.name ?? '—'}
            onPress={() => setEditVisible(true)}
          />
          <View style={styles.rowDivider} />
          <ProfileRow icon="mail-outline" label="Email" value={user?.email ?? '—'} />
        </View>

        {/* Account section */}
        <Text style={styles.sectionTitle}>Cuenta</Text>
        <View style={styles.card}>
          <ProfileRow
            icon="cube-outline"
            label="Mis productos"
            onPress={() => router.push('/(seller)/my-products')}
          />
          <View style={styles.rowDivider} />
          <ProfileRow
            icon="heart-outline"
            label="Favoritos"
            onPress={() => router.push('/(seller)/favorites')}
          />
        </View>

        {/* Sugerencias */}
        <View style={styles.card}>
          <ProfileRow
            icon="chatbubble-ellipses-outline"
            label="Enviar sugerencia"
            onPress={() => setSuggestionVisible(true)}
          />
        </View>

        {/* Logout */}
        <View style={[styles.card, { marginTop: 8 }]}>
          <ProfileRow
            icon="log-out-outline"
            label="Cerrar sesión"
            onPress={handleLogout}
            danger
          />
        </View>
      </ScrollView>
      </KeyboardAvoidingView>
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
  scroll: { padding: 16, gap: 12 },

  avatarSection: {
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
    gap: 8,
    borderRadius: 22,
    overflow: 'hidden',
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: Colors.accent,
    marginBottom: 4,
    position: 'relative',
  },
  avatarEditBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFD54F',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: 76,
    height: 76,
    borderRadius: 38,
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: Colors.white },
  userName: { fontSize: Math.min(width * 0.05, 20), fontWeight: '800', color: Colors.white },
  userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.65)' },
  storeName: { fontSize: 13, color: 'rgba(255,255,255,0.5)', fontStyle: 'italic' },
  memberSince: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontStyle: 'italic', marginTop: 2 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(240,172,0,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(240,172,0,0.40)',
    marginTop: 4,
  },
  roleText: { fontSize: 11, fontWeight: '700', color: Colors.accent },

  pausedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FCEBEB',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderLeftColor: '#791F1F',
  },
  pausedText: { flex: 1, fontSize: 13, fontWeight: '600', color: '#791F1F', lineHeight: 18 },

  statsRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statItem: { flex: 1, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  statLabel: { fontSize: 11, color: Colors.textSecondary },
  statDivider: { width: 1, backgroundColor: Colors.border },

  sectionTitle: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary, marginTop: 4, marginLeft: 4 },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    gap: 12,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconDanger: { backgroundColor: '#FFF0F0' },
  rowContent: { flex: 1 },
  rowLabel: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  rowValue: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  rowDivider: { height: 1, backgroundColor: Colors.divider, marginLeft: 60 },
  storeQuickActions: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  storeQuickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
  },
  storeQuickDivider: { width: 1, backgroundColor: Colors.divider },
  storeQuickBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheetCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 24, paddingBottom: 36, gap: 14,
  },
  sheetHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 6 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  input: {
    height: 50, backgroundColor: Colors.background, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 14,
    fontSize: 15, color: Colors.textPrimary,
  },
  cancelBtn: {
    flex: 1, height: 48, borderRadius: 12, borderWidth: 1.5,
    borderColor: Colors.border, alignItems: 'center', justifyContent: 'center',
  },
  cancelBtnText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  saveBtn: {
    flex: 1, height: 48, borderRadius: 12,
    backgroundColor: Colors.accent, alignItems: 'center', justifyContent: 'center',
  },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: Colors.primaryDark },
});
