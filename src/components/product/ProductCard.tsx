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
import { Product, SellerRef } from '../../services/products.service';
import { formatPrice } from '../../utils/formatPrice';

interface ProductCardProps {
  product: Product;
  onFavoriteToggle?: (id: string) => void;
  isFavorite?: boolean;
}

export function ProductCard({ product, onFavoriteToggle, isFavorite = false }: ProductCardProps) {
  const { width } = useWindowDimensions();
  const CARD_WIDTH = (width - 48) / 2;
  const IMAGE_HEIGHT = Math.round(CARD_WIDTH * 0.92);

  const imageUri = product.images?.[0];
  const [imageError, setImageError] = useState(false);
  const mountAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(mountAnim, { toValue: 1, duration: 360, useNativeDriver: true }).start();
  }, []);

  const opacity = mountAnim;
  const translateY = mountAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  const seller = product.seller as SellerRef;
  const sellerLogoUri = seller?.storeInfo?.bannerImage ?? seller?.avatar;
  const sellerDisplayName = seller?.storeInfo?.storeName ?? seller?.name ?? '';
  const inStock = product.stock > 0;

  return (
    <Animated.View style={[styles.card, { width: CARD_WIDTH }, { opacity, transform: [{ translateY }] }]}>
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
            <Image
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Ionicons name="car-outline" size={38} color={Colors.primaryLight} />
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
              color={isFavorite ? Colors.favorite : Colors.primaryLight}
            />
          </TouchableOpacity>
        </View>

        {/* Seller strip — below product image */}
        <View style={styles.sellerStrip}>
          {sellerLogoUri ? (
            <Image source={{ uri: sellerLogoUri }} style={styles.sellerLogo} resizeMode="cover" />
          ) : (
            <View style={styles.sellerLogoFallback}>
              <Ionicons name="storefront-outline" size={10} color={Colors.textSecondary} />
            </View>
          )}
          <Text style={styles.sellerName} numberOfLines={1}>{sellerDisplayName}</Text>
          <Ionicons name="chevron-forward" size={10} color={Colors.primaryLight} />
        </View>

        {/* Product info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={2}>{product.title}</Text>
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

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.09,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: Colors.divider,
  },
  touchable: { flex: 1 },
  imageContainer: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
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
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.10,
    shadowRadius: 3,
    elevation: 2,
  },
  // Seller strip — between image and info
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
    borderColor: Colors.border,
  },
  sellerLogoFallback: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerName: {
    flex: 1,
    fontSize: 10,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  info: {
    padding: 10,
    gap: 6,
    backgroundColor: Colors.surface,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
    lineHeight: 17,
  },
  price: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: -0.2,
  },
  stockChip: {
    alignSelf: 'flex-start',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  stockIn: { backgroundColor: '#E8F5F0' },
  stockOut: { backgroundColor: '#FDEDED' },
  stockText: { fontSize: 10, fontWeight: '600' },
  stockTextIn: { color: Colors.success },
  stockTextOut: { color: Colors.error },
});
