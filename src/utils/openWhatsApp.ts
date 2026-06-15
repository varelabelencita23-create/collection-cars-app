import { Linking, Alert } from 'react-native';

function normalizeWhatsAppNumber(phone: string): string {
  let cleaned = (phone || '').replace(/\D/g, '');

  if (!cleaned) {
    return '';
  }

  // 🇪🇨 Ecuador
  // +5930987... -> 593987...
  if (cleaned.startsWith('5930')) {
    cleaned = '593' + cleaned.slice(4);
  }

  // 0987... -> 593987...
  if (cleaned.startsWith('0') && cleaned.length === 10) {
    cleaned = '593' + cleaned.slice(1);
  }

  // 🇦🇷 Argentina
  // 5411... -> 54911...
  if (
      cleaned.startsWith('54') &&
      !cleaned.startsWith('549')
  ) {
    cleaned = '549' + cleaned.slice(2);
  }

  // 5491115XXXXXXX -> 54911XXXXXXX
  cleaned = cleaned.replace(
      /^549(\d{2,4})15(\d+)$/,
      '549$1$2'
  );

  return cleaned;
}

export async function openWhatsApp(
    phone: string,
    message = ''
): Promise<void> {
  console.log('PHONE RECIBIDO:', phone);

  const cleaned = normalizeWhatsAppNumber(phone);

  console.log('PHONE LIMPIO:', cleaned);

  if (!cleaned) {
    Alert.alert(
        'Sin teléfono',
        'Este vendedor no tiene número de WhatsApp registrado.'
    );
    return;
  }

  const encodedMsg = encodeURIComponent(message);

  const appUrl = `whatsapp://send?phone=${cleaned}&text=${encodedMsg}`;
  const webUrl = `https://wa.me/${cleaned}?text=${encodedMsg}`;

  try {
    const supported = await Linking.canOpenURL(appUrl);

    if (supported) {
      await Linking.openURL(appUrl);
    } else {
      await Linking.openURL(webUrl);
    }
  } catch (error) {
    console.error('Error abriendo WhatsApp:', error);

    Alert.alert(
        'WhatsApp no disponible',
        'No se pudo abrir WhatsApp.'
    );
  }
}