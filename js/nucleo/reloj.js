// Reloj del juego: cámara lenta, congelados de impacto y esperas en "tiempo de juego".
export const suave = {
  lin: k => k,
  sal: k => 1 - (1 - k) ** 3,
  ent: k => k * k * k,
  es: k => k < .5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2,
  reb: k => { const c = 1.9; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; },
  exp: k => k >= 1 ? 1 : 1 - 2 ** (-10 * k),
};
const tareas = new Set();
export const reloj = {
  t: 0, dt: 0, real: 0, escala: 1, velocidad: 1, _cong: 0, _len: 0, _lenF: 1,
  tick(d) {
    d = Math.min(d, .05); this.real += d;
    let e = 1;
    if (this._cong > 0) { this._cong -= d; e = .02; }
    else if (this._len > 0) { this._len -= d; e = this._len < .25 ? this._lenF + (1 - this._lenF) * (1 - Math.max(0, this._len) / .25) : this._lenF; }
    this.escala = e; this.dt = d * e * this.velocidad; this.t += this.dt;
    for (const k of [...tareas]) if (tareas.has(k)) k.paso(k.real ? d : this.dt);
  },
  congela(s) { this._cong = Math.max(this._cong, s); },
  lenta(f, s) { this._lenF = f; this._len = s; },
  vacia() { tareas.clear(); this._cong = this._len = 0; },
};
export function anima(dur, fn, ease = suave.lin, real = false) {
  return new Promise(fin => {
    let t = 0;
    const k = { real, paso(dt) { t += dt; const u = dur > 0 ? Math.min(1, t / dur) : 1; fn(ease(u), dt, u); if (u >= 1) { tareas.delete(k); fin(); } } };
    tareas.add(k); if (dur > 0) fn(ease(0), 0, 0);
  });
}
export const espera = (s, real) => anima(s, () => {}, suave.lin, real);
// Repite fn cada fotograma hasta que devuelva false o se llame a la función devuelta.
export function bucle(fn) { const k = { paso(dt) { if (dt > 0 && fn(dt) === false) tareas.delete(k); } }; tareas.add(k); return () => tareas.delete(k); }
export const az = (a, b) => a + Math.random() * (b - a);
export const elige = l => l[Math.random() * l.length | 0];
export const lim = (x, a, b) => Math.max(a, Math.min(b, x));
