import React, { useContext, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  Animated,
  FlatList,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  Dimensions,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { catalogsService, CatalogDetail } from '../../src/services/catalogs.service';
import { ProductCard } from '../../src/components/product/ProductCard';
import { FavoritesContext } from '../../src/context/FavoritesContext';

const { width } = Dimensions.get('window');
const BANNER_HEIGHT = 220;
const HEADER_THRESHOLD = BANNER_HEIGHT - 70;

export default function CatalogScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);

  const [catalog, setCatalog] = useState<CatalogDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);

  const FILTER_ALL = 'all';
  const [selectedBrand, setSelectedBrand] = useState(FILTER_ALL);
  const scrollY = useRef(new Animated.Value(0)).current;

  const fetchCatalog = async (silent = false) => {
    if (!silent) setLoading(true);
    setError(false);
    try {
      const data = await catalogsService.getById(id ?? '');
      setCatalog(data);
    } catch (err) {
      console.error('[catalog] fetch failed:', err);
      setError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, [id]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchCatalog(true);
  };

  // ── Animated header opacity ──────────────────────────────────────────────────
  const headerBgOpacity = scrollY.interpolate({
    inputRange: [HEADER_THRESHOLD - 30, HEADER_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  // ── Loading / Error ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primaryMid} />
      </View>
    );
  }

  if (error || !catalog) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <LinearGradient colors={Colors.headerGradient} style={styles.errorHeader}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
        </LinearGradient>
        <View style={styles.errorBody}>
          <Ionicons name="albums-outline" size={48} color={Colors.textLight} />
          <Text style={styles.errorTitle}>Catálogo no encontrado</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.errorBackBtn}>
            <Text style={styles.errorBackText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const sellerName =
    typeof catalog.seller === 'object'
      ? (catalog.seller.storeInfo?.storeName ?? catalog.seller.name ?? '')
      : '';

  // Out-of-stock products always go last (stable sort keeps the catalog order).
  const products = [...(catalog.products ?? [])].sort(
    (a, b) => (Number((a as any).stock) > 0 ? 0 : 1) - (Number((b as any).stock) > 0 ? 0 : 1)
  );
  const catalogBrands = [
    {
      _id: FILTER_ALL,
      name: 'Todos',
      iconUrl: undefined,
    },
    ...Array.from(
        new Map(
            products
                .filter(
                    p =>
                        typeof p.brand === 'object' &&
                        p.brand &&
                        (p.brand as any)._id
                )
                .map(p => [
                  (p.brand as any)._id,
                  {
                    _id: (p.brand as any)._id,
                    name: (p.brand as any).name,
                    iconUrl: (p.brand as any).iconUrl,
                  },
                ])
        ).values()
    ),
  ];

  // ── List Header = banner + info ──────────────────────────────────────────────
  const ListHeader = (
    <View>
      {/* Banner */}
      <View style={styles.banner}>
        {catalog.bannerImage ? (
          <Image
            source={{ uri: catalog.bannerImage }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[Colors.primaryMid, Colors.primaryDark, Colors.primaryDeep]}
            style={StyleSheet.absoluteFill}
          />
        )}

        {!catalog.bannerImage && (
          <Ionicons name="albums" size={60} color="rgba(196,162,74,0.30)" />
        )}

        {/* Gradient scrim */}
        <LinearGradient
          colors={['rgba(0,0,0,0)', 'rgba(10,14,38,0.75)']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0.3 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
        />

        {/* Back button inside banner */}
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.floatingBack, { top: insets.top + 8 }]}
        >
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>

        {/* Title inside banner */}
        <View style={[styles.bannerContent, { paddingBottom: 16 }]}>
          <Text style={styles.bannerTitle} numberOfLines={3}>
            {catalog.title}
          </Text>
          {sellerName ? (
            <Text style={styles.bannerSeller} numberOfLines={1}>
              por {sellerName}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Catalog meta */}
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="cube-outline" size={16} color={Colors.accent} />
          <Text style={styles.metaText}>
            {products.length} {products.length === 1 ? 'producto' : 'productos'}
          </Text>
        </View>
        {catalog.description ? (
          <View style={styles.metaDivider} />
        ) : null}
      </View>

      {catalog.description ? (
        <View style={styles.descSection}>
          <Text style={styles.descText}>{catalog.description}</Text>
        </View>
      ) : null}

      {/* Products section title */}
      {products.length > 0 && (
        <View style={styles.sectionHeader}>
          <View style={styles.sectionBar} />
          <Text style={styles.sectionTitle}>Productos</Text>
        </View>
      )}
      {products.length > 0 && (
          <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.brandChipsScroll}
          >
            {catalogBrands.map(b => (
                <TouchableOpacity
                    key={b._id}
                    style={[
                      styles.brandChip,
                      selectedBrand === b._id &&
                      styles.brandChipActive,
                    ]}
                    onPress={() => setSelectedBrand(b._id)}
                    activeOpacity={0.75}
                >
                  {b._id === FILTER_ALL ? (
                      <Ionicons
                          name="apps-outline"
                          size={16}
                          color={
                            selectedBrand === b._id
                                ? '#fff'
                                : Colors.textPrimary
                          }
                      />
                  ) : b.iconUrl ? (
                      <Image
                          source={{ uri: b.iconUrl }}
                          style={styles.brandChipLogo}
                          resizeMode="contain"
                      />
                  ) : (
                      <Ionicons
                          name="car-outline"
                          size={16}
                          color={
                            selectedBrand === b._id
                                ? '#fff'
                                : Colors.textPrimary
                          }
                      />
                  )}

                  <Text
                      style={[
                        styles.brandChipText,
                        selectedBrand === b._id &&
                        styles.brandChipTextActive,
                      ]}
                  >
                    {b.name}
                  </Text>
                </TouchableOpacity>
            ))}
          </ScrollView>
      )}
    </View>
  );

  const ListEmpty = (
    <View style={styles.emptyProducts}>
      <Ionicons name="cube-outline" size={40} color={Colors.textLight} />
      <Text style={styles.emptyProductsText}>Este catálogo no tiene productos aún</Text>
    </View>
  );

  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Compact sticky header (appears on scroll) */}
      <Animated.View
        style={[
          styles.stickyHeader,
          { opacity: headerBgOpacity, paddingTop: insets.top },
        ]}
        pointerEvents="box-none"
      >
        <LinearGradient colors={Colors.headerGradient} style={StyleSheet.absoluteFill} />
        <View style={styles.stickyHeaderContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.stickyBackBtn}>
            <Ionicons name="arrow-back" size={20} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.stickyTitle} numberOfLines={1}>
            {catalog.title}
          </Text>
          <View style={{ width: 38 }} />
        </View>
      </Animated.View>

      {/* Product grid */}
      <Animated.FlatList
          data={
            selectedBrand === FILTER_ALL
                ? products
                : products.filter(
                    p =>
                        typeof p.brand === 'object' &&
                        p.brand &&
                        (p.brand as any)._id === selectedBrand
                )
          }        keyExtractor={(item) => item._id}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 24 }]}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: true }
        )}
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primaryMid}
          />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isFavorite={favoriteIds.includes(item._id)}
            onFavoriteToggle={toggleFavorite}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },

  // ── Sticky header ─────────────────────────────────────────────────────────
  stickyHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  stickyHeaderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  stickyBackBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stickyTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: -0.2,
  },

  // ── Banner ─────────────────────────────────────────────────────────────────
  banner: {
    width,
    height: BANNER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: Colors.primaryDeep,
  },
  floatingBack: {
    position: 'absolute',
    left: 14,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(10,14,38,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerContent: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    gap: 4,
  },
  bannerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 30,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  bannerSeller: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.75)',
  },

  // ── Meta ───────────────────────────────────────────────────────────────────
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 2,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  metaDivider: {
    width: 1,
    height: 14,
    backgroundColor: Colors.border,
  },

  // ── Description ────────────────────────────────────────────────────────────
  descSection: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
  },
  descText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  // ── Section header ─────────────────────────────────────────────────────────
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 10,
  },
  sectionBar: {
    width: 3,
    height: 22,
    borderRadius: 2,
    backgroundColor: Colors.accent,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  //carrusel de marcas
  brandChipsScroll: {
    paddingHorizontal: 16,
    paddingBottom: 6,
    gap: 8,
  },

  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
    gap: 5,
    marginRight: 8,
  },

  brandChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },

  brandChipText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },

  brandChipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },

  brandChipLogo: {
    width: 20,
    height: 20,
    borderRadius: 5,
  },
  // ── Product grid ───────────────────────────────────────────────────────────
  listContent: {
    paddingBottom: 32,
  },
  columnWrapper: {
    paddingHorizontal: 12,
    gap: 8,
    marginBottom: 8,
  },

  // ── Empty ──────────────────────────────────────────────────────────────────
  emptyProducts: {
    alignItems: 'center',
    paddingTop: 40,
    gap: 12,
  },
  emptyProductsText: {
    fontSize: 14,
    color: Colors.textLight,
    textAlign: 'center',
  },

  // ── Error ──────────────────────────────────────────────────────────────────
  errorHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 80,
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  backBtn: { padding: 4 },
  errorBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  errorBackBtn: {
    marginTop: 8,
    paddingHorizontal: 24,
    paddingVertical: 11,
    backgroundColor: Colors.primaryDark,
    borderRadius: 20,
  },
  errorBackText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
  },
});
