import { Linking, Alert } from 'react-native';

export async function openWhatsApp(phone: string, message = ''): Promise<void> {
  const cleaned = phone.replace(/\D/g, '');
  const number = cleaned.startsWith('54') ? cleaned : `54${cleaned}`;
  const encodedMsg = encodeURIComponent(message);
  // whatsapp:// scheme abre WhatsApp directo en Android e iOS sin pasar por el browser
  const url = `whatsapp://send?phone=${number}&text=${encodedMsg}`;

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(
      'WhatsApp no disponible',
      'Instalá WhatsApp para contactar al vendedor.',
    );
  }
}
