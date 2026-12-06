import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@instinct/files': path.resolve(__dirname, 'src/instinct-files.tsx') } },
  base: './',
  build: {
    outDir: 'dist-apk',
    target: 'es2017',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'app.js',
        assetFileNames: 'app.[ext]',
        chunkFileNames: 'app.[ext]',
      },
    },
  },
});
