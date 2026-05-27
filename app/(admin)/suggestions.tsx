import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, router } from 'expo-router';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { suggestionsService, Suggestion } from '../../src/services/suggestions.service';
import { Colors } from '../../src/constants/colors';
import { useAdminNotifStore } from '../../src/store/adminNotifStore';

const ACCENT = Colors.accent;
const DARK = Colors.tabBarBg;

function SuggestionCard({ item }: { item: Suggestion }) {
  return (
    <View style={sc.card}>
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
      <Text style={sc.message}>{item.message}</Text>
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
  message: { fontSize: 14, color: Colors.textPrimary, lineHeight: 20 },
});

export default function AdminSuggestionsScreen() {
  const insets = useSafeAreaInsets();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Capture the setter once; avoids recreating load() when the store reference changes.
  const setLastSeenSuggestions = useAdminNotifStore(
    (s) => s.setLastSeenSuggestions,
  );

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await suggestionsService.getAll();
      setSuggestions(data);
      // Mark all currently visible suggestions as seen.
      // This immediately clears the badge in _layout.tsx and profile.tsx
      // because both subscribe to the same Zustand store.
      setLastSeenSuggestions(data.length);
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setLastSeenSuggestions]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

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

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={suggestions}
          keyExtractor={s => s._id}
          contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={ACCENT} colors={[ACCENT]} />
          }
          ListEmptyComponent={
            <View style={st.empty}>
              <Ionicons name="chatbubble-ellipses-outline" size={56} color="rgba(55,71,79,0.15)" />
              <Text style={st.emptyTitle}>Sin sugerencias</Text>
              <Text style={st.emptySub}>Todavía no hay sugerencias de usuarios.</Text>
            </View>
          }
          renderItem={({ item }) => <SuggestionCard item={item} />}
        />
      )}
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
  list: { padding: 16, gap: 12 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: DARK },
  emptySub: { fontSize: 14, color: '#546E7A', textAlign: 'center' },
});
