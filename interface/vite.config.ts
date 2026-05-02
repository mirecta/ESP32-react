import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react({ jsxRuntime: 'classic' })],
  envPrefix: 'REACT_APP_',
  build: {
    outDir: 'build',
    rollupOptions: {
      output: {
        entryFileNames: `js/[name].[hash:8].js`,
        chunkFileNames: `js/[name].[hash:8].js`,
        assetFileNames: `assets/[name].[hash:8].[ext]`
      }
    }
  },
  server: {
    port: 3000,
    open: true
  }
});
