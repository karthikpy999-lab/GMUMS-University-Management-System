import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_API_TARGET || 'http://localhost:8080';

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/api': {
          target,
          changeOrigin: true,
          configure(proxy) {
            proxy.on('error', (error, request, response) => {
              console.error(`[api-proxy] ${request.url} -> ${target}: ${error.message}`);
              if (!response.headersSent && !response.writableEnded) {
                response.writeHead(502, { 'Content-Type': 'application/json' });
                response.end(JSON.stringify({ success: false, message: `Backend unreachable at ${target}` }));
              }
            });
          },
        },
      },
    },
  };
});
