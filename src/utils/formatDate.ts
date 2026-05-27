const MONTHS_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

/**
 * Formats an ISO date string as "Mes de Año" (e.g. "Marzo de 2024").
 * Returns an empty string for invalid or missing dates.
 */
export function formatDateES(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return `${MONTHS_ES[d.getMonth()]} de ${d.getFullYear()}`;
}

/**
 * Returns "Mes de Año" for a user's createdAt date, or null if the date is
 * unavailable or invalid. Use this for "Miembro desde …" labels in profiles.
 *
 * Accepts ISO strings, numeric timestamps (number OR stringified number from
 * JSON serialization), and any format accepted by the Date constructor.
 */
export function formatMemberSince(dateStr: string | undefined | null): string | null {
  if (!dateStr) return null;

  // Some backends return Unix timestamps as numbers; after JSON round-trip they
  // become numeric strings (e.g. "1704067200000"). Handle both cases.
  const raw = typeof dateStr === 'string' && /^\d{10,13}$/.test(dateStr)
    ? new Date(Number(dateStr))
    : new Date(dateStr);

  if (isNaN(raw.getTime())) return null;

  const month = MONTHS_ES[raw.getMonth()];
  const year = raw.getFullYear();
  return `${month} de ${year}`;
}

export function formatRelative(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return 'hace unos minutos';
  if (hours < 24) return `hace ${hours} hora${hours > 1 ? 's' : ''}`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days} día${days > 1 ? 's' : ''}`;
  return formatDateES(dateStr);
}
