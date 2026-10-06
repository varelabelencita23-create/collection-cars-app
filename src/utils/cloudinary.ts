/**
 * Transforms a Cloudinary URL to request a resized, quality-optimized version.
 *
 * Cloudinary serves original uploads untransformed by default — a product photo
 * uploaded at 3000×4000 / 4 MB is served as-is unless we add transformation
 * parameters. This is the primary reason images appear blank for several seconds.
 *
 * Parameters injected:
 *   w_{width}  – resize to this pixel width (height is proportional)
 *   c_fill     – fill/crop to the requested dimensions
 *   q_auto     – auto quality (usually 65-80 %) — 70-90 % size reduction vs original
 *   f_auto     – auto format: WebP on Android, WebP/AVIF on modern iOS, JPEG fallback
 *
 * Safe to call on non-Cloudinary URLs (returned unchanged).
 * No-ops if transformations are already present in the URL.
 */
export const optimizeCloudinaryUrl = (
  url: string | undefined | null,
  width: number = 600,
  height?: number,
): string | undefined => {
  if (!url || !url.includes('res.cloudinary.com')) return url ?? undefined;

  // Already has transformations — don't double-apply (e.g. w_400 or q_auto already present)
  if (/\/upload\/[a-z]_/.test(url)) return url;

  const dimensions = height ? `w_${width},h_${height},c_fill,g_auto` : `w_${width},c_fill`;
  return url.replace('/upload/', `/upload/${dimensions},q_auto,f_auto/`);
};
