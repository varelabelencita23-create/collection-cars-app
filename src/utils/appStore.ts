import { Linking, Platform, Share, Alert } from 'react-native';

export const ANDROID_PACKAGE = 'com.carcollection.app';
export const PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;

/** Opens the app's Play Store page (native Play Store app when available). */
export async function openPlayStore(): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      const marketUrl = `market://details?id=${ANDROID_PACKAGE}`;
      if (await Linking.canOpenURL(marketUrl)) {
        await Linking.openURL(marketUrl);
        return;
      }
    }
    await Linking.openURL(PLAY_STORE_URL);
  } catch (err) {
    console.warn('[appStore] could not open Play Store:', err);
    Alert.alert('No se pudo abrir la tienda', 'Intenta de nuevo más tarde.');
  }
}

/** Opens the native share sheet with the app's Play Store link. */
export async function shareApp(): Promise<void> {
  try {
    await Share.share({
      title: 'Cars Collections',
      message:
        `🚗 Descubre Cars Collections, la app para comprar y vender autos de colección.\n\n` +
        `Descárgala gratis: ${PLAY_STORE_URL}`,
    });
  } catch (err) {
    console.warn('[appStore] share failed:', err);
  }
}
