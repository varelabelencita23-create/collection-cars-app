/**
 * Extracts a user-facing error message from any caught value.
 *
 * Priority:
 *  1. Server message from err.response.data.message  (Axios + our API contract)
 *  2. HTTP status fallback  (401, 403, 404, 413, 422, 5xx)
 *  3. Network / timeout codes  (ECONNABORTED, ERR_NETWORK)
 *  4. JavaScript Error.message
 *  5. Generic fallback
 */
export function extractApiError(err: unknown): string {
  if (!err || typeof err !== 'object') {
    return 'Algo salió mal. Intenta de nuevo.';
  }

  const e = err as Record<string, any>;

  // ── 1. Server message ────────────────────────────────────────────────────────
  const serverMsg = e?.response?.data?.message;
  if (serverMsg) {
    const msg = Array.isArray(serverMsg) ? serverMsg[0] : String(serverMsg);
    if (msg) return msg;
  }

  // ── 2. HTTP status ───────────────────────────────────────────────────────────
  const status: number | undefined = e?.response?.status;
  if (status) {
    if (status === 401) return 'La sesión expiró. Vuelve a iniciar sesión.';
    if (status === 403) return 'No tenés permiso para realizar esta acción.';
    if (status === 404) return 'El recurso no fue encontrado.';
    if (status === 409) return 'Ya existe un elemento con esos datos.';
    if (status === 413) return 'El archivo es demasiado grande. Usá imágenes de menos de 5 MB.';
    if (status === 422) return 'Los datos ingresados no son válidos.';
    if (status >= 500) return 'Error del servidor. Intenta de nuevo en unos minutos.';
  }

  // ── 3. Network / timeout ─────────────────────────────────────────────────────
  const code: string | undefined = e?.code;
  if (code === 'ECONNABORTED') {
    return 'La solicitud tardó demasiado. Verificá tu conexión e intentá de nuevo.';
  }
  if (code === 'ERR_NETWORK' || code === 'ERR_CONNECTION_REFUSED') {
    return 'Sin conexión. Verificá tu red e intentá de nuevo.';
  }

  // ── 4. JS Error ──────────────────────────────────────────────────────────────
  if (err instanceof Error && err.message) return err.message;

  return 'Algo salió mal. Intenta de nuevo.';
}
