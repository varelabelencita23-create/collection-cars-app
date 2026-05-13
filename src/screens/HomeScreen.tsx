import React, { useState, useContext } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  useWindowDimensions,
  StatusBar,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { useProducts } from '../hooks/useProducts';
import { useBrands } from '../hooks/useBrands';
import { useAuthStore } from '../store/authStore';
import { FavoritesContext } from '../context/FavoritesContext';
import { SearchBar } from '../components/ui/SearchBar';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCardSkeleton } from '../components/ui/Skeleton';
import { DEMO_PRODUCTS } from '../constants/demoProducts';
import { useQuery } from '@tanstack/react-query';
import { offersService } from '../services/offers.service';

const { width } = Dimensions.get('window');
const BANNER_HEIGHT = Math.min(width * 0.44, 180);

const FILTER_ALL = 'all';

const DEMO_BRAND_CHIPS = [
  { _id: FILTER_ALL, name: 'Todos' },
  { _id: 'Hot Wheels', name: 'Hot Wheels' },
  { _id: 'Matchbox', name: 'Matchbox' },
  { _id: 'Maisto', name: 'Maisto' },
];

function getStoreRoute(role: 'buyer' | 'seller' | 'admin' | undefined, storeId: string): string {
  if (role === 'admin') return `/(admin)/store/${storeId}`;
  if (role === 'seller') return `/(seller)/store/${storeId}`;
  return `/(buyer)/store/${storeId}`;
}

interface Props {
  profileRoute: string;
}

export default function HomeScreen({ profileRoute }: Props) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>(FILTER_ALL);
  const [bannerIndex, setBannerIndex] = useState(0);

  const { user } = useAuthStore();
  const { products, loading: prodLoading, refreshing, refresh } = useProducts(
    selectedBrand !== FILTER_ALL ? { brand: selectedBrand, search } : { search }
  );
  const { brands } = useBrands();
  const { favorites, toggleFavorite } = useContext(FavoritesContext);

  const { data: banners = [], isLoading: bannersLoading } = useQuery({
    queryKey: ['promotions', 'offer'],
    queryFn: () => offersService.getAll('offer'),
    select: data => data.filter(o => o.isActive),
    staleTime: 5 * 60 * 1000,
  });

  const { data: storePromos = [] } = useQuery({
    queryKey: ['promotions', 'new_store'],
    queryFn: () => offersService.getAll('new_store'),
    select: data => data.filter(o => o.isActive),
    staleTime: 5 * 60 * 1000,
  });

  const brandList = Array.isArray(brands) ? brands : [];
  const productList = Array.isArray(products) ? products : [];

  const filterBrands = brandList.length > 0
    ? [{ _id: FILTER_ALL, name: 'Todos' }, ...brandList.slice(0, 6)]
    : DEMO_BRAND_CHIPS;

  const isDemo = productList.length === 0;
  const filteredDemos = isDemo && selectedBrand !== FILTER_ALL
    ? DEMO_PRODUCTS.filter(p => p.brand === selectedBrand)
    : DEMO_PRODUCTS;
  const displayedProducts = productList.length > 0 ? productList : filteredDemos;

  const ListHeader = (
    <View>
      {/* Banner carousel */}
      {bannersLoading ? (
        <View style={[styles.bannerContainer, styles.bannerSkeleton]}>
          <ActivityIndicator color={Colors.primary} size="large" />
        </View>
      ) : banners.length > 0 ? (
        <View style={styles.bannerContainer}>
          <FlatList
            data={banners}
            keyExtractor={b => b._id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={e =>
              setBannerIndex(Math.round(e.nativeEvent.contentOffset.x / (width - 32)))
            }
            renderItem={({ item }) => (
              <View style={styles.bannerItem}>
                <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              </View>
            )}
          />
          <View style={styles.bannerDots}>
            {banners.map((_, i) => (
              <View key={i} style={[styles.bannerDot, i === bannerIndex && styles.bannerDotActive]} />
            ))}
          </View>
        </View>
      ) : null}

      {/* Filter chips */}
      <View style={styles.filtersRow}>
        <Text style={styles.filtersLabel}>FILTROS</Text>
        <Text style={styles.resultsText}>{productList.length} Resultados</Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsScroll}
      >
        {filterBrands.map(b => (
          <TouchableOpacity
            key={b._id}
            style={[styles.chip, selectedBrand === b._id && styles.chipActive]}
            onPress={() => setSelectedBrand(b._id)}
            activeOpacity={0.75}
          >
            <Text style={[styles.chipText, selectedBrand === b._id && styles.chipTextActive]}>
              {b.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tiendas Destacadas */}
      {storePromos.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tiendas Destacadas</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16 }}
          >
            {storePromos.map((promo, index) => (
              <TouchableOpacity
                key={promo._id}
                onPress={() => {
                  if (promo.linkedStoreId) {
                    router.push(getStoreRoute(user?.role, promo.linkedStoreId) as any);
                  }
                }}
                activeOpacity={promo.linkedStoreId ? 0.75 : 1}
                style={[
                  styles.promoCard,
                  { width: screenWidth * 0.6, overflow: 'hidden' },
                  index === storePromos.length - 1 && { marginRight: 16 },
                ]}
              >
                <Image source={{ uri: promo.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Products header */}
      <View style={styles.prodHeader}>
        <Text style={styles.sectionTitle}>Productos</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Inicio</Text>
        <TouchableOpacity
          onPress={() => router.push(profileRoute as any)}
          style={styles.avatarBtn}
        >
          {user?.avatar ? (
            <Image source={{ uri: user.avatar }} style={styles.avatarImg} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Ionicons name="person" size={18} color={Colors.white} />
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <SearchBar value={search} onChangeText={setSearch} onFilterPress={() => {}} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {prodLoading && productList.length === 0 ? (
          <ScrollView
            contentContainerStyle={styles.skeletonContainer}
            showsVerticalScrollIndicator={false}
          >
            {ListHeader}
            <View style={styles.productRow}>
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </View>
            <View style={styles.productRow}>
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </View>
          </ScrollView>
        ) : (
          <FlatList
            data={displayedProducts}
            keyExtractor={item => item._id}
            numColumns={2}
            columnWrapperStyle={styles.productRow}
            contentContainerStyle={styles.productList}
            showsVerticalScrollIndicator={false}
            ListHeaderComponent={ListHeader}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor={Colors.primary}
                colors={[Colors.primary]}
              />
            }
            renderItem={({ item }) => (
              <ProductCard
                product={item}
                isFavorite={favorites.includes(item._id)}
                onFavoriteToggle={() => toggleFavorite(item._id)}
              />
            )}
            ListEmptyComponent={
              !prodLoading ? (
                <View style={styles.empty}>
                  <Ionicons name="car-outline" size={56} color={Colors.border} />
                  <Text style={styles.emptyTitle}>Aún no hay productos disponibles</Text>
                  <Text style={styles.emptySubtitle}>
                    Volvé más tarde para encontrar nuevas piezas de colección.
                  </Text>
                </View>
              ) : null
            }
          />
        )}
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  avatarBtn: { position: 'absolute', right: 16 },
  avatarImg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Colors.surface,
  },
  skeletonContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
    gap: 16,
  },
  bannerContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 4,
    height: BANNER_HEIGHT,
    borderRadius: 14,
    overflow: 'hidden',
    backgroundColor: Colors.headerBg,
  },
  bannerSkeleton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerItem: {
    width: width - 32,
    height: BANNER_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  bannerTitle: {
    color: Colors.white,
    fontSize: Math.min(width * 0.053, 20),
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  bannerSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: Math.min(width * 0.03, 11),
    fontWeight: '600',
    letterSpacing: 1,
    marginTop: 4,
    textTransform: 'uppercase',
  },
  bannerDots: {
    position: 'absolute',
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 5,
  },
  bannerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  bannerDotActive: { backgroundColor: Colors.primary, width: 16 },
  filtersRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 8,
  },
  filtersLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  resultsText: { fontSize: 11, color: Colors.textSecondary },
  chipsScroll: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  chip: {
    paddingHorizontal: 16,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActive: { backgroundColor: Colors.headerBg, borderColor: Colors.headerBg },
  chipText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: Colors.white, fontWeight: '700' },
  section: { marginTop: 18 },
  promoCard: {
    height: 100,
    borderRadius: 16,
    marginRight: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  promoStore: { color: '#fff', fontSize: 15, fontWeight: '800', textAlign: 'center' },
  promoTagline: { color: 'rgba(255,255,255,0.85)', fontSize: 12, fontWeight: '500', textAlign: 'center' },
  sectionTitle: {
    fontSize: Math.min(width * 0.045, 17),
    fontWeight: '800',
    color: Colors.textPrimary,
    marginBottom: 12,
    marginHorizontal: 16,
  },
  prodHeader: { paddingTop: 18, paddingBottom: 6 },
  productList: { paddingHorizontal: 16, paddingBottom: 24, gap: 16 },
  productRow: { gap: 16, justifyContent: 'space-between' },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: Math.min(width * 0.045, 17), fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
