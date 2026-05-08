import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;

export const Config = {
  API_BASE_URL: (extra.apiUrl as string) ?? 'http://10.0.2.2:3000',
  GOOGLE_CLIENT_ID: extra.googleClientId as string | undefined,
};
