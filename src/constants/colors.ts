export const Colors = {
  // ── Brand palette ─────────────────────────────────────────────
  primaryDark:  '#37474F',   // PRIMARY_DARK  — header, tabs, dark surfaces
  primaryMid:   '#546E7A',   // PRIMARY_MID   — secondary text, icons
  primaryLight: '#CFD8DC',   // PRIMARY_LIGHT — borders, dividers
  accent:       '#FDC010',   // ACCENT        — ALL buttons, highlights, badges

  // ── Backwards-compat aliases used across existing screens ─────
  headerBg:  '#37474F',
  tabBarBg:  '#37474F',
  primary:   '#FDC010',   // ACCENT (every CTA button)
  primaryDarkAlt: '#37474F',

  // ── Backgrounds ───────────────────────────────────────────────
  background:      '#F5F5F5',   // BACKGROUND
  surface:         '#FFFFFF',   // CARD
  surfaceElevated: '#F8F9FA',

  // ── Text ──────────────────────────────────────────────────────
  textPrimary:            '#37474F',            // TEXT_DARK
  textSecondary:          '#546E7A',            // PRIMARY_MID
  textLight:              '#90A4AE',
  textOnDark:             '#FFFFFF',            // TEXT_LIGHT
  textOnDarkSecondary:    'rgba(255,255,255,0.65)',
  white:                  '#FFFFFF',
  black:                  '#000000',
  transparent:            'transparent',

  // ── Status ────────────────────────────────────────────────────
  success:  '#43A047',   // SUCCESS
  error:    '#E53935',   // ERROR
  warning:  '#FDC010',   // reuse ACCENT for warning
  whatsapp: '#25D366',   // WHATSAPP (separate from success)

  // ── UI chrome ─────────────────────────────────────────────────
  border:      '#CFD8DC',            // PRIMARY_LIGHT
  divider:     '#ECEFF1',
  favorite:    '#E53935',            // same red as error
  overlay:     'rgba(0,0,0,0.40)',
  overlayDark: 'rgba(0,0,0,0.65)',

  // ── Splash ────────────────────────────────────────────────────
  splashBg: '#1A1A2E',

  // ── Icon gradient border ───────────────────────────────────────
  iconGradient: [
    '#FF2D00', '#FF6B00', '#FFD700', '#00BFFF', '#0052FF',
  ] as [string, string, string, string, string],
} as const;
