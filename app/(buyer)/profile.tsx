import React from 'react';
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
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAuth } from '../../src/hooks/useAuth';
import { useAuthStore } from '../../src/store/authStore';
import { formatDateES } from '../../src/utils/formatDate';

const { width } = Dimensions.get('window');

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  danger?: boolean;
  badge?: string;
}

function SettingRow({ icon, title, subtitle, onPress, danger = false, badge }: SettingRowProps) {
  return (
    <TouchableOpacity style={styles.settingRow} onPress={onPress} activeOpacity={0.72}>
      <View style={[styles.settingIconWrap, danger && styles.settingIconDanger]}>
        <Ionicons name={icon} size={18} color={danger ? Colors.error : Colors.white} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, danger && styles.settingDangerText]}>{title}</Text>
        {subtitle ? <Text style={styles.settingSubtitle}>{subtitle}</Text> : null}
      </View>
      {badge ? (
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
  const { user } = useAuthStore();
  const { logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Cerrar sesión',
      '¿Estás seguro de que querés cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Cerrar sesión', style: 'destructive', onPress: logout },
      ]
    );
  };

  const memberSince = user?.createdAt ? formatDateES(user.createdAt) : 'Enero de 2024';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Perfil</Text>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 90 }]}
      >
        {/* Profile card */}
        <View style={styles.profileCard}>
          {/* Avatar with ACCENT ring */}
          <View style={styles.avatarRing}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Ionicons name="person" size={38} color={Colors.white} />
              </View>
            )}
          </View>

          <Text style={styles.name}>{user?.name ?? 'Usuario'}</Text>
          <Text style={styles.email}>{user?.email ?? ''}</Text>

          <View style={styles.roleBadge}>
            <Ionicons name="person-circle-outline" size={13} color={Colors.textPrimary} />
            <Text style={styles.roleText}>Comprador</Text>
          </View>

          <Text style={styles.since}>Miembro desde {memberSince}</Text>
        </View>

        {/* Seller CTA */}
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
            <Text style={styles.sellerBtnSub}>Publicá tus coleccionables</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={Colors.primaryLight} />
        </TouchableOpacity>

        {/* Account settings */}
        <Text style={styles.sectionLabel}>CONFIGURACIÓN DE CUENTA</Text>
        <View style={styles.settingsGroup}>
          <SettingRow
            icon="person-outline"
            title="Información Personal"
            subtitle="Nombre, email, teléfono"
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="notifications-outline"
            title="Notificaciones"
            subtitle="Alertas de productos y mensajes"
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="shield-checkmark-outline"
            title="Seguridad"
            subtitle="Contraseña y verificación"
          />
        </View>

        {/* Personalization */}
        <Text style={styles.sectionLabel}>PERSONALIZACIÓN</Text>
        <View style={styles.settingsGroup}>
          <SettingRow
            icon="location-outline"
            title="Región e Idioma"
            subtitle="Ecuador · Español"
          />
          <View style={styles.rowDivider} />
          <SettingRow
            icon="help-circle-outline"
            title="Asistencia Técnica"
            subtitle="Preguntas frecuentes y contacto"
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

        {/* App version */}
        <Text style={styles.version}>Cars Collections · v1.0.0</Text>
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    alignItems: 'center',
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  scroll: { padding: 16, gap: 14 },

  profileCard: {
    backgroundColor: Colors.headerBg,
    borderRadius: 18,
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    gap: 8,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.accent,
    marginBottom: 4,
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
    backgroundColor: Colors.accent,
    borderRadius: 100,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  roleText: { color: Colors.textPrimary, fontSize: 13, fontWeight: '700' },
  since: { fontSize: 12, color: 'rgba(255,255,255,0.55)', fontStyle: 'italic', marginTop: 2 },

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
});
