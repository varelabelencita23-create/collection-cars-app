import React, { useRef, useState, useEffect } from 'react';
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
  NativeSyntheticEvent,
  TextInputKeyPressEventData,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { useAuth } from '../../src/hooks/useAuth';
import { authService } from '../../src/services/auth.service';

const { width } = Dimensions.get('window');
const RESEND_COOLDOWN_SEC = 60;
const OTP_LENGTH = 6;

export default function VerifyEmailScreen() {
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email: string }>();
  const ctaScale = useRef(new Animated.Value(1)).current;

  const { verifyEmail, isLoading, error, setError } = useAuth();

  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const inputRefs = useRef<(TextInput | null)[]>(Array(OTP_LENGTH).fill(null));
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const [codeError, setCodeError] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState('');

  const cooldownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownRef.current) clearInterval(cooldownRef.current);
    };
  }, []);

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN_SEC);
    cooldownRef.current = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) {
          clearInterval(cooldownRef.current!);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleDigitChange = (text: string, index: number) => {
    const cleaned = text.replace(/\D/g, '');

    // Full OTP paste (6+ digits)
    if (cleaned.length >= OTP_LENGTH) {
      const newDigits = cleaned.slice(0, OTP_LENGTH).split('');
      setDigits(newDigits);
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      setCodeError('');
      if (error) setError(null);
      return;
    }

    // Partial paste (2–5 digits) — distribute from current index
    if (cleaned.length > 1) {
      const newDigits = [...digits];
      for (let i = 0; i < cleaned.length && index + i < OTP_LENGTH; i++) {
        newDigits[index + i] = cleaned[i];
      }
      setDigits(newDigits);
      inputRefs.current[Math.min(index + cleaned.length, OTP_LENGTH - 1)]?.focus();
      setCodeError('');
      if (error) setError(null);
      return;
    }

    // Empty — digit deleted via onChangeText
    if (!cleaned) {
      const newDigits = [...digits];
      newDigits[index] = '';
      setDigits(newDigits);
      return;
    }

    // Single digit — normal typing
    const newDigits = [...digits];
    newDigits[index] = cleaned;
    setDigits(newDigits);
    setCodeError('');
    if (error) setError(null);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (
    e: NativeSyntheticEvent<TextInputKeyPressEventData>,
    index: number,
  ) => {
    if (e.nativeEvent.key === 'Backspace' && digits[index] === '' && index > 0) {
      const newDigits = [...digits];
      newDigits[index - 1] = '';
      setDigits(newDigits);
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const code = digits.join('');
    if (code.length !== OTP_LENGTH) {
      setCodeError('El código debe tener exactamente 6 dígitos.');
      return;
    }
    setCodeError('');
    if (error) setError(null);
    verifyEmail(email ?? '', code);
  };

  const handleResend = async () => {
    if (cooldown > 0 || resendLoading) return;
    setResendLoading(true);
    setResendMessage('');
    if (error) setError(null);
    try {
      const result = await authService.resendCode(email ?? '');
      setResendMessage(result.message);
      startCooldown();
    } catch (err: unknown) {
      const msg =
        (err as any)?.response?.data?.message ??
        'No se pudo reenviar el código. Intenta de nuevo.';
      setError(msg);
    } finally {
      setResendLoading(false);
    }
  };

  const animPress = () =>
    Animated.spring(ctaScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const animRelease = () =>
    Animated.spring(ctaScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Verificar cuenta</Text>
        <View style={{ width: 36 }} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.iconArea}>
            <View style={styles.iconCircle}>
              <Ionicons name="mail-open-outline" size={38} color={Colors.primaryDark} />
            </View>
            <Text style={styles.title}>Verifica tu correo</Text>
            <Text style={styles.subtitle}>
              Te enviamos un código de 6 dígitos a{'\n'}
              <Text style={styles.emailHighlight}>{email}</Text>
            </Text>
          </View>

          <View style={styles.form}>
            {(error || resendMessage) ? (
              <View style={[
                styles.banner,
                resendMessage && !error ? styles.bannerSuccess : styles.bannerError,
              ]}>
                <Ionicons
                  name={resendMessage && !error ? 'checkmark-circle-outline' : 'alert-circle-outline'}
                  size={15}
                  color={resendMessage && !error ? Colors.success : Colors.error}
                />
                <Text style={[
                  styles.bannerText,
                  resendMessage && !error ? styles.bannerTextSuccess : styles.bannerTextError,
                ]}>
                  {error ?? resendMessage}
                </Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Código de verificación</Text>
              <View style={styles.otpRow}>
                {digits.map((digit, i) => (
                  <TextInput
                    key={i}
                    ref={ref => { inputRefs.current[i] = ref; }}
                    style={[
                      styles.digitBox,
                      focusedIndex === i && styles.digitBoxFocused,
                      codeError ? styles.digitBoxError : null,
                    ]}
                    value={digit}
                    onChangeText={text => handleDigitChange(text, i)}
                    onKeyPress={e => handleKeyPress(e, i)}
                    onFocus={() => {
                      setFocusedIndex(i);
                      setCodeError('');
                    }}
                    onBlur={() => setFocusedIndex(null)}
                    keyboardType="number-pad"
                    selectTextOnFocus
                    textContentType="oneTimeCode"
                    returnKeyType="done"
                    onSubmitEditing={handleVerify}
                    underlineColorAndroid="transparent"
                  />
                ))}
              </View>
              {codeError ? <Text style={styles.fieldError}>{codeError}</Text> : null}
            </View>

            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <Pressable
                style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
                onPress={handleVerify}
                disabled={isLoading}
                onPressIn={animPress}
                onPressOut={animRelease}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                {isLoading ? (
                  <ActivityIndicator color={Colors.primaryDark} />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle-outline" size={19} color={Colors.primaryDark} />
                    <Text style={styles.ctaText}>VERIFICAR CUENTA</Text>
                  </>
                )}
              </Pressable>
            </Animated.View>

            <View style={styles.resendRow}>
              <Text style={styles.resendLabel}>¿No recibiste el código?</Text>
              <TouchableOpacity
                onPress={handleResend}
                disabled={cooldown > 0 || resendLoading}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                {resendLoading ? (
                  <ActivityIndicator size="small" color={Colors.primaryMid} />
                ) : (
                  <Text style={[styles.resendBtn, (cooldown > 0) && styles.resendBtnDisabled]}>
                    {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar código'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.backToLogin}
              onPress={() => router.replace('/(auth)/login' as any)}
            >
              <Ionicons name="arrow-back" size={15} color={Colors.textSecondary} />
              <Text style={styles.backToLoginText}>Volver al inicio de sesión</Text>
            </TouchableOpacity>
          </View>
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
  emailHighlight: { fontWeight: '700', color: Colors.textPrimary },

  form: { gap: 16 },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: Colors.textPrimary, letterSpacing: 0.2 },
  fieldError: { fontSize: 12, color: Colors.error, marginTop: 2 },

  // ── OTP boxes ────────────────────────────────────────────────────────────
  otpRow: {
    flexDirection: 'row',
    gap: 8,
  },
  digitBox: {
    flex: 1,
    height: 62,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    fontSize: 24,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    paddingVertical: 0,
  },
  digitBoxFocused: {
    borderColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 3,
  },
  digitBoxError: {
    borderColor: Colors.error,
  },

  // ── Banners ──────────────────────────────────────────────────────────────
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    padding: 12,
  },
  bannerError: { backgroundColor: '#FEE2E2' },
  bannerSuccess: { backgroundColor: '#E8F5F0' },
  bannerText: { flex: 1, fontSize: 13 },
  bannerTextError: { color: Colors.error },
  bannerTextSuccess: { color: Colors.success },

  // ── CTA button ───────────────────────────────────────────────────────────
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

  // ── Resend / back ────────────────────────────────────────────────────────
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  resendLabel: { fontSize: 13, color: Colors.textSecondary },
  resendBtn: { fontSize: 13, color: Colors.primaryMid, fontWeight: '600' },
  resendBtnDisabled: { color: Colors.textLight },

  backToLogin: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 6,
  },
  backToLoginText: { fontSize: 13, color: Colors.textSecondary, fontWeight: '500' },
});
