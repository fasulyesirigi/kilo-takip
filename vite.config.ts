/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// GitHub Pages: https://<kullanici>.github.io/kilo-takip/
const BASE = '/kilo-takip/';

export default defineConfig({
  base: BASE,
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      // Web Push handler'ı (public/push-sw.js) üretilen sw.js'e eklenir
      workbox: { importScripts: ['push-sw.js'] },
      manifest: {
        name: 'Kilo Takip',
        short_name: 'Kilo Takip',
        description: 'Kişisel kilo, beslenme ve sağlık takibi',
        lang: 'tr',
        theme_color: '#0f766e',
        background_color: '#f6f7f6',
        display: 'standalone',
        start_url: BASE,
        scope: BASE,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'worker/src/**/*.test.ts'],
  },
});
