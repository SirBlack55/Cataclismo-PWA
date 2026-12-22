// Todo el sonido se sintetiza en el momento (salvo los gritos, que vienen de la PokéAPI).
import { reloj, az, lim } from './reloj.js';
let ac, sal, fil, rev, rui, bus, mus; const gritos = new Map();
const on = { sonido: true, musica: true };
const G = (v, d = sal) => { const g = ac.createGain(); g.gain.value = v; g.connect(d); return g; };
function osc(tipo, f0, f1, dur, vol, { d = bus, t = 0, at = .005, q } = {}) { if (!ac) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = G(0, d); o.type = tipo; o.frequency.setValueAtTime(Math.max(20, f0), T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + dur); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(vol, T + at); g.gain.exponentialRampToValueAtTime(.0001, T + dur); o.connect(g); o.start(T); o.stop(T + dur + .02); return o; }
function ruido(tipo, f0, f1, dur, vol, { d = bus, t = 0, at = .005, q = 1, vel = 1 } = {}) { if (!ac) return; const T = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = G(0, d); s.buffer = rui; s.loop = true; s.playbackRate.value = vel; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(Math.max(30, f0), T); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + dur); g.gain.setValueAtTime(.0001, T); g.gain.linearRampToValueAtTime(vol, T + at); g.gain.exponentialRampToValueAtTime(.0001, T + dur); s.connect(b); b.connect(g); s.start(T, Math.random() * 1.5); s.stop(T + dur + .02); }
const listo = f => (...a) => { if (ac && on.sonido) try { f(...a); } catch { /* el sonido nunca para el juego */ } };
export const son = {
  on,
  desbloquea() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const K = window.AudioContext || window.webkitAudioContext; if (!K) return; ac = new K({ latencyHint: 'interactive' });
    const co = ac.createDynamicsCompressor(); co.threshold.value = -14; co.ratio.value = 5; co.connect(ac.destination); fil = ac.createBiquadFilter(); fil.type = 'lowpass'; fil.frequency.value = 18000; fil.connect(co); sal = G(.8, fil);
    rui = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rui.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    rev = ac.createConvolver(); const ir = ac.createBuffer(2, ac.sampleRate * 1.7, ac.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3; } rev.buffer = ir; rev.connect(G(.22)); bus = G(1); bus.connect(rev); mus = G(on.musica ? .26 : 0, co);
    if (ac.state !== 'running') ac.resume();
  },
  paso() { if (!ac) return; const f = reloj.escala < .1 ? 900 : reloj.escala < .7 ? 1500 : 18000; fil.frequency.setTargetAtTime(f, ac.currentTime, .05); },
  ui: listo((t = 0) => { osc('square', 520 + t * 180, 760 + t * 180, .06, .06); }),
  confirma: listo(() => { osc('square', 440, 440, .07, .07); osc('square', 880, 880, .14, .08, { t: .06 }); ruido('highpass', 4000, 9000, .15, .05); }),
  golpe: listo((f = 1) => { osc('sine', 190, 38, .22 + .1 * f, .8); osc('triangle', 340, 60, .1, .4); ruido('lowpass', 3800, 200, .16, .7); ruido('bandpass', 1900, 700, .07, .6, { q: 2 }); }),
  explosion: listo((f = 1) => { osc('sine', 120, 24, .7 + f * .5, .95); osc('sawtooth', 70, 22, .5 + f * .4, .28); ruido('lowpass', 2600 + 900 * f, 60, .8 + f * .7, .95); ruido('highpass', 2500, 900, .18, .35); }),
  silbido: listo((f = 1, d = .35) => { ruido('bandpass', 500, 2600 * f, d, .4, { q: 1.4, at: d * .55 }); }),
  corte: listo(() => { ruido('highpass', 6500, 1800, .16, .5); osc('sawtooth', 2600, 500, .12, .12); osc('triangle', 4200, 3000, .28, .07, { t: .03 }); }),
  carga: listo((d = .7) => { osc('sawtooth', 70, 420, d, .13, { at: d * .8 }); osc('sine', 140, 1300, d, .16, { at: d * .85 }); ruido('bandpass', 300, 3600, d, .16, { at: d * .85, q: 3 }); }),
  rayo: listo((d = .8, t = 1) => { osc('sawtooth', 210 * t, 150 * t, d, .2, { at: .03 }); osc('sawtooth', 213 * t, 154 * t, d, .2, { at: .03 }); osc('square', 104 * t, 70 * t, d, .16); ruido('bandpass', 1300 * t, 700 * t, d, .5, { q: .7, at: .03 }); }),
  fuego: listo((d = .8) => { ruido('lowpass', 900, 420, d, .85, { at: .06 }); ruido('bandpass', 2600, 1200, d, .25, { vel: .5, q: .6 }); osc('sine', 80, 50, d, .4); }),
  agua: listo((d = .8) => { ruido('bandpass', 700, 1700, d, .7, { q: .5, at: .05 }); ruido('highpass', 3200, 5000, d, .2, { at: .1 }); osc('sine', 260, 90, d, .18); }),
  trueno: listo((f = 1) => { ruido('highpass', 3000, 700, .12, .9); osc('sawtooth', 1700, 60, .16, .35); ruido('lowpass', 1700, 70, 1.1 * f, .95, { t: .02 }); osc('sine', 80, 26, .9 * f, .7, { t: .02 }); }),
  zumbido: listo((d = .5) => { for (let i = 0; i < d * 22; i++) { osc('square', az(900, 3200), az(100, 600), .035, .1, { t: i / 22 + az(0, .02) }); } }),
  hielo: listo((d = .5) => { for (let i = 0; i < 9; i++) osc('triangle', az(2200, 5200), az(2000, 4200), .22, .06, { t: i * d / 9 }); ruido('highpass', 7000, 4000, d, .16); }),
  cristal: listo(() => { for (let i = 0; i < 14; i++) osc('triangle', az(2400, 7000), az(1800, 5000), az(.1, .5), .09, { t: az(0, .16) }); ruido('highpass', 5000, 2500, .3, .5); }),
  viento: listo((d = 1) => { ruido('bandpass', 420, 1100, d, .7, { q: 1.6, at: d * .4 }); ruido('bandpass', 900, 500, d, .3, { q: 3, at: d * .3 }); }),
  campana: listo(() => { [1046, 1318, 1568, 2093, 2637].forEach((f, i) => osc('sine', f, f, .8, .1, { t: i * .05 })); }),
  oscuro: listo((d = .9) => { osc('sawtooth', 58, 36, d, .32, { at: d * .3 }); osc('sine', 340, 60, d, .24, { at: .1 }); ruido('lowpass', 420, 120, d, .5, { at: d * .4 }); }),
  tierra: listo((d = .9) => { ruido('lowpass', 260, 70, d, 1, { at: .04, vel: .6 }); osc('sine', 52, 30, d, .8); for (let i = 0; i < 6; i++) ruido('bandpass', az(300, 900), 200, .09, .4, { t: az(0, d) }); }),
  psique: listo((d = .8) => { [0, 5, 9].forEach(i => osc('sine', 300 * 2 ** (i / 12), 620 * 2 ** (i / 12), d, .12, { at: d * .5 })); osc('triangle', 1900, 380, d, .07); }),
  perfecto: listo(() => { osc('square', 1318, 1318, .07, .1); osc('square', 1976, 1976, .22, .11, { t: .06 }); ruido('highpass', 8000, 11000, .2, .12); }),
  bien: listo(() => { osc('square', 988, 988, .12, .08); }),
  fallo: listo(() => { osc('square', 170, 110, .16, .08); }),
  definitiva: listo(() => { osc('sawtooth', 110, 880, .55, .22, { at: .45 }); ruido('bandpass', 400, 6000, .6, .5, { at: .5, q: 1 }); osc('sine', 55, 30, 1.2, .7, { t: .55 }); ruido('highpass', 3000, 8000, .8, .3, { t: .55 }); }),
  victoria: listo(() => { [[523, 0], [659, .12], [784, .24], [1046, .36], [784, .54], [1046, .66], [1318, .84]].forEach(([f, t]) => { osc('square', f, f, .26, .1, { t }); osc('triangle', f / 2, f / 2, .3, .14, { t }); }); }),
  async cargaGrito(url) { if (!url || gritos.has(url)) return; gritos.set(url, null); try { const b = await (await fetch(url)).arrayBuffer(); gritos.set(url, b); } catch { gritos.delete(url); } },
  async grito(url, { tono = 1, vol = .55 } = {}) { if (!ac || !on.sonido) return; let b = gritos.get(url); if (!b) return; try { if (b instanceof ArrayBuffer) { b = await ac.decodeAudioData(b.slice(0)); gritos.set(url, b); } const s = ac.createBufferSource(); s.buffer = b; s.playbackRate.value = tono; s.connect(G(vol, bus)); s.start(); } catch { /* algunos iPhone antiguos no leen OGG */ } },
  /* --- música: batería, bajo y acordes que suben con la emoción --- */
  musica(modo) { this._m = modo; if (!ac || this._mt) return; this._p = 0; this._nx = ac.currentTime + .1; this._mt = setInterval(() => this._sec(), 60); },
  callaMusica() { clearInterval(this._mt); this._mt = 0; },
  volMusica(v) { on.musica = v; if (mus) mus.gain.setTargetAtTime(v ? .26 : 0, ac.currentTime, .1); },
  tension: 0,
  _sec() {
    if (document.hidden) { this._nx = ac.currentTime + .1; return; } const bpm = this._m === 'menu' ? 104 : 156 + this.tension * 12, s16 = 60 / bpm / 4;
    while (this._nx < ac.currentTime + .16) {
      const p = this._p++, b = p % 16, c = (p / 16 | 0) % 8, t = this._nx - ac.currentTime, raiz = [45, 45, 41, 43, 45, 48, 41, 40][c], hz = n => 440 * 2 ** ((n - 69) / 12), o = { d: mus, t }; this._nx += s16;
      if (!on.musica) continue; const bat = this._m !== 'menu';
      if (bat) { if (b % 4 === 0 || (b === 10 && c % 2)) osc('sine', 150, 42, .16, 1, o); if (b % 8 === 4) { ruido('highpass', 1800, 900, .13, .7, o); osc('triangle', 240, 130, .1, .4, o); } if (b % 2 === 0) ruido('highpass', 8500, 9000, .035, b % 4 === 2 ? .35 : .16, o); if (c === 7 && b > 11) osc('triangle', 260 - b * 9, 90, .12, .6, o); }
      if (bat ? b % 2 === 0 || b === 7 : b % 8 === 0) osc('sawtooth', hz(raiz - 12), hz(raiz - 12), bat ? .11 : .5, .36, o);
      if (bat ? [0, 3, 6, 11].includes(b) : b === 4) [0, 7, c === 7 ? 4 : 3, 12].forEach(i => osc('square', hz(raiz + 12 + i), hz(raiz + 12 + i), bat ? .13 : .4, .07, o));
      if ((bat && (this.tension > .4 || c > 3)) || (!bat && b % 4 === 2)) { const m = [12, 15, 19, 24, 22, 19, 15, 19, 12, 15, 19, 27, 24, 22, 19, 15][(p * 5 + c) % 16]; if (b % (bat ? 2 : 4) === (bat ? 0 : 2)) osc('triangle', hz(raiz + 12 + m), hz(raiz + 12 + m), .15, .16, o); }
    }
  },
};
