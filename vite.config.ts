import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { noticePlugins } from './notices.ts'

const notices = noticePlugins()

export default defineConfig({
  base: process.env.OMNITOOL_PAGES === 'true' ? '/OmniTool/' : '/',
  worker: { plugins: notices.worker },
  plugins: [
    notices.app,
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'OmniTool',
        short_name: 'OmniTool',
        theme_color: '#121416',
        background_color: '#121416',
        icons: [{ src: 'omni.svg', sizes: 'any', type: 'image/svg+xml' }],
      },
      workbox: { globPatterns: ['**/*.{js,css,html,svg,txt}'] },
    }),
  ],
})
