import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PRODUCT_CATEGORIES } from '../../constants/categories';
import { Colors } from '../../constants/colors';

interface Props {
  selected: string | null;
  onChange: (category: string | null) => void;
}

const ALL_LABEL = 'Todos';

export function CategoryChips({ selected, onChange }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <ChipItem
        label={ALL_LABEL}
        isActive={selected === null}
        onPress={() => onChange(null)}
      />
      {PRODUCT_CATEGORIES.map((cat) => (
        <ChipItem
          key={cat}
          label={cat}
          isActive={selected === cat}
          onPress={() => onChange(cat)}
        />
      ))}
    </ScrollView>
  );
}

function ChipItem({
  label,
  isActive,
  onPress,
}: {
  label: string;
  isActive: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.72}
      style={[styles.chipOuter, isActive && styles.chipOuterActive]}
    >
      {isActive ? (
        <LinearGradient
          colors={[Colors.primaryMid, Colors.primaryDark, Colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.chipInner}
        >
          <View style={styles.dot} />
          <Text style={[styles.label, styles.labelActive]} numberOfLines={1}>{label}</Text>
        </LinearGradient>
      ) : (
        <View style={styles.chipInnerInactive}>
          <Text style={styles.label} numberOfLines={1}>{label}</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 7,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipOuter: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: Colors.shadowNeutral,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  chipOuterActive: {
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 5,
    elevation: 3,
  },
  chipInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  chipInnerInactive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    borderRadius: 20,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: Colors.accent,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: Colors.white,
    fontWeight: '700',
  },
});
