// Ponto de entrada: carrega o save (se houver) e registra o service worker.
import { G, setG } from './core/state.js';
import { loadLocal, valid } from './core/save.js';
import { U, render } from './ui/common.js';
import { showFired } from './ui/season.js';

const saved = loadLocal();
if (valid(saved)) {
  setG(saved);
  U.view = 'home';
}
render();
if (G && G.fired) showFired();

// PWA: só no build de produção (no modo dev o cache atrapalharia).
const env = /** @type {any} */ (import.meta).env;
if ('serviceWorker' in navigator && env && env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
