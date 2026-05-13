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
import { Product } from '../../services/products.service';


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
        <View style={[styles.imageContainer, { height: CARD_WIDTH * 0.85 }]}>
          {imageUri && !imageError ? (
            <Image
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <View style={styles.imagePlaceholder}>
              <Text style={styles.imagePlaceholderEmoji}>🚗</Text>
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
              color={isFavorite ? Colors.favorite : Colors.textSecondary}
            />
          </TouchableOpacity>

        </View>

        {/* Info */}
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={2}>{product.name}</Text>
          <Text style={styles.brand} numberOfLines={1}>{(product.brand as any)?.name ?? product.brand ?? ''}</Text>

          <View style={styles.bottom}>
            <View>
              {product.stock > 0 && (
                <Text style={styles.stock}>Stock: {product.stock}</Text>
              )}
              <Text style={styles.price}>${product.price.toFixed(2)}</Text>
            </View>
            {product.seller.avatar ? (
              <Image source={{ uri: product.seller.avatar }} style={styles.sellerAvatar} />
            ) : (
              <View style={styles.sellerAvatarPlaceholder}>
                <Ionicons name="person" size={12} color={Colors.textLight} />
              </View>
            )}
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
    width: '100%',
    backgroundColor: Colors.surfaceElevated,
    position: 'relative',
  },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#37474F',
  },
  imagePlaceholderEmoji: {
    fontSize: 32,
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
  info: { padding: 10, gap: 2 },
  name: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 17,
  },
  brand: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  bottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 8,
  },
  stock: { fontSize: 10, color: Colors.textLight, marginBottom: 2 },
  price: { fontSize: 13, fontWeight: '800', color: Colors.textPrimary },
  sellerAvatar: { width: 24, height: 24, borderRadius: 12 },
  sellerAvatarPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
