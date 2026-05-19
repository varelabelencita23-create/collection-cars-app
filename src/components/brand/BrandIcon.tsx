import React from 'react';
import {
  TouchableOpacity,
  Text,
  Image,
  View,
  StyleSheet,
} from 'react-native';
import { Colors } from '../../constants/colors';
import { Brand } from '../../services/brands.service';

interface BrandIconProps {
  brand: Brand;
  onPress?: (brand: Brand) => void;
  isSelected?: boolean;
  size?: number;
}

export function BrandIcon({ brand, onPress, isSelected = false, size = 58 }: BrandIconProps) {
  return (
    <TouchableOpacity
      onPress={() => onPress?.(brand)}
      activeOpacity={0.75}
      style={styles.wrapper}
    >
      <View
        style={[
          styles.circle,
          { width: size, height: size, borderRadius: size / 2 },
          isSelected && styles.circleSelected,
        ]}
      >
        {brand.iconUrl ? (
          <Image
            source={{ uri: brand.iconUrl }}
            style={{ width: size * 0.6, height: size * 0.6 }}
            resizeMode="contain"
          />
        ) : (
          <Text style={[styles.initials, isSelected && styles.initialsSelected]}>
            {brand.name.slice(0, 2).toUpperCase()}
          </Text>
        )}
      </View>
      <Text style={[styles.label, isSelected && styles.labelSelected]} numberOfLines={1}>
        {brand.name}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: 4,
    width: 68,
  },
  circle: {
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  circleSelected: {
    borderColor: Colors.primary,
    borderWidth: 2,
  },
  initials: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  initialsSelected: {
    color: Colors.primary,
  },
  label: {
    fontSize: 10,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  labelSelected: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
