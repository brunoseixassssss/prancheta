import { defineConfig } from 'vite';

// base './' gera caminhos relativos: o build funciona no GitHub Pages
// (que publica em /nome-do-repo/) e em qualquer hospedagem estática.
export default defineConfig({
  base: './',
  build: { target: 'es2020' },
});
