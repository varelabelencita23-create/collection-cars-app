import React, { useRef, useContext } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  Alert,
  StatusBar,
  Animated,
  PanResponder,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { Product } from '../../src/services/products.service';
import { FavoritesContext } from './_layout';
import { DEMO_PRODUCTS } from '../../src/constants/demoProducts';

const { width } = Dimensions.get('window');
const DELETE_WIDTH = 76;
const SWIPE_THRESHOLD = DELETE_WIDTH * 0.55;

// Swipeable row — reveals red delete button on left swipe
function SwipeableRow({
  onDelete,
  children,
}: {
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);
  const isOpen = useRef(false);
  const deleteOpacity = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderMove: (_, { dx }) => {
        const base = offsetRef.current;
        const next = Math.min(0, Math.max(-DELETE_WIDTH, base + dx));
        translateX.setValue(next);
        deleteOpacity.setValue(Math.abs(next) / DELETE_WIDTH);
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        const endVal = Math.min(0, Math.max(-DELETE_WIDTH, offsetRef.current + dx));
        if (endVal < -SWIPE_THRESHOLD || vx < -0.5) {
          Animated.spring(translateX, { toValue: -DELETE_WIDTH, useNativeDriver: false, friction: 9 }).start();
          Animated.timing(deleteOpacity, { toValue: 1, duration: 150, useNativeDriver: false }).start();
          offsetRef.current = -DELETE_WIDTH;
          isOpen.current = true;
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, friction: 9 }).start();
          Animated.timing(deleteOpacity, { toValue: 0, duration: 150, useNativeDriver: false }).start();
          offsetRef.current = 0;
          isOpen.current = false;
        }
      },
    })
  ).current;

  const handleDelete = () => {
    Animated.timing(translateX, { toValue: -width, duration: 260, useNativeDriver: false }).start(onDelete);
  };

  return (
    <View style={sw.wrapper}>
      {/* Delete action background */}
      <Animated.View style={[sw.deleteBg, { opacity: deleteOpacity }]}>
        <TouchableOpacity style={sw.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash" size={22} color={Colors.white} />
          <Text style={sw.deleteText}>Borrar</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Swipeable content */}
      <Animated.View {...panResponder.panHandlers} style={{ transform: [{ translateX }] }}>
        {children}
      </Animated.View>
    </View>
  );
}

const sw = StyleSheet.create({
  wrapper: { overflow: 'hidden' },
  deleteBg: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_WIDTH,
    backgroundColor: Colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: { alignItems: 'center', justifyContent: 'center', gap: 3 },
  deleteText: { color: Colors.white, fontSize: 11, fontWeight: '700' },
});

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { favorites, toggleFavorite } = useContext(FavoritesContext);
  const favoriteProducts = DEMO_PRODUCTS.filter(p => favorites.includes(p._id));
  const count = favoriteProducts.length;

  const handleClearAll = () => {
    Alert.alert(
      'Eliminar todos',
      '¿Estás seguro de que querés eliminar todos los favoritos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => favorites.forEach(id => toggleFavorite(id)) },
      ]
    );
  };

  const renderItem = ({ item }: { item: Product }) => (
    <SwipeableRow onDelete={() => toggleFavorite(item._id)}>
      <TouchableOpacity
        style={styles.item}
        onPress={() => router.push(`/product/${item._id}`)}
        activeOpacity={0.85}
      >
        {item.images?.[0] ? (
          <Image source={{ uri: item.images[0] }} style={styles.itemImage} resizeMode="cover" />
        ) : (
          <View style={styles.imagePlaceholder}>
            <Ionicons name="car-outline" size={28} color={Colors.border} />
          </View>
        )}

        <View style={styles.itemInfo}>
          <Text style={styles.itemName} numberOfLines={2}>{item.name}</Text>
          <Text style={styles.itemPrice}>${item.price.toFixed(2)} USD</Text>
          <View style={styles.sellerRow}>
            {item.seller.avatar ? (
              <Image source={{ uri: item.seller.avatar }} style={styles.sellerAvatar} />
            ) : (
              <View style={styles.sellerAvatarPlaceholder}>
                <Ionicons name="person" size={10} color={Colors.textLight} />
              </View>
            )}
            <Text style={styles.sellerName} numberOfLines={1}>{item.seller.name}</Text>
          </View>
        </View>

        <Ionicons name="chevron-forward" size={16} color={Colors.border} />
      </TouchableOpacity>
    </SwipeableRow>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favoritos</Text>
      </View>

      {favoriteProducts.length > 0 ? (
        <>
          <View style={styles.countRow}>
            <Text style={styles.countText}>
              {count} {count === 1 ? 'producto guardado' : 'productos guardados'}
            </Text>
            <TouchableOpacity onPress={handleClearAll}>
              <Text style={styles.clearAll}>Limpiar todo</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={favoriteProducts}
            keyExtractor={item => item._id}
            renderItem={renderItem}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={
              <View style={styles.footer}>
                <Text style={styles.footerText}>¿Buscás algo más?</Text>
                <TouchableOpacity
                  style={styles.marketplaceBtn}
                  onPress={() => router.push('/(buyer)/home')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.marketplaceBtnText}>Volver al Marketplace</Text>
                </TouchableOpacity>
              </View>
            }
          />
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={72} color={Colors.border} />
          <Text style={styles.emptyTitle}>Tu lista de favoritos está vacía</Text>
          <Text style={styles.emptySubtitle}>
            Agregá productos a favoritos para encontrarlos fácilmente.
          </Text>
          <TouchableOpacity
            style={styles.marketplaceBtn}
            onPress={() => router.push('/(buyer)/home')}
            activeOpacity={0.85}
          >
            <Text style={styles.marketplaceBtnText}>Explorar Marketplace</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.surface },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  countText: { fontSize: 13, color: Colors.textSecondary },
  clearAll: { fontSize: 13, color: Colors.error, fontWeight: '600' },
  list: { paddingTop: 4 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: Colors.surface,
    gap: 12,
  },
  itemImage: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: Colors.surfaceElevated,
  },
  imagePlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemInfo: { flex: 1, gap: 4 },
  itemName: {
    fontSize: Math.min(width * 0.04, 15),
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  itemPrice: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary },
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  sellerAvatar: { width: 18, height: 18, borderRadius: 9 },
  sellerAvatarPlaceholder: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sellerName: { fontSize: 12, color: Colors.textSecondary },
  separator: {
    height: 1,
    backgroundColor: Colors.divider,
    marginLeft: 108,
  },
  footer: { alignItems: 'center', paddingVertical: 32, gap: 14 },
  footerText: { fontSize: 14, color: Colors.textSecondary },
  marketplaceBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  marketplaceBtnText: { color: Colors.textPrimary, fontSize: 15, fontWeight: '800' },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 14,
  },
  emptyTitle: {
    fontSize: Math.min(width * 0.05, 19),
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
