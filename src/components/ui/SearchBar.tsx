import React from 'react';
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../../constants/colors';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
  style?: ViewStyle;
}

export function SearchBar({
                            value,
                            onChangeText,
                            placeholder = 'Buscar por marca, modelo o producto...',
                            onFilterPress,
                            style,
                          }: SearchBarProps) {
  const clearSearch = () => {
    onChangeText('');
    Keyboard.dismiss();
  };

  return (
      <View style={[styles.container, style]}>
        <View style={styles.inputRow}>
          <Ionicons
              name="search-outline"
              size={18}
              color={Colors.primaryMid}
              style={styles.icon}
          />

          <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChangeText}
              placeholder={placeholder}
              placeholderTextColor={Colors.textLight}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              autoComplete="off"
              autoFocus={false}
              blurOnSubmit={false}
          />

          {value.length > 0 && (
              <TouchableOpacity
                  onPress={clearSearch}
                  hitSlop={{
                    top: 8,
                    bottom: 8,
                    left: 8,
                    right: 8,
                  }}
              >
                <Ionicons
                    name="close-circle"
                    size={18}
                    color={Colors.textLight}
                />
              </TouchableOpacity>
          )}
        </View>

        {onFilterPress && (
            <>
              <View style={styles.divider} />

              <TouchableOpacity
                  onPress={onFilterPress}
                  style={styles.filterBtn}
                  activeOpacity={0.7}
              >
                <Ionicons
                    name="options-outline"
                    size={20}
                    color={Colors.primaryDark}
                />
              </TouchableOpacity>
            </>
        )}
      </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
    paddingHorizontal: 14,
    height: 50,
    shadowColor: Colors.shadowGreen,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 3,
  },

  inputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  icon: {},

  input: {
    flex: 1,
    fontSize: 14,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },

  divider: {
    width: 1,
    height: 22,
    backgroundColor: Colors.border,
    marginHorizontal: 10,
  },

  filterBtn: {
    paddingRight: 2,
  },
});