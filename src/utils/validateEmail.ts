/**
 * Centralized email validation utility.
 *
 * Two modes:
 *  - basic (default): format check only — used at LOGIN so existing users are never blocked.
 *  - strict (checkTypos: true): format check + common provider typo detection — used at REGISTRATION.
 *
 * Design goals:
 *  - Never block legitimate custom / corporate domains.
 *  - Only flag domains that are clearly misspellings of well-known providers.
 *  - Return a user-friendly Spanish message that suggests the correct domain.
 */

export interface EmailValidationResult {
  valid: boolean;
  error?: string;
}

// Strict RFC-practical format: local@domain.tld (tld ≥ 2 chars)
const EMAIL_FORMAT_RE = /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/;

// Map: known typo → canonical correct domain
// Only covers high-confidence, unambiguous misspellings of the most popular providers.
// Intentionally conservative to avoid false positives on legitimate domains.
const TYPO_TO_CORRECT: Record<string, string> = {
  // Gmail
  'gmial.com':   'gmail.com',
  'gmal.com':    'gmail.com',
  'gmaill.com':  'gmail.com',
  'gmai.com':    'gmail.com',
  'gmali.com':   'gmail.com',
  'gamil.com':   'gmail.com',
  'gmsil.com':   'gmail.com',
  'gmeil.com':   'gmail.com',
  'gmail.co':    'gmail.com',
  'gmail.cm':    'gmail.com',
  'gmail.vom':   'gmail.com',

  // Hotmail
  'hotmial.com':   'hotmail.com',
  'hotmai.com':    'hotmail.com',
  'homail.com':    'hotmail.com',
  'hotmaill.com':  'hotmail.com',
  'hotmal.com':    'hotmail.com',
  'hotmali.com':   'hotmail.com',
  'hortmail.com':  'hotmail.com',
  'hotmiail.com':  'hotmail.com',
  'hotmeil.com':   'hotmail.com',

  // Outlook
  'outlok.com':   'outlook.com',
  'outook.com':   'outlook.com',
  'outlool.com':  'outlook.com',
  'outllook.com': 'outlook.com',
  'oulook.com':   'outlook.com',
  'otlook.com':   'outlook.com',
  'outloook.com': 'outlook.com',

  // Yahoo
  'yaho.com':    'yahoo.com',
  'yahho.com':   'yahoo.com',
  'yhoo.com':    'yahoo.com',
  'yahooo.com':  'yahoo.com',
  'yajoo.com':   'yahoo.com',
  'yahu.com':    'yahoo.com',
  'yahooc.om':   'yahoo.com',

  // iCloud
  'iclod.com':    'icloud.com',
  'iclould.com':  'icloud.com',
  'icoud.com':    'icloud.com',
  'iclud.com':    'icloud.com',
  'iclooud.com':  'icloud.com',

  // Live
  'lve.com':   'live.com',
  'lvie.com':  'live.com',
  'liive.com': 'live.com',
};

export function validateEmail(
  email: string,
  { checkTypos = false }: { checkTypos?: boolean } = {},
): EmailValidationResult {
  const trimmed = email.trim().toLowerCase();

  if (!trimmed) {
    return { valid: false, error: 'El correo es requerido' };
  }

  if (!EMAIL_FORMAT_RE.test(trimmed)) {
    return { valid: false, error: 'Ingresa un correo electrónico válido' };
  }

  if (checkTypos) {
    const domain = trimmed.split('@')[1];
    const correct = TYPO_TO_CORRECT[domain];
    if (correct) {
      return {
        valid: false,
        error: `Dominio incorrecto. ¿Quisiste decir ${correct}?`,
      };
    }
  }

  return { valid: true };
}
