import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // GitHub Pages 等子路径部署时由 CI 注入 BASE_PATH(如 /pet-health-keeper/)
  base: process.env.BASE_PATH || '/',
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['assets/hero-cat-poster.jpg', 'assets/empty-cat.jpg'],
      manifest: {
        name: '宠物健康管家',
        short_name: '宠物健康',
        description: '帮你把猫咪的疫苗、驱虫、用药管明白',
        lang: 'zh-CN',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#faf6ef',
        theme_color: '#faf6ef',
        icons: [
          { src: 'assets/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'assets/pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'assets/pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2}'],
        // 视频不预缓存(体积大),首次播放后走运行时缓存,离线依然可用
        globIgnores: ['**/hero-cat.{mp4,webm}'],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/hero-cat\.(mp4|webm)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'hero-video',
              rangeRequests: true,
              expiration: { maxEntries: 2 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
