import React, { useRef } from 'react';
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
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { useFavorites } from '../../src/hooks/useFavorites';
import { Product } from '../../src/services/products.service';
import { formatPrice } from '../../src/utils/formatPrice';

const { width } = Dimensions.get('window');
const DELETE_THRESHOLD = 72;

function SwipeableRow({ onDelete, children }: { onDelete: () => void; children: React.ReactNode }) {
  const translateX = useRef(new Animated.Value(0)).current;
  const offsetRef = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 && Math.abs(g.dy) < 18,
      onPanResponderGrant: () => { translateX.setOffset(offsetRef.current); translateX.setValue(0); },
      onPanResponderMove: (_, g) => {
        const val = Math.min(0, Math.max(-DELETE_THRESHOLD - 4, g.dx));
        translateX.setValue(val);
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
      <View style={swipeStyles.deleteAction}>
        <TouchableOpacity style={swipeStyles.deleteBtn} onPress={handleDelete} activeOpacity={0.8}>
          <Ionicons name="trash-outline" size={22} color={Colors.white} />
          <Text style={swipeStyles.deleteText}>Eliminar</Text>
        </TouchableOpacity>
      </View>
      <Animated.View style={{ transform: [{ translateX }] }} {...panResponder.panHandlers}>
        {children}
      </Animated.View>
    </View>
  );
}

const swipeStyles = StyleSheet.create({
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
  return (
    <TouchableOpacity
      style={itemStyles.card}
      activeOpacity={0.88}
      onPress={() => router.push(`/product/${item._id}`)}
    >
      <View style={itemStyles.imgWrap}>
        {item.images?.[0] ? (
          <Image source={{ uri: item.images[0] }} style={itemStyles.img} resizeMode="cover" />
        ) : (
          <View style={[itemStyles.img, itemStyles.imgFallback]}>
            <Ionicons name="car-sport-outline" size={28} color={Colors.border} />
          </View>
        )}
      </View>
      <View style={itemStyles.info}>
        <Text style={itemStyles.name} numberOfLines={2}>{item.name}</Text>
        <Text style={itemStyles.price}>{formatPrice(item.price)}</Text>
        {item.brand && <Text style={itemStyles.brand}>{item.brand}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
    </TouchableOpacity>
  );
}

const itemStyles = StyleSheet.create({
  card: {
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
  price: { fontSize: 15, fontWeight: '800', color: Colors.accent },
  brand: { fontSize: 11, color: Colors.textSecondary },
});

export default function SellerFavoritesScreen() {
  const insets = useSafeAreaInsets();
  const { favorites, loading, removeFavorite, clearAll } = useFavorites();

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
        <Text style={styles.headerTitle}>Favoritos</Text>
        {favorites.length > 0 && (
          <TouchableOpacity
            style={styles.clearBtn}
            onPress={handleClearAll}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={20} color={Colors.error} />
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <LoadingSpinner fullscreen />
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={p => p._id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <SwipeableRow onDelete={() => removeFavorite(item._id)}>
              <FavoriteItem item={item} onRemove={() => removeFavorite(item._id)} />
            </SwipeableRow>
          )}
          ListHeaderComponent={
            favorites.length > 0 ? (
              <Text style={styles.hint}>← Deslizá para eliminar</Text>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="heart-outline" size={64} color={Colors.border} />
              <Text style={styles.emptyTitle}>Sin favoritos aún</Text>
              <Text style={styles.emptySubtitle}>Los productos que te gusten aparecerán aquí.</Text>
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
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '700' },
  clearBtn: { position: 'absolute', right: 16 },
  list: { paddingHorizontal: 16, paddingTop: 12 },
  hint: { fontSize: 12, color: Colors.textLight, textAlign: 'right', marginBottom: 8 },
  empty: { alignItems: 'center', paddingVertical: 64, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary },
  emptySubtitle: { fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
