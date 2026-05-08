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
  Image,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Colors } from '../../src/constants/colors';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { brandsService, Brand } from '../../src/services/brands.service';

const { width } = Dimensions.get('window');

function BrandRow({ item }: { item: Brand }) {
  return (
    <View style={styles.row}>
      <View style={styles.logoWrap}>
        {item.logo ? (
          <Image source={{ uri: item.logo }} style={styles.logo} resizeMode="contain" />
        ) : (
          <Text style={styles.logoInitials}>{item.name.slice(0, 2).toUpperCase()}</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.brandName}>{item.name}</Text>
        {item.productCount !== undefined && (
          <Text style={styles.productCount}>{item.productCount} producto{item.productCount !== 1 ? 's' : ''}</Text>
        )}
      </View>
      <View style={styles.countBadge}>
        <Text style={styles.countText}>{item.productCount ?? 0}</Text>
      </View>
    </View>
  );
}

export default function AdminBrandsScreen() {
  const insets = useSafeAreaInsets();
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBrands = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true); else setLoading(true);
    try {
      const data = await brandsService.getAll();
      setBrands(data);
    } catch {
      Alert.alert('Error', 'No se pudieron cargar las marcas.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadBrands(); }, [loadBrands]));

  const handleAddBrand = () => {
    Alert.alert('Próximamente', 'La creación de marcas estará disponible en la próxima versión.');
  };

  const totalProducts = brands.reduce((s, b) => s + (b.productCount ?? 0), 0);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Marcas</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={handleAddBrand}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="add" size={24} color={Colors.accent} />
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={brands}
          keyExtractor={b => b._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadBrands(true)}
              tintColor={Colors.accent}
              colors={[Colors.accent]}
            />
          }
          ListHeaderComponent={
            brands.length > 0 ? (
              <View style={styles.summaryCard}>
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{brands.length}</Text>
                  <Text style={styles.summaryLabel}>Marcas</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryItem}>
                  <Text style={styles.summaryValue}>{totalProducts}</Text>
                  <Text style={styles.summaryLabel}>Productos totales</Text>
                </View>
              </View>
            ) : null
          }
          renderItem={({ item }) => <BrandRow item={item} />}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="pricetag-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin marcas registradas</Text>
              <Text style={styles.emptySubtitle}>Agregá la primera marca usando el botón +</Text>
              <TouchableOpacity style={styles.emptyBtn} onPress={handleAddBrand}>
                <Ionicons name="add" size={18} color={Colors.primaryDark} />
                <Text style={styles.emptyBtnText}>Agregar marca</Text>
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

  list: { padding: 16, gap: 0 },

  summaryCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryValue: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  summaryLabel: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  summaryDivider: { width: 1, backgroundColor: Colors.border },

  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  logoWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logo: { width: 36, height: 36 },
  logoInitials: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  brandName: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  productCount: { fontSize: 12, color: Colors.textSecondary, marginTop: 1 },
  countBadge: {
    minWidth: 28,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  countText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  separator: { height: 1, backgroundColor: Colors.divider, marginLeft: 70 },

  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center' },
  emptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginTop: 4,
  },
  emptyBtnText: { color: Colors.primaryDark, fontWeight: '800', fontSize: 14 },
});
