import React from 'react';
import {
  ScrollView,
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
} from 'react-native';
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
      {/* "Todos" chip */}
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
      style={[styles.chip, isActive && styles.chipActive]}
      onPress={onPress}
      activeOpacity={0.72}
    >
      {isActive && <View style={styles.dot} />}
      <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primaryDark,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  labelActive: {
    color: Colors.primaryDark,
    fontWeight: '700',
  },
});
