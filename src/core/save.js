// Salvar e carregar a carreira (localStorage + arquivo).
import { G } from './state.js';
import { SAVE_KEY } from './constants.js';

export function save() {
  if (!G) return;
  G.t = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch { /* armazenamento cheio, bloqueado ou fora do navegador */ }
}

export function loadLocal() {
  try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignora */ }
}

/** Save da versão atual (v3). @param {any} o */
export const valid = (o) => !!(o && o.v === 3 && Array.isArray(o.teams) && o.pl && Array.isArray(o.cal) && typeof o.my === 'number');

/** Há um save de versão anterior, incompatível? */
export function hasOldSave() {
  try { return !!(localStorage.getItem('prancheta-carreira-v1')); } catch { return false; }
}

/** Baixa um objeto como arquivo .json. @param {any} obj @param {string} name */
export function download(obj, name) {
  const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export const exportSave = () => download(G, `prancheta-${G.teams[G.my].s.toLowerCase()}-${G.season}-r${G.lp + 1}.json`);

/** Aceita o JSON do save (ou o código em base64). @param {string} text */
export function parseSave(text) {
  text = text.trim();
  let o;
  try { o = JSON.parse(text); } catch { o = JSON.parse(decodeURIComponent(escape(atob(text)))); }
  if (!valid(o)) throw new Error(o && o.v !== 3 ? 'versão antiga' : 'save inválido');
  return o;
}
