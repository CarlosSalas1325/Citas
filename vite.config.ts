import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // By default Vite only exposes VITE_-prefixed variables to client code, so
  // import.meta.env.GOOGLE_CLIENT_ID would be undefined and Google Sign-In would silently
  // disappear. Allowing the GOOGLE_ prefix keeps the unprefixed name working in the bundle.
  //
  // Everything listed here is embedded in the JS shipped to browsers — only ever add
  // prefixes for values that are safe to be public. GOOGLE_CLIENT_ID is public by design;
  // GOOGLE_CLIENT_SECRET must never be exposed, and lives only in the backend.
  envPrefix: ['VITE_', 'GOOGLE_CLIENT_ID'],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
});
