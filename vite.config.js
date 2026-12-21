import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'SSH_BACKEND_URL');
  const backend = new URL(env.SSH_BACKEND_URL || 'http://127.0.0.1:8000');
  if (!['http:', 'https:'].includes(backend.protocol)) {
    throw new Error('SSH_BACKEND_URL에는 HTTP 또는 HTTPS 주소를 사용하세요.');
  }
  const websocketBackend = new URL(backend.origin);
  websocketBackend.protocol = backend.protocol === 'https:' ? 'wss:' : 'ws:';

  return {
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      proxy: {
        '/ssh': { target: backend.origin, changeOrigin: true },
        '/ws/ssh': { target: websocketBackend.origin, ws: true, changeOrigin: true },
      },
    },
    resolve: {
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      alias: {
        '@': path.resolve('./src'),
      },
    },
  };
});
