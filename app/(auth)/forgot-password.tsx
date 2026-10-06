import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  ActivityIndicator,
  Animated,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { authService } from '../../src/services/auth.service';
import { extractApiError } from '../../src/utils/extractApiError';

const { width } = Dimensions.get('window');

export default function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const ctaScale = useRef(new Animated.Value(1)).current;

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [passwordCopied, setPasswordCopied] = useState(false);
  const [focusedField, setFocusedField] = useState(false);

  const validate = (): boolean => {
    if (!email.trim()) { setEmailError('El correo es requerido'); return false; }
    if (!/\S+@\S+\.\S+/.test(email)) { setEmailError('Ingresa un correo válido'); return false; }
    return true;
  };

  const handleSend = async () => {
    if (!validate()) return;
    setServerError('');
    setIsLoading(true);
    try {
      const result = await authService.forgotPassword(email.trim().toLowerCase());
      setTemporaryPassword(result.temporaryPassword);
      setSent(true);
    } catch (err) {
      console.error('[forgot-password] send failed:', err);
      setServerError(extractApiError(err));
    } finally {
      setIsLoading(false);
    }
  };

  const animPress = () =>
    Animated.spring(ctaScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const animRelease = () =>
    Animated.spring(ctaScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const inputBorderStyle = {
    borderColor: emailError ? Colors.error : focusedField ? Colors.accent : Colors.border,
    borderWidth: 1.5,
    ...(focusedField && !emailError
      ? { shadowColor: Colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3 }
      : {}),
  };

  return (
    <View style={styles.root}>
      {/* Header — fuera del KAV para que no salte al aparecer el teclado */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Recuperar contraseña</Text>
        <View style={{ width: 36 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          showsVerticalScrollIndicator={false}
        >
        {/* Icon */}
        <View style={styles.iconArea}>
          <View style={styles.iconCircle}>
            <Ionicons name="mail-outline" size={38} color={Colors.primaryDark} />
          </View>
          <Text style={styles.title}>¿Olvidaste tu contraseña?</Text>
          <Text style={styles.subtitle}>Ingresa el correo asociado a tu cuenta y generaremos una contrasena temporal.</Text>
        </View>

        {/* ── Sent confirmation state ── */}
        {sent ? (
          <View style={styles.sentBox}>
            <Ionicons name="checkmark-circle" size={48} color={Colors.success} />
            <Text style={styles.sentTitle}>Contrasena temporal generada</Text>
            <Text style={styles.sentText}>Inicia sesion con esta contrasena. Guardala ahora; no volvera a mostrarse.</Text>
            <Text selectable style={styles.temporaryPassword}>{temporaryPassword}</Text>
            <TouchableOpacity
              style={styles.copyButton}
              onPress={async () => {
                await Clipboard.setStringAsync(temporaryPassword);
                setPasswordCopied(true);
              }}
              accessibilityRole="button"
              accessibilityLabel="Copiar contrasena temporal"
            >
              <Ionicons name={passwordCopied ? 'checkmark' : 'copy-outline'} size={17} color={Colors.primaryDark} />
              <Text style={styles.copyButtonText}>{passwordCopied ? 'COPIADA' : 'COPIAR CONTRASENA'}</Text>
            </TouchableOpacity>
            <Animated.View style={{ transform: [{ scale: ctaScale }], width: '100%' }}>
              <Pressable
                style={styles.ctaBtn}
                onPress={() => router.replace('/(auth)/login' as any)}
                onPressIn={animPress}
                onPressOut={animRelease}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                <Text style={styles.ctaText}>IR A INICIAR SESION</Text>
                <Ionicons name="arrow-forward" size={18} color={Colors.primaryDark} />
              </Pressable>
            </Animated.View>
            <Text style={styles.resendText}>Al generar otra, esta contrasena dejara de funcionar.</Text>
          </View>
        ) : (
          /* ── Email input form ── */
          <View style={styles.form}>
            {serverError ? (
              <View style={styles.serverError}>
                <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                <Text style={styles.serverErrorText}>{serverError}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Correo electrónico</Text>
              <View style={[styles.inputRow, inputBorderStyle]}>
                <Ionicons
                  name="mail-outline"
                  size={18}
                  color={focusedField ? Colors.accent : Colors.textSecondary}
                  style={styles.inputIcon}
                />
                <TextInput
                  style={styles.input}
                  placeholder="nombre@ejemplo.com"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={(t) => { setEmail(t); setEmailError(''); setServerError(''); }}
                  onFocus={() => setFocusedField(true)}
                  onBlur={() => setFocusedField(false)}
                  returnKeyType="send"
                  onSubmitEditing={handleSend}
                />
              </View>
              {emailError ? <Text style={styles.fieldError}>{emailError}</Text> : null}
            </View>

            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <Pressable
                style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
                onPress={handleSend}
                disabled={isLoading}
                onPressIn={animPress}
                onPressOut={animRelease}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                {isLoading ? (
                  <ActivityIndicator color={Colors.textPrimary} />
                ) : (
                  <>
                    <Ionicons name="send-outline" size={17} color={Colors.primaryDark} />
                    <Text style={styles.ctaText}>GENERAR CONTRASENA</Text>
                  </>
                )}
              </Pressable>
            </Animated.View>

            <TouchableOpacity
              style={styles.backToLogin}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={15} color={Colors.textSecondary} />
              <Text style={styles.backToLoginText}>Volver al inicio de sesión</Text>
            </TouchableOpacity>
          </View>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: Colors.white, fontSize: 17, fontWeight: '600', letterSpacing: 0.2 },

  scroll: {
    paddingHorizontal: Math.max(width * 0.06, 20),
    paddingTop: 36,
    gap: 28,
  },

  iconArea: { alignItems: 'center', gap: 12 },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.accent,
  },
  title: {
    fontSize: Math.min(width * 0.062, 24),
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 320,
  },

  form: { gap: 16 },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, letterSpacing: 0.2 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    height: 52,
    paddingRight: 12,
  },
  inputIcon: { paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 15, color: Colors.textPrimary, paddingVertical: 0 },
  fieldError: { fontSize: 12, color: Colors.error, marginTop: 2 },

  serverError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
  },
  serverErrorText: { flex: 1, fontSize: 13, color: Colors.error },

  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 15,
    marginTop: 4,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  ctaText: { fontSize: 16, fontWeight: '700', color: Colors.primaryDark, letterSpacing: 0.8 },

  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  backToLoginText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },

  // ── Sent state ──────────────────────────────────────────
  sentBox: {
    alignItems: 'center',
    gap: 16,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 28,
    borderWidth: 1,
    borderColor: Colors.divider,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  sentTitle: { fontSize: 20, fontWeight: '800', color: Colors.textPrimary },
  sentText: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  sentEmail: { fontWeight: '700', color: Colors.textPrimary },
  temporaryPassword: { width: '100%', textAlign: 'center', color: Colors.textPrimary, fontSize: 17, fontWeight: '700', letterSpacing: 1, backgroundColor: Colors.background, padding: 14, borderRadius: 10 },
  copyButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, backgroundColor: Colors.accent },
  copyButtonText: { color: Colors.primaryDark, fontSize: 13, fontWeight: '700', letterSpacing: 0.5 },

  resendBtn: { paddingVertical: 4 },
  resendText: { fontSize: 13, color: Colors.primaryMid, fontWeight: '600' },
});
