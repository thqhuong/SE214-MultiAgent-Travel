import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backendTarget = env.VITE_BACKEND_TARGET || 'http://localhost:8000';

  return {
    plugins: [react()],
    // A local preview always uses the loopback API served with its own bundle.
    define: ['fixture', 'loopback'].includes(mode) ? {
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(''),
      'import.meta.env.VITE_DEFAULT_DATA_SOURCE': JSON.stringify('backend'),
      'import.meta.env.VITE_USE_MOCK': JSON.stringify('false'),
    } : undefined,
    server: {
      port: 3000,
      open: false,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: false,
        },
      },
    },
  };
});
