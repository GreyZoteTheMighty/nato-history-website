import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves the site from a sub-path; relative asset URLs work there and locally.
// Four pages: the story (index.html) and the Text version, Glossary and Bibliography.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    sourcemap: true,
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'index.html'),
        text: resolve(__dirname, 'text.html'),
        glossary: resolve(__dirname, 'glossary.html'),
        bibliography: resolve(__dirname, 'bibliography.html'),
      },
    },
  },
});
