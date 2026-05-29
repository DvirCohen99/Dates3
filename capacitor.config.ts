import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dateplanner.israel',
  appName: 'DateNight',
  webDir: 'dist',
  android: {
    backgroundColor: '#fff8f6',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#9d3d2c',
      showSpinner: false,
    },
  },
};

export default config;
