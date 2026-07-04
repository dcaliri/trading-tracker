require('dotenv/config');

module.exports = {
  expo: {
    name: 'Trading Tracker',
    slug: 'trading-tracker',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.dcaliri.tradingtracker',
    },
    android: {
      package: 'com.dcaliri.tradingtracker',
      versionCode: 1,
      versionName: '1.0.0',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      splash: {
        image: './assets/splash-icon.png',
        resizeMode: 'contain',
        backgroundColor: '#ffffff',
      },
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/favicon.png',
    },
    extra: {
      apiUrl: process.env.VITE_PUBLIC_API_URL || 'http://192.168.100.230:3000/api/v1',
      cableUrl: process.env.VITE_PUBLIC_CABLE_URL || 'ws://192.168.100.230:3000/cable',
    },
  },
};
