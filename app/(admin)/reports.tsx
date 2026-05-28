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
import { extractApiError } from '../../src/utils/extractApiError';
import { Colors } from '../../src/constants/colors';
import { useAdminNotifStore } from '../../src/store/adminNotifStore';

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

const TARGET_ICONS: Record<string, string> = {
  product: 'cube-outline',
  user: 'person-outline',
  store: 'storefront-outline',
};

// ─── Card ─────────────────────────────────────────────────────────────────────

function ReportCard({
  item,
  isArchived,
  onUpdateStatus,
  onArchive,
  onUnarchive,
  onDelete,
  acting,
}: {
  item: Report;
  isArchived: boolean;
  onUpdateStatus: (id: string, status: ReportStatus) => void;
  onArchive: () => void;
  onUnarchive: () => void;
  onDelete: () => void;
  acting: boolean;
}) {
  const reasonLabel = REPORT_REASONS.find((r) => r.value === item.reason)?.label ?? item.reason;
  const statusStyle = STATUS_COLORS[item.status];

  return (
    <View style={[rc.card, isArchived && rc.cardArchived]}>
      {/* Header row: target · status · archive/delete icons */}
      <View style={rc.header}>
        <View style={rc.targetChip}>
          <Ionicons
            name={(TARGET_ICONS[item.targetType] ?? 'alert-circle-outline') as any}
            size={12}
            color={DARK}
          />
          <Text style={rc.targetText}>
            {TARGET_LABELS[item.targetType] ?? item.targetType}
          </Text>
        </View>

        <View style={[rc.statusBadge, { backgroundColor: statusStyle.bg, borderColor: statusStyle.border }]}>
          <Text style={[rc.statusText, { color: statusStyle.text }]}>
            {item.status === 'pending'
              ? 'Pendiente'
              : item.status === 'reviewed'
              ? 'Revisado'
              : 'Descartado'}
          </Text>
        </View>

        {/* Archive / delete icon buttons */}
        <View style={rc.iconActions}>
          <TouchableOpacity
            style={[rc.iconBtn, isArchived ? rc.iconBtnUnarchive : rc.iconBtnArchive, acting && rc.disabled]}
            onPress={isArchived ? onUnarchive : onArchive}
            disabled={acting}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            <Ionicons
              name={isArchived ? 'arrow-up-circle-outline' : 'archive-outline'}
              size={16}
              color={isArchived ? DARK : Colors.primaryMid}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={[rc.iconBtn, rc.iconBtnDelete, acting && rc.disabled]}
            onPress={onDelete}
            disabled={acting}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
          >
            {acting ? (
              <ActivityIndicator size="small" color={Colors.error} />
            ) : (
              <Ionicons name="trash-outline" size={16} color={Colors.error} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Archived label */}
      {isArchived ? (
        <View style={rc.archivedTag}>
          <Ionicons name="archive-outline" size={11} color="#90A4AE" />
          <Text style={rc.archivedTagText}>Archivado</Text>
        </View>
      ) : null}

      <Text style={rc.reason}>{reasonLabel}</Text>

      {item.description ? (
        <View style={rc.descBox}>
          <Text style={rc.descBoxLabel}>Detalles del usuario</Text>
          <Text style={rc.description}>{item.description}</Text>
        </View>
      ) : null}

      <View style={rc.meta}>
        <Ionicons name="person-outline" size={12} color="#90A4AE" />
        <Text style={rc.metaText}>{item.reporter?.name ?? 'Usuario'} · {item.reporter?.role}</Text>
        {item.reporter?.email ? (
          <>
            <Text style={rc.metaDot}>·</Text>
            <Text style={rc.metaText}>{item.reporter.email}</Text>
          </>
        ) : null}
        <Text style={rc.metaDot}>·</Text>
        <Text style={rc.metaText}>{new Date(item.createdAt).toLocaleDateString('es-EC')}</Text>
      </View>

      {/* Status action buttons — only for pending, non-archived reports */}
      {item.status === 'pending' && !isArchived ? (
        <View style={rc.statusActions}>
          <TouchableOpacity
            style={[rc.statusBtn, rc.reviewBtn, acting && rc.disabled]}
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
            style={[rc.statusBtn, rc.dismissBtn, acting && rc.disabled]}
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
  cardArchived: {
    backgroundColor: '#FAFBFC',
    borderColor: Colors.borderLight,
  },
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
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
  iconActions: {
    flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto',
  },
  iconBtn: {
    width: 30, height: 30, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  iconBtnArchive: {
    backgroundColor: `${Colors.primaryMid}12`,
    borderColor: `${Colors.primaryMid}35`,
  },
  iconBtnUnarchive: {
    backgroundColor: `${ACCENT}18`,
    borderColor: `${ACCENT}50`,
  },
  iconBtnDelete: {
    backgroundColor: `${Colors.error}0D`,
    borderColor: `${Colors.error}35`,
  },
  disabled: { opacity: 0.5 },
  archivedTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: Colors.borderLight, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: Colors.border,
  },
  archivedTagText: { fontSize: 10, fontWeight: '600', color: '#90A4AE' },
  reason: { fontSize: 14, fontWeight: '700', color: DARK },
  descBox: {
    backgroundColor: '#F5F7FA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    padding: 10,
    gap: 4,
  },
  descBoxLabel: {
    fontSize: 10, fontWeight: '700', color: '#90A4AE',
    textTransform: 'uppercase', letterSpacing: 0.5,
  },
  description: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 5, flexWrap: 'wrap' },
  metaText: { fontSize: 11, color: '#90A4AE' },
  metaDot: { fontSize: 11, color: '#90A4AE' },
  statusActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statusBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1,
  },
  reviewBtn: { backgroundColor: `${ACCENT}22`, borderColor: ACCENT },
  reviewText: { fontSize: 13, fontWeight: '700', color: DARK },
  dismissBtn: { backgroundColor: '#F5F5F5', borderColor: Colors.border },
  dismissText: { fontSize: 13, fontWeight: '600', color: '#546E7A' },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AdminReportsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [statusTab, setStatusTab] = useState<ReportStatus | 'all'>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);

  const { archivedReportIds, archiveReport, unarchiveReport } = useAdminNotifStore();

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await reportsService.getAll();
      setReports(data);
      queryClient.setQueryData(['adminReports'], data);
    } catch (err) {
      console.error('[AdminReports] load failed:', err);
      setReports([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [queryClient]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Derived lists
  const activeReports = reports.filter((r) => !archivedReportIds.includes(r._id));
  const archivedReports = reports.filter((r) => archivedReportIds.includes(r._id));

  const filteredActive = statusTab === 'all'
    ? activeReports
    : activeReports.filter((r) => r.status === statusTab);

  const displayed = showArchived ? archivedReports : filteredActive;
  const pendingCount = activeReports.filter((r) => r.status === 'pending').length;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleUpdateStatus = async (id: string, status: ReportStatus) => {
    setActingId(id);
    try {
      const updated = await reportsService.updateStatus(id, status);
      const next = reports.map((r) => (r._id === id ? updated : r));
      setReports(next);
      queryClient.setQueryData(['adminReports'], next);
    } catch (err) {
      console.error('[AdminReports] updateStatus failed:', err);
      Alert.alert('No se pudo actualizar el reporte', extractApiError(err));
    } finally {
      setActingId(null);
    }
  };

  const handleArchive = (id: string) => {
    archiveReport(id);
  };

  const handleUnarchive = (id: string) => {
    unarchiveReport(id);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Eliminar reporte',
      '¿Seguro que quieres eliminar este reporte? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setActingId(id);
            try {
              await reportsService.delete(id);
              const next = reports.filter((r) => r._id !== id);
              setReports(next);
              queryClient.setQueryData(['adminReports'], next);
            } catch (err) {
              console.error('[AdminReports] delete failed:', err);
              Alert.alert('No se pudo eliminar el reporte', extractApiError(err));
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={[st.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={DARK} barStyle="light-content" />

      {/* Header */}
      <View style={st.header}>
        <TouchableOpacity
          style={st.backBtn}
          onPress={
            showArchived
              ? () => setShowArchived(false)
              : () => router.navigate('/(admin)/profile')
          }
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>

        <Text style={st.headerTitle}>
          {showArchived ? 'Archivados' : 'Reportes'}
        </Text>

        {showArchived ? (
          <View style={{ width: 44 }} />
        ) : (
          <TouchableOpacity
            style={st.archiveToggle}
            onPress={() => setShowArchived(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="archive-outline" size={18} color="rgba(255,255,255,0.75)" />
            {archivedReports.length > 0 ? (
              <View style={st.archiveBadge}>
                <Text style={st.archiveBadgeText}>{archivedReports.length}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        )}
      </View>

      {/* Status filter tabs — hidden in archived view */}
      {!showArchived ? (
        <View style={st.tabWrap}>
          <View style={st.tabBar}>
            {STATUS_TABS.map((t) => (
              <TouchableOpacity
                key={t.key}
                style={[st.tab, statusTab === t.key && st.tabActive]}
                onPress={() => setStatusTab(t.key)}
                activeOpacity={0.8}
              >
                <Text style={[st.tabText, statusTab === t.key && st.tabTextActive]}>
                  {t.label}
                  {t.key === 'pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : (
        <View style={st.archivedBanner}>
          <Ionicons name="archive-outline" size={14} color="rgba(255,255,255,0.6)" />
          <Text style={st.archivedBannerText}>
            {archivedReports.length} reporte{archivedReports.length !== 1 ? 's' : ''} archivado{archivedReports.length !== 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={(r) => r._id}
          contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={ACCENT}
              colors={[ACCENT]}
            />
          }
          ListEmptyComponent={
            <View style={st.empty}>
              <Ionicons
                name={showArchived ? 'archive-outline' : 'flag-outline'}
                size={56}
                color="rgba(55,71,79,0.15)"
              />
              <Text style={st.emptyTitle}>
                {showArchived ? 'Sin archivados' : 'Sin reportes'}
              </Text>
              <Text style={st.emptySub}>
                {showArchived
                  ? 'Los reportes que archives aparecerán aquí.'
                  : 'No hay reportes en esta categoría.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ReportCard
              item={item}
              isArchived={showArchived}
              onUpdateStatus={handleUpdateStatus}
              onArchive={() => handleArchive(item._id)}
              onUnarchive={() => handleUnarchive(item._id)}
              onDelete={() => handleDelete(item._id)}
              acting={actingId === item._id}
            />
          )}
        />
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const st = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: DARK,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 56,
    gap: 8,
  },
  backBtn: { padding: 2 },
  headerTitle: {
    flex: 1, color: '#fff', fontSize: 17, fontWeight: '700', textAlign: 'center',
  },
  archiveToggle: {
    width: 44, height: 36,
    alignItems: 'center', justifyContent: 'center',
    position: 'relative',
  },
  archiveBadge: {
    position: 'absolute', top: 2, right: 2,
    minWidth: 16, height: 16, borderRadius: 8,
    backgroundColor: ACCENT,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 3,
  },
  archiveBadgeText: { fontSize: 9, fontWeight: '800', color: DARK },
  tabWrap: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 2,
    backgroundColor: DARK,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 12,
    padding: 3,
    gap: 2,
  },
  tab: {
    flex: 1, paddingVertical: 9, borderRadius: 9,
    alignItems: 'center', justifyContent: 'center',
  },
  tabActive: { backgroundColor: ACCENT },
  tabText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.65)' },
  tabTextActive: { color: DARK, fontWeight: '800' },
  archivedBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    backgroundColor: DARK,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 14,
  },
  archivedBannerText: {
    fontSize: 12, color: 'rgba(255,255,255,0.6)', fontWeight: '500',
  },
  list: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySub: { fontSize: 14, color: '#546E7A', textAlign: 'center', paddingHorizontal: 32 },
});
