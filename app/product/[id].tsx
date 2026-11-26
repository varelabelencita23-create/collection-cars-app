import React, { useState, useRef, useContext, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  StatusBar,
  Animated,
  Pressable,
  Modal,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useProduct } from '../../src/hooks/useProducts';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { openWhatsApp } from '../../src/utils/openWhatsApp';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { StoreCard } from '../../src/components/store/StoreCard';
import { StarRating } from '../../src/components/ui/StarRating';
import { RatingPicker } from '../../src/components/ui/RatingPicker';
import { ratingsService, SellerRatingSummary } from '../../src/services/ratings.service';
import { useAuthStore } from '../../src/store/authStore';
import { reportsService, ReportReason } from '../../src/services/reports.service';
import { ReportModal } from '../../src/components/ui/ReportModal';
import { extractApiError } from '../../src/utils/extractApiError';
import { optimizeCloudinaryUrl } from '../../src/utils/cloudinary';

const { width } = Dimensions.get('window');
const IMAGE_HEIGHT = Math.min(width * 0.9, 360);

export default function ProductDetailScreen() {
  const params = useLocalSearchParams();
  const id = params.id as string;
  const dataParam = params.data as string | undefined;
  const insets = useSafeAreaInsets();

  let localProduct: ReturnType<typeof useProduct>['product'] = null;
  if (dataParam) {
    try { localProduct = JSON.parse(dataParam) as typeof localProduct; } catch (err) {
      console.warn('[product] failed to parse local data param, will fetch from API:', err);
    }
  }
  const hasLocal = !!localProduct;

  const { product: apiProduct, similar, loading: apiLoading, error: apiError } = useProduct(
    hasLocal ? '' : (id ?? '')
  );
  const product = localProduct ?? apiProduct;
  const loading = hasLocal ? false : apiLoading;
  const error = hasLocal ? null : apiError;

  const { user } = useAuthStore();
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [imageZoomVisible, setImageZoomVisible] = useState(false);
  const [sellerRating, setSellerRating] = useState<SellerRatingSummary | null>(null);
  const [liveAvgRating, setLiveAvgRating] = useState<number | null>(null);
  const [liveTotalReviews, setLiveTotalReviews] = useState<number | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const whatsappScale = useRef(new Animated.Value(1)).current;

  const press = (a: Animated.Value) =>
    Animated.spring(a, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const release = (a: Animated.Value) =>
    Animated.spring(a, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  // Fetch seller rating after product is known
  useEffect(() => {
    if (!product?.seller?._id) return;
    ratingsService.getSellerRating(product.seller._id)
      .then(setSellerRating)
      .catch((err) => { console.warn('[product] seller rating fetch failed:', err); });
  }, [product?.seller?._id]);

  if (loading) return <LoadingSpinner fullscreen />;

  if (error || !product) {
    return (
      <View style={[styles.errorContainer, { paddingTop: insets.top }]}>
        <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />
        <Ionicons name="car-outline" size={64} color={Colors.border} />
        <Text style={styles.errorTitle}>Producto no encontrado</Text>
        <Text style={styles.errorSub}>Este producto ya no está disponible o fue eliminado.</Text>
        <TouchableOpacity style={styles.errorBtn} onPress={() => router.back()}>
          <Text style={styles.errorBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const images = product.images?.length > 0 ? product.images : [null];
  const currentImage = images[selectedImageIdx] as string | null;
  const detailImageUri = optimizeCloudinaryUrl(currentImage, 1200);
  const previewImageUri = optimizeCloudinaryUrl(currentImage, 600, 552);
  const isFav = favoriteIds.includes(product._id);

  const brandName = (product.brand as any)?.name ?? '';
  const displayBrandName = brandName === 'Otros' ? '' : brandName;
  const displayTitle = product.title?.trim() || [displayBrandName, product.model].filter(Boolean).join(' ') || 'Sin título';

  const whatsappNumber =
    product.seller?.storeInfo?.whatsappNumber ||
    product.seller?.phone ||
    '';

  const handleWhatsApp = () => {
    // WhatsApp does not let apps attach a photo to a chat with a given number,
    // so we send a light JPG link of the product photo: WhatsApp shows it as a
    // preview, and the seller sees exactly which product it is.
    const photo = product.images?.[0];
    const photoUrl =
      photo && photo.includes('res.cloudinary.com') && !/\/upload\/[a-z]_/.test(photo)
        ? photo.replace('/upload/', '/upload/w_600,c_limit,q_auto,f_jpg/')
        : photo;
    const lines = [
      `¡Hola! Me interesa este producto que encontré en Cars Collections:`,
      ``,
      `🚗 *${displayTitle}*`,
      `💲 Precio: $${Number(product.price).toFixed(2)} USD`,
      ...(photoUrl ? [`📷 Foto: ${photoUrl}`] : []),
      ``,
      `¿Sigue disponible?`,
    ];
    openWhatsApp(whatsappNumber, lines.join('\n'));
  };

  const handleReport = async (reason: ReportReason, description: string) => {
    try {
      await reportsService.create({
        targetType: 'product',
        targetId: product._id,
        reason,
        description: description || undefined,
      });
      setReportVisible(false);
      Alert.alert('Reporte enviado', 'Gracias, el administrador revisará tu reporte.');
    } catch (err) {
      console.error('[product/report] submit failed:', err);
      Alert.alert('No se pudo enviar el reporte', extractApiError(err));
      throw err;
    }
  };


  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {/* ── Fullscreen image zoom modal ──────────────────────────────── */}
      <Modal
        visible={imageZoomVisible}
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setImageZoomVisible(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#000' }}>
          <StatusBar backgroundColor="#000" barStyle="light-content" />
          {currentImage ? (
            <ExpoImage
              source={optimizeCloudinaryUrl(currentImage, 1600)}
              style={{ flex: 1 }}
              contentFit="contain"
              cachePolicy="memory-disk"
              transition={100}
            />
          ) : null}
          <TouchableOpacity
            style={[styles.zoomCloseBtn, { top: insets.top + 16 }]}
            onPress={() => setImageZoomVisible(false)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={28} color="#fff" />
          </TouchableOpacity>
        </View>
      </Modal>

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <LinearGradient
        colors={Colors.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{displayTitle}</Text>
        {user && product.seller?._id && user.id !== product.seller._id ? (
          <TouchableOpacity
            style={styles.headerBtn}
            onPress={() => setReportVisible(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="flag-outline" size={22} color={Colors.white} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </LinearGradient>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 160 + insets.bottom }}
      >
        {/* ── Main image ─────────────────────────────────────────────────── */}
        <TouchableOpacity
          activeOpacity={0.92}
          onPress={() => currentImage && setImageZoomVisible(true)}
          style={styles.mainImageContainer}
        >
          {currentImage ? (
            <ExpoImage
              source={detailImageUri}
              placeholder={previewImageUri ? { uri: previewImageUri } : undefined}
              placeholderContentFit="cover"
              style={styles.mainImage}
              contentFit="contain"
              cachePolicy="memory-disk"
              priority="high"
              transition={100}
            />
          ) : (
            <View style={[styles.mainImage, styles.imagePlaceholder]}>
              <Ionicons name="car-outline" size={64} color={Colors.border} />
            </View>
          )}

          {/* Heart button — top-right overlay */}
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => toggleFavorite(product._id)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={isFav ? 'heart' : 'heart-outline'}
              size={22}
              color={isFav ? Colors.favorite : Colors.border}
            />
          </TouchableOpacity>

          {/* Zoom hint */}
          {currentImage ? (
            <View style={styles.zoomHint}>
              <Ionicons name="expand-outline" size={14} color="rgba(255,255,255,0.8)" />
            </View>
          ) : null}
        </TouchableOpacity>

        {/* ── Thumbnails ─────────────────────────────────────────────────── */}
        {images.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.thumbnails}
          >
            {(images as (string | null)[]).map((img, idx) => (
              <TouchableOpacity
                key={idx}
                style={[styles.thumb, idx === selectedImageIdx && styles.thumbActive]}
                onPress={() => setSelectedImageIdx(idx)}
                activeOpacity={0.8}
              >
                {img ? (
                  <ExpoImage
                    source={optimizeCloudinaryUrl(img, 240)}
                    style={styles.thumbImage}
                    contentFit="cover"
                    cachePolicy="memory-disk"
                    transition={0}
                  />
                ) : (
                  <View style={[styles.thumbImage, { backgroundColor: Colors.divider }]} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* ── Info section ───────────────────────────────────────────────── */}
        <View style={styles.infoContainer}>

          {/* Title */}
          <Text style={styles.productName}>{displayTitle}</Text>

          {/* Price */}
          <View style={styles.priceRow}>
            <Text style={styles.price}>${product.price.toFixed(2)} USD</Text>
          </View>

          {/* Stock badge — only if available */}
          {product.stock > 0 && (
            <View style={styles.stockBadge}>
              <Ionicons name="checkmark-circle" size={13} color={Colors.success} />
              <Text style={styles.stockText}>Stock: {product.stock}</Text>
            </View>
          )}

          {/* Description */}
          <Text style={styles.descLabel}>Descripción</Text>
          <Text style={styles.desc}>{product.description}</Text>

          {/* Seller card */}
          <StoreCard
            sellerId={product.seller._id}
            sellerName={product.seller.storeInfo?.storeName ?? product.seller.name}
            sellerAvatar={product.seller.storeInfo?.bannerImage ?? product.seller.avatar}
          />

          {/* Catalog button */}
          <TouchableOpacity
            style={styles.catalogBtn}
            activeOpacity={0.85}
            onPress={() => router.push(`/store-catalogs/${product.seller._id}` as never)}
          >
            <View style={styles.catalogBtnIcon}>
              <Ionicons name="albums-outline" size={20} color={Colors.primaryMid} />
            </View>
            <View style={styles.catalogBtnInfo}>
              <Text style={styles.catalogBtnTitle}>Ver catálogos</Text>
              <Text style={styles.catalogBtnSub}>Colecciones del vendedor →</Text>
            </View>
            <View style={styles.catalogBtnChevron}>
              <Ionicons name="chevron-forward" size={16} color={Colors.primaryMid} />
            </View>
          </TouchableOpacity>

          {/* Seller rating display */}
          {sellerRating !== null ? (
            <View style={styles.sellerRatingRow}>
              <Ionicons name="storefront-outline" size={14} color={Colors.textSecondary} />
              <Text style={styles.sellerRatingLabel}>Calificación del vendedor:</Text>
              <StarRating
                rating={liveAvgRating ?? sellerRating.averageRating}
                totalReviews={liveTotalReviews ?? sellerRating.totalReviews}
                size="sm"
                showCount
                noReviewsLabel
              />
            </View>
          ) : null}

          {/* Rating picker — only for authenticated non-self users */}
          {user && product?.seller?._id && user.id !== product.seller._id ? (
            <View style={styles.ratingPickerWrap}>
              <RatingPicker
                sellerId={product.seller._id}
                isSelf={false}
                onRated={(avg, count) => {
                  setLiveAvgRating(avg);
                  setLiveTotalReviews(count);
                }}
              />
            </View>
          ) : null}

          {/* Note */}
          <Text style={styles.note}>
Nota: No hay pagos dentro de la aplicación. Los interesados te contactarán por WhatsApp.
          </Text>

          {/* ── Similar products ─────────────────────────────────────────── */}
          {similar.length > 0 && (
            <View style={styles.similarSection}>
              <View style={styles.similarHeader}>
                <Text style={styles.similarTitle}>Coleccionables similares</Text>
                <TouchableOpacity
                  onPress={() => router.back()}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text style={styles.verTodoText}>Ver todo</Text>
                </TouchableOpacity>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.similarScroll}
              >
                {similar.map(item => (
                  <TouchableOpacity
                    key={item._id}
                    style={styles.similarItem}
                    onPress={() => router.push(`/product/${item._id}`)}
                    activeOpacity={0.85}
                  >
                    {item.images?.[0] ? (
                      <Image
                        source={{ uri: item.images[0] }}
                        style={styles.similarImage}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={[styles.similarImage, { backgroundColor: Colors.divider }]} />
                    )}
                    <Text style={styles.similarName} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.similarPrice}>${item.price.toFixed(2)}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      </ScrollView>

      {/* ── Sticky bottom bar ──────────────────────────────────────────── */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <Animated.View style={{ transform: [{ scale: whatsappScale }] }}>
          <Pressable
            style={styles.whatsappBtn}
            onPress={handleWhatsApp}
            onPressIn={() => press(whatsappScale)}
            onPressOut={() => release(whatsappScale)}
            android_ripple={{ color: 'rgba(255,255,255,0.22)', borderless: false }}
          >
            <Ionicons name="logo-whatsapp" size={22} color={Colors.white} />
            <Text style={styles.whatsappText}>Contacto via WhatsApp</Text>
          </Pressable>
        </Animated.View>
      </View>

      <ReportModal
        visible={reportVisible}
        title="Reportar producto"
        onClose={() => setReportVisible(false)}
        onSubmit={handleReport}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },

  /* Header */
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
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  /* Main image */
  mainImageContainer: {
    width: '100%',
    height: IMAGE_HEIGHT,
    backgroundColor: Colors.surfaceElevated,
  },
  mainImage: { width: '100%', height: '100%' },
  imagePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.divider,
  },
  heartBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },

  /* Thumbnails */
  thumbnails: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.borderLight,
    shadowColor: Colors.shadowNeutral,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  thumbActive: {
    borderColor: Colors.accent,
    borderWidth: 2.5,
    shadowColor: Colors.accentDeep,
    shadowOpacity: 0.25,
    elevation: 4,
  },
  thumbImage: { width: '100%', height: '100%' },

  /* Info */
  infoContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 12,
  },
  productName: {
    fontSize: Math.min(width * 0.056, 22),
    fontWeight: '800',
    color: Colors.textPrimary,
    lineHeight: 28,
  },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  price: { fontSize: 24, fontWeight: '800', color: Colors.primaryDark, letterSpacing: -0.4 },
  stockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: Colors.successBg,
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: '#A8D5BD',
  },
  stockText: { fontSize: 12, fontWeight: '600', color: Colors.success },
  descLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  desc: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 22,
    marginTop: -4,
  },
  sellerRatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  sellerRatingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  ratingPickerWrap: {
    marginTop: 4,
  },

  /* Catalog button — mirrors StoreCard visual style */
  catalogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
    gap: 12,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  catalogBtnIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  catalogBtnInfo: { flex: 1 },
  catalogBtnTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary },
  catalogBtnSub: { fontSize: 12, color: Colors.primaryMid, marginTop: 2, fontWeight: '500' },
  catalogBtnChevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },

  note: {
    fontSize: 12,
    color: Colors.textLight,
    fontStyle: 'italic',
    lineHeight: 18,
    textAlign: 'center',
    paddingHorizontal: 4,
  },

  /* Similar */
  similarSection: { gap: 14 },
  similarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  similarTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary },
  verTodoText: { fontSize: 13, fontWeight: '600', color: Colors.accent },
  similarScroll: { gap: 14, paddingRight: 4 },
  similarItem: { width: 110, gap: 6 },
  similarImage: {
    width: 110,
    height: 90,
    borderRadius: 10,
    backgroundColor: Colors.divider,
  },
  similarName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 16,
  },
  similarPrice: { fontSize: 12, color: Colors.textSecondary },

  /* Bottom bar */
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: 12,
    paddingHorizontal: 16,
    gap: 6,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 8,
  },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: Colors.whatsapp,
    borderRadius: 14,
    height: 52,
    overflow: 'hidden',
    shadowColor: Colors.whatsapp,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  whatsappText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  /* Error state */
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
    backgroundColor: Colors.background,
  },
  errorTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  errorSub: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  errorBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginTop: 4,
  },
  errorBtnText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 15 },

  zoomHint: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomCloseBtn: {
    position: 'absolute',
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
