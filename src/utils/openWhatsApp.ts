import { Linking, Alert } from 'react-native';

export async function openWhatsApp(phone: string, message = ''): Promise<void> {
  const cleanPhone = phone.replace(/\D/g, '');
  const encodedMsg = encodeURIComponent(message);
  const url = `https://wa.me/${cleanPhone}?text=${encodedMsg}`;

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
  } else {
    Alert.alert(
      'WhatsApp no disponible',
      'Instalá WhatsApp para contactar al vendedor.',
    );
  }
}
