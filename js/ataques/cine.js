// Contexto y utilidades de las escenas de cine (definitivas, choques y entradas).
import { mundo, V } from '../escena/mundo.js';
import { camara, planos } from '../escena/camara.js';
import { part, TX } from '../escena/particulas.js';
import { arena } from '../escena/arena.js';
import * as Z from '../escena/piezas.js';
import { TIPOS } from './tipos.js';
import { son } from '../nucleo/audio.js';
import { reloj, anima, espera, bucle, suave, az, elige } from '../nucleo/reloj.js';
export const cam = (o, d = 0, e, s) => camara.plano(o, d, e, s);
const PI = Math.PI;

/* ---------- contexto ---------- */
export function contexto(a, d, tipo, ev = {}) {
  const pal = TIPOS[tipo], dir = d.base.clone().sub(a.base).setY(0).normalize(), lado = V(-dir.z, 0, dir.x);
  const c = {
    a, d, tipo, pal, dir, lado, s: Math.random() < .5 ? -1 : 1, fuerza: ev.fuerza ?? 1,
    qte: s => ev.qte?.(s), t: espera,
    // reparte el daño: frac = parte del total que se lleva este golpe
    golpe(f = 1, { frac = 1, quieto, pos } = {}) { const r = ev.golpe?.(frac) || {}; const k = f * (r.perfecto ? 1.2 : 1); son.golpe(k); if (!r.guardia && frac > .12) reloj.congela(.04 + .05 * f); quieto ? (d.tine(pal.a, .9, .18), d.aplasta(1.08, .93, .2)) : d.encaja(a, r.guardia ? .35 : k, pal.a); Z.chispas(pos || d.centro(), pal, 14, k); camara.tiembla(.3 * f); if (r.guardia) { Z.cupula(() => d.centro(), { r: d.H * .75, pal: TIPOS.water, dur: .5 }); } if (navigator.vibrate && ev.vibra) navigator.vibrate(18 + 26 * f); return r; },
    // carga de energía con plano de retrato
    async carga(s = .6, { r = .32, plano = true, punto, esf = 0 } = {}) {
      const p = punto || (() => a.boca(d)); if (plano) { cam(planos.heroe(a, { lado: c.s, cerca: .98, ang: az(.4, .75) })); cam(planos.heroe(a, { lado: c.s, cerca: .8, ang: .35, fov: 35 }), s, suave.lin); }
      a.aura(pal.a, 1, .18); son.carga(s); Z.halo(() => a.centro(), { r: a.H * 1.25, pal, dur: s + .1 }); const l = mundo.luz(p(), pal.a, 3, s + .3); l.fija = true; const e = r && Z.esfera(p, { r, pal, modo: esf, crece: s }); let q = 0;
      await anima(s, (k, dt) => { l.p.copy(p()); l.i = 1.5 + k * 5; q += dt; if (q > .03) { q = 0; part.junta({ n: 5, pos: p(), radio: [1.1, 2.4], vida: [.22, .42], color: [pal.a, pal.c], tam: [.06, .15] }); part.e({ n: 1, pos: a.pos.clone(), radio: a.W * .55, plano: true, sube: [2, 5], vida: [.3, .6], tam: [.05, .13], estira: .04, tex: TX.punto, color: pal.a, brillo: 2 }); } }); l.fija = false; l.vida = .25; l.dur = .25; l.i0 = l.i; return e;
    },
    async fin() { a.aura(null, 0, .2); d.aura(null, 0, .1); a.est = null; a.mirando = null; mundo.lineas(0); mundo.oscuro(0); mundo.satura(1); arena.torObj = 0; mundo.p.uLente.value.w = 0; a.ve(a.base, .3, suave.es, a.pos.distanceTo(a.base) > 1 ? .9 : 0); a.giro = 0; if (!d.ko) d.ve(d.base, .3); await espera(.32); },
    pies: (o = d) => V(o.pos.x, 0, o.pos.z),
  };
  return c;
}
// punto en movimiento con arco y curva lateral
export function vuela(c, A, B, dur, { arco = 0, lat = 0, ease = suave.lin, al } = {}) { const p = A.clone(), a = A.clone(), f = typeof B === 'function' ? B : () => B; return { p, pr: anima(dur, (k, dt, u) => { p.lerpVectors(a, f(), k); p.y += Math.sin(u * PI) * arco; p.addScaledVector(c.lado, Math.sin(u * PI) * lat); al?.(p, u, dt); }, ease) }; }

/* ---------- huella de cada tipo tras el impacto ---------- */
const cada = (s, dur, f) => { let q = 0, t = 0; return bucle(d => { q += d; t += d; while (q > s) { q -= s; f(t / dur); } return t < dur; }); };
export function residuo(c, f = 1) {
  const p = c.pies(), { pal, d } = c;
  ({
    fire() { cada(.05, 2.6, k => part.e({ n: 2, pos: p.clone(), radio: 1.7 * f, plano: true, sube: [1.2, 3], vida: [.3, .7], tam: [.25, .55].map(x => x * f * (1 - k * .6)), fin: .15, tex: TX.llama, rot: 0, color: ['#ff7a18', '#ffb52a'], brillo: 1.7 })); cada(.12, 2, () => part.e({ n: 1, pos: V(p.x, .5, p.z), radio: 1, sube: [1, 2], vida: [1, 1.8], tam: [.7, 1.1], fin: 2, tex: TX.humo, color: '#2a2023', opaco: true, alfa: .3 })); },
    ice() { const l = Array.from({ length: Math.round(9 * f) }, (_, i) => { const a = i / 9 * 6.28 + az(0, .4), r = az(.7, 1.7) * f; return { p: V(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r), h: az(.7, 1.9) * f, ix: Math.sin(a) * .5, iz: -Math.cos(a) * .5, d: az(0, .1) }; }); Z.puas(l, { hielo: true, dur: 1.7, color: '#9fe6ff' }); d.tine('#bdf2ff', .85, 1.1); part.e({ n: 26, pos: d.centro(), radio: 1, vel: [.5, 2], vida: [.8, 1.8], tam: [.08, .2], fin: .6, tex: TX.nieve, giro: 2, color: ['#fff', '#9fe6ff'], brillo: 1.5, grav: .8 }); son.hielo(.4); },
    electric() { for (let i = 0; i < 3; i++) espera(i * .16).then(() => Z.relampago(() => d.centro(.5).add(V(az(-1, 1), az(-1, 1), 0)), () => d.centro(.4).add(V(az(-1.2, 1.2), az(-1.2, 1.2), az(-.5, .5))), { pal, dur: .3, ancho: .05, ramas: 2, n: 14, zig: .4 })); son.zumbido(.5); d.tiembla = .7; anima(.6, k => { d.tiembla = .7 * (1 - k); }); },
    water() { part.e({ n: 46 * f, pos: p.clone().setY(.3), dir: V(0, 1, 0), ang: .75, vel: [4, 9], vida: [.6, 1.1], tam: [.09, .2], fin: .5, tex: TX.gota, rot: PI, color: ['#dff6ff', '#58bfff'], brillo: 1.1, grav: 14 }); for (let i = 0; i < 2; i++) espera(i * .13).then(() => Z.aro(V(p.x, .07, p.z), { r: 3.6 * f, pal, dur: .8, grueso: .09 })); },
    grass() { part.e({ n: 34 * f, pos: d.centro(), radio: 1, vel: [2, 5], roce: 2, vida: [.9, 1.8], tam: [.14, .3], fin: .7, tex: TX.hoja, giro: 7, color: ['#7be03a', '#2f9e3a', '#c9f06a'], opaco: true, grav: 1.2, sube: 1.2 }); },
    poison() { cada(.07, 1.5, () => part.e({ n: 2, pos: p.clone().setY(.2), radio: 1.4 * f, plano: true, sube: [.8, 2], vida: [.5, 1], tam: [.12, .4], fin: 1.2, tex: TX.burbuja, color: ['#d47dff', '#8d2fd0'], brillo: 1.2 })); },
    ghost() { cada(.06, 1.3, () => part.e({ n: 2, pos: p.clone().setY(.2), radio: 1.5 * f, plano: true, sube: [1.5, 3.5], vida: [.4, .9], tam: [.25, .5], fin: .1, tex: TX.llama, rot: 0, color: ['#7a4dff', '#c06bff'], brillo: 1.6 })); },
    dragon() { cada(.05, 1.3, () => part.e({ n: 2, pos: p.clone().setY(.2), radio: 1.5 * f, plano: true, sube: [2, 5], vida: [.3, .7], tam: [.2, .45], fin: .1, tex: TX.llama, rot: 0, color: ['#5b6dff', '#a24dff'], brillo: 1.9 })); },
    rock() { Z.escombros(p, { n: 12, color: '#7c6a52', tam: [.1, .35], vel: [3, 7] }); Z.polvo(p, 9, 1.1); }, ground() { Z.escombros(p, { n: 10, color: '#8a5a30', vel: [3, 7] }); Z.polvo(p, 12, 1.2, '#b98a5a'); },
    flying() { part.e({ n: 20 * f, pos: d.centro(), radio: 1, vel: [2, 5], roce: 2.4, vida: [1, 2], tam: [.2, .38], fin: .8, tex: TX.pluma, giro: 3, color: ['#fff', '#cfe2ff'], opaco: true, grav: .9 }); },
    fairy() { part.e({ n: 30 * f, pos: d.centro(), radio: 1.2, vel: [.6, 2.4], roce: 1, vida: [.8, 1.8], tam: [.15, .4], fin: .1, tex: TX.estrella, giro: 3, color: ['#ff9ed2', '#fff4b8', '#ffffff'], brillo: 1.8 }); },
    psychic() { for (let i = 0; i < 3; i++) espera(i * .1).then(() => Z.aro(d.centro(), { r: 2.4 + i * .6, pal, plano: 'cam', dur: .5, grueso: .07 })); },
    bug() { part.e({ n: 22 * f, pos: d.centro(), vel: [2, 6], roce: 2, vida: [.6, 1.2], tam: [.12, .28], tex: TX.hex, giro: 4, color: ['#d8f53a', '#8ab81a'], brillo: 1.3 }); },
    steel() { Z.chispas(d.centro(), pal, 40, 1.2); }, dark() { part.e({ n: 14 * f, pos: d.centro(), radio: .9, vel: [.5, 2], vida: [.8, 1.6], tam: [.8, 1.5], fin: 1.6, tex: TX.humo, color: ['#1a0d1f', '#3a0f24'], opaco: true, alfa: .6, giro: 1 }); },
    fighting() { Z.aro(d.centro(), { r: 3, pal, plano: 'cam', dur: .3, grueso: .1 }); }, normal() { part.e({ n: 12, pos: d.centro(), vel: [3, 6], roce: 3, vida: [.4, .8], tam: [.2, .4], tex: TX.estrella, giro: 5, color: ['#fff', '#ffe3a3'], brillo: 1.8 }); },
  })[c.tipo]?.();
}
// remate estándar: explosión + huella
export function remate(c, f = 1, o = {}) { Z.explosion(c.d.centro(.45), { f, pal: c.pal, tex: c.pal.tex, ...o }); residuo(c, Math.min(1.3, f)); }
