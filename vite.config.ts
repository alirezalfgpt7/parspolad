import laravel from 'laravel-vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { createHash } from 'node:crypto';
import { copyFileSync, readFileSync } from 'node:fs';
import path from 'path';
import { defineConfig } from 'vite';

const pwaAssetManifestEntries = [
  { file: 'pwa-192x192.png', url: '/pwa-192x192.png?v=20261208' },
  { file: 'pwa-512x512.png', url: '/pwa-512x512.png?v=20261208' },
  { file: 'pwa-maskable-512x512.png', url: '/pwa-maskable-512x512.png?v=20261208' },
  { file: 'apple-touch-icon.png', url: '/apple-touch-icon.png?v=20261208' },
  { file: 'icon.svg', url: '/icon.svg?v=20261208' },
].map(({ file, url }) => ({
  url,
  revision: createHash('sha256')
    .update(readFileSync(path.resolve(import.meta.dirname, 'public', file)))
    .digest('hex'),
}));

const offlinePagePlugin = {
  name: 'portal-offline-page',
  apply: 'build' as const,
  generateBundle(this: { emitFile: (asset: { type: 'asset'; fileName: string; source: string }) => void }) {
    this.emitFile({
      type: 'asset',
      fileName: 'offline.html',
      source: readFileSync(path.resolve(import.meta.dirname, 'resources/pwa/offline.html'), 'utf8'),
    });
  },
  writeBundle() {
    copyFileSync(
      path.resolve(import.meta.dirname, 'resources/pwa/offline.html'),
      path.resolve(import.meta.dirname, 'public/offline.html'),
    );
  },
};

export default defineConfig({
  base: '/build/',
  publicDir: false,
  plugins: [
    laravel({
      input: ['resources/js/main.tsx'],
      refresh: true,
    }),
    react(),
    tailwindcss(),
    offlinePagePlugin,
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false,
      base: '/',
      buildBase: '/build/',
      filename: '../sw.js',
      scope: '/',
      manifest: {
        id: '/',
        name: 'پارس پولاد آقایی',
        short_name: 'پارس پولاد',
        description: 'پارس پولاد آقایی؛ طراحی و تأمین تجهیزات صنعت نفت، گاز و پتروشیمی.',
        theme_color: '#B91C1C',
        background_color: '#F8FAFC',
        display_override: ['fullscreen', 'standalone'],
        display: 'standalone',
        dir: 'rtl',
        lang: 'fa',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/pwa-192x192.png?v=20261208',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512x512.png?v=20261208',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-maskable-512x512.png?v=20261208',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,gif,woff,woff2}'],
        modifyURLPrefix: { 'assets/': '/build/assets/' },
        navigateFallback: null,
        additionalManifestEntries: pwaAssetManifestEntries,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: ({ request, url }) =>
              request.mode === 'navigate' && url.origin === self.location.origin,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'html-pages-v1',
              networkTimeoutSeconds: 3,
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 7 * 24 * 60 * 60,
                purgeOnQuotaError: true,
              },
              precacheFallback: { fallbackURL: '/offline.html' },
            },
          },
          {
            // Uploaded media is immutable by UUID; other public media may be replaced.
            urlPattern: ({ url }) =>
              url.origin === self.location.origin
              && /^\/(?:storage|images)\//.test(url.pathname)
              && /\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'public-media-immutable-images-v1',
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 60,
                maxAgeSeconds: 30 * 24 * 60 * 60,
                purgeOnQuotaError: true,
              },
            },
          },
          {
            urlPattern: ({ url }) =>
              url.origin === self.location.origin
              && /^\/(?:storage|images)\//.test(url.pathname)
              && /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'public-media-images-v1',
              networkTimeoutSeconds: 3,
              fetchOptions: { cache: 'no-cache' },
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 40,
                maxAgeSeconds: 30 * 24 * 60 * 60,
                purgeOnQuotaError: true,
              },
            },
          },
          {
            // Cache full video responses by UUID to serve subsequent Range requests safely.
            urlPattern: ({ url }) =>
              url.origin === self.location.origin
              && /^\/(?:storage|images)\//.test(url.pathname)
              && /\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:mp4|webm|ogv|ogg)$/i.test(url.pathname),
            handler: 'CacheFirst',
            options: {
              cacheName: 'public-media-immutable-videos-v1',
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 7 * 24 * 60 * 60,
                purgeOnQuotaError: true,
              },
              rangeRequests: true,
            },
          },
          {
            urlPattern: ({ url }) =>
              url.origin === self.location.origin
              && /^\/(?:storage|images)\//.test(url.pathname)
              && /\.(?:mp4|webm|ogv|ogg)$/i.test(url.pathname),
            handler: 'NetworkFirst',
            options: {
              cacheName: 'public-media-videos-v1',
              networkTimeoutSeconds: 3,
              fetchOptions: { cache: 'no-cache' },
              cacheableResponse: { statuses: [200] },
              expiration: {
                maxEntries: 2,
                maxAgeSeconds: 7 * 24 * 60 * 60,
                purgeOnQuotaError: true,
              },
              rangeRequests: true,
            },
          },
        ],
      },
      devOptions: {
        enabled: false,
        type: 'module',
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'resources/js'),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
