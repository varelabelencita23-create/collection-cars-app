import Constants from 'expo-constants';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;

export const Config = {
  API_BASE_URL: (extra.apiUrl as string) ?? 'https://collection-cars-api-production-637e.up.railway.app',
  GOOGLE_CLIENT_ID: extra.googleClientId as string | undefined,
  GOOGLE_ANDROID_CLIENT_ID: extra.googleAndroidClientId as string | undefined,
  GOOGLE_IOS_CLIENT_ID: extra.googleIosClientId as string | undefined,
  EMAIL_VERIFICATION_REQUIRED: extra.emailVerificationRequired === true,
};
