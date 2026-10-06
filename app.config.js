module.exports = ({ config }) => ({
  ...config,
  name: 'Cars Collections',
  slug: 'collection-cars-app',
  // Keep the native callback scheme aligned with app.json and the Google
  // AuthSession redirect URI used by the login screen.
  scheme: 'collection-cars-app',
  version: '1.0.4',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  newArchEnabled: true,
  splash: {
    image: './assets/splascreen_nocturno.png',
    resizeMode: 'contain',
    backgroundColor: '#0D0D0D',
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
        backgroundColor: '#0D0D0D',
        image: './assets/splascreen_nocturno.png',
        resizeMode: 'contain',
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
    infoPlist: {
      LSApplicationQueriesSchemes: [
        'whatsapp'
      ]
    }
  },
  android: {
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#1A1A2E',
    },
    edgeToEdgeEnabled: true,
    predictiveBackGestureEnabled: false,
    softwareKeyboardLayoutMode: 'resize',
    package: 'com.carcollection.app',
    versionCode: 16,
    intentFilters: [
      {
        action: 'VIEW',
        data: {
          scheme: 'https',
          host: 'wa.me'
        },
        category: [
          'BROWSABLE',
          'DEFAULT'
        ]
      }
    ]
  },
  web: {
    favicon: './assets/favicon.png',
    bundler: 'metro',
  },
  extra: {
    // Keep this fallback aligned with the deployed Railway service. EAS builds
    // don't automatically receive a local .env unless the variable is configured
    // for the build environment.
    apiUrl: process.env.API_URL ?? 'https://collection-cars-api-production-637e.up.railway.app',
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
