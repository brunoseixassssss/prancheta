// Salvar e carregar a carreira (localStorage + arquivo).
import { G } from './state.js';
import { SAVE_KEY } from './constants.js';

export function save() {
  if (!G) return;
  G.t = Date.now();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(G)); } catch { /* armazenamento cheio ou bloqueado */ }
}

export function loadLocal() {
  try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}

export function clearSave() {
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignora */ }
}

export const valid = (o) => !!(o && Array.isArray(o.teams) && o.pl && Array.isArray(o.fx) && typeof o.my === 'number');

/** Baixa o save como arquivo .json. */
export function exportSave() {
  const blob = new Blob([JSON.stringify(G)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `prancheta-${G.teams[G.my].s.toLowerCase()}-${G.season}-r${G.r + 1}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Aceita o JSON do save ou o código em base64 da versão antiga (artefato). */
export function parseSave(text) {
  text = text.trim();
  let o;
  try { o = JSON.parse(text); } catch { o = JSON.parse(decodeURIComponent(escape(atob(text)))); }
  if (!valid(o)) throw new Error('save inválido');
  return o;
}
