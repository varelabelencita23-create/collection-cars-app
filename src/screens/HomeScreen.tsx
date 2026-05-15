import React, { useState, useContext, useRef, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal,
  Animated,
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
import { useQuery } from '@tanstack/react-query';
import { offersService, Promotion } from '../services/offers.service';
import { storesService } from '../services/stores.service';

const { width } = Dimensions.get('window');
const BANNER_HEIGHT = Math.min(width * 0.44, 180);
const FILTER_ALL = 'all';
const BANNER_FALLBACK = require('../../assets/banner-fallback.png');

function getStoreRoute(storeId: string): string {
  return `/store/${storeId}`;
}

// ─── Story Viewer ──────────────────────────────────────────────────────────────

function StoryViewer({
  items,
  initialIndex,
  onClose,
}: {
  items: Promotion[];
  initialIndex: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const progress = useRef(new Animated.Value(0)).current;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const goNextRef = useRef<() => void>(() => {});
  goNextRef.current = () => {
    if (index < items.length - 1) setIndex(index + 1);
    else onCloseRef.current();
  };

  const goToPrev = () => {
    if (index > 0) setIndex(index - 1);
    else onCloseRef.current();
  };

  useEffect(() => {
    progress.stopAnimation();
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: 5000,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (finished) goNextRef.current();
    });
    return () => { progress.stopAnimation(); };
  }, [index]);

  const item = items[index];
  if (!item) return null;

  const progressWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <StatusBar backgroundColor="#000" barStyle="light-content" />

      <Image
        source={{ uri: item.imageUrl }}
        style={StyleSheet.absoluteFill}
        resizeMode="contain"
      />

      {/* Nav halves — rendered before controls so controls stay on top */}
      <View style={[StyleSheet.absoluteFill, sv.navRow]}>
        <TouchableOpacity style={{ flex: 1 }} onPress={goToPrev} activeOpacity={1} />
        <TouchableOpacity style={{ flex: 1 }} onPress={() => goNextRef.current()} activeOpacity={1} />
      </View>

      {/* Progress bars */}
      <View style={[sv.progressContainer, { top: insets.top + 8 }]}>
        {items.map((_, i) => (
          <View key={i} style={sv.progressTrack}>
            {i < index
              ? <View style={[sv.progressFill, { width: '100%' }]} />
              : i === index
              ? <Animated.View style={[sv.progressFill, { width: progressWidth }]} />
              : null}
          </View>
        ))}
      </View>

      {/* Close button */}
      <TouchableOpacity
        style={[sv.closeBtn, { top: insets.top + 16 }]}
        onPress={() => { progress.stopAnimation(); onCloseRef.current(); }}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Ver tienda */}
      {item.linkedStoreId?._id ? (
        <TouchableOpacity
          style={[sv.storeBtn, { bottom: insets.bottom + 32 }]}
          onPress={() => {
            progress.stopAnimation();
            onCloseRef.current();
            router.push(getStoreRoute(item.linkedStoreId!._id) as any);
          }}
          activeOpacity={0.85}
        >
          <Ionicons name="storefront-outline" size={16} color="#37474F" />
          <Text style={sv.storeBtnText}>
            {item.linkedStoreId.storeInfo?.storeName ?? 'Ver tienda'}
          </Text>
          <Ionicons name="arrow-forward" size={14} color="#37474F" />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const sv = StyleSheet.create({
  navRow: { flexDirection: 'row', marginTop: 80 },
  progressContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    flexDirection: 'row',
    gap: 4,
  },
  progressTrack: {
    flex: 1,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 1.5,
  },
  closeBtn: {
    position: 'absolute',
    right: 16,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeBtn: {
    position: 'absolute',
    left: 24,
    right: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FDC010',
    borderRadius: 14,
    paddingVertical: 14,
  },
  storeBtnText: { fontSize: 15, fontWeight: '700', color: '#37474F' },
});

// ──────────────────────────────────────────────────────────────────────────────

interface Props {
  profileRoute: string;
}

export default function HomeScreen({ profileRoute }: Props) {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [selectedBrand, setSelectedBrand] = useState<string>(FILTER_ALL);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [storyItems, setStoryItems] = useState<Promotion[]>([]);
  const [storyIndex, setStoryIndex] = useState(0);
  const [storyVisible, setStoryVisible] = useState(false);

  const { user } = useAuthStore();
  const { products, loading: prodLoading, refreshing, refresh, setFilters } = useProducts();
  const { brands, loading: brandsLoading } = useBrands();
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerFlatRef = useRef<any>(null);
  const bannerAutoRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, []);

  const handleSearchChange = (text: string) => {
    setSearch(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setFilters({ search: text.trim() || undefined });
    }, 400);
  };

  const handleBrandSelect = (brandId: string) => {
    setSelectedBrand(brandId);
    setFilters({ brand: brandId !== FILTER_ALL ? brandId : undefined });
  };

  const clearSearch = () => {
    setSearch('');
    setSelectedBrand(FILTER_ALL);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    setFilters({ search: undefined, brand: undefined });
  };

  const { data: allPromos = [], isLoading: bannersLoading } = useQuery({
    queryKey: ['promotions'],
    queryFn: () => offersService.getAll(),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const banners = allPromos.filter(o => o.isActive && o.type === 'offer');
  const storePromos = allPromos.filter(o => o.isActive && o.type === 'new_store');

  // Autoplay: se reinicia cuando cambia el número de banners
  useEffect(() => {
    if (banners.length <= 1) return;
    bannerAutoRef.current = setInterval(() => {
      setBannerIndex(prev => {
        const next = (prev + 1) % banners.length;
        bannerFlatRef.current?.scrollToOffset({ offset: next * (width - 32), animated: true });
        return next;
      });
    }, 3000);
    return () => { if (bannerAutoRef.current) clearInterval(bannerAutoRef.current); };
  }, [banners.length]);

  const { data: allStores = [] } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
  const stores = allStores.slice(0, 50);

  const brandList = Array.isArray(brands) ? brands : [];
  const productList = Array.isArray(products) ? products : [];
  const filterBrands = [{ _id: FILTER_ALL, name: 'Todos', iconUrl: undefined }, ...brandList];
  const hasActiveSearch = !!search.trim();

  const ListHeader = (
    <View>
      {/* Banner carousel */}
      {bannersLoading ? (
        <View style={[styles.bannerContainer, styles.bannerSkeleton]} />
      ) : banners.length === 0 ? (
        <View style={styles.bannerContainer}>
          <Image source={BANNER_FALLBACK} style={StyleSheet.absoluteFill} resizeMode="cover" />
        </View>
      ) : (
        <View style={styles.bannerContainer}>
          <FlatList
            ref={bannerFlatRef}
            data={banners}
            keyExtractor={b => b._id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScrollBeginDrag={() => {
              if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
            }}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / (width - 32));
              setBannerIndex(idx);
              if (banners.length > 1) {
                if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
                bannerAutoRef.current = setInterval(() => {
                  setBannerIndex(prev => {
                    const next = (prev + 1) % banners.length;
                    bannerFlatRef.current?.scrollToOffset({ offset: next * (width - 32), animated: true });
                    return next;
                  });
                }, 3000);
              }
            }}
            renderItem={({ item, index }) => (
              <TouchableOpacity
                style={styles.bannerItem}
                activeOpacity={0.95}
                onPress={() => {
                  if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
                  setStoryItems(banners);
                  setStoryIndex(index);
                  setStoryVisible(true);
                }}
              >
                <Image source={{ uri: item.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
              </TouchableOpacity>
            )}
          />
          {banners.length > 1 ? (
            <View style={styles.bannerDots}>
              {banners.map((_, i) => (
                <View key={i} style={[styles.bannerDot, i === bannerIndex && styles.bannerDotActive]} />
              ))}
            </View>
          ) : null}
        </View>
      )}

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
        {brandsLoading ? (
          <View style={styles.chipsLoading}>
            <ActivityIndicator size="small" color={Colors.primary} />
          </View>
        ) : filterBrands.map(b => (
          <TouchableOpacity
            key={b._id}
            style={[styles.chip, selectedBrand === b._id && styles.chipActive]}
            onPress={() => handleBrandSelect(b._id)}
            activeOpacity={0.75}
          >
            {b._id !== FILTER_ALL && (
              b.iconUrl ? (
                <Image source={{ uri: b.iconUrl }} style={styles.chipLogo} resizeMode="contain" />
              ) : (
                <View style={styles.chipLogoFallback}>
                  <Ionicons name="car-outline" size={14} color={Colors.textPrimary} />
                </View>
              )
            )}
            <Text style={[styles.chipText, selectedBrand === b._id && styles.chipTextActive]}>
              {b.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tiendas Destacadas — story circles */}
      {storePromos.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tiendas Destacadas</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storiesScroll}
          >
            {storePromos.map((promo, i) => (
              <TouchableOpacity
                key={promo._id}
                onPress={() => {
                  setStoryItems(storePromos);
                  setStoryIndex(i);
                  setStoryVisible(true);
                }}
                activeOpacity={0.85}
                style={styles.storyWrapper}
              >
                <View style={styles.storyRing}>
                  <Image source={{ uri: promo.imageUrl }} style={styles.storyThumb} resizeMode="cover" />
                </View>
                {promo.linkedStoreId?.storeInfo?.storeName ? (
                  <Text style={styles.storyLabel} numberOfLines={1}>
                    {promo.linkedStoreId.storeInfo.storeName}
                  </Text>
                ) : null}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Tiendas — scroll horizontal estilo stories */}
      {stores.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Tiendas</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storeCirclesScroll}
          >
            {stores.map(store => {
              const displayName = store.storeInfo?.storeName ?? store.name;
              const initials = displayName.slice(0, 2).toUpperCase();
              return (
                <TouchableOpacity
                  key={store._id}
                  style={styles.storeCircleItem}
                  onPress={() => router.push(`/store/${store._id}` as any)}
                  activeOpacity={0.8}
                >
                  <View style={styles.storeCircleRing}>
                    {store.storeInfo?.bannerImage ? (
                      <Image
                        source={{ uri: store.storeInfo.bannerImage }}
                        style={styles.storeCircleImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <Text style={styles.storeCircleInitials}>{initials}</Text>
                    )}
                  </View>
                  <Text style={styles.storeCircleLabel} numberOfLines={2}>
                    {displayName}
                  </Text>
                </TouchableOpacity>
              );
            })}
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

      {storyVisible ? (
        <Modal
          visible={storyVisible}
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setStoryVisible(false)}
        >
          <StoryViewer
            items={storyItems}
            initialIndex={storyIndex}
            onClose={() => setStoryVisible(false)}
          />
        </Modal>
      ) : null}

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
        <SearchBar value={search} onChangeText={handleSearchChange} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <FlatList
          data={prodLoading ? [] : productList}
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
              isFavorite={favoriteIds.includes(item._id)}
              onFavoriteToggle={() => toggleFavorite(item._id)}
            />
          )}
          ListEmptyComponent={
            prodLoading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            ) : hasActiveSearch ? (
              <View style={styles.empty}>
                <Ionicons name="search-outline" size={56} color={Colors.border} />
                <Text style={styles.emptyTitle}>
                  No encontramos resultados para "{search.trim()}"
                </Text>
                <TouchableOpacity onPress={clearSearch} style={styles.clearBtn} activeOpacity={0.75}>
                  <Text style={styles.clearBtnText}>Limpiar búsqueda</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.empty}>
                <Ionicons name="car-outline" size={56} color={Colors.border} />
                <Text style={styles.emptyNoProducts}>No hay productos disponibles aún</Text>
              </View>
            )
          }
        />
      </KeyboardAvoidingView>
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
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  avatarBtn: { position: 'absolute', right: 16 },
  avatarImg: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: Colors.primary },
  avatarPlaceholder: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: Colors.surface,
  },
  bannerContainer: {
    marginHorizontal: 16, marginTop: 12, marginBottom: 4,
    height: BANNER_HEIGHT, borderRadius: 14, overflow: 'hidden',
    backgroundColor: Colors.headerBg,
  },
  bannerSkeleton: { backgroundColor: Colors.border },
  bannerItem: { width: width - 32, height: BANNER_HEIGHT },
  bannerDots: {
    position: 'absolute', bottom: 10, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  bannerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  bannerDotActive: { backgroundColor: Colors.primary, width: 16 },
  filtersRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, marginTop: 14, marginBottom: 8,
  },
  filtersLabel: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, letterSpacing: 0.8 },
  resultsText: { fontSize: 11, color: Colors.textSecondary },
  chipsScroll: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  chipsLoading: { paddingHorizontal: 8, justifyContent: 'center', height: 34 },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, height: 36,
    borderRadius: 18, borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface, gap: 6,
  },
  chipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
  chipTextActive: { color: Colors.textPrimary, fontWeight: '700' },
  chipLogo: { width: 20, height: 20, borderRadius: 4 },
  chipLogoFallback: {
    width: 20, height: 20, borderRadius: 4,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  section: { marginTop: 18 },
  sectionTitle: {
    fontSize: Math.min(width * 0.045, 17), fontWeight: '800',
    color: Colors.textPrimary, marginBottom: 12, marginHorizontal: 16,
  },
  storiesScroll: { paddingHorizontal: 16, paddingBottom: 4, gap: 12 },
  storyWrapper: { alignItems: 'center', gap: 6, width: 110 },
  storyRing: {
    width: 110, height: 160, borderRadius: 16,
    borderWidth: 3, borderColor: '#FDC010', overflow: 'hidden',
  },
  storyThumb: { width: '100%', height: '100%' },
  storyLabel: {
    fontSize: 11, color: Colors.textSecondary, fontWeight: '600',
    textAlign: 'center', maxWidth: 100,
  },
  storeCirclesScroll: { paddingHorizontal: 16, paddingBottom: 4, gap: 14 },
  storeCircleItem: { alignItems: 'center', gap: 6, width: 72 },
  storeCircleRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: Colors.primary,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  storeCircleImg: { width: 64, height: 64 },
  storeCircleInitials: { fontSize: 20, fontWeight: '800', color: Colors.white },
  storeCircleLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: 72,
  },
  prodHeader: { paddingTop: 18, paddingBottom: 6 },
  productList: { paddingHorizontal: 16, paddingBottom: 24, gap: 16 },
  productRow: { gap: 16, justifyContent: 'space-between' },
  loadingContainer: { alignItems: 'center', paddingVertical: 48 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 12, paddingHorizontal: 24 },
  emptyTitle: {
    fontSize: Math.min(width * 0.045, 17), fontWeight: '700',
    color: Colors.textPrimary, textAlign: 'center',
  },
  emptyNoProducts: {
    fontSize: Math.min(width * 0.045, 17), fontWeight: '600',
    color: '#546E7A', textAlign: 'center',
  },
  clearBtn: {
    marginTop: 4, paddingHorizontal: 20, paddingVertical: 10,
    backgroundColor: '#FDC010', borderRadius: 10,
  },
  clearBtnText: { fontSize: 14, fontWeight: '700', color: '#37474F' },
});
