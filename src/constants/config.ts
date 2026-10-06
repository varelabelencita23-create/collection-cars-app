import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
const API_URL_FALLBACK = 'https://collection-cars-api-production-637e.up.railway.app';
const configuredApiUrl = typeof extra.apiUrl === 'string' ? extra.apiUrl : API_URL_FALLBACK;

export const Config = {
  API_BASE_URL: configuredApiUrl.trim().replace(/\/+$/, '').replace(/\/api$/i, ''),
  GOOGLE_CLIENT_ID: extra.googleClientId as string | undefined,
  GOOGLE_ANDROID_CLIENT_ID: extra.googleAndroidClientId as string | undefined,
  GOOGLE_IOS_CLIENT_ID: extra.googleIosClientId as string | undefined,
};
