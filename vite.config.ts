import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: mode === 'single' ? [viteSingleFile()] : [],
  build: { assetsInlineLimit: mode === 'single' ? 100000000 : 4096, chunkSizeWarningLimit: 4000 },
  server: { port: 5199 }
}));
