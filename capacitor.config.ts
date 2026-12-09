import type { CapacitorConfig } from '@capacitor/cli';

/**
 * App de Android de BosconiaGo (para la Play Store). Carga siempre la versión publicada en bosconiago.web.app,
 * así se actualiza sola igual que la web. La carpeta dist va adentro solo como respaldo.
 */
const config: CapacitorConfig = {
  appId: 'com.bosconiago.app',
  appName: 'BosconiaGo',
  webDir: 'dist',
  server: {
    url: 'https://bosconiago.web.app',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#111214',
  },
};

export default config;
