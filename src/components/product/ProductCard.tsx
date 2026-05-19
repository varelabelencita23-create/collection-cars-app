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
  const IMAGE_HEIGHT = Math.round(CARD_WIDTH * 0.9);

  const imageUri = product.images?.[0];
  const [imageError, setImageError] = useState(false);
  const mountAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(mountAnim, { toValue: 1, duration: 380, useNativeDriver: true }).start();
  }, []);

  const opacity = mountAnim;
  const translateY = mountAnim.interpolate({ inputRange: [0, 1], outputRange: [18, 0] });

  const seller = product.seller as SellerRef;
  const sellerLogoUri = seller?.storeInfo?.bannerImage ?? seller?.avatar;
  const sellerDisplayName = seller?.storeInfo?.storeName ?? seller?.name ?? '';
  const inStock = product.stock > 0;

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
        {/* Image */}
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
              <Ionicons name="car-outline" size={36} color={Colors.border} />
            </View>
          )}
          <TouchableOpacity
            style={styles.heartBtn}
            onPress={() => onFavoriteToggle?.(product._id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={18}
              color={isFavorite ? Colors.favorite : Colors.border}
            />
          </TouchableOpacity>
        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>{product.title}</Text>
          <Text style={styles.price}>{formatPrice(product.price)}</Text>
          <View style={[styles.stockChip, inStock ? styles.stockIn : styles.stockOut]}>
            <Text style={[styles.stockText, inStock ? styles.stockTextIn : styles.stockTextOut]}>
              {inStock ? `Stock: ${product.stock}` : 'Sin stock'}
            </Text>
          </View>

          {/* Seller */}
          <View style={styles.sellerRow}>
            {sellerLogoUri ? (
              <Image source={{ uri: sellerLogoUri }} style={styles.sellerLogo} resizeMode="cover" />
            ) : (
              <View style={styles.sellerLogoFallback}>
                <Ionicons name="storefront-outline" size={11} color={Colors.textSecondary} />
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
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  touchable: { flex: 1 },
  imageContainer: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.surfaceElevated,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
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
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
    elevation: 2,
  },
  info: { padding: 10, gap: 6, backgroundColor: '#fff' },
  title: {
    fontSize: 13,
    fontWeight: '600',
    color: '#37474F',
    lineHeight: 17,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FDC010',
  },
  stockChip: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  stockIn: { backgroundColor: '#E8F5E9' },
  stockOut: { backgroundColor: '#FFEBEE' },
  stockText: { fontSize: 11, fontWeight: '600' },
  stockTextIn: { color: '#43A047' },
  stockTextOut: { color: '#E53935' },
  sellerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  sellerLogo: { width: 18, height: 18, borderRadius: 9 },
  sellerLogoFallback: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerName: { flex: 1, fontSize: 10, color: Colors.textSecondary },
});
