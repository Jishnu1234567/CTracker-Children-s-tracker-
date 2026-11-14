import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Big libraries in their own files: they rarely change, so browsers keep them cached.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          if (id.includes('lottie')) return 'lottie';
          if (id.includes('leaflet')) return 'maps';
          if (id.includes('react-bootstrap') || id.includes('@restart') || id.includes('@popperjs')) return 'ui';
          if (/[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/.test(id)) return 'react';
          return 'vendor';
        },
      },
    },
  },
});
