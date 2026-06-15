import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  StatusBar,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../src/constants/colors';
import { ImagePickerSheet } from '../../src/components/ui/ImagePickerSheet';
import { useAuth, hydrateUserProfile } from '../../src/hooks/useAuth';
import { useAuthStore } from '../../src/store/authStore';
import { usersService } from '../../src/services/users.service';
import { formatMemberSince } from '../../src/utils/formatDate';
import { suggestionsService } from '../../src/services/suggestions.service';
import { extractApiError } from '../../src/utils/extractApiError';

const { width } = Dimensions.get('window');

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  badge?: string;
  soon?: boolean;
}

function SettingRow({ icon, title, subtitle, onPress, danger = false, badge, soon = false }: SettingRowProps) {
  return (
    <TouchableOpacity
      style={[styles.settingRow, soon && { opacity: 0.45 }]}
      onPress={soon ? undefined : onPress}
      activeOpacity={soon ? 1 : 0.72}
      disabled={soon}
    >
      <View style={[styles.settingIconWrap, danger && styles.settingIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.error : Colors.white} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, danger && styles.settingDangerText]}>{title}</Text>
        {subtitle ? <Text style={styles.settingSubtitle}>{subtitle}</Text> : null}
      </View>
      {soon ? (
        <View style={styles.soonBadge}>
          <Text style={styles.soonBadgeText}>Próximamente</Text>
        </View>
      ) : badge ? (
        <View style={styles.settingBadge}>
          <Text style={styles.settingBadgeText}>{badge}</Text>
        </View>
      ) : (
        <Ionicons name="chevron-forward" size={16} color={danger ? Colors.error : Colors.primaryLight} />
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();
  const { logout } = useAuth();

  const [editVisible, setEditVisible] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAvatar, setEditAvatar] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPickerSheet, setShowPickerSheet] = useState(false);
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
      console.error('[buyer/suggestion] send failed:', err);
      Alert.alert('No se pudo enviar la sugerencia', extractApiError(err));
    } finally {
      setSendingSuggestion(false);
    }
  };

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

  const openEdit = () => {
    setEditName(user?.name ?? '');
    setEditEmail(user?.email ?? '');
    setEditPhone(user?.phone ?? '');
    setEditAvatar(null);
    setRemoveAvatar(false);
    setEditVisible(true);
  };

  const pickAvatar = () => setShowPickerSheet(true);

  const handlePickGallery = async () => {
    setShowPickerSheet(false);
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permitir acceso a la galería para cambiar la foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) setEditAvatar(result.assets[0]);
  };

  const handlePickCamera = async () => {
    setShowPickerSheet(false);
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permitir acceso a la cámara para tomar una foto.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!result.canceled && result.assets[0]) setEditAvatar(result.assets[0]);
  };

  const handleSave = async () => {
    if (!editName.trim()) {
      Alert.alert('Error', 'El nombre no puede estar vacío.');
      return;
    }
    setSaving(true);
    try {
      const cleanPhone = editPhone.trim() ? editPhone.replace(/\D/g, '') : undefined;
      const updated = await usersService.updateMe({
        name: editName.trim(),
        email: editEmail.trim() || undefined,
        phone: cleanPhone,
        removeAvatar: removeAvatar || undefined,
        avatarUri: removeAvatar ? undefined : editAvatar?.uri,
        avatarType: editAvatar?.mimeType ?? undefined,
        avatarName: editAvatar?.fileName ?? 'avatar.jpg',
      });
      updateUser({ name: updated.name, email: updated.email, avatar: updated.avatar, phone: updated.phone });
      setEditVisible(false);
      Alert.alert('¡Perfil actualizado!', 'Los cambios se guardaron correctamente.');
    } catch (err) {
      console.error('[buyer/profile] save failed:', err);
      Alert.alert('No se pudo guardar', extractApiError(err));
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => { hydrateUserProfile(updateUser); }, []);

  const memberSince = formatMemberSince(user?.createdAt);
  const sellerStatus = user?.sellerStatus;

  const currentAvatarUri = removeAvatar ? null : (editAvatar ? editAvatar.uri : (user?.avatar ?? null));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <LinearGradient
        colors={Colors.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.navigate('/(buyer)/home' as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="home-outline" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Perfil</Text>
        <View style={styles.homeBtn} />
      </LinearGradient>

      {/* Suggestion modal */}
      <Modal visible={suggestionVisible} animationType="slide" transparent onRequestClose={() => setSuggestionVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Enviar sugerencia</Text>
            <TextInput
              style={[styles.inputField, { height: 110, textAlignVertical: 'top', paddingTop: 12 }]}
              value={suggestionText}
              onChangeText={setSuggestionText}
              placeholder="Cuéntanos qué mejorarías o qué te gustaría ver en la app..."
              placeholderTextColor={Colors.textLight}
              multiline
              maxLength={1000}
              editable={!sendingSuggestion}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity style={styles.modalCancelBtn} onPress={() => { setSuggestionVisible(false); setSuggestionText(''); }} disabled={sendingSuggestion}>
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalSaveBtn, sendingSuggestion && { opacity: 0.6 }]} onPress={handleSendSuggestion} disabled={sendingSuggestion}>
                {sendingSuggestion ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.modalSaveText}>Enviar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit profile modal */}
      <Modal visible={editVisible} animationType="slide" transparent onRequestClose={() => setEditVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ImagePickerSheet
            visible={showPickerSheet}
            title="Foto de perfil"
            onGallery={handlePickGallery}
            onCamera={handlePickCamera}
            onClose={() => setShowPickerSheet(false)}
          />
          <View
            style={styles.modalSheet}
          >
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Editar perfil</Text>

            {/* Avatar picker */}
            <TouchableOpacity style={styles.avatarPicker} onPress={pickAvatar} activeOpacity={0.8}>
              {currentAvatarUri ? (
                <Image source={{ uri: currentAvatarUri }} style={styles.avatarPickerImg} />
              ) : (
                <View style={styles.avatarPickerPlaceholder}>
                  <Ionicons name="person" size={36} color={Colors.white} />
                </View>
              )}
              <View style={styles.avatarPickerBadge}>
                <Ionicons name="camera" size={14} color={Colors.white} />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarPickerHint}>Toca para cambiar la foto</Text>
            {(user?.avatar || editAvatar) && !removeAvatar ? (
              <TouchableOpacity onPress={() => { setEditAvatar(null); setRemoveAvatar(true); }} style={styles.removeAvatarBtn}>
                <Ionicons name="trash-outline" size={13} color={Colors.error} />
                <Text style={styles.removeAvatarText}>Eliminar foto</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.inputLabel}>Nombre</Text>
            <TextInput
              style={styles.inputField}
              value={editName}
              onChangeText={setEditName}
              placeholder="Tu nombre"
              placeholderTextColor={Colors.textLight}
              autoCapitalize="words"
              maxLength={60}
            />

            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.inputField}
              value={editEmail}
              onChangeText={setEditEmail}
              placeholder="tu@email.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              maxLength={100}
            />

            <Text style={styles.inputLabel}>Teléfono</Text>
            <TextInput
              style={styles.inputField}
              value={editPhone}
              onChangeText={setEditPhone}
              placeholder="Ej: +593 99 123 4567"
              placeholderTextColor={Colors.textLight}
              keyboardType="phone-pad"
              maxLength={20}
            />

            {/* Buttons */}
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setEditVisible(false)}
                disabled={saving}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, saving && { opacity: 0.6 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={Colors.textPrimary} />
                ) : (
                  <Text style={styles.modalSaveText}>Guardar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
      >
        {/* Profile card */}
        <LinearGradient
          colors={Colors.headerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <TouchableOpacity style={styles.avatarRing} onPress={openEdit} activeOpacity={0.85}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={38} color={Colors.white} />
              </View>
            )}
            <View style={styles.avatarEditBadge}>
              <Ionicons name="pencil" size={22} color={Colors.textPrimary} />
            </View>
          </TouchableOpacity>

          <Text style={styles.name}>{user?.name ?? 'Usuario'}</Text>
          <Text style={styles.email}>{user?.email ?? ''}</Text>

          <View style={styles.roleBadge}>
            <Ionicons name="person-circle-outline" size={13} color={Colors.accent} />
            <Text style={styles.roleText}>Comprador</Text>
          </View>

          {memberSince ? (
            <Text style={styles.since}>Miembro desde {memberSince}</Text>
          ) : null}
        </LinearGradient>

        {/* Seller CTA — conditional on sellerStatus */}
        {sellerStatus === 'pending' ? (
          <View style={styles.sellerStatusCard}>
            <View style={[styles.sellerStatusIcon, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="time-outline" size={20} color="#D97706" />
            </View>
            <View style={styles.sellerStatusInfo}>
              <Text style={[styles.sellerStatusTitle, { color: '#92400E' }]}>Solicitud en revisión</Text>
              <Text style={styles.sellerStatusSub}>El equipo revisará tu solicitud pronto</Text>
            </View>
          </View>
        ) : sellerStatus === 'rejected' ? (
          <View style={[styles.sellerStatusCard, { borderColor: '#FECACA' }]}>
            <View style={[styles.sellerStatusIcon, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="close-circle-outline" size={20} color={Colors.error} />
            </View>
            <View style={styles.sellerStatusInfo}>
              <Text style={[styles.sellerStatusTitle, { color: Colors.error }]}>Solicitud rechazada</Text>
              <Text style={styles.sellerStatusSub}>Puedes volver a intentarlo</Text>
            </View>
            <TouchableOpacity
              style={styles.retryBtn}
              onPress={() => router.push('/seller-request')}
              activeOpacity={0.8}
            >
              <Text style={styles.retryBtnText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : sellerStatus === 'approved' ? null : (
          <TouchableOpacity
            style={styles.sellerBtn}
            onPress={() => router.push('/seller-request')}
            activeOpacity={0.85}
          >
            <View style={styles.sellerBtnIcon}>
              <Ionicons name="storefront-outline" size={18} color={Colors.accent} />
            </View>
            <View style={styles.sellerBtnInfo}>
              <Text style={styles.sellerBtnTitle}>Convertirte en vendedor</Text>
              <Text style={styles.sellerBtnSub}>Publica tus coleccionables</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.primaryLight} />
          </TouchableOpacity>
        )}

        {/* Account settings */}
        <Text style={styles.sectionLabel}>CONFIGURACIÓN DE CUENTA</Text>
        <View style={styles.settingsGroup}>
          <SettingRow
            icon="person-outline"
            title="Información Personal"
            subtitle="Nombre y foto de perfil"
            onPress={openEdit}
          />
        </View>

        {/* Sugerencias */}
        <View style={styles.settingsGroup}>
          <SettingRow
            icon="chatbubble-ellipses-outline"
            title="Enviar sugerencia"
            subtitle="Ayúdanos a mejorar la app"
            onPress={() => setSuggestionVisible(true)}
          />
        </View>

        {/* Logout */}
        <View style={[styles.settingsGroup, styles.logoutGroup]}>
          <SettingRow
            icon="log-out-outline"
            title="Cerrar sesión"
            onPress={handleLogout}
            danger
          />
        </View>

        <Text style={styles.version}>Cars Collections · v1.0.0</Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
  },
  homeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  scroll: { padding: 16, gap: 14 },

  profileCard: {
    borderRadius: 22,
    alignItems: 'center',
    paddingVertical: 34,
    paddingHorizontal: 24,
    gap: 8,
    shadowColor: Colors.primaryDeep,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.30,
    shadowRadius: 16,
    elevation: 8,
    overflow: 'hidden',
  },
  avatarRing: {
    padding: 3,
    borderRadius: 50,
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
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: Math.min(width * 0.055, 20),
    fontWeight: '800',
    color: Colors.white,
    marginTop: 2,
  },
  email: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.65)',
    marginTop: -4,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(240,172,0,0.40)',
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 5,
    backgroundColor: 'rgba(240,172,0,0.12)',
  },
  roleText: { color: Colors.accent, fontSize: 12, fontWeight: '700', letterSpacing: 0.3 },
  since: { fontSize: 12, color: 'rgba(255,255,255,0.5)', fontStyle: 'italic', marginTop: 4 },

  sellerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  sellerBtnIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerBtnInfo: { flex: 1 },
  sellerBtnTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  sellerBtnSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  sellerStatusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  sellerStatusIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerStatusInfo: { flex: 1 },
  sellerStatusTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  sellerStatusSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  retryBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  retryBtnText: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary },

  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
    marginTop: 4,
    marginLeft: 4,
  },
  settingsGroup: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  logoutGroup: { marginTop: 4 },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 14,
  },
  settingIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingIconDanger: { backgroundColor: '#FDECEA' },
  settingInfo: { flex: 1, gap: 2 },
  settingTitle: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary },
  settingDangerText: { color: Colors.error },
  settingSubtitle: { fontSize: 12, color: Colors.textSecondary },
  settingBadge: {
    backgroundColor: Colors.accent,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  settingBadgeText: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary },
  soonBadge: {
    backgroundColor: '#E8EDF0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#CFD8DC',
  },
  soonBadgeText: { fontSize: 10, fontWeight: '600', color: '#546E7A' },
  rowDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginLeft: 64,
  },
  version: {
    fontSize: 11,
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: 8,
    letterSpacing: 0.3,
  },

  // Edit modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
    gap: 14,
  },
  modalHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 6,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  avatarPicker: {
    alignSelf: 'center',
    position: 'relative',
  },
  avatarPickerImg: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: Colors.accent,
  },
  avatarPickerPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primaryMid,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.accent,
  },
  avatarPickerBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  avatarPickerHint: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: -6,
  },
  removeAvatarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'center',
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  removeAvatarText: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  inputLabel: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  inputField: {
    height: 50,
    backgroundColor: Colors.background,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  modalBtnRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  modalCancelBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  modalSaveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
});
