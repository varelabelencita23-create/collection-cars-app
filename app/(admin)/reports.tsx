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
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { reportsService, Report, ReportStatus, REPORT_REASONS } from '../../src/services/reports.service';
import { Colors } from '../../src/constants/colors';

const ACCENT = Colors.accent;
const DARK = Colors.tabBarBg;

const STATUS_TABS: { key: ReportStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'pending', label: 'Pendientes' },
  { key: 'reviewed', label: 'Revisados' },
  { key: 'dismissed', label: 'Descartados' },
];

const STATUS_COLORS: Record<ReportStatus, { bg: string; text: string; border: string }> = {
  pending: { bg: '#FFF3E0', text: '#E65100', border: '#E65100' },
  reviewed: { bg: '#E1F5EE', text: '#085041', border: '#27AE60' },
  dismissed: { bg: '#F5F5F5', text: '#546E7A', border: '#90A4AE' },
};

const TARGET_LABELS: Record<string, string> = {
  product: 'Producto',
  user: 'Usuario',
  store: 'Tienda',
};

function ReportCard({
  item,
  onUpdateStatus,
  acting,
}: {
  item: Report;
  onUpdateStatus: (id: string, status: ReportStatus) => void;
  acting: boolean;
}) {
  const reasonLabel = REPORT_REASONS.find(r => r.value === item.reason)?.label ?? item.reason;
  const statusStyle = STATUS_COLORS[item.status];

  return (
    <View style={rc.card}>
      <View style={rc.header}>
        <View style={rc.targetChip}>
          <Ionicons
            name={item.targetType === 'product' ? 'cube-outline' : item.targetType === 'store' ? 'storefront-outline' : 'person-outline'}
            size={12}
            color={DARK}
          />
          <Text style={rc.targetText}>{TARGET_LABELS[item.targetType] ?? item.targetType}</Text>
        </View>
        <View style={[rc.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
          <Text style={[rc.statusText, { color: statusStyle.text }]}>
            {item.status === 'pending' ? 'Pendiente' : item.status === 'reviewed' ? 'Revisado' : 'Descartado'}
          </Text>
        </View>
      </View>

      <Text style={rc.reason}>{reasonLabel}</Text>
      {item.description ? (
        <Text style={rc.description} numberOfLines={3}>{item.description}</Text>
      ) : null}

      <View style={rc.meta}>
        <Ionicons name="person-outline" size={12} color="#90A4AE" />
        <Text style={rc.metaText}>{item.reporter?.name ?? 'Usuario'} · {item.reporter?.role}</Text>
        <Text style={rc.metaDot}>·</Text>
        <Text style={rc.metaText}>{new Date(item.createdAt).toLocaleDateString('es-EC')}</Text>
      </View>

      {item.status === 'pending' ? (
        <View style={rc.actions}>
          <TouchableOpacity
            style={[rc.actionBtn, rc.reviewBtn, acting && { opacity: 0.5 }]}
            onPress={() => onUpdateStatus(item._id, 'reviewed')}
            disabled={acting}
          >
            {acting ? (
              <ActivityIndicator size="small" color={DARK} />
            ) : (
              <>
                <Ionicons name="checkmark-outline" size={14} color={DARK} />
                <Text style={rc.reviewText}>Marcar revisado</Text>
              </>
            )}
          </TouchableOpacity>
          <TouchableOpacity
            style={[rc.actionBtn, rc.dismissBtn, acting && { opacity: 0.5 }]}
            onPress={() => onUpdateStatus(item._id, 'dismissed')}
            disabled={acting}
          >
            <Ionicons name="close-outline" size={14} color="#546E7A" />
            <Text style={rc.dismissText}>Descartar</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const rc = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 8,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  targetChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: '#F5F6FA', borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 4,
    borderWidth: 1, borderColor: Colors.border,
  },
  targetText: { fontSize: 11, fontWeight: '600', color: DARK },
  statusBadge: {
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1,
  },
  statusText: { fontSize: 11, fontWeight: '700' },
  reason: { fontSize: 14, fontWeight: '700', color: DARK },
  description: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  metaText: { fontSize: 11, color: '#90A4AE' },
  metaDot: { fontSize: 11, color: '#90A4AE' },
  actions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1,
  },
  reviewBtn: { backgroundColor: `${ACCENT}22`, borderColor: ACCENT },
  reviewText: { fontSize: 13, fontWeight: '700', color: DARK },
  dismissBtn: { backgroundColor: '#F5F5F5', borderColor: Colors.border },
  dismissText: { fontSize: 13, fontWeight: '600', color: '#546E7A' },
});

export default function AdminReportsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const [statusTab, setStatusTab] = useState<ReportStatus | 'all'>('all');
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await reportsService.getAll();
      setReports(data);
      // Keep the React Query cache in sync so the notification badge reflects
      // the current pending count without waiting for the next refetchInterval.
      queryClient.setQueryData(['adminReports'], data);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [queryClient]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = statusTab === 'all' ? reports : reports.filter(r => r.status === statusTab);
  const pendingCount = reports.filter(r => r.status === 'pending').length;

  const handleUpdateStatus = async (id: string, status: ReportStatus) => {
    setActingId(id);
    try {
      const updated = await reportsService.updateStatus(id, status);
      const nextReports = reports.map(r => r._id === id ? updated : r);
      setReports(nextReports);
      // Immediately sync the cache so the badge in _layout.tsx drops right away.
      queryClient.setQueryData(['adminReports'], nextReports);
    } catch {
      Alert.alert('Error', 'No se pudo actualizar el reporte.');
    } finally {
      setActingId(null);
    }
  };

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={DARK} barStyle="light-content" />

      <View style={st.header}>
        <TouchableOpacity
          style={st.backBtn}
          onPress={() => router.navigate('/(admin)/profile')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Reportes</Text>
        {pendingCount > 0 ? (
          <View style={st.badge}>
            <Text style={st.badgeText}>{pendingCount}</Text>
          </View>
        ) : (
          <View style={{ width: 34 }} />
        )}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={r => r._id}
        contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={ACCENT} colors={[ACCENT]} />
        }
        ListHeaderComponent={
          <View style={st.tabBar}>
            {STATUS_TABS.map(t => (
              <TouchableOpacity
                key={t.key}
                style={[st.tab, statusTab === t.key && st.tabActive]}
                onPress={() => setStatusTab(t.key)}
              >
                <Text style={[st.tabText, statusTab === t.key && st.tabTextActive]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <LoadingSpinner />
          ) : (
            <View style={st.empty}>
              <Ionicons name="flag-outline" size={56} color="rgba(55,71,79,0.15)" />
              <Text style={st.emptyTitle}>Sin reportes</Text>
              <Text style={st.emptySub}>No hay reportes en esta categoría.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <ReportCard
            item={item}
            onUpdateStatus={handleUpdateStatus}
            acting={actingId === item._id}
          />
        )}
      />
    </View>
  );
}

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: {
    backgroundColor: DARK,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    gap: 8,
  },
  backBtn: { padding: 2 },
  headerTitle: { flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center' },
  badge: {
    minWidth: 26, height: 26, borderRadius: 13,
    backgroundColor: '#E53935', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6,
  },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
    gap: 2,
  },
  tab: {
    flex: 1, paddingVertical: 8, borderRadius: 9,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: ACCENT },
  tabText: { fontSize: 11, fontWeight: '600', color: '#546E7A' },
  tabTextActive: { color: DARK, fontWeight: '800' },
  list: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySub: { fontSize: 14, color: '#546E7A', textAlign: 'center' },
});
