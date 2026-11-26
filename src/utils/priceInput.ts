/**
 * Price input helpers: sellers can type decimals with either a dot or a comma
 * (e.g. "3.33" or "3,33").
 */

/** Cleans what the user types: digits plus ONE separator (dot or comma), max 2 decimals. */
export const sanitizePriceInput = (text: string): string => {
  let cleaned = text.replace(/[^0-9.,]/g, '');
  const sepIndex = cleaned.search(/[.,]/);
  if (sepIndex === -1) return cleaned;
  const intPart = cleaned.slice(0, sepIndex);
  const sep = cleaned[sepIndex];
  const decPart = cleaned.slice(sepIndex + 1).replace(/[.,]/g, '').slice(0, 2);
  return `${intPart}${sep}${decPart}`;
};

/** Converts "3,33" / "3.33" / "3" to a number. Returns NaN when invalid. */
export const parsePriceInput = (text: string): number => {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(normalized)) return NaN;
  return Math.round(parseFloat(normalized) * 100) / 100;
};
