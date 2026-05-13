import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  Dimensions,
  ActivityIndicator,
  Animated,
  Pressable,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors } from '../../src/constants/colors';
import { Config } from '../../src/constants/config';

WebBrowser.maybeCompleteAuthSession();

const { width } = Dimensions.get('window');
const ICON_SIZE = Math.min(width * 0.17, 68);
const BORDER = ICON_SIZE * 0.075;

type Tab = 'login' | 'register';

// Inline Google G-logo using four colored quadrants
function GoogleLogo({ size = 20 }: { size?: number }) {
  const r = size / 2;
  const inner = r * 0.55;
  return (
    <View style={{ width: size, height: size, borderRadius: r, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: 0, left: 0, width: r, height: r, backgroundColor: '#4285F4' }} />
      <View style={{ position: 'absolute', top: 0, right: 0, width: r, height: r, backgroundColor: '#EA4335' }} />
      <View style={{ position: 'absolute', bottom: 0, left: 0, width: r, height: r, backgroundColor: '#34A853' }} />
      <View style={{ position: 'absolute', bottom: 0, right: 0, width: r, height: r, backgroundColor: '#FBBC05' }} />
      {/* White center + G cutout */}
      <View
        style={{
          position: 'absolute',
          top: r - inner,
          left: r - inner,
          width: inner * 2,
          height: inner * 2,
          borderRadius: inner,
          backgroundColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: inner * 1.1, fontWeight: '800', color: '#4285F4', lineHeight: inner * 1.3, marginTop: -1 }}>
          G
        </Text>
      </View>
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('login');
  const [toggleWidth, setToggleWidth] = useState(0);

  // Animated tab indicator
  const tabAnim = useRef(new Animated.Value(0)).current;

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  // Register fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  // Input focus tracking
  const [focusedField, setFocusedField] = useState<string | null>(null);

  // Button scale animations
  const ctaScale = useRef(new Animated.Value(1)).current;
  const googleScale = useRef(new Animated.Value(1)).current;

  const { login, register, loginWithGoogle, isLoading, error, setError } = useAuth();

  // Google OAuth – request idToken via openid scope
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: Config.GOOGLE_CLIENT_ID,
    scopes: ['openid', 'profile', 'email'],
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken;
      const accessToken = response.authentication?.accessToken;
      if (idToken) loginWithGoogle(idToken);
      else if (accessToken) loginWithGoogle(accessToken);
    }
  }, [response]);

  useEffect(() => {
    Animated.spring(tabAnim, {
      toValue: tab === 'login' ? 0 : 1,
      useNativeDriver: true,
      friction: 7,
      tension: 80,
    }).start();
    setError(null);
    setLoginErrors({});
    setRegErrors({});
  }, [tab]);

  const validateLogin = (): boolean => {
    const errs: Record<string, string> = {};
    if (!loginEmail.trim()) errs.email = 'El correo es requerido';
    else if (!/\S+@\S+\.\S+/.test(loginEmail)) errs.email = 'Correo inválido';
    if (!loginPassword) errs.password = 'La contraseña es requerida';
    setLoginErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateRegister = (): boolean => {
    const errs: Record<string, string> = {};
    if (!regName.trim()) errs.name = 'El nombre es requerido';
    if (!regEmail.trim()) errs.email = 'El correo es requerido';
    else if (!/\S+@\S+\.\S+/.test(regEmail)) errs.email = 'Correo inválido';
    if (!regPassword) errs.password = 'La contraseña es requerida';
    else if (regPassword.length < 6) errs.password = 'Mínimo 6 caracteres';
    if (regPassword !== regConfirm) errs.confirm = 'Las contraseñas no coinciden';
    setRegErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = () => { console.log('Attempting to connect to:', Config.API_BASE_URL); if (validateLogin()) login({ email: loginEmail.trim(), password: loginPassword }); };
  const handleRegister = () => { console.log('Attempting to connect to:', Config.API_BASE_URL); if (validateRegister()) register({ name: regName.trim(), email: regEmail.trim(), password: regPassword, role: 'buyer' }); };

  const animPress = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const animRelease = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  const inputBorder = (field: string, hasError: boolean) => ({
    borderColor: hasError ? Colors.error : focusedField === field ? Colors.primary : Colors.border,
    borderWidth: focusedField === field ? 2 : 1.5,
  });

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={22} color={Colors.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {tab === 'login' ? 'Iniciar sesión' : 'Registrarse'}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* App icon */}
        <View style={styles.iconArea}>
          <LinearGradient
            colors={Colors.iconGradient}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={[styles.iconGradient, { width: ICON_SIZE, height: ICON_SIZE, borderRadius: ICON_SIZE * 0.22, padding: BORDER }]}
          >
            <View style={[styles.iconInner, { borderRadius: (ICON_SIZE - BORDER * 2) * 0.22 }]}>
              <Image source={require('../../assets/icon.png')} style={styles.iconImg} resizeMode="contain" />
            </View>
          </LinearGradient>
          <Text style={styles.welcome}>Bienvenido</Text>
          <Text style={styles.subtitle}>
            {tab === 'login'
              ? 'Inicia sesión para acceder a tus autos\ny mensajes guardados.'
              : 'Creá tu cuenta para empezar a\ncoleccionar Hot Wheels.'}
          </Text>
        </View>

        {/* Animated Tab toggle */}
        <View style={styles.toggleContainer}>
          <View
            style={styles.togglePill}
            onLayout={e => setToggleWidth(e.nativeEvent.layout.width)}
          >
            {/* Sliding indicator */}
            <Animated.View
              style={[
                styles.toggleIndicator,
                {
                  width: (toggleWidth - 8) / 2,
                  transform: [{
                    translateX: tabAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, (toggleWidth - 8) / 2],
                    }),
                  }],
                },
              ]}
            />
            <TouchableOpacity style={styles.toggleBtn} onPress={() => setTab('login')} activeOpacity={0.8}>
              <Text style={[styles.toggleText, tab === 'login' && styles.toggleTextActive]}>
                Iniciar Sesion
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.toggleBtn} onPress={() => setTab('register')} activeOpacity={0.8}>
              <Text style={[styles.toggleText, tab === 'register' && styles.toggleTextActive]}>
                Registrarse
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Server error */}
        {error ? (
          <View style={styles.serverError}>
            <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
            <Text style={styles.serverErrorText}>{error}</Text>
          </View>
        ) : null}

        {/* ── LOGIN FORM ── */}
        {tab === 'login' ? (
          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>CORREO ELECTRÓNICO</Text>
              <View style={[styles.inputRow, inputBorder('loginEmail', !!loginErrors.email)]}>
                <Ionicons name="mail-outline" size={18} color={focusedField === 'loginEmail' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="nombre@ejemplo.com"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={loginEmail}
                  onChangeText={t => { setLoginEmail(t); setLoginErrors(p => ({ ...p, email: '' })); }}
                  onFocus={() => setFocusedField('loginEmail')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {loginErrors.email ? <Text style={styles.fieldError}>{loginErrors.email}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.pwdLabelRow}>
                <Text style={styles.fieldLabel}>CONTRASEÑA</Text>
                <TouchableOpacity><Text style={styles.forgotText}>¿Olvidó su contraseña?</Text></TouchableOpacity>
              </View>
              <View style={[styles.inputRow, inputBorder('loginPwd', !!loginErrors.password)]}>
                <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'loginPwd' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.textLight}
                  secureTextEntry={!showLoginPwd}
                  value={loginPassword}
                  onChangeText={t => { setLoginPassword(t); setLoginErrors(p => ({ ...p, password: '' })); }}
                  onFocus={() => setFocusedField('loginPwd')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity onPress={() => setShowLoginPwd(p => !p)} style={styles.eyeBtn}>
                  <Ionicons name={showLoginPwd ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textLight} />
                </TouchableOpacity>
              </View>
              {loginErrors.password ? <Text style={styles.fieldError}>{loginErrors.password}</Text> : null}
            </View>

            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <Pressable
                style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
                onPress={handleLogin}
                disabled={isLoading}
                onPressIn={() => animPress(ctaScale)}
                onPressOut={() => animRelease(ctaScale)}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                {isLoading
                  ? <ActivityIndicator color={Colors.textPrimary} />
                  : <Text style={styles.ctaText}>Iniciar Sesión</Text>}
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          /* ── REGISTER FORM ── */
          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>NOMBRE COMPLETO</Text>
              <View style={[styles.inputRow, inputBorder('regName', !!regErrors.name)]}>
                <Ionicons name="person-outline" size={18} color={focusedField === 'regName' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Tu nombre"
                  placeholderTextColor={Colors.textLight}
                  autoCapitalize="words"
                  value={regName}
                  onChangeText={t => { setRegName(t); setRegErrors(p => ({ ...p, name: '' })); }}
                  onFocus={() => setFocusedField('regName')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {regErrors.name ? <Text style={styles.fieldError}>{regErrors.name}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>CORREO ELECTRÓNICO</Text>
              <View style={[styles.inputRow, inputBorder('regEmail', !!regErrors.email)]}>
                <Ionicons name="mail-outline" size={18} color={focusedField === 'regEmail' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="nombre@ejemplo.com"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={regEmail}
                  onChangeText={t => { setRegEmail(t); setRegErrors(p => ({ ...p, email: '' })); }}
                  onFocus={() => setFocusedField('regEmail')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {regErrors.email ? <Text style={styles.fieldError}>{regErrors.email}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>CONTRASEÑA</Text>
              <View style={[styles.inputRow, inputBorder('regPwd', !!regErrors.password)]}>
                <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'regPwd' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={Colors.textLight}
                  secureTextEntry={!showRegPwd}
                  value={regPassword}
                  onChangeText={t => { setRegPassword(t); setRegErrors(p => ({ ...p, password: '' })); }}
                  onFocus={() => setFocusedField('regPwd')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity onPress={() => setShowRegPwd(p => !p)} style={styles.eyeBtn}>
                  <Ionicons name={showRegPwd ? 'eye-off-outline' : 'eye-outline'} size={20} color={Colors.textLight} />
                </TouchableOpacity>
              </View>
              {regErrors.password ? <Text style={styles.fieldError}>{regErrors.password}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>REPETIR CONTRASEÑA</Text>
              <View style={[styles.inputRow, inputBorder('regConfirm', !!regErrors.confirm)]}>
                <Ionicons name="lock-closed-outline" size={18} color={focusedField === 'regConfirm' ? Colors.primary : Colors.textLight} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.textLight}
                  secureTextEntry
                  value={regConfirm}
                  onChangeText={t => { setRegConfirm(t); setRegErrors(p => ({ ...p, confirm: '' })); }}
                  onFocus={() => setFocusedField('regConfirm')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {regErrors.confirm ? <Text style={styles.fieldError}>{regErrors.confirm}</Text> : null}
            </View>

            <Animated.View style={{ transform: [{ scale: ctaScale }] }}>
              <Pressable
                style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
                onPress={handleRegister}
                disabled={isLoading}
                onPressIn={() => animPress(ctaScale)}
                onPressOut={() => animRelease(ctaScale)}
                android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
              >
                {isLoading
                  ? <ActivityIndicator color={Colors.textPrimary} />
                  : <Text style={styles.ctaText}>Crear Cuenta</Text>}
              </Pressable>
            </Animated.View>
          </View>
        )}

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>O CONTINUAR CON</Text>
          <View style={styles.dividerLine} />
        </View>

        {/* Google button */}
        <Animated.View style={{ transform: [{ scale: googleScale }] }}>
          <Pressable
            style={[styles.googleBtn, (!request || isLoading) && { opacity: 0.6 }]}
            onPress={() => promptAsync()}
            disabled={!request || isLoading}
            onPressIn={() => animPress(googleScale)}
            onPressOut={() => animRelease(googleScale)}
            android_ripple={{ color: 'rgba(0,0,0,0.06)', borderless: false }}
          >
            <GoogleLogo size={22} />
            <Text style={styles.googleText}>Continuar con Google</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.headerBg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  backBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.white,
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  scroll: {
    paddingHorizontal: Math.max(width * 0.06, 20),
    paddingTop: 28,
    gap: 22,
  },
  iconArea: {
    alignItems: 'center',
    gap: 10,
  },
  iconGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  iconInner: {
    flex: 1,
    width: '100%',
    backgroundColor: Colors.splashBg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImg: {
    width: '90%',
    height: '90%',
  },
  welcome: {
    fontSize: Math.min(width * 0.064, 24),
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  subtitle: {
    fontSize: Math.min(width * 0.035, 13),
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  toggleContainer: {
    alignItems: 'center',
  },
  togglePill: {
    flexDirection: 'row',
    backgroundColor: Colors.divider,
    borderRadius: 12,
    padding: 4,
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  toggleIndicator: {
    position: 'absolute',
    top: 4,
    left: 4,
    bottom: 4,
    borderRadius: 9,
    backgroundColor: Colors.headerBg,
  },
  toggleBtn: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    zIndex: 1,
  },
  toggleText: {
    fontSize: Math.min(width * 0.037, 14),
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  toggleTextActive: {
    color: Colors.white,
    fontWeight: '700',
  },
  serverError: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 10,
    padding: 12,
  },
  serverErrorText: {
    flex: 1,
    fontSize: 13,
    color: Colors.error,
  },
  form: { gap: 16 },
  fieldGroup: { gap: 6 },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
    letterSpacing: 0.8,
  },
  pwdLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  forgotText: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    height: 52,
    paddingRight: 12,
  },
  inputIcon: {
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  eyeBtn: { paddingLeft: 8 },
  fieldError: {
    fontSize: 12,
    color: Colors.error,
    marginTop: 2,
  },
  ctaBtn: {
    height: 54,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
    overflow: 'hidden',
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: 0.3,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Colors.border,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textLight,
    letterSpacing: 0.8,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    height: 54,
    backgroundColor: Colors.white,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#dadce0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  googleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3c4043',
  },
});
