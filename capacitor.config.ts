import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kasirtoko.app',
  appName: 'Kasir Toko',
  webDir: 'build',
  server: {
    androidScheme: 'https',
    cleartext: false,
    allowNavigation: []
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
