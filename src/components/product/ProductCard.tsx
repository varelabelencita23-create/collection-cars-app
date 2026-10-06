import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image as ExpoImage } from 'expo-image';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Product, SellerRef, BrandRef } from '../../services/products.service';
import { formatPrice } from '../../utils/formatPrice';
import { StarRating } from '../ui/StarRating';
import { isNewProduct } from '../../utils/isNewProduct';
import { optimizeCloudinaryUrl } from '../../utils/cloudinary';

interface ProductCardProps {
  product: Product;
  onFavoriteToggle?: (id: string) => void;
  isFavorite?: boolean;
}

function ProductCardBase({ product, onFavoriteToggle, isFavorite = false }: ProductCardProps) {
  const { width } = useWindowDimensions();
  const CARD_WIDTH = (width - 48) / 2;
  const IMAGE_HEIGHT = Math.round(CARD_WIDTH * 0.92);

  // Request a 600 px wide version — covers 2× and 3× retina for a half-screen card.
  // Reduces download from ~2-5 MB (original) to ~30-80 KB.
  // Match the card's 0.92 image aspect ratio so Cloudinary doesn't send pixels
  // that contentFit="cover" would immediately crop away.
  const imageUri = optimizeCloudinaryUrl(product.images?.[0], 600, 552);
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const mountAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.timing(mountAnim, { toValue: 1, duration: 180, useNativeDriver: true }).start();
  }, []);

  // Shimmer pulse while image is loading
  useEffect(() => {
    if (imageLoaded || imageError || !imageUri) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, { toValue: 0.8, duration: 700, useNativeDriver: true }),
        Animated.timing(shimmerAnim, { toValue: 0.4, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [imageLoaded, imageError, imageUri]);

  const translateY = mountAnim.interpolate({ inputRange: [0, 1], outputRange: [6, 0] });

  const seller = product.seller as SellerRef;
  const brand = product.brand as BrandRef;
  const sellerLogoUri = optimizeCloudinaryUrl(
    seller?.storeInfo?.bannerImage ?? seller?.avatar,
    80,
  );
  const sellerDisplayName = seller?.storeInfo?.storeName ?? seller?.name ?? '';
  const brandName = brand?.name ?? '';
  const displayBrandName = brandName === 'Otros' ? '' : brandName;

  // Primary: custom title (required for new products). Fallback to model for legacy products.
  const primaryLabel = product.title?.trim() || product.model?.trim() || 'Sin título';
  // Secondary: manufacturer/model only when it exists and differs from the custom title.
  const manufacturerLabel = (product.model?.trim() && product.model.trim() !== product.title?.trim())
    ? product.model.trim()
    : null;

  const inStock = product.stock > 0;
  const showNewBadge = isNewProduct(product.createdAt);

  return (
    <Animated.View style={[styles.card, { width: CARD_WIDTH }, { transform: [{ translateY }] }]}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={() => router.push({
          pathname: `/product/${product._id}` as any,
          params: { data: JSON.stringify(product) },
        } as any)}
        style={styles.touchable}
      >
        {/* Product Image */}
        <View style={[styles.imageContainer, { height: IMAGE_HEIGHT }]}>
          {imageUri && !imageError ? (
            <>
              {!imageLoaded && (
                <Animated.View
                  style={[StyleSheet.absoluteFill, styles.imageShimmer, { opacity: shimmerAnim }]}
                />
              )}
              <ExpoImage
                source={imageUri}
                style={styles.image}
                contentFit="cover"
                cachePolicy="memory-disk"
                priority="high"
                transition={0}
                onLoad={() => setImageLoaded(true)}
                onError={() => setImageError(true)}
              />
            </>
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="car-outline" size={38} color={Colors.primaryLight} />
            </View>
          )}

          {/* Subtle bottom gradient on image */}
          <LinearGradient
            colors={['transparent', 'rgba(10,25,18,0.18)']}
            style={styles.imageBottomGrad}
            pointerEvents="none"
          />

          {/* "Nuevo" badge — auto-expires after 72h based on server createdAt */}
          {showNewBadge && (
            <View style={styles.newBadge}>
              <Text style={styles.newBadgeText}>Nuevo</Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => onFavoriteToggle?.(product._id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={17}
              color={isFavorite ? Colors.favorite : Colors.textLight}
            />
          </TouchableOpacity>
        </View>

        {/* Seller strip */}
        <View style={styles.sellerStrip}>
          {sellerLogoUri ? (
            <ExpoImage
              source={sellerLogoUri}
              style={styles.sellerLogo}
              contentFit="cover"
              cachePolicy="memory-disk"
              priority="low"
            />
          ) : (
            <View style={styles.sellerLogoFallback}>
              <Ionicons name="storefront-outline" size={10} color={Colors.textSecondary} />
            </View>
          )}
          <View style={styles.sellerInfo}>
            <Text style={styles.sellerName} numberOfLines={1}>{sellerDisplayName}</Text>
            {(seller?.averageRating ?? 0) > 0 ? (
              <StarRating
                rating={seller.averageRating!}
                totalReviews={seller.totalReviews}
                size="sm"
                showCount={false}
              />
            ) : null}
          </View>
        </View>

        {/* Product info */}
        <View style={styles.info}>
          {displayBrandName ? (
            <Text style={styles.brandLabel} numberOfLines={1}>{displayBrandName}</Text>
          ) : null}

          <Text style={styles.modelText} numberOfLines={2}>{primaryLabel}</Text>

          {manufacturerLabel ? (
            <Text style={styles.customTitleText} numberOfLines={1}>{manufacturerLabel}</Text>
          ) : null}

          <Text style={styles.price}>{formatPrice(product.price)}</Text>

          <View style={[styles.stockChip, inStock ? styles.stockIn : styles.stockOut]}>
            <Text style={[styles.stockText, inStock ? styles.stockTextIn : styles.stockTextOut]}>
              {inStock ? `Stock: ${product.stock}` : 'Sin stock'}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export const ProductCard = React.memo(ProductCardBase, (prev, next) =>
  prev.isFavorite === next.isFavorite &&
  prev.product._id === next.product._id &&
  prev.product.title === next.product.title &&
  prev.product.price === next.product.price &&
  prev.product.stock === next.product.stock &&
  prev.product.images?.[0] === next.product.images?.[0] &&
  prev.product.seller?.averageRating === next.product.seller?.averageRating,
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.11,
    shadowRadius: 10,
    elevation: 5,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  touchable: { flex: 1 },

  // ── Image ────────────────────────────────────────────────────────────────────
  imageContainer: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
  },
  image: { width: '100%', height: '100%' },
  imageShimmer: {
    backgroundColor: Colors.divider,
  },
  imageBottomGrad: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 32,
  },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },

  // ── "Nuevo" badge ─────────────────────────────────────────────────────────
  newBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(34,139,34,0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  newBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },

  // ── Heart ─────────────────────────────────────────────────────────────────
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadowNeutral,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },

  // ── Seller strip ─────────────────────────────────────────────────────────
  sellerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: Colors.surfaceElevated,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  sellerLogo: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  sellerLogoFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerInfo: {
    flex: 1,
    gap: 2,
  },
  sellerName: {
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },

  // ── Product info ──────────────────────────────────────────────────────────
  info: {
    padding: 10,
    gap: 5,
    backgroundColor: Colors.surface,
  },
  brandLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.textLight,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  modelText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#111111',
    lineHeight: 18,
    letterSpacing: -0.1,
  },
  customTitleText: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textSecondary,
    lineHeight: 15,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.primaryDark,
    letterSpacing: -0.2,
  },
  stockChip: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  stockIn:      { backgroundColor: Colors.successBg },
  stockOut:     { backgroundColor: Colors.errorBg },
  stockText:    { fontSize: 10, fontWeight: '600' },
  stockTextIn:  { color: Colors.success },
  stockTextOut: { color: Colors.error },
});
