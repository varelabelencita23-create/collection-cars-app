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
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSellerRequest, SellerRequestFormData } from '../src/hooks/useSellerRequest';
import { useAuthStore } from '../src/store/authStore';
import { Colors } from '../src/constants/colors';
import { ImagePickerSheet } from '../src/components/ui/ImagePickerSheet';

const { width } = Dimensions.get('window');

// ── Palette (light mode — project palette) ────────────────────────────────────
const HDR_BG      = Colors.headerBg;          // #37474F
const DARK        = HDR_BG;
const BG          = Colors.background;        // #F5F5F5
const CARD        = Colors.surface;           // #FFFFFF
const INPUT_BG    = Colors.surfaceElevated;   // #F8F9FA
const ACCENT      = Colors.accent;            // #FDC010
const BORDER      = Colors.border;            // #CFD8DC
const TEXT        = Colors.textPrimary;       // #37474F
const TEXT_SEC    = Colors.textSecondary;     // #546E7A
const TEXT_HINT   = Colors.textLight;         // #90A4AE
const SUCCESS_BG  = '#E8F5E9';
const SUCCESS_CLR = Colors.success;           // #43A047
const ERROR_BG    = '#FFEBEE';
const ERROR_CLR   = Colors.error;             // #E53935

// ── PhotoSlot ─────────────────────────────────────────────────────────────────
interface PhotoSlotProps {
  photo: ImagePicker.ImagePickerAsset | null;
  label: string;
  onPress: () => void;
  height?: number;
}

function PhotoSlot({ photo, label, onPress, height = 150 }: PhotoSlotProps) {
  return (
    <TouchableOpacity style={[styles.photoSlot, { height }]} onPress={onPress} activeOpacity={0.8}>
      {photo ? (
        <>
          <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={styles.photoChangeBadge}>
            <Ionicons name="camera" size={12} color={DARK} />
            <Text style={styles.photoChangeBadgeText}>Cambiar</Text>
          </View>
        </>
      ) : (
        <View style={styles.photoEmpty}>
          <View style={styles.photoEmptyIcon}>
            <Ionicons name="camera-outline" size={28} color={ACCENT} />
          </View>
          <Text style={styles.photoEmptyLabel}>{label}</Text>
          <Text style={styles.photoEmptyHint}>Galería o cámara</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── SocialInput ───────────────────────────────────────────────────────────────
interface SocialInputProps {
  icon: keyof typeof Ionicons.glyphMap;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  focused: boolean;
  onFocus: () => void;
  onBlur: () => void;
}

function SocialInput({ icon, placeholder, value, onChangeText, focused, onFocus, onBlur }: SocialInputProps) {
  return (
    <View style={[styles.socialRow, focused && styles.socialRowFocused]}>
      <Ionicons name={icon} size={18} color={focused ? ACCENT : TEXT_SEC} />
      <TextInput
        style={styles.socialInput}
        placeholder={placeholder}
        placeholderTextColor={TEXT_HINT}
        value={value}
        onChangeText={onChangeText}
        autoCapitalize="none"
        onFocus={onFocus}
        onBlur={onBlur}
      />
    </View>
  );
}

// ── Main Screen ───────────────────────────────────────────────────────────────
export default function SellerRequestScreen() {
  const insets = useSafeAreaInsets();
  const { submit, loading, error, success } = useSellerRequest();
  const { user } = useAuthStore();
  const submitScale = useRef(new Animated.Value(1)).current;

  const hasPendingRequest = user?.sellerStatus === 'pending';
  const isApproved = user?.sellerStatus === 'approved';

  // Text fields
  const [businessName, setBusinessName]   = useState('');
  const [description, setDescription]     = useState('');
  const [experience, setExperience]       = useState('');
  const [contactName, setContactName]     = useState('');
  const [contactEmail, setContactEmail]   = useState('');
  const [contactPhone, setContactPhone]   = useState('+593');
  // Social (optional)
  const [instagram, setInstagram]         = useState('');
  const [facebook, setFacebook]           = useState('');
  const [tiktok, setTiktok]               = useState('');
  // Photos
  const [cedulaPhoto, setCedulaPhoto]     = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [productPhoto1, setProductPhoto1] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [productPhoto2, setProductPhoto2] = useState<ImagePicker.ImagePickerAsset | null>(null);
  // UI
  const [focused, setFocused]   = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showPickerSheet, setShowPickerSheet] = useState(false);
  const pickerSetterRef = useRef<((a: ImagePicker.ImagePickerAsset) => void) | null>(null);

  const f = (field: string) => [
    styles.input,
    focused === field && styles.inputFocused,
  ];

  const pressIn  = () => Animated.spring(submitScale, { toValue: 0.96, useNativeDriver: true, friction: 8 }).start();
  const pressOut = () => Animated.spring(submitScale, { toValue: 1,    useNativeDriver: true, friction: 8 }).start();

  // ── Image picker helpers ────────────────────────────────────────────────────
  const pickFromLibrary = async (setter: (a: ImagePicker.ImagePickerAsset) => void) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permitir acceso a la galería para subir fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) setter(result.assets[0]);
  };

  const pickFromCamera = async (setter: (a: ImagePicker.ImagePickerAsset) => void) => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso necesario', 'Permitir acceso a la cámara para tomar fotos.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) setter(result.assets[0]);
  };

  const showPicker = (setter: (a: ImagePicker.ImagePickerAsset) => void) => {
    pickerSetterRef.current = setter;
    setShowPickerSheet(true);
  };

  const handlePickerGallery = async () => {
    setShowPickerSheet(false);
    if (pickerSetterRef.current) await pickFromLibrary(pickerSetterRef.current);
  };

  const handlePickerCamera = async () => {
    setShowPickerSheet(false);
    if (pickerSetterRef.current) await pickFromCamera(pickerSetterRef.current);
  };

  // ── Validation & submit ─────────────────────────────────────────────────────
  const validate = (): string | null => {
    if (!businessName.trim())            return 'El nombre del negocio es obligatorio.';
    if (!description.trim())             return 'La descripción es obligatoria.';
    if (!experience.trim())              return 'Los años de experiencia son obligatorios.';
    if (!contactName.trim())             return 'El nombre completo es obligatorio.';
    if (!contactEmail.trim() || !contactEmail.includes('@')) return 'Ingresa un email válido.';
    if (!contactPhone.trim())            return 'El teléfono es obligatorio.';
    if (!cedulaPhoto)                    return 'La foto de cédula es obligatoria.';
    if (!productPhoto1 || !productPhoto2) return 'Las 2 fotos de productos son obligatorias.';
    return null;
  };

  const handleSubmit = () => {
    const err = validate();
    if (err) { setFormError(err); return; }
    setFormError(null);
    const payload: SellerRequestFormData = {
      businessName, description, experience, contactName, contactEmail, contactPhone,
      instagram, facebook, tiktok,
      cedulaPhoto: cedulaPhoto!,
      productPhoto1: productPhoto1!,
      productPhoto2: productPhoto2!,
    };
    submit(payload);
  };

  const displayError = formError ?? error;

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar backgroundColor={HDR_BG} barStyle="light-content" />

      <ImagePickerSheet
        visible={showPickerSheet}
        title="Agregar foto"
        onGallery={handlePickerGallery}
        onCamera={handlePickerCamera}
        onClose={() => setShowPickerSheet(false)}
      />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color={TEXT} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Solicitar ser Vendedor</Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Pending status banner */}
        {hasPendingRequest ? (
          <View style={styles.pendingBanner}>
            <Ionicons name="time-outline" size={18} color="#D97706" />
            <Text style={styles.pendingBannerText}>
              Ya enviaste una solicitud. Está siendo revisada por el equipo.
            </Text>
          </View>
        ) : isApproved ? (
          <View style={[styles.pendingBanner, { borderLeftColor: SUCCESS_CLR, backgroundColor: SUCCESS_BG }]}>
            <Ionicons name="checkmark-circle-outline" size={18} color={SUCCESS_CLR} />
            <Text style={[styles.pendingBannerText, { color: SUCCESS_CLR }]}>
              Tu solicitud fue aprobada. Ya eres vendedor.
            </Text>
          </View>
        ) : null}

        {/* Info card */}
        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <View style={styles.infoBadge}>
              <Ionicons name="storefront-outline" size={18} color={DARK} />
            </View>
            <Text style={styles.infoTitle}>¿Por qué convertirte en vendedor?</Text>
          </View>
          {[
            'Llega a miles de coleccionistas en todo el mundo',
            'Establece tus propios precios y condiciones',
            'Obtén la insignia de vendedor verificado',
          ].map((item, i) => (
            <View key={i} style={styles.infoItem}>
              <Ionicons name="checkmark-circle" size={15} color={SUCCESS_CLR} />
              <Text style={styles.infoItemText}>{item}</Text>
            </View>
          ))}
        </View>

        {/* ── Información Comercial ──────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Información Comercial</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nombre del negocio *</Text>
          <TextInput
            style={f('businessName')}
            placeholder="ej. Skyline Collectibles"
            placeholderTextColor={TEXT_HINT}
            value={businessName}
            onChangeText={setBusinessName}
            onFocus={() => setFocused('businessName')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Descripción del negocio *</Text>
          <TextInput
            style={[f('description'), styles.textArea]}
            placeholder="Cuéntanos sobre tus coleccionables y experiencia..."
            placeholderTextColor={TEXT_HINT}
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
            style={f('experience')}
            placeholder="ej. 5 años coleccionando Hot Wheels"
            placeholderTextColor={TEXT_HINT}
            value={experience}
            onChangeText={setExperience}
            onFocus={() => setFocused('experience')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* ── Información de Contacto ───────────────────────────────────── */}
        <Text style={styles.sectionTitle}>Información de Contacto</Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Nombre completo *</Text>
          <TextInput
            style={f('contactName')}
            placeholder="Tu nombre completo"
            placeholderTextColor={TEXT_HINT}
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
              style={f('email')}
              placeholder="tu@email.com"
              placeholderTextColor={TEXT_HINT}
              keyboardType="email-address"
              autoCapitalize="none"
              value={contactEmail}
              onChangeText={setContactEmail}
              onFocus={() => setFocused('email')}
              onBlur={() => setFocused(null)}
            />
          </View>
          <View style={[styles.fieldGroup, { flex: 1 }]}>
            <Text style={styles.label}>Teléfono *</Text>
            <TextInput
              style={f('phone')}
              placeholder="+593"
              placeholderTextColor={TEXT_HINT}
              keyboardType="phone-pad"
              value={contactPhone}
              onChangeText={setContactPhone}
              onFocus={() => setFocused('phone')}
              onBlur={() => setFocused(null)}
            />
          </View>
        </View>

        {/* ── Redes Sociales ────────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          Redes Sociales{' '}
          <Text style={styles.optionalTag}>(opcional)</Text>
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Instagram</Text>
          <SocialInput
            icon="logo-instagram"
            placeholder="usuario.instagram"
            value={instagram}
            onChangeText={setInstagram}
            focused={focused === 'instagram'}
            onFocus={() => setFocused('instagram')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Facebook</Text>
          <SocialInput
            icon="logo-facebook"
            placeholder="página.facebook"
            value={facebook}
            onChangeText={setFacebook}
            focused={focused === 'facebook'}
            onFocus={() => setFocused('facebook')}
            onBlur={() => setFocused(null)}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>TikTok</Text>
          <SocialInput
            icon="logo-tiktok"
            placeholder="usuario.tiktok"
            value={tiktok}
            onChangeText={setTiktok}
            focused={focused === 'tiktok'}
            onFocus={() => setFocused('tiktok')}
            onBlur={() => setFocused(null)}
          />
        </View>

        {/* ── Cédula de Identidad ───────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          Cédula de Identidad{' '}
          <Text style={styles.requiredTag}>*</Text>
        </Text>
        <Text style={styles.sectionSubtitle}>
          Foto nítida del documento en un entorno iluminado
        </Text>

        <PhotoSlot
          photo={cedulaPhoto}
          label="Foto de cédula"
          height={160}
          onPress={() => showPicker(setCedulaPhoto)}
        />

        {/* ── Fotos de Productos ────────────────────────────────────────── */}
        <Text style={styles.sectionTitle}>
          Fotos de Productos{' '}
          <Text style={styles.requiredTag}>* 2 fotos</Text>
        </Text>
        <Text style={styles.sectionSubtitle}>
          Muestra tus coleccionables con buena iluminación
        </Text>

        <View style={styles.productPhotosRow}>
          <View style={{ flex: 1 }}>
            <PhotoSlot
              photo={productPhoto1}
              label="Foto 1"
              height={140}
              onPress={() => showPicker(setProductPhoto1)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <PhotoSlot
              photo={productPhoto2}
              label="Foto 2"
              height={140}
              onPress={() => showPicker(setProductPhoto2)}
            />
          </View>
        </View>

        {/* ── Error / Success ───────────────────────────────────────────── */}
        {displayError ? (
          <View style={styles.errorBox}>
            <Ionicons name="alert-circle-outline" size={16} color={ERROR_CLR} />
            <Text style={styles.errorText}>{displayError}</Text>
          </View>
        ) : null}

        {success ? (
          <View style={styles.successBox}>
            <Ionicons name="checkmark-circle-outline" size={16} color={SUCCESS_CLR} />
            <Text style={styles.successText}>
              ¡Solicitud enviada! Revisaremos tu información y te contactaremos pronto.
            </Text>
          </View>
        ) : null}

        {/* ── Submit ───────────────────────────────────────────────────── */}
        <Animated.View style={{ transform: [{ scale: submitScale }] }}>
          <Pressable
            style={[styles.submitBtn, (loading || success || hasPendingRequest || isApproved) && styles.submitDisabled]}
            onPress={handleSubmit}
            onPressIn={pressIn}
            onPressOut={pressOut}
            disabled={loading || success || hasPendingRequest || isApproved}
            android_ripple={{ color: 'rgba(0,0,0,0.15)', borderless: false }}
          >
            {loading ? (
              <>
                <ActivityIndicator size="small" color={DARK} />
                <Text style={styles.submitText}>Subiendo archivos...</Text>
              </>
            ) : (
              <>
                <Ionicons
                  name={success ? 'checkmark-circle-outline' : 'send-outline'}
                  size={18}
                  color={DARK}
                />
                <Text style={styles.submitText}>
                  {success ? '¡Solicitud enviada!' : 'Enviar solicitud'}
                </Text>
              </>
            )}
          </Pressable>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },

  header: {
    backgroundColor: HDR_BG,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 0,
  },
  backBtn: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    textAlign: 'center',
  },

  scroll: { padding: 16, gap: 16 },

  // Info card
  infoCard: {
    backgroundColor: CARD,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: `${ACCENT}60`,
    shadowColor: HDR_BG,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  infoHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  infoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTitle: { fontSize: 14, fontWeight: '700', color: TEXT, flex: 1, lineHeight: 20 },
  infoItem: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 2 },
  infoItemText: { fontSize: 13, color: TEXT_SEC, flex: 1, lineHeight: 18 },

  // Section headers
  sectionTitle: {
    fontSize: Math.min(width * 0.043, 16),
    fontWeight: '800',
    color: TEXT,
    marginTop: 4,
  },
  sectionSubtitle: { fontSize: 12, color: TEXT_SEC, marginTop: -10 },
  optionalTag: { fontSize: 12, fontWeight: '400', color: TEXT_SEC },
  requiredTag: { color: ACCENT, fontWeight: '700' },

  // Fields
  fieldGroup: { gap: 6 },
  label: { fontSize: 13, fontWeight: '600', color: TEXT_SEC },
  input: {
    height: 50,
    backgroundColor: INPUT_BG,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    paddingHorizontal: 14,
    fontSize: 14,
    color: TEXT,
  },
  inputFocused: { borderColor: ACCENT, borderWidth: 2 },
  textArea: { height: 110, paddingTop: 12 },
  twoCol: { flexDirection: 'row', gap: 12 },

  // Social inputs
  socialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    backgroundColor: INPUT_BG,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDER,
    paddingHorizontal: 14,
    gap: 10,
  },
  socialRowFocused: { borderColor: ACCENT, borderWidth: 2 },
  socialInput: { flex: 1, fontSize: 14, color: TEXT, height: '100%' },

  // Photo slots
  productPhotosRow: { flexDirection: 'row', gap: 12 },
  photoSlot: {
    backgroundColor: CARD,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: BORDER,
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
  },
  photoEmpty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  photoEmptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: `${ACCENT}22`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoEmptyLabel: { fontSize: 13, fontWeight: '600', color: TEXT_SEC },
  photoEmptyHint: { fontSize: 11, color: TEXT_HINT },
  photoChangeBadge: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: ACCENT,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  photoChangeBadgeText: { fontSize: 11, fontWeight: '700', color: HDR_BG },

  // Pending banner
  pendingBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#D97706',
  },
  pendingBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    fontWeight: '600',
    lineHeight: 18,
  },

  // Error / success
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: ERROR_BG,
    borderRadius: 10,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: ERROR_CLR,
  },
  errorText: { flex: 1, fontSize: 13, color: ERROR_CLR, lineHeight: 18 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: SUCCESS_BG,
    borderRadius: 10,
    padding: 14,
    borderLeftWidth: 3,
    borderLeftColor: SUCCESS_CLR,
  },
  successText: { flex: 1, fontSize: 13, color: SUCCESS_CLR, fontWeight: '600', lineHeight: 18 },

  // Submit
  submitBtn: {
    height: 54,
    backgroundColor: ACCENT,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    overflow: 'hidden',
    shadowColor: HDR_BG,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 4,
  },
  submitDisabled: { opacity: 0.60 },
  submitText: { color: HDR_BG, fontSize: 16, fontWeight: '800' },
});
