module.exports = ({ config }) => ({
  ...config,
  name: 'Cars Collections',
  slug: 'collection-cars-app',
  scheme: 'com.carcollection.app',
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  splash: {
    image: './assets/splash-icon.png',
    resizeMode: 'contain',
    backgroundColor: '#1A1A2E',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-image-picker',
      {
        photosPermission: 'La app accede a tus fotos para subir imágenes de tu negocio.',
        cameraPermission: 'La app accede a tu cámara para tomar fotos de tu negocio.',
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#1A1A2E',
        image: './assets/splash-icon.png',
        imageWidth: 160,
      },
    ],
    [
      'expo-web-browser',
      {
        preferEphemeralSession: true,
      },
    ],
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.carsapp.collection',
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1A1A2E',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    package: 'com.carcollection.app',
    versionCode: 1,
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  extra: {
    apiUrl: process.env.API_URL ?? 'https://collection-cars-api-production.up.railway.app',
    googleClientId: process.env.GOOGLE_CLIENT_ID_EXPO,
    googleAndroidClientId: process.env.GOOGLE_CLIENT_ID_ANDROID,
    googleIosClientId: process.env.GOOGLE_CLIENT_ID_IOS,
    eas: {
      projectId: '3dc75a5e-51d6-44a4-a7fa-f50173f1c93d',
    },
  },
  experiments: {
    typedRoutes: true,
  },
});
