// La cabeza del rival (y del modo Auto): se coloca, esquiva y elige ataque.
import { az, lim, elige } from '../nucleo/reloj.js';
import { ALCANCE } from '../ataques/vivos.js';
import { arena } from '../escena/arena.js';
import { efic } from '../nucleo/api.js';
import { MAPA } from '../ataques/mapa.js';
const forma = at => (MAPA[at.s] || [at.clase === 'physical' ? 'embestida' : 'orbe'])[0];
export function piensa(P, d, T) {
  const R = P.rival, I = P.ia, m = P.m, nv = T.op.nivel?.(P.b) ?? .4; if (!I.t) { I.t = az(.3, .8); I.lado = Math.random() < .5 ? 1 : -1; I.quiere = 6; I.tl = 0; I.esq = []; I.amenaza = s => { if (Math.random() < .2 + nv * .55) I.esq.push(Math.max(.02, s - az(.03, .24 - nv * .1))); }; }
  const dx = R.l.pos.x - P.l.pos.x, dz = R.l.pos.z - P.l.pos.z, D = Math.hypot(dx, dz) || .01, ux = dx / D, uz = dz / D;
  // esquivas ya decididas
  for (let i = I.esq.length - 1; i >= 0; i--) if ((I.esq[i] -= d) <= 0) { I.esq.splice(i, 1); if (P.esq >= 1 && P.aturd <= 0) { const s = Math.random() < .5 ? 1 : -1, b = az(-.3, .5); let x = -uz * s - ux * b, z = ux * s - uz * b; if (Math.hypot(P.l.pos.x + x * 4, P.l.pos.z + z * 4) > arena.R - 1) { x = -x; z = -z; } m.esq = { x, z }; } }
  // colocarse: acercarse o alejarse, rodeando siempre
  I.tl -= d; if (I.tl < 0) { I.tl = az(.8, 2.4); if (Math.random() < .55) I.lado *= -1; const cuerpo = P.f.at > P.f.ae * 1.1; I.quiere = Math.random() < (cuerpo ? .4 : .16) ? 2.2 : az(8.5, 14); if (I.quiere < 3) I.tl = az(.7, 1.3); }
  // entra, pega y sale: después de un combo cuerpo a cuerpo se aparta
  if (D < 4.6 && I.quiere < 3 && (P.combo >= 3 || P.aturd > 0) && I.tl < 1.1) { I.quiere = az(9, 14); I.tl = az(1.3, 2.4); if (P.esq >= 1 && P.aturd <= 0 && !P.accion && Math.random() < .4 + nv * .3) m.esq = { x: -ux * .8 - uz * I.lado * .7, z: -uz * .8 + ux * I.lado * .7 }; }
  const r = lim((D - I.quiere) / 2.5, -1, 1); let x = ux * r - uz * I.lado * .62, z = uz * r + ux * I.lado * .62; const q = Math.hypot(P.l.pos.x, P.l.pos.z); if (q > arena.R - 3) { const k = (q - arena.R + 3) / 2.2; x -= P.l.pos.x / q * k; z -= P.l.pos.z / q * k; }
  for (const o of arena.obst) { const ox = P.l.pos.x - o.x, oz = P.l.pos.z - o.z, e = Math.hypot(ox, oz); if (e < o.r + 1.9) { x += ox / e * .7; z += oz / e * .7; } } const n = Math.hypot(x, z); m.x = n > 1 ? x / n : x; m.z = n > 1 ? z / n : z;
  I.t -= d; if (I.t > 0) return; I.t = az(.14, .42) * (1.35 - nv * .6); m.ata = false; if (P.accion || P.aturd > 0) return;
  if (P.f.furor >= 100 && Math.random() < .3 + nv * .3) { m.def = 1; return; }
  if ((R.rayo || (R.accion && forma(R.accion.at) === 'rayo')) && Math.random() < .7) { const i = P.f.kit.ataques.findIndex((a, k) => forma(a) === 'rayo' && P.cd[k] <= 0); if (i >= 0) { m.esp = i; m.tEsp = .4; I.esq.length = 0; return; } }
  const l = P.f.kit.ataques.map((a, i) => ({ i, a, r: ALCANCE[forma(a)] })).filter(o => P.cd[o.i] <= 0 && D >= o.r[0] && D <= o.r[1]);
  if (l.length && Math.random() < .3 + nv * .4) { l.sort((a, b) => b.a.poder * efic(b.a.tipo, R.f.p.tipos) * az(.6, 1.4) - a.a.poder * efic(a.a.tipo, R.f.p.tipos) * az(.6, 1.4)); m.esp = l[0].i; m.tEsp = .35; return; }
  m.ata = D < 4.4 ? Math.random() < .7 + nv * .25 : Math.random() < .34 + nv * .2;
}
