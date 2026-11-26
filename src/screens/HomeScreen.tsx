import React, { useState, useContext, useRef, useEffect, useMemo, useCallback } from 'react';
import {
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { Alert } from 'react-native';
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
import { InteractionManager } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { useProducts } from '../hooks/useProducts';
import { useBrands } from '../hooks/useBrands';
import { useAuthStore } from '../store/authStore';
import { FavoritesContext } from '../context/FavoritesContext';
import { SearchBar } from '../components/ui/SearchBar';
import { GlobalHeader } from '../components/ui/GlobalHeader';
import { SectionTitle } from '../components/ui/SectionTitle';
import { ProductCard } from '../components/product/ProductCard';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { offersService, Promotion } from '../services/offers.service';
import { optimizeCloudinaryUrl } from '../utils/cloudinary';

const { width } = Dimensions.get('window');
const SPACING = 16;
const BANNER_WIDTH = width - SPACING * 2;
// 16:9 matches the admin upload guidance (1280×720 / 1200×675).
// Using a ratio-derived height keeps the carousel consistent across all screen sizes
// (phones, large phones, tablets) and in sync with the admin PromoCard preview.
const BANNER_HEIGHT = Math.round(BANNER_WIDTH * 9 / 16);
const FILTER_ALL = 'all';

function getStoreRoute(storeId: string): string {
  return `/store/${storeId}`;
}

// ─── Banner Image — handles loading, error fallback and fade-in ───────────────

function BannerImage({ uri }: { uri: string }) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0.45)).current;
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const isValid = typeof uri === 'string' && uri.startsWith('http');

  useEffect(() => {
    if (!isValid || error) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.85, duration: 850, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.45, duration: 850, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isValid, error]);

  if (!isValid || error) {
    return (
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.primaryDeep, alignItems: 'center', justifyContent: 'center' }]}>
        <Ionicons name="images-outline" size={36} color="rgba(255,255,255,0.18)" />
      </View>
    );
  }

  return (
    <>
      {!loaded && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { backgroundColor: Colors.divider, opacity: pulseAnim }]}
        />
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fadeAnim }]}>
        <ExpoImage
          source={optimizeCloudinaryUrl(uri, 1200)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          priority="high"
          transition={200}
          onLoad={() => {
            setLoaded(true);
            pulseAnim.stopAnimation();
            Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }).start();
          }}
          onError={() => setError(true)}
        />
      </Animated.View>
    </>
  );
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

      {item.imageUrl ? (
        <ExpoImage
          source={item.imageUrl}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          cachePolicy="memory-disk"
          priority="high"
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: Colors.primaryDeep, alignItems: 'center', justifyContent: 'center' }]}>
          <Ionicons name="images-outline" size={48} color="rgba(255,255,255,0.18)" />
        </View>
      )}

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
          <Ionicons name="storefront-outline" size={16} color={Colors.textPrimary} />
          <Text style={sv.storeBtnText}>
            {item.linkedStoreId.storeInfo?.storeName ?? 'Ver tienda'}
          </Text>
          <Ionicons name="arrow-forward" size={14} color={Colors.textPrimary} />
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
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
  },
  storeBtnText: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
});

// ─── Pagination ────────────────────────────────────────────────────────────────

function pageChips(current: number, total: number): Array<number | '...'> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

function PaginationBar({
  page, pages, total, loading, onPage,
}: {
  page: number; pages: number; total: number; loading: boolean;
  onPage: (p: number) => void;
}) {
  if (pages <= 1 && total === 0) return null;

  const limit  = 20;
  const from   = total === 0 ? 0 : (page - 1) * limit + 1;
  const to     = Math.min(page * limit, total);
  const chips  = pages > 1 ? pageChips(page, pages) : [];

  // Keep arrows + chips on ONE row: shrink buttons to fit the screen width.
  const slots    = chips.length + 2;
  const avail    = width - SPACING * 2 - PG_GAP * (slots - 1);
  const size     = Math.max(24, Math.min(36, Math.floor(avail / slots)));
  const fontSize = size >= 32 ? 13 : size >= 28 ? 12 : 11;
  const box      = { width: size, height: size, borderRadius: Math.round(size * 0.28) };

  return (
    <View style={pg.wrap}>
      {loading && (
        <ActivityIndicator size="small" color={Colors.primary} style={{ marginBottom: 6 }} />
      )}
      {pages > 1 && (
        <View style={pg.row}>
          <TouchableOpacity
            style={[pg.arrow, box, page === 1 && pg.arrowDisabled]}
            onPress={() => onPage(page - 1)}
            disabled={page === 1}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-back" size={18}
              color={page === 1 ? Colors.textLight : Colors.textPrimary} />
          </TouchableOpacity>

          {chips.map((c, i) =>
            c === '...' ? (
              <Text key={`e${i}`} style={[pg.ellipsis, { width: size }]}>…</Text>
            ) : (
              <TouchableOpacity
                key={c}
                style={[pg.chip, box, c === page && pg.chipActive]}
                onPress={() => c !== page && onPage(c as number)}
                hitSlop={{ top: 6, bottom: 6, left: 2, right: 2 }}
              >
                <Text
                  style={[pg.chipText, { fontSize }, c === page && pg.chipTextActive]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                >
                  {c}
                </Text>
              </TouchableOpacity>
            )
          )}

          <TouchableOpacity
            style={[pg.arrow, box, page === pages && pg.arrowDisabled]}
            onPress={() => onPage(page + 1)}
            disabled={page === pages}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="chevron-forward" size={18}
              color={page === pages ? Colors.textLight : Colors.textPrimary} />
          </TouchableOpacity>
        </View>
      )}
      {total > 0 && (
        <Text style={pg.range}>{from}–{to} de {total} artículos</Text>
      )}
    </View>
  );
}

const PG_GAP = 4;

const pg = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: SPACING,
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: PG_GAP,
    flexWrap: 'nowrap',
    justifyContent: 'center',
  },
  arrow: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  arrowDisabled: { opacity: 0.35 },
  chip: {
    minWidth: 24, height: 36, borderRadius: 10,
    paddingHorizontal: 2,
    backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  chipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  chipTextActive: { color: Colors.white, fontWeight: '700' },
  ellipsis: { fontSize: 13, color: Colors.textLight, textAlign: 'center' },
  range: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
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

  // Filter modal state
  const [filterVisible, setFilterVisible] = useState(false);
  const [brandsModalVisible, setBrandsModalVisible] = useState(false);
  const [pendingPriceMin, setPendingPriceMin] = useState('');
  const [pendingPriceMax, setPendingPriceMax] = useState('');
  const [pendingSort, setPendingSort] = useState<'recent' | 'price_asc' | 'price_desc'>('recent');
  const [pendingMinRating, setPendingMinRating] = useState(0);
  const [activeFilters, setActiveFilters] = useState({
    priceMin: undefined as number | undefined,
    priceMax: undefined as number | undefined,
    sortBy: 'recent' as 'recent' | 'price_asc' | 'price_desc',
    minRating: 0,
  });

  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const { products, loading: prodLoading, refreshing, refresh, setFilters, page, pages, total, goToPage } = useProducts();
  const { brands, loading: brandsLoading } = useBrands();
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);

  useFocusEffect(
    useCallback(() => {
      // Reset every active filter so returning to Home always starts clean.
      setSearch('');
      setSelectedBrand(FILTER_ALL);
      setActiveFilters({ priceMin: undefined, priceMax: undefined, sortBy: 'recent', minRating: 0 });
      if (searchTimer.current) clearTimeout(searchTimer.current);
      // resetPage=false: preserve the current page when returning from product detail.
      // Page only resets to 1 when the user actively changes a filter/search/brand.
      setFilters({ search: undefined, brand: undefined, minRating: undefined }, false);

      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['promotions'] });
    }, [queryClient]) // eslint-disable-line react-hooks/exhaustive-deps
  );

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerFlatRef = useRef<any>(null);
  const bannerAutoRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const productListRef = useRef<any>(null);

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

  const handleBrandSelect = useCallback((brandId: string) => {
    if (brandId === selectedBrand) return;

    setSelectedBrand(brandId);

    setFilters({
      brand: brandId !== FILTER_ALL
          ? brandId
          : undefined,
    });
  }, [selectedBrand, setFilters]);

  const clearSearch = () => {
    setSearch('');
    setSelectedBrand(FILTER_ALL);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    setFilters({ search: undefined, brand: undefined });
  };

  const { data: allPromos = [], isLoading: bannersLoading, isError: bannersError } = useQuery({
    queryKey: ['promotions'],
    queryFn: () => offersService.getAll(),
    staleTime: 5 * 60 * 1000,
  });
  const storePromos = useMemo(
    () => allPromos.filter(o => o.isActive && o.type === 'new_store'),
    [allPromos],
  );

  // Banners sorted by admin-configured order.
  // Secondary sort by createdAt breaks ties when order values are equal (stable sort).
  // Mirrors exactly the sort logic in the admin screen so home always shows the same sequence.
  const displayBanners = useMemo<Promotion[]>(() => {
    return allPromos
      .filter(o => o.isActive && o.type === 'offer')
      .sort((a, b) => {
        const diff = (a.order ?? 999) - (b.order ?? 999);
        if (diff !== 0) return diff;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      });
  }, [allPromos]);

  // Prime the first visible promotional images while the product request is
  // settling. Expo Image stores them on disk, so returning to Home does not
  // repeat the Cloudinary download.
  useEffect(() => {
    const urls = [...displayBanners, ...storePromos]
      .map((promo) => optimizeCloudinaryUrl(promo.imageUrl, 1200))
      .filter((url): url is string => Boolean(url));
    if (urls.length) void ExpoImage.prefetch(urls, 'memory-disk');
  }, [displayBanners, storePromos]);

  // Autoplay: se reinicia cuando cambia el número de banners
  useEffect(() => {
    if (displayBanners.length <= 1) return;
    bannerAutoRef.current = setInterval(() => {
      setBannerIndex(prev => {
        const next = (prev + 1) % displayBanners.length;
        bannerFlatRef.current?.scrollToOffset({ offset: next * BANNER_WIDTH, animated: true });
        return next;
      });
    }, 3000);
    return () => { if (bannerAutoRef.current) clearInterval(bannerAutoRef.current); };
  }, [displayBanners.length]);


  const brandList = Array.isArray(brands)
    ? [...brands].sort((a, b) => (a.order ?? 999) - (b.order ?? 999))
    : [];
  const rawProducts = Array.isArray(products) ? products.filter(product => !product.hidden) : [];
  const filterBrands = useMemo(
      () => [
        {
          _id: FILTER_ALL,
          name: 'Todos',
          iconUrl: undefined,
        },
        ...brandList,
      ],
      [brandList]
  );  const hasActiveSearch = !!search.trim();

  const hasActiveFilters =
    activeFilters.priceMin !== undefined ||
    activeFilters.priceMax !== undefined ||
    activeFilters.sortBy !== 'recent' ||
    activeFilters.minRating > 0;

  const productList = useMemo(() => {
    let list = [...rawProducts];

    const normalize = (text = '') =>
        text
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();

    if (search.trim()) {
      const q = normalize(search.trim());

      list = list.filter((p) => {
        const title = normalize(p.title);
        const model = normalize(p.model);

        const brand =
            typeof p.brand === 'object' && p.brand !== null
                ? normalize((p.brand as any).name)
                : normalize(String(p.brand ?? ''));

        const description = normalize((p as any).description ?? '');

        const category = normalize(
            (p as any).category?.name ??
            (p as any).category ??
            ''
        );

        const storeName = normalize(
            (p as any).seller?.storeInfo?.storeName ??
            ''
        );

        return (
            title.includes(q) ||
            model.includes(q) ||
            brand.includes(q) ||
            description.includes(q) ||
            category.includes(q) ||
            storeName.includes(q)
        );
      });
    }

    if (activeFilters.priceMin !== undefined) {
      list = list.filter(
          p => Number(p.price) >= activeFilters.priceMin!
      );
    }

    if (activeFilters.priceMax !== undefined) {
      list = list.filter(
          p => Number(p.price) <= activeFilters.priceMax!
      );
    }

    if (activeFilters.sortBy === 'price_asc') {
      list.sort((a, b) => Number(a.price) - Number(b.price));
    } else if (activeFilters.sortBy === 'price_desc') {
      list.sort((a, b) => Number(b.price) - Number(a.price));
    }

    // Out-of-stock products always go last (stable: keeps the order above).
    const outOfStock = (p: any) => (Number(p.stock) > 0 ? 0 : 1);
    list.sort((a, b) => outOfStock(a) - outOfStock(b));

    return list;
  }, [rawProducts, activeFilters, search]);

  // Start downloading the first visible product thumbnails as soon as product
  // data arrives, ahead of FlatList mounting each card's image view.
  useEffect(() => {
    const urls = productList
      .slice(0, 6)
      .map((product) => optimizeCloudinaryUrl(product.images?.[0], 600, 552))
      .filter((url): url is string => Boolean(url));
    if (urls.length) void ExpoImage.prefetch(urls, 'memory-disk');
  }, [productList]);

  const openFilterModal = () => {
    setPendingPriceMin(activeFilters.priceMin !== undefined ? String(activeFilters.priceMin) : '');
    setPendingPriceMax(activeFilters.priceMax !== undefined ? String(activeFilters.priceMax) : '');
    setPendingSort(activeFilters.sortBy);
    setPendingMinRating(activeFilters.minRating);
    setFilterVisible(true);
  };

  const applyFilters = () => {
    const minNum =
        pendingPriceMin.trim() !== ''
            ? Number(pendingPriceMin)
            : undefined;

    const maxNum =
        pendingPriceMax.trim() !== ''
            ? Number(pendingPriceMax)
            : undefined;

    if (
        minNum !== undefined &&
        maxNum !== undefined &&
        minNum > maxNum
    ) {
      Alert.alert(
          'Rango inválido',
          'El precio mínimo no puede ser mayor al precio máximo.'
      );
      return;
    }

    const newFilters = {
      priceMin:
          minNum !== undefined && !Number.isNaN(minNum)
              ? minNum
              : undefined,

      priceMax:
          maxNum !== undefined && !Number.isNaN(maxNum)
              ? maxNum
              : undefined,

      sortBy: pendingSort,
      minRating: pendingMinRating,
    };

    setActiveFilters(newFilters);

    setFilters({
      minRating:
          pendingMinRating > 0
              ? pendingMinRating
              : undefined,
    });

    setFilterVisible(false);
  };

  const clearFilters = () => {
    const hasSomethingToClear =
        pendingPriceMin !== '' ||
        pendingPriceMax !== '' ||
        pendingSort !== 'recent' ||
        pendingMinRating > 0 ||
        activeFilters.priceMin !== undefined ||
        activeFilters.priceMax !== undefined ||
        activeFilters.sortBy !== 'recent' ||
        activeFilters.minRating > 0;

    if (!hasSomethingToClear) {
      Alert.alert(
          'Sin filtros',
          'No hay filtros para limpiar.'
      );
      return;
    }

    setPendingPriceMin('');
    setPendingPriceMax('');
    setPendingSort('recent');
    setPendingMinRating(0);

    setActiveFilters({
      priceMin: undefined,
      priceMax: undefined,
      sortBy: 'recent',
      minRating: 0,
    });

    setFilters({
      minRating: undefined,
    });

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
      ) : displayBanners.length === 0 ? null : (
        <View style={styles.bannerContainer}>
          <FlatList
            ref={bannerFlatRef}
            data={displayBanners}
            keyExtractor={b => b._id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            style={{ flex: 1 }}
            onScrollBeginDrag={() => {
              if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
            }}
            onMomentumScrollEnd={e => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / BANNER_WIDTH);
              setBannerIndex(idx);
              if (displayBanners.length > 1) {
                if (bannerAutoRef.current) clearInterval(bannerAutoRef.current);
                bannerAutoRef.current = setInterval(() => {
                  setBannerIndex(prev => {
                    const next = (prev + 1) % displayBanners.length;
                    bannerFlatRef.current?.scrollToOffset({ offset: next * BANNER_WIDTH, animated: true });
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
                  setStoryItems(displayBanners);
                  setStoryIndex(index);
                  setStoryVisible(true);
                }}
              >
                <BannerImage uri={item.imageUrl} />
              </TouchableOpacity>
            )}
          />
          {/* Subtle bottom gradient overlay */}
          <LinearGradient
            colors={['transparent', 'rgba(10,14,38,0.30)']}
            style={styles.bannerBottomOverlay}
            pointerEvents="none"
          />
          {displayBanners.length > 1 ? (
            <View style={styles.bannerDots}>
              {displayBanners.map((_, i) => (
                <View key={i} style={[styles.bannerDot, i === bannerIndex && styles.bannerDotActive]} />
              ))}
            </View>
          ) : null}
        </View>
      )}

      {/* Explorar section */}
      <View style={styles.exploreRow}>
        <View style={styles.exploreTitleGroup}>
          <View style={styles.sectionAccentBar} />
          <View>
            <Text style={styles.exploreTitle}>Explorar</Text>
            <Text style={styles.exploreSubtitle}>Marca, colección y más</Text>
          </View>
        </View>
        <View style={styles.exploreActions}>
          <TouchableOpacity
              style={styles.verTodosBtn}
              onPress={() => {
                requestAnimationFrame(() => {
                  setBrandsModalVisible(true);
                });
              }}
              activeOpacity={0.75}
          >
            <Ionicons
                name="grid-outline"
                size={18}
                color={Colors.white}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterIconBtn, hasActiveFilters && styles.filterIconBtnActive]}
            onPress={openFilterModal}
            activeOpacity={0.75}
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={hasActiveFilters ? Colors.white : Colors.textSecondary}
            />
            {hasActiveFilters && <View style={styles.filterActiveDot} />}
          </TouchableOpacity>
        </View>
      </View>
      <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled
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
            {b._id === FILTER_ALL ? (
              <Ionicons name="apps-outline" size={16} color={selectedBrand === b._id ? '#fff' : Colors.textPrimary} />
            ) : b.iconUrl ? (
              <Image source={{ uri: b.iconUrl }} style={styles.chipLogo} resizeMode="contain" />
            ) : (
              <View style={styles.chipLogoFallback}>
                <Ionicons name="car-outline" size={13} color={selectedBrand === b._id ? '#fff' : Colors.textPrimary} />
              </View>
            )}
            <Text style={[styles.chipText, selectedBrand === b._id && styles.chipTextActive]}>
              {b.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Tiendas Destacadas — premium large cards */}
      {bannersLoading ? (
        <View style={styles.section}>
          <SectionTitle>Tiendas Destacadas</SectionTitle>
          <ActivityIndicator size="small" color={Colors.primary} style={{ marginTop: 8 }} />
        </View>
      ) : storePromos.length > 0 ? (
        <View style={styles.section}>
          <View style={styles.sectionHeaderRow2}>
            <View style={styles.sectionAccentBar} />
            <SectionTitle>Tiendas Destacadas</SectionTitle>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredStoresScroll}
          >
            {storePromos.map((promo, i) => (
              <TouchableOpacity
                key={promo._id}
                style={styles.featuredCard}
                onPress={() => {
                  setStoryItems(storePromos);
                  setStoryIndex(i);
                  setStoryVisible(true);
                }}
                activeOpacity={0.88}
              >
                <ExpoImage
                  source={optimizeCloudinaryUrl(promo.imageUrl, 700)}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                  priority="high"
                  transition={180}
                />
                <View style={styles.featuredAvatar}>
                  {(promo.linkedStoreId as any)?.avatar ? (
                    <Image
                      source={{ uri: (promo.linkedStoreId as any).avatar }}
                      style={styles.featuredAvatarImg}
                      resizeMode="cover"
                    />
                  ) : (
                    <Ionicons name="storefront-outline" size={15} color="rgba(255,255,255,0.75)" />
                  )}
                </View>
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.78)']}
                  style={styles.featuredGradient}
                >
                  <Text style={styles.featuredCatLabel}>Tiendas</Text>
                  <Text style={styles.featuredStoreName} numberOfLines={2}>
                    {promo.linkedStoreId?.storeInfo?.storeName ?? 'Tienda'}
                  </Text>
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>Oficial</Text>
                    <Ionicons name="checkmark-circle" size={13} color={Colors.accent} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Products header */}
      <View style={styles.prodHeader}>
        <View style={styles.prodHeaderLeft}>
          <View style={styles.sectionAccentBar} />
          <SectionTitle>Productos</SectionTitle>
        </View>
        {total > 0 && (
          <View style={styles.productCountBadge}>
            <Text style={styles.productCountText}>{total} artículos</Text>
          </View>
        )}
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
          onRequestClose={() => {
            Keyboard.dismiss();
            setFilterVisible(false);
          }}
      >
        <KeyboardAvoidingView
            style={styles.filterOverlay}
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 20 : 0}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                  flexGrow: 1,
                  justifyContent: 'flex-end',
                }}
            >
              <View style={styles.filterSheet}>
                <View style={styles.filterHandle} />

                <View style={styles.filterHeader}>
                  <Text style={styles.filterTitle}>Filtros y orden</Text>

                  <TouchableOpacity
                      onPress={() => {
                        Keyboard.dismiss();
                        setFilterVisible(false);
                      }}
                  >
                    <Ionicons
                        name="close"
                        size={22}
                        color={Colors.textSecondary}
                    />
                  </TouchableOpacity>
                </View>

                {/* Price range */}
                <Text style={styles.filterSectionLabel}>
                  RANGO DE PRECIO
                </Text>

                <View style={styles.priceRow}>
                  <View style={styles.priceInputWrap}>
                    <Text style={styles.priceInputLabel}>
                      Mínimo
                    </Text>

                    <TextInput
                        style={styles.priceInput}
                        value={pendingPriceMin}
                        onChangeText={(text) =>
                            setPendingPriceMin(
                                text.replace(/[^0-9]/g, '')
                            )
                        }
                        placeholder="$ 0"
                        placeholderTextColor={Colors.textLight}
                        keyboardType="numeric"
                        returnKeyType="done"
                    />
                  </View>

                  <View style={styles.priceSep} />

                  <View style={styles.priceInputWrap}>
                    <Text style={styles.priceInputLabel}>
                      Máximo
                    </Text>

                    <TextInput
                        style={styles.priceInput}
                        value={pendingPriceMax}
                        onChangeText={(text) =>
                            setPendingPriceMax(
                                text.replace(/[^0-9]/g, '')
                            )
                        }
                        placeholder="Sin límite"
                        placeholderTextColor={Colors.textLight}
                        keyboardType="numeric"
                        returnKeyType="done"
                    />
                  </View>
                </View>

                {/* Sort */}
                <Text style={styles.filterSectionLabel}>
                  ORDENAR POR
                </Text>

                <View style={styles.filterChipRow}>
                  {([
                    ['recent', 'Más reciente'],
                    ['price_asc', 'Menor precio'],
                    ['price_desc', 'Mayor precio'],
                  ] as const).map(([val, label]) => (
                      <TouchableOpacity
                          key={val}
                          style={[
                            styles.filterChip,
                            pendingSort === val &&
                            styles.filterChipActive,
                          ]}
                          onPress={() => setPendingSort(val)}
                          activeOpacity={0.75}
                      >
                        <Text
                            style={[
                              styles.filterChipText,
                              pendingSort === val &&
                              styles.filterChipTextActive,
                            ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                  ))}
                </View>

                {/* Min rating */}
                <Text style={styles.filterSectionLabel}>
                  CALIFICACIÓN MÍNIMA
                </Text>

                <View style={styles.filterChipRow}>
                  {([
                    [0, 'Todas'],
                    [3, '3+ ★'],
                    [4, '4+ ★'],
                    [5, '5 ★'],
                  ] as const).map(([val, label]) => (
                      <TouchableOpacity
                          key={val}
                          style={[
                            styles.filterChip,
                            pendingMinRating === val &&
                            styles.filterChipActive,
                          ]}
                          onPress={() => setPendingMinRating(val)}
                          activeOpacity={0.75}
                      >
                        <Text
                            style={[
                              styles.filterChipText,
                              pendingMinRating === val &&
                              styles.filterChipTextActive,
                            ]}
                        >
                          {label}
                        </Text>
                      </TouchableOpacity>
                  ))}
                </View>

                {/* Actions */}
                <View style={styles.filterActions}>
                  <TouchableOpacity
                      style={styles.filterClearBtn}
                      onPress={clearFilters}
                      activeOpacity={0.75}
                  >
                    <Text style={styles.filterClearText}>
                      Limpiar
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                      style={styles.filterApplyBtn}
                      onPress={applyFilters}
                      activeOpacity={0.85}
                  >
                    <Text style={styles.filterApplyText}>
                      Aplicar filtros
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </ScrollView>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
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

      {/* Brands Modal */}
      <Modal
          visible={brandsModalVisible}
          animationType="fade"
          transparent
          statusBarTranslucent
          hardwareAccelerated
          onRequestClose={() => setBrandsModalVisible(false)}
      >
        <View style={styles.allBrandsOverlay}>
          <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setBrandsModalVisible(false)}
          />

          <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : undefined}
              style={{ justifyContent: 'flex-end' }}
          >
            <View style={styles.allBrandsSheet}>
              <View style={styles.allBrandsHandle} />

              <View style={styles.allBrandsHeader}>
                <Text style={styles.allBrandsTitle}>
                  Todas las marcas
                </Text>

                <TouchableOpacity
                    onPress={() => setBrandsModalVisible(false)}
                    hitSlop={{
                      top: 10,
                      bottom: 10,
                      left: 10,
                      right: 10,
                    }}
                >
                  <Ionicons
                      name="close"
                      size={22}
                      color={Colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>

              <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{
                    paddingBottom: 16,
                  }}
              >
                <View style={styles.allBrandsWrap}>
                  {filterBrands.map((b) => (
                      <TouchableOpacity
                          key={b._id}
                          style={[
                            styles.chip,
                            selectedBrand === b._id &&
                            styles.chipActive,
                          ]}
                          activeOpacity={0.75}
                          onPress={() => {
                            handleBrandSelect(b._id);

                            requestAnimationFrame(() => {
                              setBrandsModalVisible(false);
                            });
                          }}
                      >
                        {b._id !== FILTER_ALL &&
                            (b.iconUrl ? (
                                <Image
                                    source={{ uri: b.iconUrl }}
                                    style={styles.chipLogo}
                                    resizeMode="contain"
                                />
                            ) : (
                                <View
                                    style={styles.chipLogoFallback}
                                >
                                  <Ionicons
                                      name="car-outline"
                                      size={14}
                                      color={
                                        selectedBrand === b._id
                                            ? Colors.white
                                            : Colors.textPrimary
                                      }
                                  />
                                </View>
                            ))}

                        <Text
                            style={[
                              styles.chipText,
                              selectedBrand === b._id &&
                              styles.chipTextActive,
                            ]}
                        >
                          {b.name}
                        </Text>
                      </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      <GlobalHeader user={user} profileRoute={profileRoute} />

      {/* Search */}
      <View style={styles.searchWrapper}>
        <SearchBar value={search} onChangeText={handleSearchChange} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <FlatList
          ref={productListRef}
          data={prodLoading && !products.length ? [] : productList}
          keyExtractor={item => item._id}
          numColumns={2}
          columnWrapperStyle={styles.productRow}
          contentContainerStyle={styles.productList}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={Platform.OS === 'android'}
          maxToRenderPerBatch={8}
          windowSize={8}
          initialNumToRender={6}
          ListHeaderComponent={ListHeader}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={refresh}
              tintColor={Colors.primary}
              colors={[Colors.primary]}
            />
          }
          ListFooterComponent={
            <PaginationBar
              page={page}
              pages={pages}
              total={total}
              loading={prodLoading && products.length > 0}
              onPage={p => {
                goToPage(p);
                productListRef.current?.scrollToOffset({ offset: 0, animated: true });
              }}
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
  // ── Container ────────────────────────────────────────────────
  container: { flex: 1, backgroundColor: Colors.background },

  // ── Search area ───────────────────────────────────────────────
  searchWrapper: {
    paddingHorizontal: SPACING,
    paddingTop: 14,
    paddingBottom: 16,
    backgroundColor: Colors.surface,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 6,
    zIndex: 10,
  },

  // ── Banner ────────────────────────────────────────────────────
  // Dark background: shown behind contain-mode images (letterboxing) and
  // during the fade-in skeleton before images load.
  bannerContainer: {
    marginTop: 20,
    marginBottom: 8,
    height: BANNER_HEIGHT,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: Colors.primaryDeep,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 7,
  },
  bannerSkeleton: { backgroundColor: Colors.divider },
  bannerPlaceholder: {
    backgroundColor: Colors.primaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bannerPlaceholderText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 13,
    fontWeight: '500',
  },
  bannerItem: { width: BANNER_WIDTH, height: BANNER_HEIGHT, overflow: 'hidden', backgroundColor: Colors.primaryDeep },
  bannerBottomOverlay: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: 70,
  },
  bannerDots: {
    position: 'absolute', bottom: 14, left: 0, right: 0,
    flexDirection: 'row', justifyContent: 'center', gap: 5,
  },
  bannerDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  bannerDotActive: {
    backgroundColor: Colors.accent, width: 20, height: 6, borderRadius: 3,
  },

  // ── Explorar section ──────────────────────────────────────────
  exploreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 10,
  },
  exploreTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sectionAccentBar: {
    width: 3,
    height: 22,
    borderRadius: 1.5,
    backgroundColor: Colors.accent,
  },
  exploreTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  exploreSubtitle: {
    fontSize: 11,
    color: Colors.textLight,
    marginTop: 1,
    fontWeight: '500',
  },
  exploreActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  verTodosBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,

    backgroundColor: Colors.primaryDark,

    alignItems: 'center',
    justifyContent: 'center',

    shadowColor: Colors.shadowGreen,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },

  verTodosText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  filterIconBtn: {
    width: 40, height: 40, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  filterIconBtnActive: {
    borderColor: Colors.primaryDark,
    backgroundColor: Colors.primaryDark,
  },
  filterActiveDot: {
    position: 'absolute',
    top: 6, right: 6,
    width: 7, height: 7, borderRadius: 3.5,
    backgroundColor: Colors.accent,
    borderWidth: 1.5,
    borderColor: Colors.primaryDark,
  },

  // ── Brand chips ───────────────────────────────────────────────
  chipsScroll: {
    paddingRight: SPACING, gap: 7, paddingBottom: 6,
  },
  chipsLoading: { paddingHorizontal: 8, justifyContent: 'center', height: 48 },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 50,
    borderWidth: 1.5, borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    gap: 5,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 3, elevation: 1,
  },
  chipActive: { backgroundColor: Colors.primaryDark, borderColor: Colors.primaryDark },
  chipText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  chipTextActive: { color: Colors.white, fontWeight: '700' },
  chipLogo: { width: 20, height: 20, borderRadius: 5 },
  chipLogoFallback: {
    width: 20, height: 20, borderRadius: 5,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Sections ──────────────────────────────────────────────────
  section: { marginTop: 24, gap: 14 },
  sectionHeaderRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  sectionHeaderRow2: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },

  // ── Featured store cards ──────────────────────────────────────
  featuredStoresScroll: { paddingBottom: 6, gap: 14, paddingRight: SPACING },
  featuredCard: {
    width: Math.round(width * 0.44),
    height: Math.round(width * 0.66),
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: Colors.primaryDeep,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 16,
    elevation: 10,
  },
  featuredAvatar: {
    position: 'absolute', top: 14, left: 14,
    width: 36, height: 36, borderRadius: 18,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.70)',
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  featuredAvatarImg: { width: '100%', height: '100%' },
  featuredGradient: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: 14, paddingTop: 50, paddingBottom: 16,
    gap: 3,
  },
  featuredCatLabel: {
    fontSize: 10, fontWeight: '700',
    color: Colors.accent, letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  featuredStoreName: {
    fontSize: 15, fontWeight: '800',
    color: Colors.white, lineHeight: 20,
  },
  featuredBadge: {
    flexDirection: 'row', alignItems: 'center',
    gap: 4, marginTop: 6,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 10,
    paddingHorizontal: 8, paddingVertical: 3,
  },
  featuredBadgeText: {
    fontSize: 10, fontWeight: '700',
    color: 'rgba(255,255,255,0.90)',
    letterSpacing: 0.3,
  },

  // ── Products section ──────────────────────────────────────────
  prodHeader: {
    paddingTop: 26,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  prodHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  productCountBadge: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  productCountText: {
    fontSize: 11, fontWeight: '700', color: Colors.textSecondary,
  },
  productList: { paddingHorizontal: SPACING, paddingBottom: 32, gap: SPACING },
  productRow: { gap: SPACING, justifyContent: 'space-between' },
  loadingContainer: { alignItems: 'center', paddingVertical: 56 },
  footerLoader: { alignItems: 'center', paddingVertical: 24 },

  // ── Empty states ──────────────────────────────────────────────
  empty: {
    alignItems: 'center', paddingVertical: 56,
    gap: 14, paddingHorizontal: SPACING * 2,
  },
  emptyTitle: {
    fontSize: Math.min(width * 0.043, 16),
    fontWeight: '700', color: Colors.textPrimary, textAlign: 'center', lineHeight: 24,
  },
  emptyNoProducts: {
    fontSize: Math.min(width * 0.043, 16),
    fontWeight: '600', color: Colors.textSecondary, textAlign: 'center',
  },
  clearBtn: {
    marginTop: 4, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: Colors.primaryDark, borderRadius: 14,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22, shadowRadius: 8, elevation: 4,
  },
  clearBtnText: { fontSize: 14, fontWeight: '700', color: Colors.white },

  // ── Filter modal ──────────────────────────────────────────────
  filterOverlay: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  filterSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28, borderTopRightRadius: 28,
    borderTopWidth: 1, borderTopColor: 'rgba(196,162,74,0.12)',
    padding: 20, paddingBottom: 36, gap: 14,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12, shadowRadius: 14, elevation: 14,
  },
  filterHandle: {
    width: 48, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(28,35,64,0.18)',
    alignSelf: 'center', marginBottom: 4,
  },
  filterHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', paddingBottom: 4,
  },
  filterTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  filterSectionLabel: {
    fontSize: 10, fontWeight: '800', color: Colors.primaryMid,
    letterSpacing: 1.0, marginBottom: -4,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  priceInputWrap: { flex: 1, gap: 4 },
  priceInputLabel: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  priceInput: {
    height: 46, backgroundColor: Colors.background, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.borderLight, paddingHorizontal: 12,
    fontSize: 14, color: Colors.textPrimary,
  },
  priceSep: { width: 12, height: 1.5, backgroundColor: Colors.border, marginTop: 18 },
  filterChipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filterChip: {
    paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20,
    borderWidth: 1.5, borderColor: Colors.borderLight, backgroundColor: Colors.surface,
  },
  filterChipActive: { borderColor: Colors.primaryDark, backgroundColor: Colors.primaryDark },
  filterChipText: { fontSize: 13, fontWeight: '500', color: Colors.textSecondary },
  filterChipTextActive: { color: Colors.white, fontWeight: '700' },
  filterActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  filterClearBtn: {
    flex: 1, height: 50, borderRadius: 14,
    borderWidth: 1.5, borderColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  filterClearText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  filterApplyBtn: {
    flex: 2, height: 50, borderRadius: 14,
    backgroundColor: Colors.primaryDark,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  filterApplyText: { fontSize: 15, fontWeight: '700', color: Colors.white },

  // ── Brands modal ──────────────────────────────────────────────
  allBrandsOverlay: {
    flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end',
  },
  allBrandsSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderTopColor: 'rgba(196,162,74,0.12)',
    padding: 20,
    paddingBottom: 36,
    height: '80%',
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 14,
  },
  allBrandsHandle: {
    width: 48, height: 4, borderRadius: 2,
    backgroundColor: 'rgba(28,35,64,0.18)',
    alignSelf: 'center', marginBottom: 12,
  },
  allBrandsHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 16,
  },
  allBrandsTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  allBrandsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sectionErrorText: {
    fontSize: 13, color: Colors.textSecondary, fontStyle: 'italic', marginTop: 4,
  },
});
