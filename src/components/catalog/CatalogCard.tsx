import React from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';
import { CatalogSummary } from '../../services/catalogs.service';

interface Props {
  catalog: CatalogSummary;
  onPress: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function CatalogCard({ catalog, onPress, onEdit, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const CARD_WIDTH = width - 32;
  const BANNER_HEIGHT = Math.round(CARD_WIDTH * 0.5);

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={styles.card}>
      {/* Banner */}
      <View style={[styles.banner, { height: BANNER_HEIGHT }]}>
        {catalog.bannerImage ? (
          <Image
            source={{ uri: catalog.bannerImage }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <LinearGradient
            colors={[Colors.primaryMid, Colors.primaryDark, Colors.primaryDeep]}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Catalog icon when no banner */}
        {!catalog.bannerImage && (
          <View style={styles.noImageIcon}>
            <Ionicons name="albums" size={40} color="rgba(196,162,74,0.35)" />
          </View>
        )}

        {/* Gradient overlay */}
        <LinearGradient
          colors={['transparent', 'rgba(10,14,38,0.82)']}
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0.35 }}
          end={{ x: 0, y: 1 }}
          pointerEvents="none"
        />

        {/* Product count badge — top right */}
        <View style={styles.countBadge}>
          <Ionicons name="cube-outline" size={11} color={Colors.accent} />
          <Text style={styles.countText}>
            {catalog.productCount} {catalog.productCount === 1 ? 'producto' : 'productos'}
          </Text>
        </View>

        {/* Title + actions overlaid at bottom */}
        <View style={styles.overlay}>
          <Text style={styles.title} numberOfLines={2}>
            {catalog.title}
          </Text>
          {(onEdit || onDelete) && (
            <View style={styles.actions}>
              {onEdit && (
                <TouchableOpacity
                  onPress={onEdit}
                  style={styles.actionBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="pencil" size={15} color="rgba(255,255,255,0.90)" />
                </TouchableOpacity>
              )}
              {onDelete && (
                <TouchableOpacity
                  onPress={onDelete}
                  style={[styles.actionBtn, styles.deleteBtn]}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="trash" size={15} color="rgba(255,255,255,0.90)" />
                </TouchableOpacity>
              )}
            </View>
          )}
        </View>
      </View>

      {/* Description footer */}
      {catalog.description ? (
        <View style={styles.footer}>
          <Text style={styles.description} numberOfLines={2}>
            {catalog.description}
          </Text>
        </View>
      ) : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.13,
    shadowRadius: 12,
    elevation: 6,
    borderWidth: 1,
    borderColor: Colors.divider,
    marginHorizontal: 16,
    marginBottom: 14,
  },
  banner: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: Colors.primaryDeep,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noImageIcon: {
    position: 'absolute',
    alignSelf: 'center',
    top: '30%',
  },
  countBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(15,19,37,0.72)',
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: 'rgba(196,162,74,0.30)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.accent,
    letterSpacing: 0.2,
  },
  overlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
    paddingTop: 24,
  },
  title: {
    flex: 1,
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    lineHeight: 22,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 6,
    marginLeft: 8,
  },
  actionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(46,58,92,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  deleteBtn: {
    backgroundColor: 'rgba(192,57,43,0.72)',
  },
  footer: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.divider,
  },
  description: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
});
