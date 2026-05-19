import React, { useState, useContext, useRef, useEffect, useMemo, useCallback } from 'react';
const bannerOfertasDefault = require('../../assets/banner-ofertas-default.png');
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
  TextInput,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { useProducts } from '../hooks/useProducts';
import { useBrands } from '../hooks/useBrands';
import { useAuthStore } from '../store/authStore';
import { FavoritesContext } from '../context/FavoritesContext';
import { SearchBar } from '../components/ui/SearchBar';
import { SectionTitle } from '../components/ui/SectionTitle';
import { ProductCard } from '../components/product/ProductCard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { offersService, Promotion } from '../services/offers.service';
import { storesService, Store } from '../services/stores.service';

const { width } = Dimensions.get('window');
const SPACING = 16;
const BANNER_HEIGHT = 180;
const FILTER_ALL = 'all';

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

// ─── Store Promo Viewer ────────────────────────────────────────────────────────

function StorePromoViewer({
  stores,
  initialIndex,
  onClose,
}: {
  stores: Store[];
  initialIndex: number;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);
  const flatRef = useRef<any>(null);
  const current = stores[index];

  return (
    <View style={spv.container}>
      <StatusBar backgroundColor="#000" barStyle="light-content" />

      <FlatList
        ref={flatRef}
        data={stores}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={initialIndex}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={s => s._id}
        onMomentumScrollEnd={e => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={spv.slide}>
            <Image source={{ uri: item.storeInfo?.promoImage }} style={spv.img} resizeMode="contain" />
          </View>
        )}
      />

      {/* Close */}
      <TouchableOpacity
        style={[spv.closeBtn, { top: insets.top + 16 }]}
        onPress={onClose}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="close" size={24} color="#fff" />
      </TouchableOpacity>

      {/* Dots */}
      {stores.length > 1 ? (
        <View style={[spv.dotsRow, { top: insets.top + 10 }]}>
          {stores.map((_, i) => (
            <View key={i} style={[spv.dot, i === index && spv.dotActive]} />
          ))}
        </View>
      ) : null}

      {/* Footer: store name + navigate */}
      {current ? (
        <View style={[spv.footer, { bottom: insets.bottom + 32 }]}>
          <Text style={spv.storeName} numberOfLines={1}>
            {current.storeInfo?.storeName ?? current.name}
          </Text>
          <TouchableOpacity
            style={spv.storeBtn}
            onPress={() => {
              onClose();
              router.push(getStoreRoute(current._id) as any);
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="storefront-outline" size={16} color="#37474F" />
            <Text style={spv.storeBtnText}>Ver tienda</Text>
            <Ionicons name="arrow-forward" size={14} color="#37474F" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const spv = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  slide: { width, flex: 1, alignItems: 'center', justifyContent: 'center' },
  img: { width, height: width * 1.25 },
  closeBtn: {
    position: 'absolute', right: 16,
    width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
  },
  dotsRow: {
    position: 'absolute', left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { backgroundColor: '#fff', width: 16 },
  footer: {
    position: 'absolute', left: 24, right: 24, gap: 12,
  },
  storeName: {
    color: '#fff', fontSize: 18, fontWeight: '800', textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4,
  },
  storeBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, backgroundColor: '#FDC010', borderRadius: 14, paddingVertical: 14,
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
  const [storePromoVisible, setStorePromoVisible] = useState(false);
  const [storePromoIndex, setStorePromoIndex] = useState(0);

  // Filter modal state
  const [filterVisible, setFilterVisible] = useState(false);
  const [brandsModalVisible, setBrandsModalVisible] = useState(false);
  const [pendingPriceMin, setPendingPriceMin] = useState('');
  const [pendingPriceMax, setPendingPriceMax] = useState('');
  const [pendingCondition, setPendingCondition] = useState<'' | 'nuevo' | 'sin_uso' | 'usado'>('');
  const [pendingSort, setPendingSort] = useState<'recent' | 'price_asc' | 'price_desc'>('recent');
  const [activeFilters, setActiveFilters] = useState({
    priceMin: undefined as number | undefined,
    priceMax: undefined as number | undefined,
    condition: '' as '' | 'nuevo' | 'sin_uso' | 'usado',
    sortBy: 'recent' as 'recent' | 'price_asc' | 'price_desc',
  });

  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { products, loading: prodLoading, refreshing, refresh, setFilters, fetchMore, loadingMore } = useProducts();
  const { brands, loading: brandsLoading } = useBrands();
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);

  useFocusEffect(
    useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['brands'] });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
      queryClient.invalidateQueries({ queryKey: ['stores'] });
    }, [queryClient]),
  );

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

  const { data: allPromos = [], isLoading: bannersLoading, isError: bannersError } = useQuery({
    queryKey: ['promotions'],
    queryFn: () => offersService.getAll(),
    staleTime: 0,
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
        bannerFlatRef.current?.scrollToOffset({ offset: next * width, animated: true });
        return next;
      });
    }, 3000);
    return () => { if (bannerAutoRef.current) clearInterval(bannerAutoRef.current); };
  }, [banners.length]);

  const { data: allStores = [], isLoading: storesLoading, isError: storesError } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesService.getAll(),
    staleTime: 0,
  });
  const stores = allStores.slice(0, 50);
  const promoStores = stores.filter(s => s.hasActivePromo && s.storeInfo?.promoImage);

  const brandList = Array.isArray(brands) ? brands : [];
  const rawProducts = Array.isArray(products) ? products : [];
  const filterBrands = [{ _id: FILTER_ALL, name: 'Todos', iconUrl: undefined }, ...brandList];
  const hasActiveSearch = !!search.trim();

  const hasActiveFilters =
    activeFilters.priceMin !== undefined ||
    activeFilters.priceMax !== undefined ||
    activeFilters.condition !== '' ||
    activeFilters.sortBy !== 'recent';

  const productList = useMemo(() => {
    let list = rawProducts.filter(p => {
      const seller = p.seller;
      if (!seller) return true;
      if (seller.isActive === false) return false;
      if (seller.sellerStatus === 'paused') return false;
      return true;
    });
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(p =>
        p.title.toLowerCase().includes(q) ||
        (p.model?.toLowerCase().includes(q) ?? false) ||
        (typeof p.brand === 'object' && p.brand !== null
          ? (p.brand as any).name?.toLowerCase().includes(q)
          : String(p.brand ?? '').toLowerCase().includes(q))
      );
    }
    if (activeFilters.priceMin !== undefined)
      list = list.filter(p => p.price >= activeFilters.priceMin!);
    if (activeFilters.priceMax !== undefined)
      list = list.filter(p => p.price <= activeFilters.priceMax!);
    if (activeFilters.condition)
      list = list.filter(p => p.condition === activeFilters.condition);
    if (activeFilters.sortBy === 'price_asc')
      list.sort((a, b) => a.price - b.price);
    else if (activeFilters.sortBy === 'price_desc')
      list.sort((a, b) => b.price - a.price);
    return list;
  }, [rawProducts, activeFilters, search]);

  const openFilterModal = () => {
    setPendingPriceMin(activeFilters.priceMin !== undefined ? String(activeFilters.priceMin) : '');
    setPendingPriceMax(activeFilters.priceMax !== undefined ? String(activeFilters.priceMax) : '');
    setPendingCondition(activeFilters.condition);
    setPendingSort(activeFilters.sortBy);
    setFilterVisible(true);
  };

  const applyFilters = () => {
    const minNum = pendingPriceMin.trim() ? parseFloat(pendingPriceMin.trim()) : undefined;
    const maxNum = pendingPriceMax.trim() ? parseFloat(pendingPriceMax.trim()) : undefined;
    setActiveFilters({
      priceMin: minNum && !isNaN(minNum) ? minNum : undefined,
      priceMax: maxNum && !isNaN(maxNum) ? maxNum : undefined,
      condition: pendingCondition,
      sortBy: pendingSort,
    });
    setFilterVisible(false);
  };

  const clearFilters = () => {
    setPendingPriceMin('');
    setPendingPriceMax('');
    setPendingCondition('');
    setPendingSort('recent');
    setActiveFilters({ priceMin: undefined, priceMax: undefined, condition: '', sortBy: 'recent' });
    setFilterVisible(false);
  };

  const ListHeader = (
    <View>
      {/* Banner carousel */}
      {bannersLoading ? (
        <View style={[styles.bannerContainer, styles.bannerSkeleton]} />
      ) : bannersError ? (
        <View style={[styles.bannerContainer, styles.bannerPlaceholder]}>
          <Ionicons name="cloud-offline-outline" size={40} color="rgba(255,255,255,0.45)" />
          <Text style={styles.bannerPlaceholderText}>No se pudieron cargar las publicidades</Text>
        </View>
      ) : banners.length === 0 ? (
        <View style={styles.bannerContainer}>
          <Image source={bannerOfertasDefault} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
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
              const idx = Math.round(e.nativeEvent.contentOffset.x / width);
              setBannerIndex(idx);
              if (banners.length > 1) {
                if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
                bannerAutoRef.current = setInterval(() => {
                  setBannerIndex(prev => {
                    const next = (prev + 1) % banners.length;
                    bannerFlatRef.current?.scrollToOffset({ offset: next * width, animated: true });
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
                <Image source={{ uri: item.imageUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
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

      {/* Filter chips — Explorar section */}
      <View style={styles.exploreRow}>
        <View style={styles.exploreTitleGroup}>
          <Text style={styles.exploreTitle}>Explorar</Text>
          <Text style={styles.exploreSubtitle}>Filtra por marca, colección y más</Text>
        </View>
        <TouchableOpacity
          style={[styles.filterIconBtn, hasActiveFilters && styles.filterIconBtnActive]}
          onPress={openFilterModal}
          activeOpacity={0.75}
        >
          <Ionicons name="options-outline" size={18} color={hasActiveFilters ? Colors.primary : Colors.textSecondary} />
        </TouchableOpacity>
      </View>
      <View style={styles.filtersBrandRow}>
        <TouchableOpacity
          onPress={() => setBrandsModalVisible(true)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          activeOpacity={0.7}
          style={styles.verTodosBtn}
        >
          <Text style={styles.verTodosText}>Ver todos →</Text>
        </TouchableOpacity>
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
      {bannersLoading ? (
        <View style={styles.section}>
          <SectionTitle>Tiendas Destacadas</SectionTitle>
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 8 }} />
        </View>
      ) : storePromos.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <SectionTitle>Tiendas Destacadas</SectionTitle>
            <TouchableOpacity hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.verTodosText}>Ver todos</Text>
            </TouchableOpacity>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredStoresScroll}
          >
            {storePromos.map((promo, i) => {
              const storeName = promo.linkedStoreId?.storeInfo?.storeName ?? 'Tienda';
              return (
                <TouchableOpacity
                  key={promo._id}
                  onPress={() => {
                    if (promo.linkedStoreId?._id) {
                      router.push(getStoreRoute(promo.linkedStoreId._id) as any);
                    } else {
                      setStoryItems(storePromos);
                      setStoryIndex(i);
                      setStoryVisible(true);
                    }
                  }}
                  activeOpacity={0.88}
                  style={styles.featuredCard}
                >
                  <Image source={{ uri: promo.imageUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                  <LinearGradient
                    colors={['transparent', 'rgba(0,0,0,0.72)']}
                    style={StyleSheet.absoluteFill}
                  />
                  {/* Small avatar top-left */}
                  <View style={styles.featuredAvatar}>
                    <Image source={{ uri: promo.imageUrl }} style={styles.featuredAvatarImg} resizeMode="cover" />
                  </View>
                  {/* Bottom info */}
                  <View style={styles.featuredBottom}>
                    <Text style={styles.featuredCatLabel}>Tiendas</Text>
                    <Text style={styles.featuredStoreName} numberOfLines={1}>{storeName}</Text>
                    <View style={styles.featuredBadge}>
                      <Ionicons name="checkmark-circle" size={12} color="#fff" />
                      <Text style={styles.featuredBadgeText}>Official</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {/* Tiendas — solo tiendas con imagen promocional activa */}
      {storesLoading ? (
        <View style={styles.section}>
          <SectionTitle>Tiendas</SectionTitle>
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 8 }} />
        </View>
      ) : storesError ? (
        <View style={styles.section}>
          <SectionTitle>Tiendas</SectionTitle>
          <Text style={styles.sectionErrorText}>No se pudieron cargar las tiendas</Text>
        </View>
      ) : promoStores.length > 0 ? (
        <View style={styles.section}>
          <SectionTitle>Tiendas</SectionTitle>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.storePromoScroll}
          >
            {promoStores.map((store, i) => (
              <TouchableOpacity
                key={store._id}
                style={styles.storePromoItem}
                onPress={() => {
                  setStorePromoIndex(i);
                  setStorePromoVisible(true);
                }}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#FDC010', '#37474F']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.storePromoGradient}
                >
                  <Image
                    source={{ uri: store.storeInfo!.promoImage }}
                    style={styles.storePromoImg}
                    resizeMode="cover"
                  />
                </LinearGradient>
                <Text style={styles.storePromoLabel} numberOfLines={2}>
                  {store.storeInfo?.storeName ?? store.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Products header */}
      <View style={styles.prodHeader}>
        <SectionTitle>Productos</SectionTitle>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {/* Filter Modal */}
      <Modal
        visible={filterVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setFilterVisible(false)}
      >
        <View style={styles.filterOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.filterSheet}>
            <View style={styles.filterHandle} />
            <View style={styles.filterHeader}>
              <Text style={styles.filterTitle}>Filtros y orden</Text>
              <TouchableOpacity onPress={() => setFilterVisible(false)}>
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>

            {/* Price range */}
            <Text style={styles.filterSectionLabel}>RANGO DE PRECIO</Text>
            <View style={styles.priceRow}>
              <View style={styles.priceInputWrap}>
                <Text style={styles.priceInputLabel}>Mínimo</Text>
                <TextInput
                  style={styles.priceInput}
                  value={pendingPriceMin}
                  onChangeText={setPendingPriceMin}
                  placeholder="$ 0"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.priceSep} />
              <View style={styles.priceInputWrap}>
                <Text style={styles.priceInputLabel}>Máximo</Text>
                <TextInput
                  style={styles.priceInput}
                  value={pendingPriceMax}
                  onChangeText={setPendingPriceMax}
                  placeholder="Sin límite"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Condition */}
            <Text style={styles.filterSectionLabel}>CONDICIÓN</Text>
            <View style={styles.filterChipRow}>
              {([['', 'Todos'], ['nuevo', 'Nuevo'], ['sin_uso', 'Sin uso'], ['usado', 'Usado']] as const).map(([val, label]) => (
                <TouchableOpacity
                  key={val}
                  style={[styles.filterChip, pendingCondition === val && styles.filterChipActive]}
                  onPress={() => setPendingCondition(val)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.filterChipText, pendingCondition === val && styles.filterChipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Sort */}
            <Text style={styles.filterSectionLabel}>ORDENAR POR</Text>
            <View style={styles.filterChipRow}>
              {([
                ['recent', 'Más reciente'],
                ['price_asc', 'Menor precio'],
                ['price_desc', 'Mayor precio'],
              ] as const).map(([val, label]) => (
                <TouchableOpacity
                  key={val}
                  style={[styles.filterChip, pendingSort === val && styles.filterChipActive]}
                  onPress={() => setPendingSort(val)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.filterChipText, pendingSort === val && styles.filterChipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Actions */}
            <View style={styles.filterActions}>
              <TouchableOpacity style={styles.filterClearBtn} onPress={clearFilters} activeOpacity={0.75}>
                <Text style={styles.filterClearText}>Limpiar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.filterApplyBtn} onPress={applyFilters} activeOpacity={0.85}>
                <Text style={styles.filterApplyText}>Aplicar filtros</Text>
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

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

      {storePromoVisible ? (
        <Modal
          visible={storePromoVisible}
          animationType="fade"
          statusBarTranslucent
          onRequestClose={() => setStorePromoVisible(false)}
        >
          <StorePromoViewer
            stores={promoStores}
            initialIndex={storePromoIndex}
            onClose={() => setStorePromoVisible(false)}
          />
        </Modal>
      ) : null}

      {/* Brands Modal */}
      <Modal
        visible={brandsModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setBrandsModalVisible(false)}
      >
        <View style={styles.allBrandsOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            onPress={() => setBrandsModalVisible(false)}
            activeOpacity={1}
          />
          <View style={styles.allBrandsSheet}>
            <View style={styles.allBrandsHandle} />
            <View style={styles.allBrandsHeader}>
              <Text style={styles.allBrandsTitle}>Todas las marcas</Text>
              <TouchableOpacity
                onPress={() => setBrandsModalVisible(false)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={22} color={Colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.allBrandsWrap}>
                {filterBrands.map(b => (
                  <TouchableOpacity
                    key={b._id}
                    style={[styles.chip, selectedBrand === b._id && styles.chipActive]}
                    onPress={() => {
                      handleBrandSelect(b._id);
                      setBrandsModalVisible(false);
                    }}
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
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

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
          onEndReached={fetchMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
            />
          }
          ListFooterComponent={
            loadingMore ? (
              <View style={styles.footerLoader}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            ) : null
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
    paddingHorizontal: SPACING,
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700', letterSpacing: 0.2 },
  avatarBtn: { position: 'absolute', right: SPACING },
  avatarImg: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: Colors.primary },
  avatarPlaceholder: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  searchWrapper: {
    paddingHorizontal: SPACING, paddingVertical: 10, backgroundColor: Colors.surface,
  },
  bannerContainer: {
    marginTop: 12, marginBottom: 4,
    height: BANNER_HEIGHT, borderRadius: 12, overflow: 'hidden',
    backgroundColor: Colors.headerBg,
  },
  bannerSkeleton: { backgroundColor: Colors.border },
  bannerPlaceholder: {
    backgroundColor: '#37474F',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bannerPlaceholderText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    fontWeight: '500',
  },
  bannerItem: { width, height: BANNER_HEIGHT },
  bannerDots: {
    position: 'absolute', bottom: 10, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  bannerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.4)' },
  bannerDotActive: { backgroundColor: Colors.primary, width: 16 },
  // Explore header
  exploreRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING, marginTop: 14, marginBottom: 4,
  },
  exploreTitleGroup: { gap: 1 },
  exploreTitle: { fontSize: 18, fontWeight: '800', color: Colors.textPrimary },
  exploreSubtitle: { fontSize: 12, color: Colors.textSecondary },
  filterIconBtn: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  filterIconBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primary + '18' },
  filtersBrandRow: {
    paddingHorizontal: SPACING, marginBottom: 8, alignItems: 'flex-end',
  },
  verTodosBtn: {},

  chipsScroll: { paddingHorizontal: SPACING, gap: 8, paddingBottom: 4 },
  chipsLoading: { paddingHorizontal: 8, justifyContent: 'center', height: 34 },
  chip: {
    flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#CFD8DC',
    backgroundColor: Colors.surface, gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 1,
  },
  chipActive: { backgroundColor: Colors.headerBg, borderColor: Colors.headerBg },
  chipText: { fontSize: 13, color: '#37474F', fontWeight: '500' },
  chipTextActive: { color: '#fff', fontWeight: '700' },
  chipLogo: { width: 22, height: 22, borderRadius: 5 },
  chipLogoFallback: {
    width: 22, height: 22, borderRadius: 5,
    backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center',
  },
  section: { marginTop: 18, paddingHorizontal: SPACING, gap: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  verTodosText: { fontSize: 12, fontWeight: '600', color: Colors.primary },

  // Premium featured store cards (reference image style)
  featuredStoresScroll: { paddingBottom: 4, gap: 12 },
  featuredCard: {
    width: 150,
    height: 210,
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: Colors.headerBg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  featuredAvatar: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  featuredAvatarImg: { width: '100%', height: '100%' },
  featuredBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
    gap: 2,
  },
  featuredCatLabel: { fontSize: 10, fontWeight: '700', color: '#FDC010', letterSpacing: 0.5 },
  featuredStoreName: { fontSize: 15, fontWeight: '800', color: '#fff', lineHeight: 20 },
  featuredBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  featuredBadgeText: { fontSize: 11, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  prodHeader: { paddingTop: 18, paddingBottom: 6, paddingHorizontal: SPACING },
  storiesScroll: { paddingBottom: 4, gap: 12 },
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
  storePromoScroll: { paddingBottom: 4, gap: 12 },
  storePromoItem: { alignItems: 'center', gap: 6 },
  storePromoGradient: {
    width: 84, height: 104, borderRadius: 16, padding: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  storePromoImg: { width: 80, height: 100, borderRadius: 14 },
  storePromoLabel: {
    fontSize: 11, color: Colors.textSecondary, fontWeight: '600',
    textAlign: 'center', maxWidth: 90,
  },
  productList: { paddingHorizontal: SPACING, paddingBottom: 24, gap: SPACING },
  productRow: { gap: SPACING, justifyContent: 'space-between' },
  loadingContainer: { alignItems: 'center', paddingVertical: 48 },
  footerLoader: { alignItems: 'center', paddingVertical: 20 },
  empty: { alignItems: 'center', paddingVertical: 40, gap: 12, paddingHorizontal: SPACING },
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

  // Filter modal
  filterOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  filterSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36, gap: 14,
  },
  filterHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 4,
  },
  filterHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingBottom: 4,
  },
  filterTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  filterSectionLabel: {
    fontSize: 10, fontWeight: '700', color: Colors.textSecondary,
    letterSpacing: 0.8, marginBottom: -4,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  priceInputWrap: { flex: 1, gap: 4 },
  priceInputLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  priceInput: {
    height: 46, backgroundColor: Colors.background, borderRadius: 10,
    borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: 12,
    fontSize: 14, color: Colors.textPrimary,
  },
  priceSep: { width: 12, height: 1.5, backgroundColor: Colors.border, marginTop: 18 },
  filterChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.background,
  },
  filterChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primary },
  filterChipText: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.textPrimary, fontWeight: '700' },
  filterActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  filterClearBtn: {
    flex: 1, height: 48, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  filterClearText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  filterApplyBtn: {
    flex: 2, height: 48, borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  filterApplyText: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },

  verTodosText: { fontSize: 12, fontWeight: '600', color: Colors.primary },

  // All brands modal
  allBrandsOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end',
  },
  allBrandsSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 20, paddingBottom: 36, maxHeight: '70%',
  },
  allBrandsHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 12,
  },
  allBrandsHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 16,
  },
  allBrandsTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  allBrandsWrap: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8,
  },
  sectionErrorText: {
    fontSize: 13, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 4,
  },
});
