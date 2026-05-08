import { useState } from 'react';
import { router } from 'expo-router';
import { sellerService, SellerRequestPayload } from '../services/seller.service';

export function useSellerRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const submit = async (payload: SellerRequestPayload) => {
    setLoading(true);
    setError(null);
    try {
      await sellerService.submitRequest(payload);
      setSuccess(true);
      setTimeout(() => router.back(), 1500);
    } catch (err: unknown) {
      const msg =
        err && typeof err === 'object' && 'response' in err
          ? ((err as { response?: { data?: { message?: string } } }).response?.data?.message ?? null)
          : null;
      setError(msg ?? 'Error al enviar la solicitud. Intentá de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return { submit, loading, error, success };
}
