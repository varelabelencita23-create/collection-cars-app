import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  FlatList,
  RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { ProductCard } from '../components/product/ProductCard';
import { productsService, Product } from '../services/products.service';

interface Props {
  addRoute: string;
}

export default function MyProductsScreen({ addRoute }: Props) {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await productsService.getMine();
      setProducts(res.items ?? []);
      setTotal(res.total ?? res.items?.length ?? 0);
    } catch {
      setError('No se pudieron cargar los productos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Mis Productos</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push(addRoute as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={24} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : error ? (
        <View style={styles.errorState}>
          <Ionicons name="alert-circle-outline" size={52} color={Colors.error} />
          <Text style={styles.errorTitle}>No se pudo cargar</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={() => load()}>
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={p => p._id}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={Colors.accent}
              colors={[Colors.accent]}
            />
          }
          renderItem={({ item }) => <ProductCard product={item} />}
          ListHeaderComponent={
            total > 0 ? (
              <View style={styles.totalChip}>
                <Ionicons name="cube-outline" size={13} color={Colors.textSecondary} />
                <Text style={styles.totalText}>
                  {total} producto{total !== 1 ? 's' : ''} publicado{total !== 1 ? 's' : ''}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="cube-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin productos publicados</Text>
              <Text style={styles.emptySubtitle}>
                Publicá tu primer coleccionable y comenzá a vender.
              </Text>
              <TouchableOpacity
                style={styles.emptyBtn}
                onPress={() => router.push(addRoute as any)}
              >
                <Text style={styles.emptyBtnText}>Publicar producto</Text>
              </TouchableOpacity>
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
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  addBtn: { position: 'absolute', right: 16 },
  list: { paddingHorizontal: 16, paddingTop: 12, gap: 16 },
  row: { gap: 16, justifyContent: 'space-between' },
  totalChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  totalText: { fontSize: 12, fontWeight: '600', color: Colors.textSecondary },
  errorState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 32,
  },
  errorTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  errorSub: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  retryBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 24,
    marginTop: 4,
  },
  retryText: { color: Colors.primaryDark, fontWeight: '700', fontSize: 14 },
  empty: { alignItems: 'center', paddingVertical: 48, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 28,
    marginTop: 8,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyBtnText: { color: Colors.primaryDark, fontWeight: '800', fontSize: 14 },
});
