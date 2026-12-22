// Reglas puras del combate: no dibujan nada, así que en el futuro pueden ejecutarse en un servidor.
import { efic } from '../nucleo/api.js';
export const NIVEL = 50;
export function ficha(p, kit) {
  const s = p.st, tot = s.ps + s.at + s.de + s.ae + s.ds + s.ve, k = .5 + .5 * 540 / tot; // equilibrio: cualquiera puede ganar
  const v = b => Math.round(b * k + 20); return { p, kit, max: Math.round((s.ps * k + 75) * 1.75), ps: Math.round((s.ps * k + 75) * 1.75), at: v(s.at), de: v(s.de), ae: v(s.ae), ds: v(s.ds), ve: v(s.ve), furor: 0 };
}
export function calcula(a, d, at, { rnd = Math.random, qte = 0, guardia = 0, extra = 1 } = {}) {
  const fis = at.clase === 'physical', e = efic(at.tipo, d.p.tipos), stab = a.p.tipos.includes(at.tipo) ? 1.4 : 1, cr = !at.def && rnd() < .07, q = [.92, 1.1, 1.3][qte], g = [1, .75, .45][guardia];
  let x = ((22 * Math.min(at.poder, 130) * (fis ? a.at / d.de : a.ae / d.ds)) / 50 + 2) * stab * e * q * g * extra * (cr ? 1.5 : 1) * (.92 + rnd() * .16);
  if (at.def) x = Math.max(d.max * (e > 1 ? .62 : e < 1 ? .34 : .48) * q * g, x); x = Math.min(x, d.max * (at.def ? .95 : .62)); return { dano: Math.max(1, Math.round(x)), e, cr };
}
export function gana(f, n) { f.furor = Math.min(100, f.furor + n); }
// Puntos de espectáculo -> rango
export const rango = p => p >= 12500 ? 'S' : p >= 9000 ? 'A' : p >= 5500 ? 'B' : 'C';
