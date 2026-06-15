import React, { useContext, useRef } from 'react';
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
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { Product, SellerRef } from '../../src/services/products.service';
import { FavoritesContext } from '../../src/context/FavoritesContext';

const { width } = Dimensions.get('window');
const DELETE_WIDTH = 76;
const SWIPE_THRESHOLD = DELETE_WIDTH * 0.55;

function SwipeableRow({
  onDelete,
  children,
}: {
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);
  const deleteOpacity = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, { dx, dy }) =>
        Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5,
      onPanResponderMove: (_, { dx }) => {
        const next = Math.min(0, Math.max(-DELETE_WIDTH, offsetRef.current + dx));
        translateX.setValue(next);
        deleteOpacity.setValue(Math.abs(next) / DELETE_WIDTH);
      },
      onPanResponderRelease: (_, { dx, vx }) => {
        const endVal = Math.min(0, Math.max(-DELETE_WIDTH, offsetRef.current + dx));
        if (endVal < -SWIPE_THRESHOLD || vx < -0.5) {
          Animated.spring(translateX, { toValue: -DELETE_WIDTH, useNativeDriver: false, friction: 9 }).start();
          Animated.timing(deleteOpacity, { toValue: 1, duration: 150, useNativeDriver: false }).start();
          offsetRef.current = -DELETE_WIDTH;
        } else {
          Animated.spring(translateX, { toValue: 0, useNativeDriver: false, friction: 9 }).start();
          Animated.timing(deleteOpacity, { toValue: 0, duration: 150, useNativeDriver: false }).start();
          offsetRef.current = 0;
        }
      },
    })
  ).current;

  const handleDelete = () => {
    Animated.timing(translateX, { toValue: -width, duration: 260, useNativeDriver: false }).start(onDelete);
  };

  return (
    <View style={sw.wrapper}>
      <Animated.View style={[sw.deleteBg, { opacity: deleteOpacity }]}>
        <TouchableOpacity style={sw.deleteBtn} onPress={handleDelete}>
          <Ionicons name="trash" size={22} color={Colors.white} />
          <Text style={sw.deleteText}>Borrar</Text>
        </TouchableOpacity>
      </Animated.View>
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

function FavoriteItem({ item, onRemove }: { item: Product; onRemove: () => void }) {
  const seller = item.seller as SellerRef;
  const storeName = seller?.storeInfo?.storeName ?? seller?.name ?? '';

  return (
    <TouchableOpacity
      style={styles.item}
      onPress={() => router.push(`/product/${item._id}` as any)}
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
        <Text style={styles.itemName} numberOfLines={2}>{item.title}</Text>
        <Text style={styles.itemPrice}>${item.price.toFixed(2)} USD</Text>
        {storeName ? (
          <View style={styles.sellerRow}>
            <Ionicons name="storefront-outline" size={12} color={Colors.textSecondary} />
            <Text style={styles.sellerName} numberOfLines={1}>{storeName}</Text>
          </View>
        ) : null}
      </View>

      <Ionicons name="chevron-forward" size={16} color={Colors.border} />
    </TouchableOpacity>
  );
}

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { favorites, isLoading, toggleFavorite, clearAll, count } = useContext(FavoritesContext);

  const handleClearAll = () => {
    Alert.alert(
      'Eliminar todos',
      '¿Estás seguro de que quieres eliminar todos los favoritos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: clearAll },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.navigate('/(buyer)/home' as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="home-outline" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Favoritos</Text>
        <TouchableOpacity
          style={[styles.homeBtn, !count && { opacity: 0 }]}
          onPress={count > 0 ? handleClearAll : undefined}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.clearAll}>Limpiar</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : count > 0 ? (
        <>
          <View style={styles.countRow}>
            <Text style={styles.countText}>
              {count} {count === 1 ? 'producto guardado' : 'productos guardados'}
            </Text>
          </View>
          <FlatList
            data={favorites}
            keyExtractor={item => item._id}
            renderItem={({ item }) => (
              <SwipeableRow onDelete={() => toggleFavorite(item._id)}>
                <FavoriteItem item={item} onRemove={() => toggleFavorite(item._id)} />
              </SwipeableRow>
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
            showsVerticalScrollIndicator={false}
          />
        </>
      ) : (
        <View style={styles.emptyContainer}>
          <Ionicons name="heart-outline" size={72} color={Colors.border} />
          <Text style={styles.emptyTitle}>Aún no tienes favoritos</Text>
          <TouchableOpacity
            style={styles.exploreBtn}
            onPress={() => router.push('/(buyer)/home')}
            activeOpacity={0.85}
          >
            <Text style={styles.exploreBtnText}>Explorar productos</Text>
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
    paddingHorizontal: 8,
    paddingVertical: 14,
  },
  homeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  clearAll: { fontSize: 12, color: Colors.error, fontWeight: '600' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  countText: { fontSize: 13, color: Colors.textSecondary },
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
  sellerRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  sellerName: { fontSize: 12, color: Colors.textSecondary },
  separator: { height: 1, backgroundColor: Colors.divider, marginLeft: 108 },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  emptyTitle: {
    fontSize: Math.min(width * 0.05, 19),
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  exploreBtn: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderWidth: 2,
    borderColor: Colors.primary,
  },
  exploreBtnText: { color: Colors.primary, fontSize: 15, fontWeight: '800' },
});
