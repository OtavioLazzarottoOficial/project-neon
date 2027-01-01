import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { brand } from './src/config/brand.ts'

/** Troca %APP_NAME% e %APP_COLOR% no index.html pelos valores de src/config/brand.ts. */
function brandHtml(): Plugin {
  return {
    name: 'brand-html',
    transformIndexHtml: (html) => html.replaceAll('%APP_NAME%', brand.name).replaceAll('%APP_COLOR%', brand.primaryHex),
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // O plugin do TanStack Router precisa vir antes do plugin do React
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
      routesDirectory: './src/app/routes',
      generatedRouteTree: './src/app/routeTree.gen.ts',
    }),
    react(),
    tailwindcss(),
    brandHtml(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    // Em desenvolvimento, /api/* vai para o backend: sem CORS e sem URL fixa no código
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (url) => url.replace(/^\/api/, ''),
      },
    },
  },
})
