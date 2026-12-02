import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  // GitHub Pages serves this project from https://farizoctavy.github.io/deskSetup/
  base: command === 'build' ? '/deskSetup/' : '/',
  build: {
    target: 'esnext',
  },
}));
