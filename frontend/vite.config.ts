import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: Object.fromEntries(['/auth', '/chats', '/connect', '/upload', '/download', '/room_files'].map(path => [path, {
      target: process.env.RIFT_BACKEND_URL || 'http://localhost:8080',
      ws: true,
      changeOrigin: true,
    }])),
  },
});
