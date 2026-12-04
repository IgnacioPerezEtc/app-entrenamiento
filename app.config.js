const IS_DEV = process.env.APP_VARIANT === 'development';

export default {
  expo: {
    name: IS_DEV ? 'Rutinapp Dev' : 'Rutinapp',
    slug: 'rutinapp',
    scheme: 'rutinapp',
    version: '1.0.0',
    orientation: 'portrait',
    userInterfaceStyle: 'dark',
    icon: './assets/icon.png',
    splash: {
      image: './assets/app-logo.png',
      resizeMode: 'contain',
      backgroundColor: '#071923',
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: IS_DEV ? 'com.entrenamiento.app.dev' : 'com.entrenamiento.app',
    },
    android: {
      package: IS_DEV ? 'com.entrenamiento.app.dev' : 'com.entrenamiento.app',
      adaptiveIcon: {
        foregroundImage: './assets/icon.png',
        backgroundColor: '#071923',
      },
      intentFilters: [
        {
          action: 'VIEW',
          data: [{ scheme: 'http', host: 'rutinapp.app', pathPrefix: '/share' }],
          category: ['BROWSABLE', 'DEFAULT'],
        },
      ],
    },
    androidStatusBar: {
      hidden: true,
      barStyle: 'light-content',
    },
    extra: {
      eas: {
        projectId: '6de31cd1-6234-4184-b109-d50d6b732455',
      },
    },
    owner: 'ignacioperez14',
    plugins: [
      'expo-audio',
      [
        'expo-notifications',
        {
          icon: './assets/notification-icon-1.png',
          color: '#22D3EE',
          defaultChannel: 'workout-active',
        },
      ],
      [
        'expo-navigation-bar',
        {
          visibility: 'sticky-immersive',
        },
      ],
    ],
  },
};
