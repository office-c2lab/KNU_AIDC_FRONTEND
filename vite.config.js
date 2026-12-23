import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'SSH_BACKEND_');
  const backend = new URL(env.SSH_BACKEND_URL || 'http://127.0.0.1:8000');
  const useNginxProxy = env.SSH_BACKEND_NGINX === 'true';
  if (!['http:', 'https:'].includes(backend.protocol)) {
    throw new Error('SSH_BACKEND_URL에는 HTTP 또는 HTTPS 주소를 사용하세요.');
  }
  const websocketBackend = new URL(backend.origin);
  websocketBackend.protocol = backend.protocol === 'https:' ? 'wss:' : 'ws:';

  return {
    plugins: [react()],
    server: {
      host: useNginxProxy ? '127.0.0.1' : '0.0.0.0',
      port: 5173,
      strictPort: true,
      proxy: {
        '/ssh': { target: backend.origin, changeOrigin: true },
        '/ws/ssh': {
          target: websocketBackend.origin,
          ws: true,
          changeOrigin: true,
          bypass(request) {
            if (!useNginxProxy) return;

            const { host, origin } = request.headers;
            if (
              !/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host ?? '') ||
              origin !== `http://${host}`
            ) {
              return false;
            }

            // nginx expects the WebSocket Origin to match the upstream Host.
            request.headers.origin = backend.origin;
          },
        },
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
