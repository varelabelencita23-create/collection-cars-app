import React, { useState, useRef, useContext } from 'react';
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
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useProducts } from '../../src/hooks/useProducts';
import { useBrands } from '../../src/hooks/useBrands';
import { useAuthStore } from '../../src/store/authStore';
import { FavoritesContext } from './_layout';
import { SearchBar } from '../../src/components/ui/SearchBar';
import { ProductCard } from '../../src/components/product/ProductCard';
import { ProductCardSkeleton, CARD_W } from '../../src/components/ui/Skeleton';
import { Product } from '../../src/services/products.service';

const { width, height } = Dimensions.get('window');
const BANNER_HEIGHT = Math.min(width * 0.44, 180);

const BANNERS = [
  { id: '1', title: 'RARE FINDS DAILY', subtitle: 'NEW COLLECTIBLES JUST ADDED' },
  { id: '2', title: 'TOP SELLERS', subtitle: 'LOS MÁS BUSCADOS DE LA SEMANA' },
  { id: '3', title: 'EDICIONES LIMITADAS', subtitle: 'PIEZAS ÚNICAS DISPONIBLES' },
];

const FILTER_ALL = 'all';

const DEMO_BRAND_CHIPS = [
  { _id: FILTER_ALL, name: 'Todos' },
  { _id: 'Hot Wheels', name: 'Hot Wheels' },
  { _id: 'Matchbox', name: 'Matchbox' },
  { _id: 'Maisto', name: 'Maisto' },
];

const demoImg1 = Image.resolveAssetSource(require('../../assets/demo-car-1.webp')).uri;
const demoImg2 = Image.resolveAssetSource(require('../../assets/demo-car-2.webp')).uri;
const demoImg3 = Image.resolveAssetSource(require('../../assets/autito-lamborghini.webp')).uri;
const demoImg4 = Image.resolveAssetSource(require('../../assets/autito-skate-grom.webp')).uri;
const demoImg5 = Image.resolveAssetSource(require('../../assets/autito-roller-toaster.webp')).uri;
const demoImg6 = Image.resolveAssetSource(require('../../assets/autito-braille-racer.jpg')).uri;

export const DEMO_PRODUCTS: Product[] = [
  {
    _id: 'demo1',
    name: 'Ferrari F40',
    description: 'Hot Wheels Ferrari F40 edición especial roja. Estado impecable, en caja original.',
    price: 12.50,
    stock: 3,
    images: [demoImg1],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'nuevo',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', phone: '5930000000' },
  },
  {
    _id: 'demo2',
    name: 'Nissan Skyline GT-R R34',
    description: 'Hot Wheels Skyline GT-R R34 serie azul. Pieza de colección muy buscada.',
    price: 18.00,
    stock: 1,
    images: [demoImg2],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'sin_uso',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', phone: '5930000001' },
  },
  {
    _id: 'demo3',
    name: 'Lamborghini Huracán Sterrato',
    description: 'Hot Wheels Lamborghini Huracán Sterrato naranja con detalles negros. Versión off-road del icónico superdeportivo. En caja original.',
    price: 9.00,
    stock: 5,
    images: [demoImg3],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'nuevo',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', phone: '5930000000' },
  },
  {
    _id: 'demo4',
    name: 'Skate Grom Tony Hawk',
    description: 'Hot Wheels Skate Grom edición especial Tony Hawk. Serie HW Sports. Coleccionable único para fans del skateboarding.',
    price: 8.50,
    stock: 2,
    images: [demoImg4],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'sin_uso',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', phone: '5930000001' },
  },
  {
    _id: 'demo5',
    name: 'Roller Toaster',
    description: 'Hot Wheels Roller Toaster de la serie Sweet Rides. Vehículo de fantasía con forma de tostadora. Pieza divertida y única.',
    price: 7.50,
    stock: 3,
    images: [demoImg5],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'nuevo',
    seller: { _id: 'demo-seller-1', name: 'TurboCollects', phone: '5930000000' },
  },
  {
    _id: 'demo6',
    name: 'Braille Racer',
    description: 'Hot Wheels Braille Racer en blanco con llamas negras. Auto de carreras de fantasía. Coleccionable raro y buscado.',
    price: 6.00,
    stock: 1,
    images: [demoImg6],
    brand: 'Hot Wheels',
    brandId: 'demo-brand',
    condition: 'sin_uso',
    seller: { _id: 'demo-seller-2', name: 'DiecastEcuador', phone: '5930000001' },
  },
];

const DEMO_PROMOS = [
  { id: '1', storeName: 'TurboCollects', tagline: 'Envíos a todo Ecuador', color: '#37474F' },
  { id: '2', storeName: 'DiecastEcuador', tagline: 'Nuevos modelos cada semana', color: '#546E7A' },
  { id: '3', storeName: 'HotWheelsPro', tagline: 'Ediciones limitadas disponibles', color: '#FDC010' },
];

export default function HomeScreen() {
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
      <View style={styles.bannerContainer}>
        <FlatList
          data={BANNERS}
          keyExtractor={b => b.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={e =>
            setBannerIndex(Math.round(e.nativeEvent.contentOffset.x / (width - 32)))
          }
          renderItem={({ item }) => (
            <View style={styles.bannerItem}>
              <LinearGradient
                colors={['rgba(20,25,35,0.96)', 'rgba(20,25,35,0.55)']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Text style={styles.bannerTitle}>{item.title}</Text>
              <Text style={styles.bannerSubtitle}>{item.subtitle}</Text>
            </View>
          )}
        />
        <View style={styles.bannerDots}>
          {BANNERS.map((_, i) => (
            <View key={i} style={[styles.bannerDot, i === bannerIndex && styles.bannerDotActive]} />
          ))}
        </View>
      </View>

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
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tiendas Destacadas</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16 }}
        >
          {DEMO_PROMOS.map((promo, index) => (
            <View
              key={promo.id}
              style={[
                styles.promoCard,
                { backgroundColor: promo.color, width: screenWidth * 0.6 },
                index === DEMO_PROMOS.length - 1 && { marginRight: 16 },
              ]}
            >
              <Text style={styles.promoStore}>{promo.storeName}</Text>
              <Text style={styles.promoTagline}>{promo.tagline}</Text>
            </View>
          ))}
        </ScrollView>
      </View>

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
          onPress={() => router.push('/(buyer)/profile')}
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
          /* Skeleton state */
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
  brandsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  brandItem: { alignItems: 'center', width: 62, gap: 5 },
  brandItemActive: {},
  brandCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  brandCircleActive: { borderColor: Colors.primary, borderWidth: 2 },
  brandLogo: { width: 34, height: 34 },
  brandInitials: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary },
  brandName: { fontSize: 10, color: Colors.textSecondary, fontWeight: '500', textAlign: 'center' },
  verTodasBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    marginTop: 14,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    alignSelf: 'center',
  },
  verTodasText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  prodHeader: { paddingTop: 18, paddingBottom: 6 },
  productList: { paddingHorizontal: 16, paddingBottom: 24, gap: 16 },
  productRow: { gap: 16, justifyContent: 'space-between' },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: Math.min(width * 0.045, 17), fontWeight: '700', color: Colors.textPrimary, textAlign: 'center' },
  emptySubtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
