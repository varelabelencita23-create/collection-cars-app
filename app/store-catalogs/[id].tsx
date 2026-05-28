import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { catalogsService, CatalogSummary } from '../../src/services/catalogs.service';
import { CatalogCard } from '../../src/components/catalog/CatalogCard';

export default function PublicStoreCatalogsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();

  const [catalogs, setCatalogs] = useState<CatalogSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCatalogs = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const data = await catalogsService.getBySeller(id ?? '');
      setCatalogs(data);
    } catch (err) {
      console.error('[store-catalogs] fetch failed — showing empty state:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => { fetchCatalogs(); }, [fetchCatalogs]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchCatalogs(true);
  }, [fetchCatalogs]);

  const EmptyComponent = (
    <View style={styles.empty}>
      <LinearGradient
        colors={[Colors.primaryMid, Colors.primaryDeep]}
        style={styles.emptyIconWrap}
      >
        <Ionicons name="albums-outline" size={42} color="rgba(196,162,74,0.55)" />
      </LinearGradient>
      <Text style={styles.emptyTitle}>Sin catálogos</Text>
      <Text style={styles.emptySubtitle}>
        Este vendedor aún no ha publicado catálogos.
      </Text>
    </View>
  );

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={Colors.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Catálogos</Text>
        <View style={{ width: 38 }} />
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingCenter}>
          <ActivityIndicator color={Colors.primaryMid} size="large" />
        </View>
      ) : (
        <FlatList
          data={catalogs}
          keyExtractor={(item) => item._id}
          ListHeaderComponent={
            catalogs.length > 0 ? (
              <View style={styles.listHeader}>
                <Text style={styles.listHeaderTitle}>
                  {catalogs.length}{' '}
                  {catalogs.length === 1 ? 'catálogo' : 'catálogos'}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={EmptyComponent}
          contentContainerStyle={[
            styles.listContent,
            catalogs.length === 0 && styles.listContentEmpty,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={Colors.primaryMid}
            />
          }
          renderItem={({ item }) => (
            <CatalogCard
              catalog={item}
              onPress={() => router.push(`/catalog/${item._id}` as never)}
            />
          )}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 13,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 5,
  },
  headerBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  loadingCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },

  listContent: { paddingTop: 12, paddingBottom: 40 },
  listContentEmpty: { flex: 1 },
  listHeader: { paddingHorizontal: 18, paddingBottom: 8 },
  listHeaderTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.3,
  },

  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 12,
  },
  emptyIconWrap: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
