import React, { useCallback, useContext } from 'react';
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
  Linking,
} from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRef } from 'react';
import { Colors } from '../../src/constants/colors';
import { useStore } from '../../src/hooks/useStores';
import { FavoritesContext } from '../../src/context/FavoritesContext';
import { openWhatsApp } from '../../src/utils/openWhatsApp';
import { LoadingSpinner } from '../../src/components/ui/LoadingSpinner';
import { ProductCard } from '../../src/components/product/ProductCard';

const { width } = Dimensions.get('window');
const BANNER_HEIGHT = 170;

export default function StoreScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { store, loading, error } = useStore(id ?? '');
  const { favoriteIds, toggleFavorite } = useContext(FavoritesContext);
  const waScale = useRef(new Animated.Value(1)).current;

  const press = useCallback(
    () => Animated.spring(waScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start(),
    [waScale],
  );
  const release = useCallback(
    () => Animated.spring(waScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start(),
    [waScale],
  );

  const openLink = useCallback((url: string) => {
    Linking.openURL(url).catch(() => {});
  }, []);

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

  const si = store.storeInfo;
  const storeName = si?.storeName ?? store.name;
  const raw = si?.startDate ?? store.createdAt;
  const sinceYear = raw ? new Date(raw).getFullYear() : '2024';

  const hasWhatsApp = !!si?.whatsappNumber;
  const hasInstagram = !!si?.instagramUrl;
  const hasFacebook = !!si?.facebookUrl;
  const hasPhone = !!store.phone;
  const hasCatalog = !!si?.catalogPdfUrl;
  const hasContact = hasWhatsApp || hasInstagram || hasFacebook || hasPhone;

  const cardWidth = (width - 48) / 2;

  const contactItems = [
    hasWhatsApp && { key: 'wa' },
    hasInstagram && { key: 'ig' },
    hasFacebook && { key: 'fb' },
    hasPhone && { key: 'ph' },
  ].filter(Boolean) as { key: string }[];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.headerBtn}>
          <Ionicons name="arrow-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{storeName}</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
      >
        {/* Banner image — bannerImage (seller upload) o promoImage (admin upload) */}
        {si?.bannerImage ?? si?.promoImage ? (
          <Image
            source={{ uri: (si.bannerImage ?? si.promoImage)! }}
            style={styles.bannerImage}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.bannerPlaceholder} />
        )}

        {/* Hero */}
        <View style={styles.heroSection}>
          <View style={styles.avatarWrapper}>
            {store.avatar ?? si?.bannerImage ? (
              <Image source={{ uri: (store.avatar ?? si!.bannerImage)! }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Ionicons name="storefront" size={36} color={Colors.primaryMid} />
              </View>
            )}
          </View>
          <Text style={styles.storeName}>{storeName}</Text>
          <Text style={styles.since}>Vendedor de confianza desde {sinceYear}</Text>
        </View>

        {/* About */}
        {si?.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>SOBRE EL VENDEDOR</Text>
            <Text style={styles.about}>{si.description}</Text>
          </View>
        ) : null}

        {/* Contact & Social */}
        {hasContact && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>CONTACTO Y REDES</Text>
            <View style={styles.contactCard}>

              {hasWhatsApp && (
                <>
                  <Animated.View style={{ transform: [{ scale: waScale }] }}>
                    <Pressable
                      style={({ pressed }) => [styles.contactRow, pressed && styles.contactRowPressed]}
                      onPress={() =>
                        openWhatsApp(
                          si!.whatsappNumber!,
                          `Hola! Me interesa tu tienda "${storeName}" en Cars Collections.`,
                        )
                      }
                      onPressIn={press}
                      onPressOut={release}
                    >
                      <View style={[styles.contactIcon, { backgroundColor: Colors.whatsapp }]}>
                        <Ionicons name="logo-whatsapp" size={18} color="#fff" />
                      </View>
                      <View style={styles.contactInfo}>
                        <Text style={styles.contactLabel}>WhatsApp</Text>
                        <Text style={styles.contactValue}>{si!.whatsappNumber}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                    </Pressable>
                  </Animated.View>
                  {contactItems.findIndex(c => c.key === 'wa') < contactItems.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </>
              )}

              {hasInstagram && (
                <>
                  <Pressable
                    style={({ pressed }) => [styles.contactRow, pressed && styles.contactRowPressed]}
                    onPress={() => openLink(si!.instagramUrl!)}
                  >
                    <View style={[styles.contactIcon, { backgroundColor: '#E1306C' }]}>
                      <Ionicons name="logo-instagram" size={18} color="#fff" />
                    </View>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactLabel}>Instagram</Text>
                      <Text style={styles.contactValue} numberOfLines={1}>{si!.instagramUrl}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                  </Pressable>
                  {contactItems.findIndex(c => c.key === 'ig') < contactItems.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </>
              )}

              {hasFacebook && (
                <>
                  <Pressable
                    style={({ pressed }) => [styles.contactRow, pressed && styles.contactRowPressed]}
                    onPress={() => openLink(si!.facebookUrl!)}
                  >
                    <View style={[styles.contactIcon, { backgroundColor: '#1877F2' }]}>
                      <Ionicons name="logo-facebook" size={18} color="#fff" />
                    </View>
                    <View style={styles.contactInfo}>
                      <Text style={styles.contactLabel}>Facebook</Text>
                      <Text style={styles.contactValue} numberOfLines={1}>{si!.facebookUrl}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                  </Pressable>
                  {contactItems.findIndex(c => c.key === 'fb') < contactItems.length - 1 && (
                    <View style={styles.rowDivider} />
                  )}
                </>
              )}

              {hasPhone && (
                <Pressable
                  style={({ pressed }) => [styles.contactRow, pressed && styles.contactRowPressed]}
                  onPress={() => openLink(`tel:${store.phone}`)}
                >
                  <View style={[styles.contactIcon, { backgroundColor: Colors.primaryMid }]}>
                    <Ionicons name="call-outline" size={18} color="#fff" />
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>Teléfono</Text>
                    <Text style={styles.contactValue}>{store.phone}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={Colors.textLight} />
                </Pressable>
              )}

            </View>
          </View>
        )}

        {/* Catalog PDF */}
        {hasCatalog && (
          <View style={styles.section}>
            <TouchableOpacity
              style={styles.catalogPdfBtn}
              onPress={() => openLink(si!.catalogPdfUrl!)}
              activeOpacity={0.8}
            >
              <View style={[styles.contactIcon, { backgroundColor: Colors.accent }]}>
                <Ionicons name="document-text-outline" size={18} color={Colors.primaryDark} />
              </View>
              <Text style={styles.catalogPdfText}>Ver Catálogo PDF</Text>
              <Ionicons name="open-outline" size={16} color={Colors.primaryDark} />
            </TouchableOpacity>
          </View>
        )}

        {/* Products */}
        {(store.products?.length ?? 0) > 0 && (
          <>
            <View style={styles.catalogHeader}>
              <Text style={styles.catalogTitle}>Catálogo</Text>
              <Text style={styles.catalogCount}>{store.products!.length} productos</Text>
            </View>

            <View style={styles.grid}>
              {store.products!.map(product => (
                <View key={product._id} style={{ width: cardWidth }}>
                  <ProductCard
                    product={product}
                    isFavorite={favoriteIds.includes(product._id)}
                    onFavoriteToggle={toggleFavorite}
                  />
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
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

  bannerImage: { width: '100%', height: BANNER_HEIGHT },
  bannerPlaceholder: { width: '100%', height: 80, backgroundColor: Colors.headerBg },

  heroSection: {
    alignItems: 'center',
    backgroundColor: Colors.surface,
    paddingBottom: 20,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  avatarWrapper: {
    marginTop: -44,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.accent,
    padding: 3,
    backgroundColor: Colors.surface,
  },
  avatar: { width: 80, height: 80, borderRadius: 40 },
  avatarFallback: {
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
  since: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },

  section: { paddingHorizontal: 16, paddingTop: 16, gap: 10 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  about: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },

  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.divider,
    overflow: 'hidden',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 12,
  },
  contactRowPressed: { backgroundColor: Colors.divider },
  contactIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactInfo: { flex: 1 },
  contactLabel: { fontSize: 11, color: Colors.textLight, marginBottom: 2 },
  contactValue: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  rowDivider: { height: 1, backgroundColor: Colors.divider, marginLeft: 62 },

  catalogPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  catalogPdfText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primaryDark,
  },

  catalogHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
    paddingTop: 20,
    marginTop: 8,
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
