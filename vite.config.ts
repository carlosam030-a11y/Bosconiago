import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// BosconiaGo se instala en el celular (PWA). Más adelante se arma la APK con Capacitor, igual que la app de mantenimiento.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      includeAssets: ['icono.svg'],
      manifest: {
        name: 'BosconiaGo',
        short_name: 'BosconiaGo',
        description: 'Viajes en moto, motocarro y carro en Bosconia, Cesar',
        lang: 'es',
        theme_color: '#0b5d33',
        background_color: '#0b5d33',
        display: 'standalone',
        orientation: 'portrait',
        start_url: './',
        icons: [{ src: 'icono.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: 'index.html',
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
