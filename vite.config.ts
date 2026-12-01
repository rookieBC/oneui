import path from 'node:path'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // 子路径部署（GitHub Pages 的 /oneui/）用 BASE_PATH 覆盖，本地与 mihomo external-ui 保持根路径
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: {
    host: true,
    // 5188 而非 Vite 默认的 5173：5173 常被其它 Electron / Vite 项目占用，
    // 撞端口时双方都会静默串页。strictPort 让冲突直接报错。
    port: 5188,
    strictPort: true,
  },
  preview: {
    host: true,
    port: 4188,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
  },
})
