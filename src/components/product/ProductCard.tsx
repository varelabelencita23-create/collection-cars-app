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
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { Product, BrandRef, SellerRef } from '../../services/products.service';

interface ProductCardProps {
  product: Product;
  onFavoriteToggle?: (id: string) => void;
  isFavorite?: boolean;
}

export function ProductCard({ product, onFavoriteToggle, isFavorite = false }: ProductCardProps) {
  const { width } = useWindowDimensions();
  const CARD_WIDTH = (width - 48) / 2;
  const imageUri = product.images?.[0];
  const [imageError, setImageError] = useState(false);
  const mountAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(mountAnim, {
      toValue: 1,
      duration: 380,
      useNativeDriver: true,
    }).start();
  }, []);

  const opacity = mountAnim;
  const translateY = mountAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });

  const brand = product.brand as BrandRef | string;
  const brandName = typeof brand === 'object' && brand !== null ? brand.name : (brand as string) ?? '';

  const seller = product.seller as SellerRef;
  const sellerLogoUri = seller.storeInfo?.bannerImage ?? seller.avatar;
  const sellerDisplayName = seller.storeInfo?.storeName ?? seller.name;

  return (
    <Animated.View style={[styles.card, { width: CARD_WIDTH }, { opacity, transform: [{ translateY }] }]}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => router.push({
          pathname: `/product/${product._id}` as any,
          params: { data: JSON.stringify(product) },
        } as any)}
        style={styles.touchable}
      >
        {/* Image 1:1 */}
        <View style={[styles.imageContainer, { width: CARD_WIDTH, height: CARD_WIDTH }]}>
          {imageUri && !imageError ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="car-outline" size={36} color={Colors.border} />
            </View>
          )}

          {/* Heart button */}
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => onFavoriteToggle?.(product._id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? Colors.primary : Colors.border}
            />
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
          {product.model ? (
            <Text style={styles.model} numberOfLines={1}>{product.model}</Text>
          ) : null}
          {brandName ? (
            <Text style={styles.brand} numberOfLines={1}>{brandName}</Text>
          ) : null}

          <View style={styles.priceRow}>
            <Text style={styles.price}>${product.price.toFixed(2)} USD</Text>
          </View>

          {product.stock > 0 && (
            <Text style={styles.stock}>Stock: {product.stock}</Text>
          )}

          {/* Seller row */}
          <View style={styles.sellerRow}>
            {sellerLogoUri ? (
              <Image source={{ uri: sellerLogoUri }} style={styles.sellerLogo} resizeMode="cover" />
            ) : (
              <View style={styles.sellerLogoFallback}>
                <Ionicons name="storefront-outline" size={12} color={Colors.textSecondary} />
              </View>
            )}
            <Text style={styles.sellerName} numberOfLines={1}>{sellerDisplayName}</Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  touchable: { flex: 1 },
  imageContainer: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceElevated,
  },
  heartBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  info: { padding: 10, gap: 3 },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 17,
  },
  model: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  brand: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  priceRow: { marginTop: 4 },
  price: { fontSize: 13, fontWeight: '800', color: Colors.textPrimary },
  stock: { fontSize: 10, color: Colors.textSecondary },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  sellerLogo: {
    width: 20,
    height: 20,
    borderRadius: 10,
  },
  sellerLogoFallback: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerName: {
    flex: 1,
    fontSize: 10,
    color: Colors.textSecondary,
  },
});
