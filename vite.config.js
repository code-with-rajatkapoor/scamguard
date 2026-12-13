import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'robots.txt', 'poster-qr.png'],
      manifest: {
        name: 'ScamGuard - Anti-Scam Detector',
        short_name: 'ScamGuard',
        description: 'Detect phishing attempts, online scams, and fraudulent messages',
        theme_color: '#d4af37',
        background_color: '#0a0a14',
        display: 'standalone',
        orientation: 'portrait-primary',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-icon.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
        // Android "Share to ScamGuard": the text and the link arrive as query
        // parameters on the app URL, which src/lib/shareTarget.ts reads.
        share_target: {
          action: '/',
          method: 'GET',
          // Chromium logs a manifest warning when enctype is missing. For GET
          // the only valid value is the default x-www-form-urlencoded.
          enctype: 'application/x-www-form-urlencoded',
          params: {
            title: 'share_title',
            text: 'share_text',
            url: 'share_url',
          },
        },
      },
    }),
  ],
  resolve: {
    alias: {
      '@': `${process.cwd()}/src`,
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
