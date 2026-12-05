import path from 'path';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, '');
  const projectId = env.VITE_FIREBASE_PROJECT_ID || 'demo-afiya';
  const region = env.VITE_FIREBASE_FUNCTIONS_REGION || 'europe-west1';

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
      dedupe: ['react', 'react-dom'],
    },
    root: path.resolve(import.meta.dirname),
    build: {
      // Served by Firebase Hosting (see firebase.json → hosting.public).
      outDir: path.resolve(import.meta.dirname, 'dist'),
      emptyOutDir: true,
    },
    server: {
      port: Number(env.PORT) || 5173,
      // Forward /api calls to the Functions emulator during local development,
      // mirroring the /api/** rewrite Firebase Hosting does in production.
      proxy: {
        '/api': {
          target: `http://127.0.0.1:5001/${projectId}/${region}/api`,
          changeOrigin: true,
        },
      },
    },
  };
});
