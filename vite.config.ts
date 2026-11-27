import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      luxon: path.resolve(import.meta.dirname, 'src/lib/luxon.ts'),
      jspdf: path.resolve(import.meta.dirname, 'src/lib/jspdf.ts'),
    },
  },
});
