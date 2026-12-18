// Salvar e carregar a carreira.
// O save fica no IndexedDB, compactado em gzip (cabe muito mais que no localStorage).
// Sem IndexedDB (navegador antigo ou testes no Node), cai para o localStorage.
import { G } from './state.js';
import { SAVE_KEY } from './constants.js';

const DB = 'prancheta', STORE = 'saves', KEY = 'carreira';
/** @type {any} */
let cached = null;
/** @type {string|null} */
let pending = null;
let writing = false;

/** @returns {Promise<IDBDatabase>} */
function idb() {
  return new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') { rej(new Error('sem IndexedDB')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
const canGzip = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

/** Remove dados que só crescem e não servem mais. */
function prune() {
  if (G.inbox.length > 100) G.inbox.length = 100;
  if (G.fin.length > 50) G.fin.splice(0, G.fin.length - 50);
  if (G.news && G.news.length > 40) G.news.length = 40;
  if (G.papers && G.papers.length > 8) G.papers.length = 8;
  for (const id in G.known) if (!G.pl[id] || G.known[id] <= 0) delete G.known[id];
}

export function save() {
  if (!G) return;
  G.t = Date.now();
  prune();
  cached = G;
  pending = JSON.stringify(G);
  flush();
}

async function flush() {
  if (writing || !pending) return;
  writing = true;
  const s = pending;
  pending = null;
  try {
    const gz = canGzip();
    const blob = gz ? await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob() : new Blob([s]);
    const db = await idb();
    await new Promise((res, rej) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put({ blob, gz, t: Date.now() }, KEY);
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    try { localStorage.removeItem(SAVE_KEY); } catch { /* ignora */ }
  } catch {
    try { localStorage.setItem(SAVE_KEY, s); } catch { /* sem armazenamento disponível */ }
  }
  writing = false;
  if (pending) flush();
}

/** Atualiza saves de versões anteriores compatíveis (v3 → v4). @param {any} o */
export function migrate(o) {
  if (o && Array.isArray(o.teams)) o.teams.forEach((/** @type {any} */ t) => { t.base ??= t.rep; });
  if (!o || o.v === 4) return o;
  if (o.v !== 3) return o;
  o.v = 4;
  o.fans ??= 55;
  o.focus ??= 'eq';
  o.setp ??= { ck: null, fk: null, pk: null, mark: 0 };
  o.staff ??= { aux: { n: 'Auxiliar da casa', lvl: 1 }, fis: { n: 'Preparador da casa', lvl: 1 }, ana: { n: 'Analista da casa', lvl: 1 } };
  o.ach ??= [];
  o.papers ??= [];
  o.awards ??= {};
  o.legends ??= [];
  o.euSold ??= [];
  o.nt ??= 0;
  o.ntRec ??= { w: 0, d: 0, l: 0, games: [] };
  o.stats ??= { derbyL: 0, unbeaten: 1, z4at30: 0 };
  o.copinha ??= null;
  o.regional ??= null;
  return o;
}

/** Lê o save (chame uma vez na abertura do jogo). */
export async function loadSaved() {
  try {
    const db = await idb();
    /** @type {any} */
    const rec = await new Promise((res, rej) => {
      const r = db.transaction(STORE).objectStore(STORE).get(KEY);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    if (rec) {
      const txt = rec.gz ? await new Response(rec.blob.stream().pipeThrough(new DecompressionStream('gzip'))).text() : await rec.blob.text();
      cached = migrate(JSON.parse(txt));
      return cached;
    }
  } catch { /* cai para o localStorage */ }
  try { const s = localStorage.getItem(SAVE_KEY); cached = s ? migrate(JSON.parse(s)) : null; } catch { cached = null; }
  return cached;
}

/** Save já carregado (síncrono, depois de loadSaved). */
export const loadLocal = () => cached;

export async function clearSave() {
  cached = null; pending = null;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* ignora */ }
  try { const db = await idb(); db.transaction(STORE, 'readwrite').objectStore(STORE).delete(KEY); } catch { /* ignora */ }
}

/** Save da versão atual. @param {any} o */
export const valid = (o) => !!(o && o.v === 4 && Array.isArray(o.teams) && o.pl && Array.isArray(o.cal) && typeof o.my === 'number');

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
  o = migrate(o);
  if (!valid(o)) throw new Error(o && o.v < 3 ? 'versão antiga' : 'save inválido');
  return o;
}
