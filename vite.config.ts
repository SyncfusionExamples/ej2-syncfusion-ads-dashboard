import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build:single` inlines everything into one HTML file (handy for sharing a preview).
export default defineConfig(({ mode }) => ({
  // Served from a sub-path (Google Load Balancer -> Azure App Service); single-file preview stays relative.
  base: mode === 'single' ? './' : '/ej2-syncfusion-ads-dashboard/',
  plugins: [react(), ...(mode === 'single' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'single' ? 'dist-single' : 'dist',
    chunkSizeWarningLimit: 4000,
  },
}));
