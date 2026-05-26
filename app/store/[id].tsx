import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  Image,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
  Pressable,
  Linking,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useStore } from '../../src/hooks/useStores';
import { useProducts } from '../../src/hooks/useProducts';
import { useBrands } from '../../src/hooks/useBrands';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { openWhatsApp } from '../../src/utils/openWhatsApp';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { ProductCard } from '../../src/components/product/ProductCard';
import { StarRating } from '../../src/components/ui/StarRating';
import { RatingPicker } from '../../src/components/ui/RatingPicker';
import { useAuthStore } from '../../src/store/authStore';
import { reportsService, REPORT_REASONS, ReportReason } from '../../src/services/reports.service';

const { width } = Dimensions.get('window');
const BANNER_HEIGHT = 220;

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { store, loading: storeLoading, error } = useStore(id ?? '');
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);
  const { user } = useAuthStore();

  // Live rating state — updated when user submits a rating
  const [liveRating, setLiveRating] = useState<number | null>(null);
  const [liveTotalReviews, setLiveTotalReviews] = useState<number | null>(null);

  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const { brands, loading: brandsLoading } = useBrands();

  // Debounce search — avoids an API call on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const {
    products,
    total,
    loading: productsLoading,
    refreshing,
    loadingMore,
    hasMore,
    fetchMore,
    refresh,
    setFilters,
  } = useProducts(id ? { seller: id } : {});

  // Keep API filters in sync with local UI state
  useEffect(() => {
    setFilters({
      brand: selectedBrand ?? undefined,
      search: debouncedSearch || undefined,
    });
  }, [selectedBrand, debouncedSearch]);

  const [reportVisible, setReportVisible] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason | null>(null);
  const [reportDescription, setReportDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const handleReport = async () => {
    if (!store || !reportReason) return;
    setSubmittingReport(true);
    try {
      await reportsService.create({
        targetType: 'store',
        targetId: store._id,
        reason: reportReason,
        description: reportDescription.trim() || undefined,
      });
      setReportVisible(false);
      setReportReason(null);
      setReportDescription('');
      Alert.alert('Reporte enviado', 'Gracias, el administrador revisará tu reporte.');
    } catch {
      Alert.alert('Error', 'No se pudo enviar el reporte. Intenta de nuevo.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const waScale = useRef(new Animated.Value(1)).current;
  const press = useCallback(
    () =>
      Animated.spring(waScale, {
        toValue: 0.95,
        useNativeDriver: true,
        friction: 8,
      }).start(),
    [waScale],
  );
  const release = useCallback(
    () =>
      Animated.spring(waScale, {
        toValue: 1,
        useNativeDriver: true,
        friction: 8,
      }).start(),
    [waScale],
  );
  const openLink = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

  if (storeLoading) return <LoadingSpinner fullscreen />;

  if (error || !store) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="storefront-outline" size={64} color={Colors.border} />
        <Text style={styles.errorTitle}>Tienda no encontrada</Text>
        <TouchableOpacity style={styles.errorBtn} onPress={() => router.back()}>
          <Text style={styles.errorBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const si = store.storeInfo;
  const storeName = si?.storeName ?? store.name;
  const raw = si?.startDate ?? store.createdAt;
  const sinceYear = raw ? new Date(raw).getFullYear() : '2024';

  const hasWhatsApp = !!si?.whatsappNumber;
  const hasInstagram = !!si?.instagramUrl;
  const hasFacebook = !!si?.facebookUrl;
  const hasPhone = !!store.phone;
  const hasCatalog = !!si?.catalogPdfUrl;
  const hasContact = hasWhatsApp || hasInstagram || hasFacebook || hasPhone;
  const displayRating = liveRating ?? store.averageRating ?? 0;
  const displayTotalReviews = liveTotalReviews ?? store.totalReviews ?? 0;
  const hasRating = displayTotalReviews > 0;
  const isSelf = user?.id === store._id;

  const contactItems = [
    hasWhatsApp && { key: 'wa' },
    hasInstagram && { key: 'ig' },
    hasFacebook && { key: 'fb' },
    hasPhone && { key: 'ph' },
  ].filter(Boolean) as { key: string }[];

  // ─── ListHeaderComponent ──────────────────────────────────────
  const ListHeader = (
    <View>
      {/* Banner hero with gradient overlay */}
      <View style={styles.bannerWrap}>
        {si?.bannerImage ? (
          <Image
            source={{ uri: si.bannerImage }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[Colors.primaryDeep, Colors.headerBg, Colors.primaryMid]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}
        {/* Bottom fade to surface — creates seamless hero blend */}
        <LinearGradient
          colors={['transparent', 'rgba(255,255,255,0.55)', Colors.surface]}
          locations={[0, 0.7, 1]}
          style={styles.bannerBottomFade}
          pointerEvents="none"
        />
      </View>

      {/* Hero */}
      <View style={styles.heroSection}>
        <View style={styles.avatarWrapper}>
          {store.avatar ?? si?.bannerImage ? (
            <Image
              source={{ uri: (store.avatar ?? si!.bannerImage)! }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Ionicons name="storefront" size={36} color={Colors.primaryMid} />
            </View>
          )}
        </View>
        <Text style={styles.storeName}>{storeName}</Text>
        <Text style={styles.since}>Vendedor de confianza desde {sinceYear}</Text>

        {/* Rating display */}
        <StarRating
          rating={displayRating}
          totalReviews={displayTotalReviews}
          size="md"
          showCount
          noReviewsLabel
        />

        {/* Rating picker — shown if user is authenticated and not the store owner */}
        {user && !isSelf ? (
          <View style={styles.ratingPickerWrap}>
            <RatingPicker
              sellerId={store._id}
              isSelf={isSelf}
              onRated={(avg, count) => {
                setLiveRating(avg);
                setLiveTotalReviews(count);
              }}
            />
          </View>
        ) : null}
      </View>

      {/* About */}
      {si?.description ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOBRE EL VENDEDOR</Text>
          <Text style={styles.about}>{si.description}</Text>
        </View>
      ) : null}

      {/* Contact & Social */}
      {hasContact && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CONTACTO Y REDES</Text>
          <View style={styles.contactCard}>
            {hasWhatsApp && (
              <>
                <Animated.View style={{ transform: [{ scale: waScale }] }}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.contactRow,
                      pressed && styles.contactRowPressed,
                    ]}
                    onPress={() =>
                      openWhatsApp(
                        si!.whatsappNumber!,
                        `¡Hola! Me interesa tu tienda "${storeName}" en Cars Collections.`,
                      )
                    }
                    onPressIn={press}
                    onPressOut={release}
                  >
                    <View style={[styles.contactIcon, { backgroundColor: Colors.whatsapp }]}>
                      <Ionicons name="logo-whatsapp" size={18} color="#fff" />
                    </View>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactLabel}>WhatsApp</Text>
                      <Text style={styles.contactValue}>{si!.whatsappNumber}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                  </Pressable>
                </Animated.View>
                {contactItems.findIndex((c) => c.key === 'wa') <
                  contactItems.length - 1 && <View style={styles.rowDivider} />}
              </>
            )}

            {hasInstagram && (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.contactRow,
                    pressed && styles.contactRowPressed,
                  ]}
                  onPress={() => openLink(si!.instagramUrl!)}
                >
                  <View style={[styles.contactIcon, { backgroundColor: '#E1306C' }]}>
                    <Ionicons name="logo-instagram" size={18} color="#fff" />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>Instagram</Text>
                    <Text style={styles.contactValue} numberOfLines={1}>
                      {si!.instagramUrl}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                </Pressable>
                {contactItems.findIndex((c) => c.key === 'ig') <
                  contactItems.length - 1 && <View style={styles.rowDivider} />}
              </>
            )}

            {hasFacebook && (
              <>
                <Pressable
                  style={({ pressed }) => [
                    styles.contactRow,
                    pressed && styles.contactRowPressed,
                  ]}
                  onPress={() => openLink(si!.facebookUrl!)}
                >
                  <View style={[styles.contactIcon, { backgroundColor: '#1877F2' }]}>
                    <Ionicons name="logo-facebook" size={18} color="#fff" />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>Facebook</Text>
                    <Text style={styles.contactValue} numberOfLines={1}>
                      {si!.facebookUrl}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                </Pressable>
                {contactItems.findIndex((c) => c.key === 'fb') <
                  contactItems.length - 1 && <View style={styles.rowDivider} />}
              </>
            )}

            {hasPhone && (
              <Pressable
                style={({ pressed }) => [
                  styles.contactRow,
                  pressed && styles.contactRowPressed,
                ]}
                onPress={() => openLink(`tel:${store.phone}`)}
              >
                <View style={[styles.contactIcon, { backgroundColor: Colors.primaryMid }]}>
                  <Ionicons name="call-outline" size={18} color="#fff" />
                </View>
                <View style={styles.contactInfo}>
                  <Text style={styles.contactLabel}>Teléfono</Text>
                  <Text style={styles.contactValue}>{store.phone}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
              </Pressable>
            )}
          </View>
        </View>
      )}

      {/* Catalog PDF */}
      {hasCatalog && (
        <View style={styles.section}>
          <TouchableOpacity
            style={styles.catalogPdfBtn}
            onPress={() => openLink(si!.catalogPdfUrl!)}
            activeOpacity={0.8}
          >
            <View style={[styles.contactIcon, { backgroundColor: Colors.accent }]}>
              <Ionicons
                name="document-text-outline"
                size={18}
                color={Colors.primaryDark}
              />
            </View>
            <Text style={styles.catalogPdfText}>Ver Catálogo PDF</Text>
            <Ionicons name="open-outline" size={16} color={Colors.primaryDark} />
          </TouchableOpacity>
        </View>
      )}

      {/* ── Catalog section ─────────────────────────────── */}
      <View style={styles.catalogHeader}>
        <View>
          <Text style={styles.catalogTitle}>Catálogo</Text>
          {!productsLoading && (
            <Text style={styles.catalogCount}>
              {total} {total === 1 ? 'producto' : 'productos'}
              {selectedBrand ? ` · ${brands.find(b => b._id === selectedBrand)?.name ?? ''}` : ''}
            </Text>
          )}
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrapper}>
        <Ionicons name="search-outline" size={15} color={Colors.textLight} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar en este catálogo..."
          placeholderTextColor={Colors.textLight}
          value={searchInput}
          onChangeText={setSearchInput}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {searchInput.length > 0 && (
          <TouchableOpacity onPress={() => setSearchInput('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={16} color={Colors.textLight} />
          </TouchableOpacity>
        )}
      </View>

      {/* Brand chips — dynamic from API */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.brandChipsScroll}
        keyboardShouldPersistTaps="handled"
      >
        {brandsLoading ? (
          <ActivityIndicator size="small" color={Colors.primaryMid} style={{ marginHorizontal: 16 }} />
        ) : (
          <>
            <TouchableOpacity
              style={[styles.brandChip, selectedBrand === null && styles.brandChipActive]}
              onPress={() => setSelectedBrand(null)}
              activeOpacity={0.75}
            >
              <Ionicons
                name="apps-outline"
                size={13}
                color={selectedBrand === null ? Colors.white : Colors.textSecondary}
              />
              <Text style={[styles.brandChipText, selectedBrand === null && styles.brandChipTextActive]}>
                Todos
              </Text>
            </TouchableOpacity>
            {brands.map(b => (
              <TouchableOpacity
                key={b._id}
                style={[styles.brandChip, selectedBrand === b._id && styles.brandChipActive]}
                onPress={() => setSelectedBrand(b._id)}
                activeOpacity={0.75}
              >
                {b.iconUrl ? (
                  <Image source={{ uri: b.iconUrl }} style={styles.brandChipIcon} resizeMode="contain" />
                ) : (
                  <Ionicons
                    name="car-outline"
                    size={13}
                    color={selectedBrand === b._id ? Colors.white : Colors.textSecondary}
                  />
                )}
                <Text style={[styles.brandChipText, selectedBrand === b._id && styles.brandChipTextActive]}>
                  {b.name}
                </Text>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>

      {/* Separator before grid */}
      <View style={styles.gridTopSep} />
    </View>
  );

  // ─── Empty state ──────────────────────────────────────────────
  const EmptyState = productsLoading ? (
    <View style={styles.loadingCenter}>
      <ActivityIndicator color={Colors.primaryMid} size="large" />
    </View>
  ) : (
    <View style={styles.empty}>
      <Ionicons name="cube-outline" size={52} color={Colors.border} />
      <Text style={styles.emptyTitle}>Sin productos</Text>
      <Text style={styles.emptyText}>
        {searchInput || selectedBrand
          ? 'No hay productos que coincidan con este filtro'
          : 'Esta tienda aún no ha publicado productos'}
      </Text>
      {(searchInput || selectedBrand) && (
        <TouchableOpacity
          style={styles.clearFiltersBtn}
          onPress={() => {
            setSearchInput('');
            setSelectedBrand(null);
          }}
        >
          <Text style={styles.clearFiltersBtnText}>Limpiar filtros</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {/* Sticky header */}
      <LinearGradient
        colors={Colors.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {storeName}
        </Text>
        {user && !isSelf ? (
          <TouchableOpacity
            onPress={() => setReportVisible(true)}
            style={styles.headerBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="flag-outline" size={22} color={Colors.white} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 38 }} />
        )}
      </LinearGradient>

      {/* Paginated product FlatList — ListHeaderComponent holds all store info + filters */}
      <FlatList
        data={products}
        keyExtractor={(item) => item._id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: insets.bottom + 28 },
        ]}
        ListHeaderComponent={ListHeader}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            isFavorite={favoriteIds.includes(item._id)}
            onFavoriteToggle={toggleFavorite}
          />
        )}
        onEndReached={() => {
          if (hasMore && !loadingMore) fetchMore();
        }}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={Colors.primaryMid}
            colors={[Colors.primaryMid]}
          />
        }
        ListEmptyComponent={EmptyState}
        ListFooterComponent={
          loadingMore ? (
            <ActivityIndicator
              color={Colors.primaryMid}
              style={styles.loadingMore}
            />
          ) : null
        }
        showsVerticalScrollIndicator={false}
      />

      {/* Report modal */}
      <Modal
        visible={reportVisible}
        transparent
        animationType="slide"
        onRequestClose={() => { setReportVisible(false); setReportReason(null); setReportDescription(''); }}
      >
        <View style={styles.reportOverlay}>
          <View style={styles.reportSheet}>
            <View style={styles.reportHandle} />
            <Text style={styles.reportTitle}>Reportar tienda</Text>
            <Text style={styles.reportSubtitle}>¿Por qué reportas esta tienda?</Text>
            {REPORT_REASONS.map(r => (
              <TouchableOpacity
                key={r.value}
                style={styles.reportOption}
                onPress={() => setReportReason(r.value)}
                activeOpacity={0.75}
              >
                <View style={[styles.reportRadio, reportReason === r.value && styles.reportRadioActive]}>
                  {reportReason === r.value ? <View style={styles.reportRadioDot} /> : null}
                </View>
                <Text style={[styles.reportOptionText, reportReason === r.value && styles.reportOptionTextActive]}>
                  {r.label}
                </Text>
              </TouchableOpacity>
            ))}
            <TextInput
              style={styles.reportInput}
              placeholder="Detalles adicionales (opcional)"
              placeholderTextColor={Colors.textLight}
              value={reportDescription}
              onChangeText={setReportDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
            <View style={styles.reportBtnRow}>
              <TouchableOpacity
                style={styles.reportCancelBtn}
                onPress={() => { setReportVisible(false); setReportReason(null); setReportDescription(''); }}
              >
                <Text style={styles.reportCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.reportSubmitBtn, (!reportReason || submittingReport) && { opacity: 0.5 }]}
                onPress={handleReport}
                disabled={!reportReason || submittingReport}
              >
                {submittingReport ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.reportSubmitText}>Enviar</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },

  // ── Header ──────────────────────────────────────────────────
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
  headerBtn: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  // ── Banner ──────────────────────────────────────────────────
  bannerWrap: {
    width: '100%',
    height: BANNER_HEIGHT,
    overflow: 'hidden',
  },
  bannerBottomFade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 90,
  },

  // ── Hero ────────────────────────────────────────────────────
  heroSection: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingBottom: 20,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  avatarWrapper: {
    marginTop: -52,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.accent,
    padding: 3,
    backgroundColor: Colors.surface,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 6,
  },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarFallback: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {
    fontSize: Math.min(width * 0.048, 18),
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  since: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  ratingPickerWrap: {
    marginTop: 14,
    width: '100%',
    paddingHorizontal: 16,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 2,
  },
  ratingText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginLeft: 2,
  },

  // ── Sections ────────────────────────────────────────────────
  section: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  about: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },

  // ── Contact ─────────────────────────────────────────────────
  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: 'hidden',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  contactRowPressed: { backgroundColor: Colors.divider },
  contactIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: { flex: 1 },
  contactLabel: { fontSize: 11, color: Colors.textLight, marginBottom: 2 },
  contactValue: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  rowDivider: {
    height: 1,
    backgroundColor: Colors.divider,
    marginLeft: 62,
  },

  // ── Catalog PDF ─────────────────────────────────────────────
  catalogPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  catalogPdfText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  // ── Catalog header + filters ─────────────────────────────────
  catalogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 0,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    marginTop: 8,
  },
  catalogTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  catalogCount: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },

  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.divider,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  // ── Brand chips ──────────────────────────────────────────────
  brandChipsScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  brandChipActive: {
    backgroundColor: Colors.primaryDark,
    borderColor: Colors.primaryDark,
  },
  brandChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  brandChipTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  brandChipIcon: {
    width: 18,
    height: 18,
    borderRadius: 4,
  },
  gridTopSep: { height: 4 },

  // ── FlatList ─────────────────────────────────────────────────
  listContent: { flexGrow: 1 },
  row: {
    paddingHorizontal: 16,
    gap: 16,
    marginBottom: 16,
  },

  // ── Empty / loading states ───────────────────────────────────
  empty: {
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  emptyText: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  clearFiltersBtn: {
    marginTop: 6,
    backgroundColor: Colors.accent,
    borderRadius: 10,
    paddingHorizontal: 20,
    paddingVertical: 9,
  },
  clearFiltersBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.primaryDark,
  },
  loadingCenter: {
    paddingTop: 48,
    alignItems: 'center',
  },
  loadingMore: { marginVertical: 16 },

  // ── Report modal ─────────────────────────────────────────────
  reportOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  reportSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
    gap: 12,
  },
  reportHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 4,
  },
  reportTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  reportSubtitle: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  reportOption: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingVertical: 11, paddingHorizontal: 4,
    borderBottomWidth: 1, borderBottomColor: Colors.divider,
  },
  reportRadio: {
    width: 20, height: 20, borderRadius: 10,
    borderWidth: 2, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  reportRadioActive: { borderColor: Colors.primaryMid },
  reportRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primaryMid },
  reportOptionText: { flex: 1, fontSize: 14, color: Colors.textPrimary },
  reportOptionTextActive: { fontWeight: '700', color: Colors.primaryMid },
  reportInput: {
    height: 80, backgroundColor: Colors.background, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: 12, paddingTop: 10,
    fontSize: 14, color: Colors.textPrimary,
  },
  reportBtnRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  reportCancelBtn: {
    flex: 1, height: 48, borderRadius: 12,
    borderWidth: 1.5, borderColor: Colors.border,
    alignItems: 'center', justifyContent: 'center',
  },
  reportCancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary },
  reportSubmitBtn: {
    flex: 1, height: 48, borderRadius: 12,
    backgroundColor: '#E53935', alignItems: 'center', justifyContent: 'center',
  },
  reportSubmitText: { fontSize: 15, fontWeight: '700', color: '#fff' },

  // ── Error ────────────────────────────────────────────────────
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
    backgroundColor: Colors.background,
  },
  errorTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  errorBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginTop: 4,
  },
  errorBtnText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 15 },
});
