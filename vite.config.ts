import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  base: mode === 'admin' ? '/admin/' : '/',
  resolve: {
    alias: {
      '@app': '/src/app',
      '@pages': '/src/pages',
      '@features': '/src/features',
      '@shared': '/src/shared',
      '@assets': '/src/assets',
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    mode === 'admin' && {
      name: 'admin-title',
      transformIndexHtml: html => html.replace('Apex L3 · Симулятор', 'Apex L3 · Администрирование'),
    },
  ],
  server: {
    host: '0.0.0.0',
  },
}));
