// Funções utilitárias sem dependências do estado do jogo.

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => document.querySelectorAll(s);

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export const rnd = Math.random;
export const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const pick = (a) => a[Math.floor(rnd() * a.length)];

/** Número aleatório com distribuição normal (média 0, desvio 1). */
export function gauss() {
  let u = 0, v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Sorteia um item da lista com peso dado por wf(item). */
export function wpick(arr, wf) {
  let t = 0;
  const w = arr.map((x) => { const v = Math.max(0, wf(x)); t += v; return v; });
  let r = rnd() * t;
  for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; }
  return arr[arr.length - 1];
}

export function money(v) {
  const a = Math.abs(v), s = v < 0 ? '-' : '';
  if (a >= 1e6) return s + 'R$ ' + (a / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace('.', ',') + ' mi';
  if (a >= 1e3) return s + 'R$ ' + Math.round(a / 1e3) + ' mil';
  return s + 'R$ ' + Math.round(a);
}

/** "Lucas Silva" -> "L. Silva" */
export const short = (n) => {
  const p = String(n).split(' ');
  return p.length > 1 ? p[0][0] + '. ' + p.slice(1).join(' ') : n;
};

export function toast(t) {
  const d = document.createElement('div');
  d.className = 'toast';
  d.textContent = t;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3200);
}
