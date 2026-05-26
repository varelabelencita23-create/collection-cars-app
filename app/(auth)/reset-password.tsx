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
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../src/constants/colors';
import { authService } from '../../src/services/auth.service';

const { width } = Dimensions.get('window');

type Step = 'code' | 'password';

export default function ResetPasswordScreen() {
  const insets = useSafeAreaInsets();
  const { email } = useLocalSearchParams<{ email: string }>();
  const ctaScale = useRef(new Animated.Value(1)).current;

  const [step, setStep] = useState<Step>('code');

  // Step 1 — code
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [focusedCode, setFocusedCode] = useState(false);

  // Step 2 — password
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [pwdErrors, setPwdErrors] = useState<Record<string, string>>({});

  const [serverError, setServerError] = useState('');
  const [isLoading, setIsLoading] = useState(false);    // step 2 — reset password
  const [isVerifying, setIsVerifying] = useState(false); // step 1 — verify code
  const [success, setSuccess] = useState(false);

  const animPress = () =>
    Animated.spring(ctaScale, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const animRelease = () =>
    Animated.spring(ctaScale, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const codeBorder = {
    borderColor: codeError ? Colors.error : focusedCode ? Colors.accent : Colors.border,
    borderWidth: 1.5,
    ...(focusedCode && !codeError
      ? { shadowColor: Colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3 }
      : {}),
  };

  const fieldBorder = (field: string, hasError: boolean) => ({
    borderColor: hasError ? Colors.error : focusedField === field ? Colors.accent : Colors.border,
    borderWidth: 1.5,
    ...(focusedField === field && !hasError
      ? { shadowColor: Colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 3 }
      : {}),
  });

  const handleVerifyCode = async () => {
    if (code.trim().length !== 6) {
      setCodeError('El código debe tener exactamente 6 dígitos.');
      return;
    }
    setCodeError('');
    setServerError('');
    setIsVerifying(true);
    try {
      await authService.verifyResetCode(email ?? '', code.trim());
      setStep('password');
    } catch (err: unknown) {
      const msg =
        (err as any)?.response?.data?.message ??
        (err instanceof Error ? err.message : 'Código inválido o expirado.');
      setServerError(typeof msg === 'string' ? msg : 'Código inválido o expirado.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleReset = async () => {
    const errs: Record<string, string> = {};
    if (newPassword.length < 6) errs.password = 'Mínimo 6 caracteres';
    if (newPassword !== confirmPassword) errs.confirm = 'Las contraseñas no coinciden';
    setPwdErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setServerError('');
    setIsLoading(true);
    try {
      await authService.resetPassword(email ?? '', code.trim(), newPassword);
      setSuccess(true);
    } catch (err: unknown) {
      const msg =
        (err as any)?.response?.data?.message ??
        (err instanceof Error ? err.message : 'No se pudo restablecer la contraseña');
      const msgStr = typeof msg === 'string' ? msg : 'No se pudo restablecer la contraseña';
      const isCodeError =
        msgStr.toLowerCase().includes('invalid') ||
        msgStr.toLowerCase().includes('expired') ||
        msgStr.toLowerCase().includes('expirado') ||
        msgStr.toLowerCase().includes('inválido') ||
        msgStr.toLowerCase().includes('code');
      if (isCodeError) {
        setServerError('El código es inválido o ya expiró. Vuelve al paso anterior.');
      } else {
        setServerError(msgStr);
      }
    } finally {
      setIsLoading(false);
    }
  };

  // ── Success ───────────────────────────────────────────────────────────────────
  if (success) {
    return (
      <View style={[styles.root, styles.successRoot]}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <View style={{ width: 36 }} />
          <Text style={styles.headerTitle}>Listo</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.successBody}>
          <View style={styles.successIconCircle}>
            <Ionicons name="shield-checkmark" size={48} color={Colors.success} />
          </View>
          <Text style={styles.successTitle}>¡Contraseña actualizada!</Text>
          <Text style={styles.successText}>
            Tu contraseña fue cambiada con éxito. Ya puedes iniciar sesión con tu nueva contraseña.
          </Text>
          <Pressable
            style={styles.ctaBtn}
            onPress={() => router.replace('/(auth)/login' as any)}
            android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
          >
            <Ionicons name="log-in-outline" size={18} color={Colors.primaryDark} />
            <Text style={styles.ctaText}>IR AL INICIO DE SESIÓN</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={step === 'password' ? () => { setStep('code'); setServerError(''); } : () => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {step === 'code' ? 'Verificar código' : 'Nueva contraseña'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Step indicator */}
      <View style={styles.stepRow}>
        <View style={[styles.stepDot, styles.stepDotDone]} />
        <View style={styles.stepLine} />
        <View style={[styles.stepDot, step === 'code' ? styles.stepDotActive : styles.stepDotDone]} />
        <View style={[styles.stepLine, step === 'password' && styles.stepLineActive]} />
        <View style={[styles.stepDot, step === 'password' ? styles.stepDotActive : styles.stepDotInactive]} />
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

          {/* ── STEP 1: Code ── */}
          {step === 'code' && (
            <>
              <View style={styles.titleArea}>
                <View style={styles.iconCircle}>
                  <Ionicons name="keypad-outline" size={36} color={Colors.primaryDark} />
                </View>
                <Text style={styles.title}>Ingresa el código</Text>
                {email ? (
                  <Text style={styles.subtitle}>
                    Revisa el código de 6 dígitos enviado a{' '}
                    <Text style={styles.emailHighlight}>{email}</Text>
                  </Text>
                ) : (
                  <Text style={styles.subtitle}>
                    Ingresa el código de 6 dígitos que recibiste por correo.
                  </Text>
                )}
              </View>

              <View style={styles.form}>
                {serverError ? (
                  <View style={styles.serverError}>
                    <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                    <Text style={styles.serverErrorText}>{serverError}</Text>
                  </View>
                ) : null}
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Código de verificación</Text>
                  <View style={[styles.inputRow, styles.codeInputRow, codeBorder]}>
                    <Ionicons
                      name="keypad-outline"
                      size={20}
                      color={focusedCode ? Colors.accent : Colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={[styles.input, styles.codeInput]}
                      placeholder="• • • • • •"
                      placeholderTextColor={Colors.textLight}
                      keyboardType="number-pad"
                      maxLength={6}
                      value={code}
                      onChangeText={(t) => { setCode(t.replace(/\D/g, '')); setCodeError(''); }}
                      onFocus={() => setFocusedCode(true)}
                      onBlur={() => setFocusedCode(false)}
                      returnKeyType="done"
                      onSubmitEditing={handleVerifyCode}
                    />
                    {code.length > 0 && (
                      <Text style={styles.codeCounter}>{code.length}/6</Text>
                    )}
                  </View>
                  {codeError ? <Text style={styles.fieldError}>{codeError}</Text> : null}
                </View>

                <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
                  <Pressable
                    style={[styles.ctaBtn, isVerifying && { opacity: 0.75 }]}
                    onPress={handleVerifyCode}
                    disabled={isVerifying}
                    onPressIn={animPress}
                    onPressOut={animRelease}
                    android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
                  >
                    {isVerifying ? (
                      <ActivityIndicator color={Colors.primaryDark} />
                    ) : (
                      <>
                        <Ionicons name="arrow-forward-circle-outline" size={19} color={Colors.primaryDark} />
                        <Text style={styles.ctaText}>VERIFICAR CÓDIGO</Text>
                      </>
                    )}
                  </Pressable>
                </Animated.View>

                <TouchableOpacity
                  style={styles.resendBtn}
                  onPress={() => router.replace('/(auth)/forgot-password' as any)}
                >
                  <Text style={styles.resendText}>¿No recibiste el código? Solicitar de nuevo</Text>
                </TouchableOpacity>
              </View>
            </>
          )}

          {/* ── STEP 2: Password ── */}
          {step === 'password' && (
            <>
              <View style={styles.titleArea}>
                <View style={styles.iconCircle}>
                  <Ionicons name="lock-closed-outline" size={36} color={Colors.primaryDark} />
                </View>
                <Text style={styles.title}>Nueva contraseña</Text>
                <Text style={styles.subtitle}>
                  Código verificado. Ingresa y confirma tu nueva contraseña.
                </Text>
              </View>

              <View style={styles.form}>
                {serverError ? (
                  <View style={styles.serverError}>
                    <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                    <Text style={styles.serverErrorText}>{serverError}</Text>
                  </View>
                ) : null}

                {/* Code chip (read-only) */}
                <View style={styles.codeChip}>
                  <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                  <Text style={styles.codeChipText}>Código: <Text style={styles.codeChipCode}>{code}</Text></Text>
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Nueva contraseña</Text>
                  <View style={[styles.inputRow, fieldBorder('pwd', !!pwdErrors.password)]}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={18}
                      color={focusedField === 'pwd' ? Colors.accent : Colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="Mínimo 6 caracteres"
                      placeholderTextColor={Colors.textLight}
                      secureTextEntry={!showPwd}
                      value={newPassword}
                      onChangeText={(t) => { setNewPassword(t); setPwdErrors(p => ({ ...p, password: '' })); }}
                      onFocus={() => setFocusedField('pwd')}
                      onBlur={() => setFocusedField(null)}
                    />
                    <TouchableOpacity
                      onPress={() => setShowPwd(p => !p)}
                      style={styles.eyeBtn}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name={showPwd ? 'eye-off-outline' : 'eye-outline'} size={20} color="#546E7A" />
                    </TouchableOpacity>
                  </View>
                  {pwdErrors.password ? <Text style={styles.fieldError}>{pwdErrors.password}</Text> : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Repetir contraseña</Text>
                  <View style={[styles.inputRow, fieldBorder('confirm', !!pwdErrors.confirm)]}>
                    <Ionicons
                      name="lock-closed-outline"
                      size={18}
                      color={focusedField === 'confirm' ? Colors.accent : Colors.textSecondary}
                      style={styles.inputIcon}
                    />
                    <TextInput
                      style={styles.input}
                      placeholder="••••••••"
                      placeholderTextColor={Colors.textLight}
                      secureTextEntry={!showConfirm}
                      value={confirmPassword}
                      onChangeText={(t) => { setConfirmPassword(t); setPwdErrors(p => ({ ...p, confirm: '' })); }}
                      onFocus={() => setFocusedField('confirm')}
                      onBlur={() => setFocusedField(null)}
                    />
                    <TouchableOpacity
                      onPress={() => setShowConfirm(p => !p)}
                      style={styles.eyeBtn}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name={showConfirm ? 'eye-off-outline' : 'eye-outline'} size={20} color="#546E7A" />
                    </TouchableOpacity>
                  </View>
                  {pwdErrors.confirm ? <Text style={styles.fieldError}>{pwdErrors.confirm}</Text> : null}
                </View>

                <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
                  <Pressable
                    style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
                    onPress={handleReset}
                    disabled={isLoading}
                    onPressIn={animPress}
                    onPressOut={animRelease}
                    android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
                  >
                    {isLoading ? (
                      <ActivityIndicator color={Colors.primaryDark} />
                    ) : (
                      <>
                        <Ionicons name="checkmark-circle-outline" size={18} color={Colors.primaryDark} />
                        <Text style={styles.ctaText}>CAMBIAR CONTRASEÑA</Text>
                      </>
                    )}
                  </Pressable>
                </Animated.View>

                <TouchableOpacity
                  style={styles.resendBtn}
                  onPress={() => { setStep('code'); setServerError(''); }}
                >
                  <Ionicons name="arrow-back" size={13} color={Colors.primaryMid} />
                  <Text style={styles.resendText}>Volver a ingresar el código</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  successRoot: { backgroundColor: Colors.background },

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

  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 40,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.divider,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  stepDotActive: { backgroundColor: Colors.accent, width: 14, height: 14, borderRadius: 7 },
  stepDotDone: { backgroundColor: Colors.success },
  stepDotInactive: { backgroundColor: Colors.border },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.success,
    marginHorizontal: 6,
  },
  stepLineActive: { backgroundColor: Colors.border },

  scroll: {
    paddingHorizontal: Math.max(width * 0.06, 20),
    paddingTop: 28,
    gap: 24,
  },

  titleArea: { alignItems: 'center', gap: 10 },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.divider,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.accent,
  },
  title: {
    fontSize: Math.min(width * 0.058, 22),
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
    maxWidth: 310,
  },
  emailHighlight: { fontWeight: '700', color: Colors.textPrimary },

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
  codeInputRow: { height: 62 },
  inputIcon: { paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 15, color: Colors.textPrimary, paddingVertical: 0 },
  codeInput: { fontSize: 24, fontWeight: '700', letterSpacing: 8 },
  codeCounter: { fontSize: 12, color: Colors.textLight, fontWeight: '600', marginLeft: 6 },
  eyeBtn: { paddingHorizontal: 10, paddingVertical: 10, justifyContent: 'center', alignItems: 'center' },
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

  codeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E8F5F0',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: Colors.success,
  },
  codeChipText: { fontSize: 13, color: Colors.textSecondary },
  codeChipCode: { fontWeight: '700', color: Colors.textPrimary, letterSpacing: 2 },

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

  resendBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 6 },
  resendText: { fontSize: 13, color: Colors.primaryMid, fontWeight: '600' },

  // ── Success ──────────────────────────────────────────────────
  successBody: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Math.max(width * 0.08, 24),
    gap: 18,
  },
  successIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#E8F5F0',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.success,
  },
  successTitle: { fontSize: 24, fontWeight: '800', color: Colors.textPrimary, textAlign: 'center' },
  successText: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 320,
  },
});
