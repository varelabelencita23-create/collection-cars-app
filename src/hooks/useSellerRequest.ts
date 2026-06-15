import { useState } from 'react';
import { router } from 'expo-router';
import { ImagePickerAsset } from 'expo-image-picker';
import api from '../services/api';
import { useAuthStore } from '../store/authStore';

export interface SellerRequestFormData {
  businessName: string;
  description: string;
  experience: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  cedulaPhoto: ImagePickerAsset;
  productPhoto1: ImagePickerAsset;
  productPhoto2: ImagePickerAsset;
}

function toFile(asset: ImagePickerAsset, fieldName: string) {
  const filename = asset.uri.split('/').pop() ?? `${fieldName}.jpg`;
  const ext = filename.split('.').pop()?.toLowerCase() ?? 'jpg';
  return {
    uri: asset.uri,
    type: asset.mimeType ?? `image/${ext}`,
    name: filename,
  };
}

export function useSellerRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const submit = async (data: SellerRequestFormData) => {
    setLoading(true);
    setError(null);
    try {
      const fd = new FormData();

      const cleanPhone = data.contactPhone.replace(/\D/g, ''); //limpiamos cualquier espacio que pueda romper el numero de wsp
      fd.append('businessName', data.businessName);
      fd.append('description', data.description);
      fd.append('experience', data.experience);
      fd.append('contactName', data.contactName);
      fd.append('contactEmail', data.contactEmail);
      fd.append('contactPhone', cleanPhone);
      if (data.instagram?.trim()) fd.append('instagramUrl', data.instagram.trim());
      if (data.facebook?.trim()) fd.append('facebookUrl', data.facebook.trim());
      if (data.tiktok?.trim()) fd.append('tiktokUrl', data.tiktok.trim());

      fd.append('idDocument', toFile(data.cedulaPhoto, 'cedula') as any);
      fd.append('productPhoto1', toFile(data.productPhoto1, 'product1') as any);
      fd.append('productPhoto2', toFile(data.productPhoto2, 'product2') as any);

      await api.post('/seller-requests', fd, {
        timeout: 120000,
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSuccess(true);
      useAuthStore.getState().updateUser({ sellerStatus: 'pending' });
      setTimeout(() => router.back(), 2200);
    } catch (err: unknown) {
      const e = err as any;
      if (!e?.response) {
        setError('Sin conexión. Verifica tu internet e intenta de nuevo.');
        return;
      }
      if (e.response.status === 403) {
        setError('Tu cuenta no puede enviar esta solicitud. Asegúrate de estar registrado como comprador.');
        return;
      }
      const msg = e.response.data?.message;
      setError(Array.isArray(msg) ? msg[0] : (msg ?? 'Error al enviar la solicitud. Intenta de nuevo.'));
    } finally {
      setLoading(false);
    }
  };

  return { submit, loading, error, success };
}
