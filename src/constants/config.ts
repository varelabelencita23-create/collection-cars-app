import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;

export const Config = {
  API_BASE_URL: (extra.apiUrl as string) ?? 'https://collection-cars-api-production.up.railway.app',
  GOOGLE_CLIENT_ID: extra.googleClientId as string | undefined,
};
