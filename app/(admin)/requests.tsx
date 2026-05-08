import React, { useState, useCallback } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { sellerService } from '../../src/services/seller.service';
import { formatDateES } from '../../src/utils/formatDate';
import { useFocusEffect } from 'expo-router';

const { width } = Dimensions.get('window');

interface SellerRequest {
  _id: string;
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  description: string;
  experience: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

const STATUS_CONFIG = {
  pending:  { label: 'Pendiente', color: Colors.accent,   bg: '#FFFBEB', icon: 'time-outline' as const },
  approved: { label: 'Aprobado',  color: Colors.success,  bg: '#F0FFF4', icon: 'checkmark-circle-outline' as const },
  rejected: { label: 'Rechazado', color: Colors.error,    bg: '#FFF0F0', icon: 'close-circle-outline' as const },
};

function RequestCard({
  item,
  onApprove,
  onReject,
}: {
  item: SellerRequest;
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
}) {
  const cfg = STATUS_CONFIG[item.status] ?? STATUS_CONFIG.pending;

  return (
    <View style={styles.card}>
      {/* Header row */}
      <View style={styles.cardHeader}>
        <View style={styles.cardIconWrap}>
          <Ionicons name="storefront-outline" size={20} color={Colors.primaryMid} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.businessName} numberOfLines={1}>{item.businessName}</Text>
          <Text style={styles.contactName}>{item.contactName}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg, borderColor: cfg.color }]}>
          <Ionicons name={cfg.icon} size={12} color={cfg.color} />
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      {/* Details */}
      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Ionicons name="mail-outline" size={13} color={Colors.textLight} />
          <Text style={styles.detailText} numberOfLines={1}>{item.email}</Text>
        </View>
        {item.phone ? (
          <View style={styles.detailRow}>
            <Ionicons name="call-outline" size={13} color={Colors.textLight} />
            <Text style={styles.detailText}>{item.phone}</Text>
          </View>
        ) : null}
        {item.description ? (
          <Text style={styles.description} numberOfLines={2}>{item.description}</Text>
        ) : null}
        <Text style={styles.dateText}>
          Enviado: {item.createdAt ? formatDateES(item.createdAt) : '—'}
        </Text>
      </View>

      {/* Actions */}
      {item.status === 'pending' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rejectBtn]}
            onPress={() => onReject(item._id)}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={16} color={Colors.error} />
            <Text style={[styles.actionText, { color: Colors.error }]}>Rechazar</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, styles.approveBtn]}
            onPress={() => onApprove(item._id)}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark" size={16} color={Colors.white} />
            <Text style={[styles.actionText, { color: Colors.white }]}>Aprobar</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

type Filter = 'all' | 'pending' | 'approved' | 'rejected';

export default function AdminRequestsScreen() {
  const insets = useSafeAreaInsets();
  const [requests, setRequests] = useState<SellerRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<Filter>('pending');

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await sellerService.getRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las solicitudes.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadRequests(); }, [loadRequests]));

  const handleApprove = (id: string) => {
    Alert.alert('Aprobar solicitud', '¿Confirmar aprobación? El usuario pasará a ser vendedor.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Aprobar',
        onPress: async () => {
          try {
            await sellerService.approveRequest(id);
            setRequests(prev => prev.map(r => r._id === id ? { ...r, status: 'approved' } : r));
          } catch {
            Alert.alert('Error', 'No se pudo aprobar la solicitud.');
          }
        },
      },
    ]);
  };

  const handleReject = (id: string) => {
    Alert.alert('Rechazar solicitud', '¿Confirmar rechazo de esta solicitud?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Rechazar',
        style: 'destructive',
        onPress: async () => {
          try {
            await sellerService.rejectRequest(id);
            setRequests(prev => prev.map(r => r._id === id ? { ...r, status: 'rejected' } : r));
          } catch {
            Alert.alert('Error', 'No se pudo rechazar la solicitud.');
          }
        },
      },
    ]);
  };

  const filters: { key: Filter; label: string }[] = [
    { key: 'pending', label: 'Pendientes' },
    { key: 'approved', label: 'Aprobadas' },
    { key: 'rejected', label: 'Rechazadas' },
    { key: 'all', label: 'Todas' },
  ];

  const filtered = filter === 'all' ? requests : requests.filter(r => r.status === filter);
  const pendingCount = requests.filter(r => r.status === 'pending').length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Solicitudes de vendedor</Text>
        {pendingCount > 0 && (
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>{pendingCount}</Text>
          </View>
        )}
      </View>

      {/* Filter tabs */}
      <View style={styles.filterRow}>
        {filters.map(f => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterTab, filter === f.key && styles.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text style={[styles.filterTabText, filter === f.key && styles.filterTabTextActive]}>
              {f.label}
            </Text>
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
              tintColor={Colors.accent}
              colors={[Colors.accent]}
            />
          }
          renderItem={({ item }) => (
            <RequestCard item={item} onApprove={handleApprove} onReject={handleReject} />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin solicitudes</Text>
              <Text style={styles.emptySubtitle}>
                {filter === 'pending' ? 'No hay solicitudes pendientes.' : 'No hay solicitudes en esta categoría.'}
              </Text>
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
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  headerBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  headerBadgeText: { color: Colors.primaryDark, fontSize: 11, fontWeight: '800' },

  filterRow: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
  },
  filterTab: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },
  filterTabActive: { backgroundColor: Colors.accent },
  filterTabText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  filterTabTextActive: { color: Colors.primaryDark, fontWeight: '700' },

  list: { padding: 16, gap: 12 },

  card: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  cardIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  contactName: { fontSize: 12, color: Colors.textSecondary },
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

  details: { padding: 14, gap: 6 },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  detailText: { fontSize: 12, color: Colors.textSecondary, flex: 1 },
  description: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginTop: 2 },
  dateText: { fontSize: 11, color: Colors.textLight, marginTop: 2 },

  actions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
  },
  rejectBtn: { borderRightWidth: 1, borderRightColor: Colors.divider },
  approveBtn: { backgroundColor: Colors.success },
  actionText: { fontSize: 13, fontWeight: '700' },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
});
