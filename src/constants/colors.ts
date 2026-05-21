export const Colors = {
  // ── Brand palette ─────────────────────────────────────────────
  primaryDark:  '#124734',   // Deep forest green — headers, tabs
  primaryMid:   '#1A6048',   // Mid green — secondary elements
  primaryLight: '#C4D8CE',   // Sage — borders, dividers
  accent:       '#D4A937',   // Warm gold — CTAs, badges, highlights

  // ── Backwards-compat aliases ──────────────────────────────────
  headerBg:     '#124734',
  tabBarBg:     '#124734',
  primary:      '#D4A937',   // ACCENT alias (every CTA button)
  primaryDarkAlt: '#124734',

  // ── Backgrounds ───────────────────────────────────────────────
  background:      '#F0F4F2',
  surface:         '#FFFFFF',
  surfaceElevated: '#F6FAF8',

  // ── Text ──────────────────────────────────────────────────────
  textPrimary:            '#1A2E25',
  textSecondary:          '#4A7060',
  textLight:              '#8AAAA0',
  textOnDark:             '#FFFFFF',
  textOnDarkSecondary:    'rgba(255,255,255,0.65)',
  white:                  '#FFFFFF',
  black:                  '#000000',
  transparent:            'transparent',

  // ── Status ────────────────────────────────────────────────────
  success:  '#2D6A4F',
  error:    '#C0392B',
  warning:  '#D4A937',
  whatsapp: '#25D366',

  // ── UI chrome ─────────────────────────────────────────────────
  border:      '#C4D8CE',
  divider:     '#E4EDE8',
  favorite:    '#C0392B',
  overlay:     'rgba(0,0,0,0.40)',
  overlayDark: 'rgba(0,0,0,0.65)',

  // ── Splash ────────────────────────────────────────────────────
  splashBg: '#0A1F15',

  // ── Icon gradient border ───────────────────────────────────────
  iconGradient: [
    '#FF2D00', '#FF6B00', '#FFD700', '#00BFFF', '#0052FF',
  ] as [string, string, string, string, string],
} as const;
