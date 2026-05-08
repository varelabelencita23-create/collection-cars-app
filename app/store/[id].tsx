import React from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Dimensions,
  Animated,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRef } from 'react';
import { Colors } from '../../src/constants/colors';
import { useStore } from '../../src/hooks/useStores';
import { useFavorites } from '../../src/hooks/useFavorites';
import { openWhatsApp } from '../../src/utils/openWhatsApp';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { ProductCard } from '../../src/components/product/ProductCard';

const { width } = Dimensions.get('window');

function StarRow({ rating = 0 }: { rating: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <Ionicons
          key={n}
          name={rating >= n ? 'star' : rating >= n - 0.5 ? 'star-half' : 'star-outline'}
          size={16}
          color={Colors.accent}
        />
      ))}
    </View>
  );
}

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { store, loading, error } = useStore(id ?? '');
  const { toggleFavorite, isFavorite } = useFavorites();
  const waScale = useRef(new Animated.Value(1)).current;
  const press = () => Animated.spring(waScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const release = () => Animated.spring(waScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  if (loading) return <LoadingSpinner fullscreen />;

  if (error || !store) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="storefront-outline" size={64} color={Colors.border} />
        <Text style={styles.errorTitle}>Tienda no encontrada</Text>
        <TouchableOpacity style={styles.errorBtn} onPress={() => router.back()}>
          <Text style={styles.errorBtnText}>Volver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const cardWidth = (width - 48) / 2;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Tienda</Text>
        <View style={{ width: 38 }} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        {/* Store hero */}
        <View style={styles.heroCard}>
          {store.avatar ? (
            <View style={styles.avatarRing}>
              <Image source={{ uri: store.avatar }} style={styles.avatar} />
            </View>
          ) : (
            <View style={[styles.avatarRing, styles.avatarPlaceholder]}>
              <Ionicons name="storefront" size={36} color={Colors.primaryMid} />
            </View>
          )}

          <Text style={styles.storeName}>{store.name}</Text>

          {store.verified && (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
              <Text style={styles.verifiedText}>Vendedor Verificado</Text>
            </View>
          )}

          <Text style={styles.since}>
            Vendedor de confianza desde {store.since ?? '2024'}
          </Text>

          {store.rating !== undefined && (
            <View style={styles.ratingRow}>
              <StarRow rating={store.rating} />
              {store.ratingCount !== undefined && (
                <Text style={styles.ratingCount}>({store.ratingCount} reseñas)</Text>
              )}
            </View>
          )}
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>SOBRE EL VENDEDOR</Text>
          <Text style={styles.about}>{store.description}</Text>
        </View>

        {/* WhatsApp CTA */}
        {store.phone && (
          <View style={styles.waWrapper}>
            <Animated.View style={{ transform: [{ scale: waScale }] }}>
              <Pressable
                style={styles.whatsappBtn}
                onPress={() =>
                  openWhatsApp(
                    store.phone!,
                    `Hola! Me interesa tu tienda "${store.name}" en Cars Collections.`
                  )
                }
                onPressIn={press}
                onPressOut={release}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                <Ionicons name="logo-whatsapp" size={22} color={Colors.white} />
                <Text style={styles.whatsappText}>Contactar por WhatsApp</Text>
              </Pressable>
            </Animated.View>
            <Text style={styles.waNote}>
              Al presionar se abrirá WhatsApp para chatear con el vendedor.
            </Text>
          </View>
        )}

        {/* Catalog */}
        {store.products.length > 0 && (
          <>
            <View style={styles.catalogHeader}>
              <Text style={styles.catalogTitle}>Catálogo</Text>
              <Text style={styles.catalogCount}>{store.products.length} productos</Text>
            </View>

            <View style={styles.grid}>
              {store.products.map(product => (
                <View key={product._id} style={{ width: cardWidth }}>
                  <ProductCard
                    product={product}
                    isFavorite={isFavorite(product._id)}
                    onFavoriteToggle={toggleFavorite}
                  />
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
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
    paddingVertical: 12,
  },
  headerBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  heroCard: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    padding: 24,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  avatarRing: {
    padding: 3,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.accent,
  },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarPlaceholder: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeName: {
    fontSize: Math.min(width * 0.048, 18),
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#E8F5E9',
    borderRadius: 100,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  verifiedText: { fontSize: 12, fontWeight: '700', color: Colors.success },
  since: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ratingCount: { fontSize: 13, color: Colors.textSecondary },
  section: { padding: 16, gap: 8 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  about: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
  waWrapper: { paddingHorizontal: 16, gap: 8, marginBottom: 8 },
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
    elevation: 4,
  },
  whatsappText: { color: Colors.white, fontSize: 15, fontWeight: '700' },
  waNote: { fontSize: 12, color: Colors.textLight, fontStyle: 'italic', textAlign: 'center' },
  catalogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 16,
  },
  catalogTitle: { fontSize: 17, fontWeight: '800', color: Colors.textPrimary },
  catalogCount: { fontSize: 13, color: Colors.textSecondary },
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 16 },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 32,
    backgroundColor: Colors.background,
  },
  errorTitle: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary },
  errorBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginTop: 4,
  },
  errorBtnText: { color: Colors.textPrimary, fontWeight: '700', fontSize: 15 },
});
