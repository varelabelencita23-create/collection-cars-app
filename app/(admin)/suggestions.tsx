import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { suggestionsService, Suggestion } from '../../src/services/suggestions.service';
import { extractApiError } from '../../src/utils/extractApiError';
import { Colors } from '../../src/constants/colors';
import { useAdminNotifStore } from '../../src/store/adminNotifStore';

const ACCENT = Colors.accent;
const DARK = Colors.tabBarBg;

type SuggestionTab = 'active' | 'archived';

// ─── Card ─────────────────────────────────────────────────────────────────────

function SuggestionCard({
  item,
  isArchived,
  onArchive,
  onUnarchive,
  onDelete,
  acting,
}: {
  item: Suggestion;
  isArchived: boolean;
  onArchive: () => void;
  onUnarchive: () => void;
  onDelete: () => void;
  acting: boolean;
}) {
  return (
    <View style={[sc.card, isArchived && sc.cardArchived]}>
      {/* User row */}
      <View style={sc.header}>
        <View style={sc.avatar}>
          <Text style={sc.avatarText}>
            {(item.user?.name ?? 'U').slice(0, 2).toUpperCase()}
          </Text>
        </View>
        <View style={sc.userInfo}>
          <Text style={sc.userName}>{item.user?.name ?? 'Usuario'}</Text>
          <Text style={sc.userRole}>{item.user?.role} · {item.user?.email}</Text>
        </View>
        <Text style={sc.date}>{new Date(item.createdAt).toLocaleDateString('es-EC')}</Text>
      </View>

      {/* Archived label */}
      {isArchived ? (
        <View style={sc.archivedTag}>
          <Ionicons name="archive-outline" size={11} color="#90A4AE" />
          <Text style={sc.archivedTagText}>Archivada</Text>
        </View>
      ) : null}

      {/* Message */}
      <Text style={sc.message}>{item.message}</Text>

      {/* Actions */}
      <View style={sc.actions}>
        <TouchableOpacity
          style={[sc.actionBtn, isArchived ? sc.unarchiveBtn : sc.archiveBtn, acting && sc.disabled]}
          onPress={isArchived ? onUnarchive : onArchive}
          disabled={acting}
          activeOpacity={0.75}
        >
          <Ionicons
            name={isArchived ? 'arrow-up-circle-outline' : 'archive-outline'}
            size={14}
            color={isArchived ? DARK : Colors.primaryMid}
          />
          <Text style={[sc.actionText, isArchived ? sc.unarchiveText : sc.archiveText]}>
            {isArchived ? 'Desarchivar' : 'Archivar'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[sc.actionBtn, sc.deleteBtn, acting && sc.disabled]}
          onPress={onDelete}
          disabled={acting}
          activeOpacity={0.75}
        >
          {acting ? (
            <ActivityIndicator size="small" color={Colors.error} />
          ) : (
            <>
              <Ionicons name="trash-outline" size={14} color={Colors.error} />
              <Text style={sc.deleteText}>Eliminar</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const sc = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 14,
    gap: 10,
  },
  cardArchived: {
    backgroundColor: '#FAFBFC',
    borderColor: Colors.borderLight,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: `${DARK}14`, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { fontSize: 13, fontWeight: '800', color: DARK },
  userInfo: { flex: 1 },
  userName: { fontSize: 14, fontWeight: '700', color: DARK },
  userRole: { fontSize: 11, color: '#90A4AE', marginTop: 1 },
  date: { fontSize: 11, color: '#90A4AE' },
  archivedTag: {
    flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start',
    backgroundColor: Colors.borderLight, borderRadius: 8,
    paddingHorizontal: 8, paddingVertical: 3,
    borderWidth: 1, borderColor: Colors.border,
  },
  archivedTagText: { fontSize: 10, fontWeight: '600', color: '#90A4AE' },
  message: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 2 },
  actionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 5, paddingVertical: 8, borderRadius: 10, borderWidth: 1,
  },
  archiveBtn: {
    backgroundColor: `${Colors.primaryMid}12`,
    borderColor: `${Colors.primaryMid}35`,
  },
  unarchiveBtn: {
    backgroundColor: `${ACCENT}18`,
    borderColor: `${ACCENT}50`,
  },
  deleteBtn: {
    backgroundColor: `${Colors.error}0D`,
    borderColor: `${Colors.error}35`,
  },
  disabled: { opacity: 0.5 },
  actionText: { fontSize: 12, fontWeight: '700' },
  archiveText: { color: Colors.primaryMid },
  unarchiveText: { color: DARK },
  deleteText: { fontSize: 12, fontWeight: '700', color: Colors.error },
});

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function AdminSuggestionsScreen() {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<SuggestionTab>('active');
  const [actingId, setActingId] = useState<string | null>(null);

  const {
    setLastSeenSuggestions,
    archivedSuggestionIds,
    archiveSuggestion,
    unarchiveSuggestion,
  } = useAdminNotifStore();

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await suggestionsService.getAll();
      setSuggestions(data);
      queryClient.setQueryData(['adminSuggestions'], data);
      // Mark active (non-archived) suggestions as seen to clear the badge.
      const activeCount = data.filter(
        (s) => !archivedSuggestionIds.includes(s._id),
      ).length;
      setLastSeenSuggestions(activeCount);
    } catch (err) {
      console.error('[AdminSuggestions] load failed:', err);
      setSuggestions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setLastSeenSuggestions, archivedSuggestionIds, queryClient]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // Derived lists
  const activeSuggestions = suggestions.filter(
    (s) => !archivedSuggestionIds.includes(s._id),
  );
  const archivedSuggestions = suggestions.filter(
    (s) => archivedSuggestionIds.includes(s._id),
  );
  const displayed = tab === 'active' ? activeSuggestions : archivedSuggestions;

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleArchive = (id: string) => {
    archiveSuggestion(id);
    // Immediately recalibrate "seen" count so the badge doesn't count the
    // newly-archived item as unseen when the hook re-evaluates.
    const newActiveCount = activeSuggestions.filter((s) => s._id !== id).length;
    setLastSeenSuggestions(newActiveCount);
  };

  const handleUnarchive = (id: string) => {
    unarchiveSuggestion(id);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Eliminar sugerencia',
      '¿Seguro que quieres eliminar esta sugerencia? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setActingId(id);
            try {
              await suggestionsService.delete(id);
              const next = suggestions.filter((s) => s._id !== id);
              setSuggestions(next);
              queryClient.setQueryData(['adminSuggestions'], next);
              const newActiveCount = next.filter(
                (s) => !archivedSuggestionIds.includes(s._id),
              ).length;
              setLastSeenSuggestions(newActiveCount);
            } catch (err) {
              console.error('[AdminSuggestions] delete failed:', err);
              Alert.alert('No se pudo eliminar la sugerencia', extractApiError(err));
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

      <View style={st.header}>
        <TouchableOpacity
          style={st.backBtn}
          onPress={() => router.navigate('/(admin)/profile')}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={st.headerTitle}>Sugerencias</Text>
        <View style={{ width: 34 }} />
      </View>

      {/* Tab bar */}
      <View style={st.tabWrap}>
        <View style={st.tabBar}>
          <TouchableOpacity
            style={[st.tab, tab === 'active' && st.tabActive]}
            onPress={() => setTab('active')}
            activeOpacity={0.8}
          >
            <Text style={[st.tabText, tab === 'active' && st.tabTextActive]}>
              Activas{activeSuggestions.length > 0 ? ` (${activeSuggestions.length})` : ''}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[st.tab, tab === 'archived' && st.tabActive]}
            onPress={() => setTab('archived')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="archive-outline"
              size={13}
              color={tab === 'archived' ? DARK : '#546E7A'}
            />
            <Text style={[st.tabText, st.tabArchiveText, tab === 'archived' && st.tabTextActive]}>
              Archivadas{archivedSuggestions.length > 0 ? ` (${archivedSuggestions.length})` : ''}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={displayed}
          keyExtractor={(s) => s._id}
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
                name={tab === 'archived' ? 'archive-outline' : 'chatbubble-ellipses-outline'}
                size={56}
                color="rgba(55,71,79,0.15)"
              />
              <Text style={st.emptyTitle}>
                {tab === 'archived' ? 'Sin archivadas' : 'Sin sugerencias'}
              </Text>
              <Text style={st.emptySub}>
                {tab === 'archived'
                  ? 'Las sugerencias que archives aparecerán aquí.'
                  : 'Todavía no hay sugerencias de usuarios.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <SuggestionCard
              item={item}
              isArchived={tab === 'archived'}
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
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 9, borderRadius: 9, gap: 5,
  },
  tabActive: { backgroundColor: ACCENT },
  tabText: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.65)' },
  tabArchiveText: { marginLeft: 2 },
  tabTextActive: { color: DARK, fontWeight: '800' },
  list: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySub: { fontSize: 14, color: '#546E7A', textAlign: 'center', paddingHorizontal: 32 },
});
