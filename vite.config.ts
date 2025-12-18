import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load env file based on `mode` in the current working directory.
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    plugins: [react()],
    base: './',
    resolve: {
      alias: [
        { find: '@', replacement: '/src' }
      ]
    },
    define: {
      // Expose env variables to the client
      // We must JSON.stringify to ensure they are passed as string literals
      'process.env': {
        API_KEY: JSON.stringify(env.API_KEY || "")
      }
    },
    build: {
      target: 'esnext',
      outDir: 'dist',
      assetsDir: 'assets',
      emptyOutDir: true,
      rollupOptions: {
        external: [
          'pdfjs-dist',
          'exceljs',
          '@google/genai',
          'jspdf'
        ]
      }
    }
  }
})