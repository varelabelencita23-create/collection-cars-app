import { Linking, Alert } from 'react-native';

export async function openWhatsApp(phone: string, message = ''): Promise<void> {
  const cleaned = phone.replace(/\D/g, '');
  if (!cleaned) {
    Alert.alert('Sin teléfono', 'Este vendedor no tiene número de WhatsApp registrado.');
    return;
  }
  const encodedMsg = encodeURIComponent(message);
  // wa.me is universally supported: opens WhatsApp app if installed, browser otherwise
  const url = `https://wa.me/${cleaned}?text=${encodedMsg}`;

  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('WhatsApp no disponible', 'No se pudo abrir WhatsApp. Instala la app o intenta desde el navegador.');
    }
  } catch {
    Alert.alert('Error', 'No se pudo abrir WhatsApp. Intenta de nuevo.');
  }
}
