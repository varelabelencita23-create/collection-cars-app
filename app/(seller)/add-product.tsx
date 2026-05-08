import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Animated,
  Pressable,
  Dimensions,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';

const { width } = Dimensions.get('window');
const CONDITIONS = ['nuevo', 'sin_uso', 'usado'] as const;
const CONDITION_LABELS: Record<string, string> = { nuevo: 'Nuevo', sin_uso: 'Sin uso', usado: 'Usado' };

export default function AddProductScreen() {
  const insets = useSafeAreaInsets();
  const submitScale = useRef(new Animated.Value(1)).current;
  const [focused, setFocused] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('1');
  const [condition, setCondition] = useState<'nuevo' | 'sin_uso' | 'usado'>('nuevo');
  const [brand, setBrand] = useState('');

  const inputStyle = (field: string) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

  const pressAnim = () =>
    Animated.spring(submitScale, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const releaseAnim = () =>
    Animated.spring(submitScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const handleSubmit = () => {
    if (!name.trim() || !price.trim()) {
      Alert.alert('Campos requeridos', 'El nombre y el precio son obligatorios.');
      return;
    }
    Alert.alert(
      'Próximamente',
      'La publicación de productos estará disponible en la próxima versión.',
      [{ text: 'Entendido' }]
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Publicar Producto</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Image upload placeholder */}
        <TouchableOpacity style={styles.imagePicker}>
          <Ionicons name="camera-outline" size={36} color={Colors.primaryMid} />
          <Text style={styles.imagePickerTitle}>Añadir fotos</Text>
          <Text style={styles.imagePickerSub}>Hasta 6 imágenes · JPG, PNG</Text>
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Información del Producto</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nombre *</Text>
          <TextInput
            style={inputStyle('name')}
            placeholder="ej. Hot Wheels Ferrari 2024"
            placeholderTextColor={Colors.textLight}
            value={name}
            onChangeText={setName}
            onFocus={() => setFocused('name')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Descripción *</Text>
          <TextInput
            style={[inputStyle('description'), styles.textArea]}
            placeholder="Describe el estado, serie, características especiales..."
            placeholderTextColor={Colors.textLight}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            onFocus={() => setFocused('description')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.twoCol}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Precio (USD) *</Text>
            <TextInput
              style={inputStyle('price')}
              placeholder="0.00"
              placeholderTextColor={Colors.textLight}
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
              onFocus={() => setFocused('price')}
              onBlur={() => setFocused(null)}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Stock</Text>
            <TextInput
              style={inputStyle('stock')}
              placeholder="1"
              placeholderTextColor={Colors.textLight}
              keyboardType="number-pad"
              value={stock}
              onChangeText={setStock}
              onFocus={() => setFocused('stock')}
              onBlur={() => setFocused(null)}
            />
          </View>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Marca</Text>
          <TextInput
            style={inputStyle('brand')}
            placeholder="ej. Hot Wheels"
            placeholderTextColor={Colors.textLight}
            value={brand}
            onChangeText={setBrand}
            onFocus={() => setFocused('brand')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Condición</Text>
          <View style={styles.conditionRow}>
            {CONDITIONS.map(c => (
              <TouchableOpacity
                key={c}
                style={[styles.conditionBtn, condition === c && styles.conditionBtnActive]}
                onPress={() => setCondition(c)}
              >
                <Text style={[styles.conditionBtnText, condition === c && styles.conditionBtnTextActive]}>
                  {CONDITION_LABELS[c]}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <Animated.View style={{ transform: [{ scale: submitScale }] }}>
          <Pressable
            style={styles.submitBtn}
            onPress={handleSubmit}
            onPressIn={pressAnim}
            onPressOut={releaseAnim}
            android_ripple={{ color: 'rgba(0,0,0,0.1)', borderless: false }}
          >
            <Ionicons name="cloud-upload-outline" size={18} color={Colors.textPrimary} />
            <Text style={styles.submitText}>Publicar Producto</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },
  scroll: { padding: 16, gap: 16 },
  imagePicker: {
    height: 140,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imagePickerTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  imagePickerSub: { fontSize: 12, color: Colors.textSecondary },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.textPrimary, marginTop: 4 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary },
  input: {
    height: 50,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    paddingHorizontal: 14,
    fontSize: 14,
    color: Colors.textPrimary,
  },
  inputFocused: { borderColor: Colors.accent, borderWidth: 2 },
  textArea: { height: 110, paddingTop: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },
  conditionRow: { flexDirection: 'row', gap: 10 },
  conditionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  conditionBtnActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  conditionBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  conditionBtnTextActive: { color: Colors.textPrimary, fontWeight: '700' },
  submitBtn: {
    height: 54,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
    marginTop: 8,
  },
  submitText: { color: Colors.textPrimary, fontSize: 16, fontWeight: '800' },
});
