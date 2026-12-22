// Director de cámara: planos, travellings, temblor y pulso de mano.
import { mundo, V } from './mundo.js';
import { reloj, suave, az } from '../nucleo/reloj.js';
const val = (x, k) => typeof x === 'function' ? x(k) : x;
export const camara = {
  pos: V(2, 3, 12), mira: V(0, 1.4, 0), fov: 45, giro: 0, trauma: 0, pulso: 1, lejania: 1, _t: null, _s: 0,
  // plano({pos,mira,fov,giro}, duración, curva). pos y mira pueden ser funciones k=>Vector3 para seguir cosas.
  plano(o, dur = 0, ease = suave.es, sigue = 0) {
    return new Promise(fin => {
      this._t?.fin(); const de = { pos: this.pos.clone(), mira: this.mira.clone(), fov: this.fov, giro: this.giro };
      this._t = { o, dur, ease, t: 0, de, fin, sigue }; if (!dur) this._aplica(0);
    });
  },
  _aplica(d) {
    const s = this._t; if (!s) return; s.t += d; const u = s.dur ? Math.min(1, s.t / s.dur) : 1, k = s.ease(u), total = s.sigue ? Math.min(1, s.t / s.sigue) : u;
    this.pos.lerpVectors(s.de.pos, val(s.o.pos, total), k); this.mira.lerpVectors(s.de.mira, val(s.o.mira, total), k);
    this.fov = s.de.fov + (val(s.o.fov ?? 45, total) - s.de.fov) * k; this.giro = s.de.giro + (val(s.o.giro ?? 0, total) - s.de.giro) * k;
    if (u >= 1) { s.fin(); s.fin = () => {}; }
  },
  // cámara de combate: detrás de a, siempre encuadrando a b. Se llama cada fotograma
  persigue(a, b, d, { giro = 0, cerca = 1 } = {}) {
    this._t?.fin(); this._t = null; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, D = Math.hypot(dx, dz), v = mundo.vertical; let ob = Math.atan2(dx, dz); if (this.yaw === undefined) this.yaw = ob; let df = ((ob - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (D < 1.4) df *= .25; this.yaw += df * (1 - Math.exp(-d * 5.2));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), H = Math.max(a.H, 1.6), f = this.lejania * (v ? 1 : .9), at = (7.2 + H * .75 + a.W * .4) * cerca * f + Math.max(0, 6 - D) * .22, la = (v ? 1.5 + a.W * .4 : 3.1 + a.W * .5) * Math.sqrt(f), al = (3.7 + H * .6) * f + Math.max(0, 6 - D) * .2;
    const P = V(a.pos.x - fx * at - fz * la, al, a.pos.z - fz * at + fx * la), rr = Math.hypot(P.x, P.z), q = Math.min(.58, 5.6 / Math.max(D, .1)), M = V(a.pos.x + dx * q, .7 + a.H * .2 + Math.min(b.H, 2.8) * .12 + (a.pos.y + b.pos.y) * .22, a.pos.z + dz * q), k = 1 - Math.exp(-d * 9); if (rr > 32.5) { P.x *= 32.5 / rr; P.z *= 32.5 / rr; P.y += Math.min(3, (rr - 32.5) * .5); } this.pos.lerp(P, k); this.mira.lerp(M, k); this.fov += ((v ? 44 : 46) - this.fov) * k; this.giro += (giro - this.giro) * k;
  },
  tiembla(f) { this.trauma = Math.min(1.25, this.trauma + f); },
  patada(f = 6) { this._pf = f; },
  paso(dr) {
    this._aplica(reloj.dt || 0); this.trauma = Math.max(0, this.trauma - dr * 1.35); this._pf = (this._pf || 0) * Math.max(0, 1 - dr * 7); this._s += dr;
    const c = mundo.cam, q = this.trauma ** 2, t = this._s, n = (a, b) => Math.sin(t * a + b) * .6 + Math.sin(t * a * 2.3 + b * 3.1) * .4, m = this.pulso;
    c.position.copy(this.pos); c.position.x += n(43, 1) * q * .75 + n(.7, 2) * .05 * m; c.position.y += n(51, 4) * q * .65 + n(.9, 5) * .04 * m; c.position.z += n(47, 7) * q * .4;
    if (c.position.y < .25) c.position.y = .25;
    const l = this.mira.clone(); l.x += n(39, 9) * q * .35; l.y += n(45, 3) * q * .35; c.up.set(0, 1, 0); c.lookAt(l); c.rotateZ(this.giro + n(37, 6) * q * .06);
    c.fov = mundo.fov(this.fov - (this._pf || 0)); c.updateProjectionMatrix(); c.updateMatrixWorld();
  },
};
/* ---- planos típicos ---- */
const sube = (v, y) => { v.y += y; return v; };
export const planos = {
  // plano base detrás de tu Pokémon
  base(a, d) { const v = mundo.vertical; return { pos: V(a.base.x + (v ? 2.5 : 4.6), v ? 3.5 : 3.2, a.base.z + (v ? 7.6 : 6.2)), mira: V(v ? .35 : .6, v ? 1.25 : 1.3, v ? -1.2 : -1), fov: v ? 42 : 42 }; },
  // retrato de frente, desde abajo. lado: -1/1, cerca: multiplicador
  heroe(f, { lado = 1, cerca = 1, alto = .35, fov = 38, ang = .55 } = {}) { const dir = f.frente(), s = V(dir.z, 0, -dir.x).multiplyScalar(lado), H = Math.max(2, f.H), r = (2.1 + H * 1.05) * cerca * (mundo.vertical ? 1.02 : 1); return { pos: () => sube(f.pos.clone().addScaledVector(dir, Math.cos(ang) * r).addScaledVector(s, Math.sin(ang) * r), H * alto), mira: () => sube(f.pos.clone(), H * .56), fov }; },
  // por encima del hombro de f mirando a g
  hombro(f, g, { lado = 1, atras = 3.4, alto = 1.15, fov = 44 } = {}) { const d = g.base.clone().sub(f.pos).setY(0).normalize(), s = V(-d.z, 0, d.x); return { pos: sube(f.pos.clone().addScaledVector(d, -atras - f.H * .5).addScaledVector(s, lado * (1.1 + f.H * .28)), Math.max(1.6, f.H * alto)), mira: () => sube(g.pos.clone().lerp(f.pos, .2), g.H * .5), fov }; },
  // junto al que recibe
  recibe(g, f, { lado = 1, r = 5.2, alto = .35, fov = 42, ang = 1.0 } = {}) { const d = f.base.clone().sub(g.base).setY(0).normalize(), s = V(-d.z, 0, d.x).multiplyScalar(lado), R = (r * .62 + g.H * .95) * (mundo.vertical ? .98 : 1); return { pos: () => sube(g.pos.clone().addScaledVector(d, Math.cos(ang) * R).addScaledVector(s, Math.sin(ang) * R), Math.max(.6, g.H * alto)), mira: () => sube(g.pos.clone(), g.H * .5), fov }; },
  lateral({ lado = 1, r = 13, alto = 2.4, fov = 44, mira } = {}) { const R = mundo.vertical ? r * 1.35 : r; return { pos: V(lado * R * .86, alto, R * .5 * (mundo.vertical ? 1 : .35)), mira: mira || V(0, 1.6, 0), fov }; },
  lejos({ ang = .7, r = 16, alto = 5, fov = 46, mira } = {}) { if (mundo.vertical) r *= .78; return { pos: V(Math.sin(ang) * r, alto, Math.cos(ang) * r), mira: mira || V(0, 1.8, 0), fov }; },
  orbita(c, { r = 6, alto = 2, a0 = 0, a1 = 1.5, fov = 44, y = 1.4 } = {}) { return { pos: k => V(c.x + Math.sin(a0 + (a1 - a0) * k) * r, alto, c.z + Math.cos(a0 + (a1 - a0) * k) * r), mira: V(c.x, y, c.z), fov }; },
};
