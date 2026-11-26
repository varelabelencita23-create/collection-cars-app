import React, { useContext, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  FlatList,
  Animated,
  PanResponder,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../constants/colors';
import { FavoritesContext } from '../context/FavoritesContext';
import { Product, SellerRef } from '../services/products.service';
import { useAuthStore } from '../store/authStore';
import { formatPrice } from '../utils/formatPrice';

const { width } = Dimensions.get('window');
const DELETE_THRESHOLD = 72;

function SwipeableRow({ onDelete, children }: { onDelete: () => void; children: React.ReactNode }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dy) < 18,
      onPanResponderGrant: () => {
        translateX.setOffset(offsetRef.current);
        translateX.setValue(0);
      },
      onPanResponderMove: (_, g) => {
        translateX.setValue(Math.min(0, Math.max(-DELETE_THRESHOLD - 4, g.dx)));
      },
      onPanResponderRelease: (_, g) => {
        translateX.flattenOffset();
        const dest = g.dx < -(DELETE_THRESHOLD / 2) ? -DELETE_THRESHOLD : 0;
        offsetRef.current = dest;
        Animated.spring(translateX, { toValue: dest, useNativeDriver: true, friction: 10 }).start();
      },
    })
  ).current;

  const handleDelete = () => {
    Animated.timing(translateX, { toValue: -width, duration: 220, useNativeDriver: true }).start(onDelete);
  };

  return (
    <View style={{ overflow: 'hidden', borderRadius: 14, marginBottom: 12 }}>
      <View style={swipe.deleteAction}>
        <TouchableOpacity style={swipe.deleteBtn} onPress={handleDelete} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={22} color={Colors.white} />
          <Text style={swipe.deleteText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX }] }} {...panResponder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const swipe = StyleSheet.create({
  deleteAction: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: DELETE_THRESHOLD,
    backgroundColor: Colors.error,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: { alignItems: 'center', gap: 2 },
  deleteText: { color: Colors.white, fontSize: 10, fontWeight: '700' },
});

function FavoriteItem({ item, onRemove }: { item: Product; onRemove: () => void }) {
  const seller = item.seller as SellerRef;
  const displayName = item.title ?? 'Sin nombre';
  const brandName =
    typeof item.brand === 'object' && item.brand !== null
      ? (item.brand as any).name ?? ''
      : typeof item.brand === 'string' && !/^[a-f0-9]{24}$/i.test(item.brand)
        ? item.brand
        : ''; // never show a raw internal ID
  const storeName = seller?.storeInfo?.storeName ?? seller?.name ?? '';

  return (
    <TouchableOpacity
      style={card.container}
      activeOpacity={0.88}
      onPress={() => router.push(`/product/${item._id}` as any)}
    >
      <View style={card.imgWrap}>
        {item.images?.[0] ? (
          <Image source={{ uri: item.images[0] }} style={card.img} resizeMode="cover" />
        ) : (
          <View style={[card.img, card.imgFallback]}>
            <Ionicons name="car-sport-outline" size={28} color={Colors.border} />
          </View>
        )}
      </View>
      <View style={card.info}>
        <Text style={card.name} numberOfLines={2}>{displayName}</Text>
        <Text style={card.price}>{formatPrice(item.price)}</Text>
        {brandName ? <Text style={card.brand}>{brandName}</Text> : null}
        {storeName ? (
          <View style={card.storeRow}>
            <Ionicons name="storefront-outline" size={11} color={Colors.textSecondary} />
            <Text style={card.store} numberOfLines={1}>{storeName}</Text>
          </View>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

const card = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 12,
  },
  imgWrap: { borderRadius: 10, overflow: 'hidden' },
  img: { width: 64, height: 64, borderRadius: 10 },
  imgFallback: { backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 3 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, lineHeight: 20 },
  price: { fontSize: 15, fontWeight: '800', color: Colors.primaryDark },
  brand: { fontSize: 11, color: Colors.textSecondary },
  storeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  store: { fontSize: 11, color: Colors.textSecondary },
});

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuthStore();
  const { favorites, isLoading, toggleFavorite, clearAll, count } = useContext(FavoritesContext);

  const backRoute = user?.role === 'seller'
    ? '/(seller)/home'
    : user?.role === 'admin'
    ? '/(admin)/profile'
    : '/(buyer)/home';

  const handleClearAll = () => {
    Alert.alert(
      'Limpiar favoritos',
      '¿Eliminar todos los favoritos?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar todos', style: 'destructive', onPress: clearAll },
      ]
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => router.navigate(backRoute as any)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="arrow-back" size={24} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Favoritos</Text>
        <TouchableOpacity
          style={[styles.homeBtn, !count && { opacity: 0 }, !count && { pointerEvents: 'none' } as any]}
          onPress={count > 0 ? handleClearAll : undefined}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={p => p._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <SwipeableRow onDelete={() => toggleFavorite(item._id)}>
              <FavoriteItem item={item} onRemove={() => toggleFavorite(item._id)} />
            </SwipeableRow>
          )}
          ListHeaderComponent={
            count > 0 ? (
              <Text style={styles.hint}>← Desliza para eliminar</Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="heart-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Aún no tienes favoritos</Text>
              <TouchableOpacity
                style={styles.exploreBtn}
                onPress={() => router.push(backRoute as any)}
                activeOpacity={0.85}
              >
                <Text style={styles.exploreBtnText}>Explorar productos</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 14,
  },
  homeBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, color: Colors.white, fontSize: 17, fontWeight: '700', textAlign: 'center' },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { paddingHorizontal: 16, paddingTop: 12 },
  hint: { fontSize: 12, color: Colors.textLight, textAlign: 'right', marginBottom: 8 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 16, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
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
