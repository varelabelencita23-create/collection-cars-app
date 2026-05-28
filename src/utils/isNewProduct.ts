/**
 * Returns true if the product was created within the last 72 hours.
 * Uses the server-provided createdAt ISO timestamp as the reference point.
 * Date.now() and new Date(isoString).getTime() both operate in UTC milliseconds,
 * so the comparison is timezone-independent regardless of the device's locale.
 */
export function isNewProduct(createdAt: string | undefined): boolean {
  if (!createdAt) return false;
  const msElapsed = Date.now() - new Date(createdAt).getTime();
  return msElapsed >= 0 && msElapsed < 72 * 60 * 60 * 1000;
}
