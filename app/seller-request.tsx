import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  Animated,
  Pressable,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../src/constants/colors';
import { useSellerRequest } from '../src/hooks/useSellerRequest';

const { width } = Dimensions.get('window');

export default function SellerRequestScreen() {
  const insets = useSafeAreaInsets();
  const { submit, loading, error, success } = useSellerRequest();
  const submitScale = useRef(new Animated.Value(1)).current;

  const [businessName, setBusinessName] = useState('');
  const [description, setDescription] = useState('');
  const [experience, setExperience] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+593');
  const [focused, setFocused] = useState<string | null>(null);

  const inputStyle = (field: string) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

  const press = () =>
    Animated.spring(submitScale, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const release = () =>
    Animated.spring(submitScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const handleSubmit = () => {
    submit({ businessName, description, experience, contactName, email, phone });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <StatusBar backgroundColor={Colors.headerBg} barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitar ser Vendedor</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Why become a seller card */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.infoBadge}>
              <Ionicons name="storefront-outline" size={18} color={Colors.textPrimary} />
            </View>
            <Text style={styles.infoTitle}>¿Por qué convertirte en vendedor?</Text>
          </View>
          {[
            'Llegá a miles de coleccionistas en todo el mundo',
            'Establecé tus propios precios y condiciones',
            'Obtené la insignia de vendedor verificado',
          ].map((item, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={15} color={Colors.success} />
              <Text style={styles.infoItemText}>{item}</Text>
            </View>
          ))}
        </View>

        {/* Business info */}
        <Text style={styles.sectionTitle}>Información Comercial</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nombre del negocio *</Text>
          <TextInput
            style={inputStyle('businessName')}
            placeholder="ej. Skyline Collectibles"
            placeholderTextColor={Colors.textLight}
            value={businessName}
            onChangeText={setBusinessName}
            onFocus={() => setFocused('businessName')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Descripción del negocio *</Text>
          <TextInput
            style={[inputStyle('description'), styles.textArea]}
            placeholder="Cuéntanos sobre tus coleccionables y experiencia..."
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

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Años de experiencia *</Text>
          <TextInput
            style={inputStyle('experience')}
            placeholder="ej. 5 años"
            placeholderTextColor={Colors.textLight}
            value={experience}
            onChangeText={setExperience}
            onFocus={() => setFocused('experience')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* Contact info */}
        <Text style={styles.sectionTitle}>Información de Contacto</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nombre completo</Text>
          <TextInput
            style={inputStyle('contactName')}
            placeholder="Tu nombre completo"
            placeholderTextColor={Colors.textLight}
            value={contactName}
            onChangeText={setContactName}
            onFocus={() => setFocused('contactName')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.twoCol}>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Email *</Text>
            <TextInput
              style={inputStyle('email')}
              placeholder="tu@email.com"
              placeholderTextColor={Colors.textLight}
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocused('email')}
              onBlur={() => setFocused(null)}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Teléfono *</Text>
            <TextInput
              style={inputStyle('phone')}
              placeholder="+593"
              placeholderTextColor={Colors.textLight}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused(null)}
            />
          </View>
        </View>

        {/* Error / Success */}
        {error ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle-outline" size={15} color={Colors.success} />
            <Text style={styles.successText}>¡Solicitud enviada! Te notificaremos pronto.</Text>
          </View>
        ) : null}

        {/* Submit */}
        <Animated.View style={{ transform: [{ scale: submitScale }] }}>
          <Pressable
            style={[styles.submitBtn, (loading || success) && styles.submitDisabled]}
            onPress={handleSubmit}
            onPressIn={press}
            onPressOut={release}
            disabled={loading || success}
            android_ripple={{ color: 'rgba(0,0,0,0.1)', borderless: false }}
          >
            {loading ? (
              <Ionicons name="sync-outline" size={20} color={Colors.textPrimary} />
            ) : (
              <Text style={styles.submitText}>{success ? '¡Enviado!' : 'Enviar solicitud'}</Text>
            )}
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
  infoCard: {
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 2,
  },
  infoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
    lineHeight: 20,
  },
  infoItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 2 },
  infoItemText: { fontSize: 13, color: Colors.textSecondary, flex: 1, lineHeight: 18 },
  sectionTitle: {
    fontSize: Math.min(width * 0.043, 16),
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 4,
  },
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
  inputFocused: {
    borderColor: Colors.accent,
    borderWidth: 2,
  },
  textArea: { height: 110, paddingTop: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FDECEA',
    borderRadius: 10,
    padding: 12,
  },
  errorText: { flex: 1, fontSize: 13, color: Colors.error },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    padding: 12,
  },
  successText: { flex: 1, fontSize: 13, color: Colors.success, fontWeight: '600' },
  submitBtn: {
    height: 54,
    backgroundColor: Colors.accent,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
    marginTop: 4,
  },
  submitDisabled: { opacity: 0.65 },
  submitText: { color: Colors.textPrimary, fontSize: 16, fontWeight: '800' },
});
