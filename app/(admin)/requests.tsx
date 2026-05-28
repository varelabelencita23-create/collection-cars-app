import React, { useState, useCallback, useEffect } from 'react';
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
  Dimensions,
  Modal,
  ScrollView,
  Image,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { sellerService } from '../../src/services/seller.service';
import { usersService } from '../../src/services/users.service';
import { extractApiError } from '../../src/utils/extractApiError';
import { formatDateES } from '../../src/utils/formatDate';
import { useFocusEffect, router } from 'expo-router';

const { width, height } = Dimensions.get('window');
const ADMIN_BG = Colors.tabBarBg;
const ADMIN_ACCENT = Colors.accent;

interface SellerRequest {
  _id: string;
  businessName: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  idDocumentUrl?: string;
  productImages?: string[];
  instagramUrl?: string;
  facebookUrl?: string;
  tiktokUrl?: string;
  user?: { _id: string; name: string; email: string; avatar?: string; sellerStatus?: string; isActive?: boolean };
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(dateStr: string): string {
  const ms = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(ms / 60000);
  if (mins < 1) return 'ahora';
  if (mins < 60) return `hace ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `hace ${hrs}h`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'ayer';
  if (days < 30) return `hace ${days}d`;
  return formatDateES(dateStr);
}

function extractHandle(url?: string): string | null {
  if (!url) return null;
  const clean = url.replace(/\/$/, '');
  const part = clean.split('/').pop() ?? '';
  if (!part || part.startsWith('http')) return null;
  return part.startsWith('@') ? part : `@${part}`;
}

const APPROVE_COLOR = '#27AE60';
const REJECT_COLOR = '#E74C3C';

const STATUS_CONFIG = {
  pending: {
    label: 'Revisión pendiente',
    bandBg: ADMIN_ACCENT,
    bandText: ADMIN_BG,
    icon: 'time-outline' as const,
    color: ADMIN_BG,
    badgeBg: '#FFFBEB',
  },
  approved: {
    label: 'Aprobado',
    bandBg: APPROVE_COLOR,
    bandText: '#fff',
    icon: 'checkmark-circle-outline' as const,
    color: APPROVE_COLOR,
    badgeBg: '#E1F5EE',
  },
  rejected: {
    label: 'Rechazado',
    bandBg: REJECT_COLOR,
    bandText: '#fff',
    icon: 'close-circle-outline' as const,
    color: REJECT_COLOR,
    badgeBg: '#FFEBEE',
  },
};

// ─── Zoom image modal ─────────────────────────────────────────────────────────

function ZoomModal({ uri, onClose }: { uri: string; onClose: () => void }) {
  return (
    <Modal visible animationType="fade" transparent statusBarTranslucent>
      <View style={zoom.overlay}>
        <TouchableOpacity
          style={zoom.closeBtn}
          onPress={onClose}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close-circle" size={38} color="#fff" />
        </TouchableOpacity>
        <Image source={{ uri }} style={zoom.image} resizeMode="contain" />
      </View>
    </Modal>
  );
}

const zoom = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: { position: 'absolute', top: 52, right: 16, zIndex: 10 },
  image: { width, height: height * 0.78 },
});

// ─── Detail modal ─────────────────────────────────────────────────────────────

function DetailModal({
  item,
  onClose,
  onApproved,
  onRejected,
  onVendorStateChanged,
}: {
  item: SellerRequest;
  onClose: () => void;
  onApproved: (id: string) => void;
  onRejected: (id: string) => void;
  onVendorStateChanged: (id: string, sellerStatus: string, isActive: boolean) => void;
}) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;
  const [zoomUri, setZoomUri] = useState<string | null>(null);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [acting, setActing] = useState(false);
  const [vendorStatus, setVendorStatus] = useState({
    sellerStatus: item.user?.sellerStatus ?? 'approved',
    isActive: item.user?.isActive !== false,
  });
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!successMsg) return;
    const t = setTimeout(() => setSuccessMsg(null), 2500);
    return () => clearTimeout(t);
  }, [successMsg]);

  const vendorChipCfg = (!vendorStatus.isActive && vendorStatus.sellerStatus !== 'paused')
    ? { label: 'Eliminado', bg: '#FFEBEE', text: REJECT_COLOR, icon: 'close-circle-outline' as const }
    : vendorStatus.sellerStatus === 'paused'
    ? { label: 'Pausado', bg: '#FFF8E1', text: '#E67E22', icon: 'pause-circle-outline' as const }
    : { label: 'Activo', bg: '#E1F5EE', text: APPROVE_COLOR, icon: 'checkmark-circle-outline' as const };

  const productPhotos = item.productImages ?? [];

  const handleApprove = () => {
    Alert.alert(
      'Aprobar solicitud',
      `¿Confirmar la aprobación de "${item.businessName}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aprobar',
          onPress: async () => {
            setActing(true);
            try {
              await sellerService.approveRequest(item._id);
              queryClient.invalidateQueries({ queryKey: ['sellerRequests'] });
              onApproved(item._id);
              onClose();
            } catch (err) {
              console.error('[AdminRequests] approve from modal failed:', err);
              Alert.alert('No se pudo aprobar la solicitud', extractApiError(err));
            } finally {
              setActing(false);
            }
          },
        },
      ],
    );
  };

  const handleReject = async () => {
    setActing(true);
    try {
      await sellerService.rejectRequest(item._id, rejectReason.trim() || undefined);
      queryClient.invalidateQueries({ queryKey: ['sellerRequests'] });
      onRejected(item._id);
      onClose();
    } catch (err) {
      console.error('[AdminRequests] reject from modal failed:', err);
      Alert.alert('No se pudo rechazar la solicitud', extractApiError(err));
    } finally {
      setActing(false);
    }
  };

  const handlePauseSeller = async () => {
    setActing(true);
    try {
      await usersService.pauseSeller(item.user!._id);
      const next = { sellerStatus: 'paused', isActive: false };
      setVendorStatus(next);
      onVendorStateChanged(item._id, next.sellerStatus, next.isActive);
      setSuccessMsg('Vendedor pausado. Sus productos están ocultos.');
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo pausar al vendedor.';
      Alert.alert('Error', msg);
    } finally {
      setActing(false);
    }
  };

  const handleReactivateSeller = async () => {
    setActing(true);
    try {
      await usersService.reactivateSeller(item.user!._id);
      const next = { sellerStatus: 'approved', isActive: true };
      setVendorStatus(next);
      onVendorStateChanged(item._id, next.sellerStatus, next.isActive);
      setSuccessMsg('Vendedor reactivado. Sus productos son visibles.');
    } catch (err: any) {
      const msg = err?.response?.data?.message ?? 'No se pudo reactivar al vendedor.';
      Alert.alert('Error', msg);
    } finally {
      setActing(false);
    }
  };

  const handleDeleteSeller = () => {
    Alert.alert(
      'Eliminar vendedor',
      `¿Eliminar permanentemente a "${item.businessName}" y todos sus productos? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setActing(true);
            try {
              await usersService.degradeSeller(item.user!._id);
              const next = { sellerStatus: 'approved', isActive: false };
              setVendorStatus(next);
              onVendorStateChanged(item._id, next.sellerStatus, next.isActive);
              setSuccessMsg('Vendedor y productos eliminados.');
            } catch (err: any) {
              const msg = err?.response?.data?.message ?? 'No se pudo eliminar al vendedor.';
              Alert.alert('Error', msg);
            } finally {
              setActing(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Modal visible animationType="slide" statusBarTranslucent>
      {zoomUri ? <ZoomModal uri={zoomUri} onClose={() => setZoomUri(null)} /> : null}

      <View style={[det.container, { paddingTop: insets.top }]}>
        <View style={det.header}>
          <TouchableOpacity
            onPress={onClose}
            style={det.closeBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={22} color="#fff" />
          </TouchableOpacity>
          <Text style={det.headerTitle} numberOfLines={1}>{item.businessName}</Text>
          <View style={[det.statusBadge, { backgroundColor: cfg.badgeBg, borderColor: cfg.color }]}>
            <Ionicons name={cfg.icon} size={12} color={cfg.color} />
            <Text style={[det.statusText, { color: cfg.color }]}>{cfg.label}</Text>
          </View>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior="padding"
        >
          <ScrollView
            contentContainerStyle={[det.scroll, { paddingBottom: insets.bottom + 130 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {item.idDocumentUrl ? (
              <View style={det.section}>
                <Text style={det.sectionTitle}>Cédula / DNI</Text>
                <TouchableOpacity
                  onPress={() => setZoomUri(item.idDocumentUrl!)}
                  activeOpacity={0.88}
                  style={{ position: 'relative' }}
                >
                  <Image
                    source={{ uri: item.idDocumentUrl }}
                    style={det.cedulaImg}
                    resizeMode="cover"
                  />
                  <View style={det.zoomHint}>
                    <Ionicons name="search-outline" size={13} color="#fff" />
                    <Text style={det.zoomHintText}>Toca para ampliar</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : null}

            {productPhotos.length > 0 ? (
              <View style={det.section}>
                <Text style={det.sectionTitle}>Fotos de productos</Text>
                <View style={det.photoRow}>
                  {productPhotos.map((uri, i) => (
                    <TouchableOpacity
                      key={uri}
                      onPress={() => setZoomUri(uri)}
                      activeOpacity={0.88}
                      style={det.photoWrap}
                    >
                      <Image source={{ uri }} style={det.productPhoto} resizeMode="cover" />
                      <Text style={det.photoLabel}>Foto {i + 1}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : null}

            {(item.instagramUrl || item.facebookUrl || item.tiktokUrl) ? (
              <View style={det.section}>
                <Text style={det.sectionTitle}>Redes sociales</Text>
                {item.instagramUrl ? (
                  <View style={det.socialRow}>
                    <Ionicons name="logo-instagram" size={20} color="#E1306C" />
                    <Text style={det.socialText} numberOfLines={1}>{item.instagramUrl}</Text>
                  </View>
                ) : null}
                {item.facebookUrl ? (
                  <View style={det.socialRow}>
                    <Ionicons name="logo-facebook" size={20} color="#1877F2" />
                    <Text style={det.socialText} numberOfLines={1}>{item.facebookUrl}</Text>
                  </View>
                ) : null}
                {item.tiktokUrl ? (
                  <View style={det.socialRow}>
                    <View style={det.tiktokBadge}>
                      <Ionicons name="logo-tiktok" size={13} color="#000000" />
                    </View>
                    <Text style={det.socialText} numberOfLines={1}>{item.tiktokUrl}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={det.section}>
              <Text style={det.sectionTitle}>Información de contacto</Text>
              <View style={det.infoRow}>
                <Ionicons name="person-outline" size={16} color={Colors.textSecondary} />
                <Text style={det.infoText}>{item.contactName}</Text>
              </View>
              <View style={det.infoRow}>
                <Ionicons name="mail-outline" size={16} color={Colors.textSecondary} />
                <Text style={det.infoText}>{item.contactEmail}</Text>
              </View>
              {item.contactPhone ? (
                <View style={det.infoRow}>
                  <Ionicons name="call-outline" size={16} color={Colors.textSecondary} />
                  <Text style={det.infoText}>{item.contactPhone}</Text>
                </View>
              ) : null}
              <View style={det.infoRow}>
                <Ionicons name="calendar-outline" size={16} color={Colors.textSecondary} />
                <Text style={det.infoText}>
                  {item.createdAt ? formatDateES(item.createdAt) : '—'}
                </Text>
              </View>
            </View>

            {item.description ? (
              <View style={det.section}>
                <Text style={det.sectionTitle}>Descripción del negocio</Text>
                <Text style={det.bodyText}>{item.description}</Text>
              </View>
            ) : null}

            {item.status === 'approved' ? (
              <View style={det.section}>
                <Text style={det.sectionTitle}>Gestión del vendedor</Text>
                <View style={det.vendorChipRow}>
                  <View style={[det.vendorChip, { backgroundColor: vendorChipCfg.bg }]}>
                    <Ionicons name={vendorChipCfg.icon} size={13} color={vendorChipCfg.text} />
                    <Text style={[det.vendorChipLabel, { color: vendorChipCfg.text }]}>
                      {vendorChipCfg.label}
                    </Text>
                  </View>
                </View>
                {successMsg ? (
                  <View style={det.successBanner}>
                    <Ionicons name="checkmark-circle" size={15} color={APPROVE_COLOR} />
                    <Text style={det.successText}>{successMsg}</Text>
                  </View>
                ) : null}
                {(vendorStatus.isActive || vendorStatus.sellerStatus === 'paused') ? (
                  <View style={det.vendorActions}>
                    {vendorStatus.sellerStatus !== 'paused' ? (
                      <TouchableOpacity
                        style={[det.vendorPauseBtn, acting && { opacity: 0.6 }]}
                        onPress={handlePauseSeller}
                        disabled={acting}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="pause-circle-outline" size={16} color="#E67E22" />
                        <Text style={det.vendorPauseBtnText}>Pausar</Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={[det.vendorReactivateBtn, acting && { opacity: 0.6 }]}
                        onPress={handleReactivateSeller}
                        disabled={acting}
                        activeOpacity={0.8}
                      >
                        <Ionicons name="play-circle-outline" size={16} color={APPROVE_COLOR} />
                        <Text style={det.vendorReactivateBtnText}>Reactivar</Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={[det.vendorDeleteBtn, acting && { opacity: 0.6 }]}
                      onPress={handleDeleteSeller}
                      disabled={acting}
                      activeOpacity={0.8}
                    >
                      <Ionicons name="trash-outline" size={16} color={REJECT_COLOR} />
                      <Text style={det.vendorDeleteBtnText}>Eliminar</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ) : null}

            {showRejectForm ? (
              <View style={det.rejectForm}>
                <Text style={det.rejectLabel}>Motivo del rechazo (opcional)</Text>
                <TextInput
                  style={det.rejectInput}
                  placeholder="Explica el motivo al solicitante..."
                  placeholderTextColor={Colors.textLight}
                  value={rejectReason}
                  onChangeText={setRejectReason}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={!acting}
                />
                <View style={det.rejectFormActions}>
                  <TouchableOpacity
                    style={det.cancelRejectBtn}
                    onPress={() => { setShowRejectForm(false); setRejectReason(''); }}
                    disabled={acting}
                  >
                    <Text style={det.cancelRejectText}>Volver</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[det.confirmRejectBtn, acting && { opacity: 0.6 }]}
                    onPress={handleReject}
                    disabled={acting}
                  >
                    <Ionicons name="close" size={16} color="#fff" />
                    <Text style={det.confirmRejectText}>Confirmar rechazo</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </ScrollView>

          {item.status === 'pending' && !showRejectForm ? (
            <View style={[det.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
              <TouchableOpacity
                style={[det.rejectBtn, acting && { opacity: 0.6 }]}
                onPress={() => setShowRejectForm(true)}
                disabled={acting}
                activeOpacity={0.8}
              >
                <Ionicons name="close" size={18} color={REJECT_COLOR} />
                <Text style={det.rejectBtnText}>Rechazar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[det.approveBtn, acting && { opacity: 0.6 }]}
                onPress={handleApprove}
                disabled={acting}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark" size={18} color="#fff" />
                <Text style={det.approveBtnText}>Aprobar</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const det = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: ADMIN_BG,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  closeBtn: { padding: 2 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 15, fontWeight: '700' },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  scroll: { padding: 16, gap: 0 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 16,
    marginBottom: 12,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: ADMIN_BG,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  cedulaImg: { width: '100%', height: 210, borderRadius: 10 },
  zoomHint: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  zoomHintText: { color: '#fff', fontSize: 11 },
  photoRow: { flexDirection: 'row', gap: 10 },
  photoWrap: { flex: 1, gap: 4 },
  productPhoto: { width: '100%', height: 165, borderRadius: 10 },
  photoLabel: { fontSize: 11, color: Colors.textSecondary, textAlign: 'center' },
  socialRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  socialText: { fontSize: 13, color: Colors.textPrimary, flex: 1 },
  tiktokBadge: {
    width: 28,
    height: 28,
    borderRadius: 7,
    backgroundColor: '#69C9D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E1F5EE',
    borderRadius: 10,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: APPROVE_COLOR,
  },
  successText: { flex: 1, fontSize: 13, color: APPROVE_COLOR, fontWeight: '600' },
  vendorChipRow: { flexDirection: 'row' },
  vendorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  vendorChipLabel: { fontSize: 12, fontWeight: '700' },
  vendorActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  vendorPauseBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E67E22',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  vendorPauseBtnText: { fontSize: 13, fontWeight: '700', color: '#E67E22' },
  vendorReactivateBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: APPROVE_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  vendorReactivateBtnText: { fontSize: 13, fontWeight: '700', color: APPROVE_COLOR },
  vendorDeleteBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#FFEBEE',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  vendorDeleteBtnText: { fontSize: 13, fontWeight: '700', color: REJECT_COLOR },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontSize: 13, color: Colors.textPrimary, flex: 1 },
  bodyText: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
  rejectForm: {
    backgroundColor: '#FFF5F5',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: 16,
    gap: 10,
    marginBottom: 12,
  },
  rejectLabel: { fontSize: 13, fontWeight: '700', color: REJECT_COLOR },
  rejectInput: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FFCDD2',
    padding: 12,
    fontSize: 13,
    color: Colors.textPrimary,
    minHeight: 80,
  },
  rejectFormActions: { flexDirection: 'row', gap: 10 },
  cancelRejectBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelRejectText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  confirmRejectBtn: {
    flex: 2,
    height: 42,
    borderRadius: 10,
    backgroundColor: REJECT_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  confirmRejectText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  footer: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    height: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: REJECT_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rejectBtnText: { fontSize: 14, fontWeight: '700', color: REJECT_COLOR },
  approveBtn: {
    flex: 2,
    height: 52,
    borderRadius: 12,
    backgroundColor: APPROVE_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  approveBtnText: { fontSize: 14, fontWeight: '700', color: '#fff' },
});

// ─── Request card (new design) ────────────────────────────────────────────────

function RequestCard({
  item,
  onViewDetail,
  onApprove,
  onReject,
  acting,
}: {
  item: SellerRequest;
  onViewDetail: (item: SellerRequest) => void;
  onApprove: (item: SellerRequest) => void;
  onReject: (item: SellerRequest) => void;
  acting: boolean;
}) {
  const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;
  const initials = item.contactName
    ? item.contactName.split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()
    : '?';
  const socialHandle =
    extractHandle(item.instagramUrl) ??
    extractHandle(item.facebookUrl) ??
    extractHandle(item.tiktokUrl);

  return (
    <View style={styles.card}>
      {/* Status band */}
      <View style={[styles.band, { backgroundColor: cfg.bandBg }]}>
        <View style={styles.bandLeft}>
          <Ionicons name={cfg.icon} size={14} color={cfg.bandText} />
          <Text style={[styles.bandLabel, { color: cfg.bandText }]}>{cfg.label}</Text>
        </View>
        <Text style={[styles.bandTime, { color: cfg.bandText }]}>
          {item.createdAt ? timeAgo(item.createdAt) : '—'}
        </Text>
      </View>

      {/* Card body */}
      <View style={styles.cardBody}>
        {/* Title row */}
        <View style={styles.titleRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>{initials}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.businessName} numberOfLines={1}>
              {item.businessName}
            </Text>
            <Text style={styles.businessEmail} numberOfLines={1}>
              {item.contactEmail}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => onViewDetail(item)}
            style={styles.expandBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="open-outline" size={18} color={ADMIN_BG} />
          </TouchableOpacity>
        </View>

        {/* Info chips */}
        <View style={styles.chipsRow}>
          <View style={styles.chip}>
            <Ionicons name="person-outline" size={13} color={Colors.textSecondary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.chipLabel}>Dueño/a</Text>
              <Text style={styles.chipValue} numberOfLines={1}>{item.contactName}</Text>
            </View>
          </View>
          {socialHandle ? (
            <View style={styles.chip}>
              <Ionicons name="globe-outline" size={13} color={Colors.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.chipLabel}>Redes</Text>
                <Text style={styles.chipValue} numberOfLines={1}>{socialHandle}</Text>
              </View>
            </View>
          ) : item.contactPhone ? (
            <View style={styles.chip}>
              <Ionicons name="call-outline" size={13} color={Colors.textSecondary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.chipLabel}>Teléfono</Text>
                <Text style={styles.chipValue} numberOfLines={1}>{item.contactPhone}</Text>
              </View>
            </View>
          ) : null}
        </View>

        {/* Vendor state chip (approved requests only) */}
        {item.status === 'approved' ? (
          <View style={styles.vendorStateRow}>
            {(() => {
              const chip = !item.user?.isActive
                ? { label: 'Eliminado', bg: '#FFEBEE', text: REJECT_COLOR }
                : item.user?.sellerStatus === 'paused'
                ? { label: 'Pausado', bg: '#FFF8E1', text: '#E67E22' }
                : { label: 'Activo', bg: '#E1F5EE', text: APPROVE_COLOR };
              return (
                <View style={[styles.vendorChip, { backgroundColor: chip.bg }]}>
                  <Text style={[styles.vendorChipText, { color: chip.text }]}>{chip.label}</Text>
                </View>
              );
            })()}
          </View>
        ) : null}

        {/* Description */}
        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>
        ) : null}

        {/* Inline actions for pending */}
        {item.status === 'pending' ? (
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={[styles.rejectBtn, acting && { opacity: 0.6 }]}
              onPress={() => onReject(item)}
              disabled={acting}
              activeOpacity={0.8}
            >
              <Ionicons name="close-circle-outline" size={16} color="#fff" />
              <Text style={styles.rejectText}>Rechazar</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.approveBtn, acting && { opacity: 0.6 }]}
              onPress={() => onApprove(item)}
              disabled={acting}
              activeOpacity={0.8}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color="#fff" />
              <Text style={styles.approveText}>Aprobar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────

type Filter = 'pending' | 'approved' | 'rejected' | 'all';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'pending', label: 'Pendientes' },
  { key: 'approved', label: 'Aprobadas' },
  { key: 'rejected', label: 'Rechazadas' },
  { key: 'all', label: 'Todas' },
];

export default function AdminRequestsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [requests, setRequests] = useState<SellerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('pending');
  const [selectedRequest, setSelectedRequest] = useState<SellerRequest | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await sellerService.getRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('[AdminRequests] load failed:', err);
      Alert.alert('No se pudieron cargar las solicitudes', extractApiError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadRequests(); }, [loadRequests]));

  const handleApprove = (item: SellerRequest) => {
    Alert.alert(
      'Aprobar solicitud',
      `¿Confirmar la aprobación de "${item.businessName}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aprobar',
          onPress: async () => {
            setActingId(item._id);
            try {
              await sellerService.approveRequest(item._id);
              queryClient.invalidateQueries({ queryKey: ['sellerRequests'] });
              setRequests(prev =>
                prev.map(r => r._id === item._id ? { ...r, status: 'approved' } : r),
              );
            } catch (err) {
              console.error('[AdminRequests] inline approve failed:', err);
              Alert.alert('No se pudo aprobar la solicitud', extractApiError(err));
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  const handleReject = (item: SellerRequest) => {
    Alert.alert(
      'Rechazar solicitud',
      `¿Rechazar a "${item.businessName}"? Para agregar un motivo, usa "Ver detalle".`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Rechazar',
          style: 'destructive',
          onPress: async () => {
            setActingId(item._id);
            try {
              await sellerService.rejectRequest(item._id, undefined);
              queryClient.invalidateQueries({ queryKey: ['sellerRequests'] });
              setRequests(prev =>
                prev.map(r => r._id === item._id ? { ...r, status: 'rejected' } : r),
              );
            } catch (err) {
              console.error('[AdminRequests] inline reject failed:', err);
              Alert.alert('No se pudo rechazar la solicitud', extractApiError(err));
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  const handleApprovedFromModal = (id: string) => {
    setRequests(prev => prev.map(r => r._id === id ? { ...r, status: 'approved' } : r));
  };

  const handleRejectedFromModal = (id: string) => {
    setRequests(prev => prev.map(r => r._id === id ? { ...r, status: 'rejected' } : r));
  };

  const handleVendorStateChanged = (id: string, sellerStatus: string, isActive: boolean) => {
    setRequests(prev =>
      prev.map(r =>
        r._id === id && r.user
          ? { ...r, user: { ...r.user, sellerStatus, isActive } }
          : r,
      ),
    );
  };

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={ADMIN_BG} barStyle="light-content" />

      {selectedRequest ? (
        <DetailModal
          item={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          onApproved={handleApprovedFromModal}
          onRejected={handleRejectedFromModal}
          onVendorStateChanged={handleVendorStateChanged}
        />
      ) : null}

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => router.navigate('/(admin)/profile')}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={22} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitudes de vendedor</Text>
        {pendingCount > 0 ? (
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>{pendingCount}</Text>
          </View>
        ) : (
          <View style={styles.headerSpacer} />
        )}
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterTabText, filter === f.key && styles.filterTabTextActive]}>
              {f.label}
            </Text>
            {f.key === 'pending' && pendingCount > 0 ? (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{pendingCount}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={r => r._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadRequests(true)}
              tintColor={ADMIN_ACCENT}
              colors={[ADMIN_ACCENT]}
            />
          }
          renderItem={({ item }) => (
            <RequestCard
              item={item}
              onViewDetail={setSelectedRequest}
              onApprove={handleApprove}
              onReject={handleReject}
              acting={actingId === item._id}
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin solicitudes</Text>
              <Text style={styles.emptySubtitle}>
                {filter === 'pending'
                  ? 'No hay solicitudes pendientes.'
                  : 'No hay solicitudes en esta categoría.'}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F3F7' },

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
  headerSpacer: { width: 30 },
  headerBadge: {
    minWidth: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: ADMIN_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  headerBadgeText: { color: ADMIN_BG, fontSize: 13, fontWeight: '800' },

  filterRow: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 6,
  },
  filterTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 8,
    gap: 4,
  },
  filterTabActive: { backgroundColor: ADMIN_ACCENT },
  filterTabText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  filterTabTextActive: { color: ADMIN_BG, fontWeight: '800' },
  filterBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: ADMIN_BG,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: { color: ADMIN_ACCENT, fontSize: 9, fontWeight: '800' },

  list: { padding: 16, gap: 14 },

  // ── Card ──
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: ADMIN_BG,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  band: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  bandLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bandLabel: { fontSize: 12, fontWeight: '700' },
  bandTime: { fontSize: 11, fontWeight: '500', opacity: 0.85 },

  cardBody: { padding: 14, gap: 12 },

  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: `${ADMIN_BG}14`,
    borderWidth: 1.5,
    borderColor: `${ADMIN_BG}20`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: { fontSize: 15, fontWeight: '800', color: ADMIN_BG },
  businessName: { fontSize: 15, fontWeight: '800', color: ADMIN_BG, lineHeight: 20 },
  businessEmail: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  expandBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: `${ADMIN_BG}08`,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chipsRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: '#F5F6FA',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: `${ADMIN_BG}08`,
  },
  chipLabel: { fontSize: 10, color: Colors.textSecondary, fontWeight: '600', textTransform: 'uppercase' },
  chipValue: { fontSize: 12, color: ADMIN_BG, fontWeight: '700', marginTop: 1 },

  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    borderTopWidth: 1,
    borderTopColor: `${ADMIN_BG}08`,
    paddingTop: 10,
  },

  actionRow: { flexDirection: 'row', gap: 10, marginTop: 2 },
  rejectBtn: {
    flex: 1,
    height: 44,
    borderRadius: 11,
    backgroundColor: REJECT_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rejectText: { fontSize: 13, fontWeight: '800', color: '#fff' },
  approveBtn: {
    flex: 1.6,
    height: 44,
    borderRadius: 11,
    backgroundColor: APPROVE_COLOR,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  approveText: { fontSize: 13, fontWeight: '800', color: '#fff' },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  vendorStateRow: { flexDirection: 'row' },
  vendorChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  vendorChipText: { fontSize: 11, fontWeight: '700' },
});
