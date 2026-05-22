export const Colors = {
  // ── Brand palette ─────────────────────────────────────────────
  primaryDark:  '#1C2340',   // Midnight navy — headers, tabs, primary UI
  primaryDeep:  '#0F1325',   // Deep navy — gradient depth / dark shadows
  primaryMid:   '#2E3A5C',   // Mid navy — secondary elements, hover
  primaryLight: '#C8CFDF',   // Muted slate — borders, dividers

  accent:      '#F0AC00',   // Muted champagne gold — small accent highlights only
  accentLight: '#DEB24B',   // Champagne highlight — gradient top
  accentDeep:  '#A48030',   // Amber shadow — gradient bottom

  // ── Gradient arrays (use with LinearGradient) ─────────────────
  headerGradient: ['#253060', '#1C2340', '#0F1325'] as [string, string, string],
  accentGradient: ['#D4B265', '#C4A24A', '#A48030'] as [string, string, string],

  // ── Backwards-compat aliases ──────────────────────────────────
  headerBg:       '#1C2340',
  tabBarBg:       '#1C2340',
  primary:        '#1C2340',   // Primary CTA — midnight navy
  primaryDarkAlt: '#1C2340',

  // ── Backgrounds ───────────────────────────────────────────────
  background:      '#F3F5FA',   // Cool light slate — page bg
  surface:         '#FFFFFF',
  surfaceElevated: '#F8F9FD',   // Very light cool white

  // ── Text ──────────────────────────────────────────────────────
  textPrimary:         '#1C2340',
  textSecondary:       '#5F6B85',
  textLight:           '#9BA5BE',
  textOnDark:          '#FFFFFF',
  textOnDarkSecondary: 'rgba(255,255,255,0.65)',
  white:               '#FFFFFF',
  black:               '#000000',
  transparent:         'transparent',

  // ── Status ────────────────────────────────────────────────────
  success:   '#2D8A5F',
  successBg: '#E4F5EC',
  error:     '#C0392B',
  errorBg:   '#FDEDEC',
  warning:   '#D4A937',
  warningBg: '#FDF5E4',
  info:      '#1A73C8',
  infoBg:    '#E8F0FD',
  whatsapp:  '#25D366',

  // ── UI chrome ─────────────────────────────────────────────────
  border:      '#E0E5F0',
  borderLight: '#EAEEF7',
  divider:     '#EBEFF7',
  favorite:    '#E53935',
  overlay:     'rgba(10,14,38,0.55)',
  overlayDark: 'rgba(10,14,38,0.75)',
  glassWhite:  'rgba(255,255,255,0.10)',

  // ── Shadows ───────────────────────────────────────────────────
  shadowGreen:   '#1C2340',   // Navy shadow for cards/surfaces
  shadowNeutral: '#000000',

  // ── Splash ────────────────────────────────────────────────────
  splashBg: '#0A0C1F',

  // ── Icon gradient border ──────────────────────────────────────
  iconGradient: [
    '#FF2D00', '#FF6B00', '#FFD700', '#00BFFF', '#0052FF',
  ] as [string, string, string, string, string],
} as const;
