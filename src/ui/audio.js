// Som de estádio sintetizado (Web Audio) e narração falada (Web Speech API, pt-BR).
// Nada é baixado: o ruído da torcida, o apito e o grito de gol são gerados na hora.

const PREF = 'prancheta-som';
/** @type {{som:boolean, voz:boolean, radio:boolean}} */
export const AU = (() => {
  try { return { som: false, voz: false, radio: false, ...JSON.parse(localStorage.getItem(PREF) || '{}') }; } catch { return { som: false, voz: false, radio: false }; }
})();
export function savePrefs() { try { localStorage.setItem(PREF, JSON.stringify(AU)); } catch { /* sem armazenamento */ } }

/** @type {AudioContext|null} */
let ctx = null;
/** @type {GainNode|null} */
let crowdGain = null;
/** @type {BiquadFilterNode|null} */
let crowdFilter = null;
/** @type {AudioBufferSourceNode|null} */
let crowdSrc = null;

function noiseBuffer(ac, secs = 3) {
  const b = ac.createBuffer(1, ac.sampleRate * secs, ac.sampleRate);
  const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; d[i] = last * 3.2; }
  return b;
}

function ac() {
  if (!ctx) {
    const C = /** @type {any} */ (window).AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!C) return null;
    ctx = /** @type {AudioContext} */ (new C());
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

/** Liga o burburinho da torcida. @param {number} fill ocupação do estádio 0–1 */
export function crowdStart(fill) {
  if (!AU.som) return;
  const a = ac();
  if (!a || crowdSrc) return;
  crowdSrc = a.createBufferSource();
  crowdSrc.buffer = noiseBuffer(a);
  crowdSrc.loop = true;
  crowdFilter = a.createBiquadFilter();
  crowdFilter.type = 'bandpass'; crowdFilter.frequency.value = 520; crowdFilter.Q.value = 0.6;
  crowdGain = a.createGain();
  crowdGain.gain.value = 0.05 + 0.12 * fill;
  crowdSrc.connect(crowdFilter).connect(crowdGain).connect(a.destination);
  crowdSrc.start();
}
export function crowdStop() {
  try { if (crowdSrc) crowdSrc.stop(); } catch { /* já parado */ }
  crowdSrc = null; crowdGain = null; crowdFilter = null;
}
/** Tensão da torcida (-1 a 1) segue a pressão em campo. @param {number} v @param {number} fill */
export function crowdMood(v, fill) {
  if (!ctx || !crowdGain || !crowdFilter) return;
  const t = ctx.currentTime;
  crowdGain.gain.setTargetAtTime((0.05 + 0.12 * fill) * (1 + Math.abs(v) * 0.6), t, 0.6);
  crowdFilter.frequency.setTargetAtTime(480 + Math.abs(v) * 260, t, 0.6);
}

/** Apito do árbitro. @param {number} [n] número de silvos */
export function whistle(n = 1) {
  if (!AU.som) return;
  const a = ac();
  if (!a) return;
  for (let k = 0; k < n; k++) {
    const t0 = a.currentTime + k * 0.45;
    const o = a.createOscillator(), lfo = a.createOscillator(), lg = a.createGain(), g = a.createGain();
    o.frequency.value = 2900; lfo.frequency.value = 38; lg.gain.value = 120;
    lfo.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.08, t0 + 0.02);
    g.gain.setValueAtTime(0.08, t0 + (k === n - 1 ? 0.7 : 0.3)); g.gain.linearRampToValueAtTime(0, t0 + (k === n - 1 ? 0.8 : 0.36));
    o.connect(g).connect(a.destination);
    o.start(t0); lfo.start(t0); o.stop(t0 + 0.9); lfo.stop(t0 + 0.9);
  }
}

/** Explosão da torcida (gol) ou lamento (chance perdida). @param {'gol'|'uh'} kind @param {boolean} [home] */
export function roar(kind, home = true) {
  if (!AU.som) return;
  const a = ac();
  if (!a) return;
  const s = a.createBufferSource();
  s.buffer = noiseBuffer(a, kind === 'gol' ? 5 : 2);
  const f = a.createBiquadFilter();
  f.type = 'bandpass'; f.Q.value = 0.8;
  const g = a.createGain();
  const t = a.currentTime;
  const peak = kind === 'gol' ? (home ? 0.7 : 0.25) : 0.25;
  f.frequency.setValueAtTime(kind === 'gol' ? 700 : 900, t);
  f.frequency.linearRampToValueAtTime(kind === 'gol' ? 1100 : 500, t + (kind === 'gol' ? 1.2 : 1));
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.25);
  g.gain.exponentialRampToValueAtTime(0.001, t + (kind === 'gol' ? 4.5 : 1.6));
  s.connect(f).connect(g).connect(a.destination);
  s.start(t); s.stop(t + 5);
}

/* ---------- narração ---------- */
/** @type {SpeechSynthesisVoice|null} */
let voice = null;
function pickVoice() {
  if (voice || typeof speechSynthesis === 'undefined') return voice;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => v.lang === 'pt-BR') || vs.find((v) => v.lang && v.lang.startsWith('pt')) || null;
  return voice;
}
export const canSpeak = () => typeof speechSynthesis !== 'undefined';

/** Fala um lance. Gols interrompem a fila. @param {string} text @param {{urgent?:boolean, excited?:boolean}} [o] */
export function say(text, o = {}) {
  if (!AU.voz || !canSpeak()) return;
  if (o.urgent) speechSynthesis.cancel();
  else if (speechSynthesis.pending) return; // não acumula fila: a partida anda mais rápido que a fala
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'pt-BR';
  const v = pickVoice();
  if (v) u.voice = v;
  u.rate = o.excited ? 1.25 : 1.08;
  u.pitch = o.excited ? 1.25 : 1;
  speechSynthesis.speak(u);
}
export function hush() { if (canSpeak()) speechSynthesis.cancel(); }

/** Narração no estilo do rádio brasileiro. @param {any} e evento do motor @param {string} team */
export function radioLine(e, team) {
  if (e.k === 'goal') return `Gooooooool! Gol do ${team}! ${e.tx.replace(/^GOL do [^!]+! /, '')}`;
  return e.tx;
}
