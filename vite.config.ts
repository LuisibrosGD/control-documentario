import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: 'client',
  plugins: [react(), tailwindcss(), viteSingleFile()],
  build: { outDir: '../dist', emptyOutDir: false },
});
