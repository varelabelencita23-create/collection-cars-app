import { makeRedirectUri } from 'expo-auth-session';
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
  Modal,
} from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import CountryPicker, { Country, CountryCode } from 'react-native-country-picker-modal';
import { useAuth } from '../../src/hooks/useAuth';
import { Colors } from '../../src/constants/colors';
import { Config } from '../../src/constants/config';
import { validateEmail } from '../../src/utils/validateEmail';

WebBrowser.maybeCompleteAuthSession();

const { width } = Dimensions.get('window');
const ICON_SIZE = Math.min(width * 0.17, 68);
const BORDER = ICON_SIZE * 0.075;

type Tab = 'login' | 'register';

function GoogleLogo({ size = 22 }: { size?: number }) {
  const q = size / 2;
  const innerR = size * 0.285;
  return (
    <View style={{ width: size, height: size, borderRadius: q, overflow: 'hidden' }}>
      {/* Quadrants with official Google brand colors */}
      <View style={{ position: 'absolute', top: 0, left: 0, width: q, height: q, backgroundColor: '#4285F4' }} />
      <View style={{ position: 'absolute', top: 0, right: 0, width: q, height: q, backgroundColor: '#EA4335' }} />
      <View style={{ position: 'absolute', bottom: 0, left: 0, width: q, height: q, backgroundColor: '#34A853' }} />
      <View style={{ position: 'absolute', bottom: 0, right: 0, width: q, height: q, backgroundColor: '#FBBC05' }} />
      {/* White center with G */}
      <View style={{
        position: 'absolute',
        top: q - innerR,
        left: q - innerR,
        width: innerR * 2,
        height: innerR * 2,
        borderRadius: innerR,
        backgroundColor: '#fff',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
        <Text style={{
          fontSize: innerR * 1.15,
          fontWeight: '800',
          color: '#4285F4',
          lineHeight: innerR * 1.4,
          includeFontPadding: false,
          textAlignVertical: 'center',
        }}>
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

  const tabAnim = useRef(new Animated.Value(0)).current;

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [loginErrors, setLoginErrors] = useState<Record<string, string>>({});

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [countryCode, setCountryCode] = useState<CountryCode>('AR');
  const [callingCode, setCallingCode] = useState('54');
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [showRegPwd, setShowRegPwd] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});

  const [focusedField, setFocusedField] = useState<string | null>(null);

  const ctaScale = useRef(new Animated.Value(1)).current;
  const googleScale = useRef(new Animated.Value(1)).current;

  const { login, register, loginWithGoogle, submitPhone, dismissPendingPhone, isLoading, error, setError, pendingPhone } = useAuth();

  // Phone modal state (for Google users without a saved phone)
  const [modalPhone, setModalPhone] = useState('');
  const [modalCountryCode, setModalCountryCode] = useState<CountryCode>('AR');
  const [modalCallingCode, setModalCallingCode] = useState('54');
  const [modalShowCountryPicker, setModalShowCountryPicker] = useState(false);
  const [modalPhoneError, setModalPhoneError] = useState('');

  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: '160541207321-vnjqr8vshfvlou0k1iuqd8jj4d53qfol.apps.googleusercontent.com',
    androidClientId: '160541207321-skrau6q8u2tdkbdenc9oovi26q601q49.apps.googleusercontent.com',
    selectAccount: true,
    redirectUri: makeRedirectUri({ native: 'collection-cars-app://' }),
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.authentication?.idToken;
      if (idToken) {
        loginWithGoogle(idToken);
      } else {
        setError('No se recibió el token de Google. Verifica que el App sea un build de desarrollo, no Expo Go.');
      }
    } else if (response?.type === 'error') {
      const errMsg = response.error?.message ?? '';
      setError(
        errMsg.includes('redirect_uri_mismatch')
          ? 'URI de redirección no autorizada. Contacta al administrador.'
          : errMsg || 'Error al conectar con Google. Intenta de nuevo.',
      );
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
    const emailResult = validateEmail(loginEmail.trim());
    if (!emailResult.valid) errs.email = emailResult.error!;
    if (!loginPassword) errs.password = 'La contraseña es requerida';
    setLoginErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const validateRegister = (): boolean => {
    const errs: Record<string, string> = {};
    if (!regName.trim()) errs.name = 'El nombre es requerido';
    const emailResult = validateEmail(regEmail.trim(), { checkTypos: true });
    if (!emailResult.valid) errs.email = emailResult.error!;
    if (!regPassword) errs.password = 'La contraseña es requerida';
    else if (regPassword.length < 6) errs.password = 'Mínimo 6 caracteres';
    if (regPassword !== regConfirm) errs.confirm = 'Las contraseñas no coinciden';
    if (!regPhone.trim()) errs.phone = 'El teléfono es requerido';
    setRegErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = () => { if (validateLogin()) login({ email: loginEmail.trim(), password: loginPassword }); };
  const handleRegister = () => {
    if (validateRegister()) {
      // 1. Quitamos CUALQUIER carácter que no sea un número del input del usuario
      const cleanUserPhone = regPhone.replace(/\D/g, '');
      // 2. Quitamos cualquier carácter no numérico del prefijo del país por seguridad
      const cleanCallingCode = callingCode.replace(/\D/g, '');
      // 3. Unimos todo SIN el signo "+" y sin espacios
      const finalPhone = `+${cleanCallingCode}${cleanUserPhone}`;
      console.log("PHONE:", finalPhone);


      register({
        name: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: finalPhone,
        role: 'buyer',
      });
    }
  };

  const animPress = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 0.95, useNativeDriver: true, friction: 8 }).start();
  const animRelease = (anim: Animated.Value) =>
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();

  // Returns dynamic border + focus shadow styles for each input
  const inputStyle = (field: string, hasError: boolean) => ({
    borderColor: hasError ? Colors.error : focusedField === field ? Colors.accent : Colors.border,
    borderWidth: 1.5,
    ...(focusedField === field && !hasError
      ? { shadowColor: Colors.accent, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.20, shadowRadius: 6, elevation: 3 }
      : { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 4, elevation: 1 }),
  });

  const iconColor = (field: string) => focusedField === field ? Colors.accent : Colors.textSecondary;

  const handleSubmitPhone = () => {
    if (!modalPhone.trim()) {
      setModalPhoneError('El teléfono es requerido');
      return;
    }
    submitPhone(`+${modalCallingCode}${modalPhone.trim()}`);
  };

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior="padding"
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
        {/* App icon + title */}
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
          <Text style={styles.welcome}>
            {tab === 'login' ? 'Bienvenido de vuelta' : 'Crea tu cuenta'}
          </Text>
          <Text style={styles.subtitle}>
            {tab === 'login'
              ? 'Inicia sesión para acceder a tus coleccionables\ny favoritos guardados.'
              : 'Crea tu cuenta para empezar a\ncoleccionar artículos exclusivos.'}
          </Text>
        </View>

        {/* Animated Tab toggle */}
        <View style={styles.toggleContainer}>
          <View
            style={styles.togglePill}
            onLayout={e => setToggleWidth(e.nativeEvent.layout.width)}
          >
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
                Iniciar Sesión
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
              <Text style={styles.fieldLabel}>Correo electrónico</Text>
              <View style={[styles.inputRow, inputStyle('loginEmail', !!loginErrors.email)]}>
                <Ionicons name="mail-outline" size={18} color={iconColor('loginEmail')} style={styles.inputIcon} />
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
              <Text style={styles.fieldLabel}>Contraseña</Text>
              <View style={[styles.inputRow, inputStyle('loginPwd', !!loginErrors.password)]}>
                <Ionicons name="lock-closed-outline" size={18} color={iconColor('loginPwd')} style={styles.inputIcon} />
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
                <TouchableOpacity
                  onPress={() => setShowLoginPwd(p => !p)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showLoginPwd ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#546E7A"
                  />
                </TouchableOpacity>
              </View>
              {loginErrors.password ? <Text style={styles.fieldError}>{loginErrors.password}</Text> : null}
            </View>

            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => router.push('/(auth)/forgot-password' as any)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
            </TouchableOpacity>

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
                  : <Text style={styles.ctaText}>INICIAR SESIÓN</Text>}
              </Pressable>
            </Animated.View>
          </View>
        ) : (
          /* ── REGISTER FORM ── */
          <View style={styles.form}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Nombre completo</Text>
              <View style={[styles.inputRow, inputStyle('regName', !!regErrors.name)]}>
                <Ionicons name="person-outline" size={18} color={iconColor('regName')} style={styles.inputIcon} />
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
              <Text style={styles.fieldLabel}>Correo electrónico</Text>
              <View style={[styles.inputRow, inputStyle('regEmail', !!regErrors.email)]}>
                <Ionicons name="mail-outline" size={18} color={iconColor('regEmail')} style={styles.inputIcon} />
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
              <Text style={styles.fieldLabel}>Contraseña</Text>
              <View style={[styles.inputRow, inputStyle('regPwd', !!regErrors.password)]}>
                <Ionicons name="lock-closed-outline" size={18} color={iconColor('regPwd')} style={styles.inputIcon} />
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
                <TouchableOpacity
                  onPress={() => setShowRegPwd(p => !p)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showRegPwd ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#546E7A"
                  />
                </TouchableOpacity>
              </View>
              {regErrors.password ? <Text style={styles.fieldError}>{regErrors.password}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Repetir contraseña</Text>
              <View style={[styles.inputRow, inputStyle('regConfirm', !!regErrors.confirm)]}>
                <Ionicons name="lock-closed-outline" size={18} color={iconColor('regConfirm')} style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.textLight}
                  secureTextEntry={!showRegConfirm}
                  value={regConfirm}
                  onChangeText={t => { setRegConfirm(t); setRegErrors(p => ({ ...p, confirm: '' })); }}
                  onFocus={() => setFocusedField('regConfirm')}
                  onBlur={() => setFocusedField(null)}
                />
                <TouchableOpacity
                  onPress={() => setShowRegConfirm(p => !p)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons
                    name={showRegConfirm ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#546E7A"
                  />
                </TouchableOpacity>
              </View>
              {regErrors.confirm ? <Text style={styles.fieldError}>{regErrors.confirm}</Text> : null}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Número de teléfono *</Text>
              <View style={[styles.phoneRow, !!regErrors.phone && styles.phoneRowError, focusedField === 'regPhone' && !regErrors.phone && styles.phoneRowFocused]}>
                <TouchableOpacity
                  style={styles.countryBtn}
                  onPress={() => setShowCountryPicker(true)}
                  activeOpacity={0.75}
                >
                  <CountryPicker
                    countryCode={countryCode}
                    withFlag
                    withCallingCode
                    withFilter
                    withAlphaFilter
                    withEmoji
                    withModal
                    onSelect={(country: Country) => {
                      setCountryCode(country.cca2);
                      setCallingCode(country.callingCode?.[0] ?? '');
                      setRegErrors(p => ({ ...p, phone: '' }));
                    }}
                    visible={showCountryPicker}
                    onClose={() => setShowCountryPicker(false)}
                    containerButtonStyle={styles.countryPickerContainer}
                  />
                  <Text style={styles.callingCodeText}>+{callingCode}</Text>
                </TouchableOpacity>
                <View style={styles.phoneDivider} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Número de teléfono"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="phone-pad"
                  value={regPhone}
                  onChangeText={t => { setRegPhone(t); setRegErrors(p => ({ ...p, phone: '' })); }}
                  onFocus={() => setFocusedField('regPhone')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {regErrors.phone ? <Text style={styles.fieldError}>{regErrors.phone}</Text> : null}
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
                  : <Text style={styles.ctaText}>CREAR CUENTA</Text>}
              </Pressable>
            </Animated.View>
          </View>
        )}

        {/* Google login temporalmente deshabilitado — reactivar cuando OAuth esté configurado correctamente */}
        {false && (
          <>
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
          </>
        )}
      </ScrollView>

      {/* Phone setup modal for Google users without a saved phone number */}
      <Modal
        visible={pendingPhone}
        transparent
        animationType="fade"
        onRequestClose={dismissPendingPhone}
        statusBarTranslucent
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>¡Casi listo!</Text>
            <Text style={styles.modalSubtitle}>
              Ingresa tu número de teléfono para completar tu cuenta de Google.
            </Text>

            {error ? (
              <View style={[styles.serverError, { marginBottom: 0 }]}>
                <Ionicons name="alert-circle-outline" size={15} color={Colors.error} />
                <Text style={styles.serverErrorText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Número de teléfono</Text>
              <View style={[
                styles.phoneRow,
                !!modalPhoneError && styles.phoneRowError,
                focusedField === 'modalPhone' && !modalPhoneError && styles.phoneRowFocused,
              ]}>
                <TouchableOpacity
                  style={styles.countryBtn}
                  onPress={() => setModalShowCountryPicker(true)}
                  activeOpacity={0.75}
                >
                  <CountryPicker
                    countryCode={modalCountryCode}
                    withFlag
                    withCallingCode
                    withFilter
                    withAlphaFilter
                    withEmoji
                    withModal
                    onSelect={(country: Country) => {
                      setModalCountryCode(country.cca2);
                      setModalCallingCode(country.callingCode?.[0] ?? '');
                      setModalPhoneError('');
                    }}
                    visible={modalShowCountryPicker}
                    onClose={() => setModalShowCountryPicker(false)}
                    containerButtonStyle={styles.countryPickerContainer}
                  />
                  <Text style={styles.callingCodeText}>+{modalCallingCode}</Text>
                </TouchableOpacity>
                <View style={styles.phoneDivider} />
                <TextInput
                  style={[styles.input, { flex: 1 }]}
                  placeholder="Número de teléfono"
                  placeholderTextColor={Colors.textLight}
                  keyboardType="phone-pad"
                  value={modalPhone}
                  onChangeText={t => { setModalPhone(t); setModalPhoneError(''); }}
                  onFocus={() => setFocusedField('modalPhone')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>
              {modalPhoneError ? <Text style={styles.fieldError}>{modalPhoneError}</Text> : null}
            </View>

            <Pressable
              style={[styles.ctaBtn, isLoading && { opacity: 0.75 }]}
              onPress={handleSubmitPhone}
              disabled={isLoading}
              android_ripple={{ color: 'rgba(255,255,255,0.25)', borderless: false }}
            >
              {isLoading
                ? <ActivityIndicator color={Colors.textPrimary} />
                : <Text style={styles.ctaText}>GUARDAR TELÉFONO</Text>}
            </Pressable>

            <TouchableOpacity onPress={dismissPendingPhone} style={styles.skipBtn}>
              <Text style={styles.skipText}>Omitir por ahora</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    gap: 24,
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
    fontSize: Math.min(width * 0.068, 26),
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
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
  forgotBtn: { alignSelf: 'flex-end', marginTop: -4 },
  forgotText: { fontSize: 13, color: Colors.primaryMid, fontWeight: '600' },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: 0.2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CFD8DC',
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
  eyeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldError: {
    fontSize: 12,
    color: Colors.error,
    marginTop: 2,
  },
  ctaBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    paddingVertical: 15,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 5,
    overflow: 'hidden',
  },
  ctaText: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 0.8,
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
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#CFD8DC',
    height: 52,
    overflow: 'hidden',
  },
  phoneRowError: { borderColor: Colors.error },
  phoneRowFocused: {
    borderColor: Colors.accent,
    borderWidth: 1.5,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.20,
    shadowRadius: 6,
    elevation: 3,
  },
  countryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    gap: 4,
    height: '100%',
  },
  countryPickerContainer: {
    justifyContent: 'center',
  },
  callingCodeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#37474F',
  },
  phoneDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#CFD8DC',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    width: '100%',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#37474F',
    textAlign: 'center',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#546E7A',
    textAlign: 'center',
    lineHeight: 20,
  },
  skipBtn: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  skipText: {
    fontSize: 13,
    color: '#90A4AE',
  },
});
