import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Expose on network
    port: 5173, // Optional: specify port
    // Security headers for development server
    headers: {
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'X-XSS-Protection': '1; mode=block',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    }
  },
  build: {
    sourcemap: false, // Prevents exposing .jsx source code in production console
    minify: 'terser', // Highest level of minification
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[hash].js', // Fully scrambled names
        chunkFileNames: 'assets/z-[hash].js',
        assetFileNames: 'assets/[hash][extname]',
        manualChunks(id) {
          if (id.includes('node_modules/@tensorflow/tfjs-core')) return 'tensorflow-core';
          if (id.includes('node_modules/@tensorflow/tfjs-converter')) return 'tensorflow-converter';
          if (id.includes('node_modules/@tensorflow/tfjs-backend')) return 'tensorflow-backend';
          if (id.includes('node_modules/@tensorflow')) return 'tensorflow';
          if (id.includes('node_modules/jspdf') || id.includes('jspdf-autotable')) return 'pdf-export';
        }
      }
    }
  }
})
