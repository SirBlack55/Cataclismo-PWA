// Combate en tiempo real: movimiento, choques con la arena, acciones, golpes y esquivas.
import { mundo, V, U } from '../escena/mundo.js';
import { camara } from '../escena/camara.js';
import { part, TX } from '../escena/particulas.js';
import { arena } from '../escena/arena.js';
import * as Z from '../escena/piezas.js';
import { TIPOS } from '../ataques/tipos.js';
import { residuo } from '../ataques/cine.js';
import { vivos, proyectil } from '../ataques/vivos.js';
import { MAPA } from '../ataques/mapa.js';
import { son } from '../nucleo/audio.js';
import { reloj, espera, bucle, suave, az, lim } from '../nucleo/reloj.js';
import { calcula, gana } from './logica.js';
import { piensa } from './ia.js';
const CANCELADO = Symbol('cancelado');
export const forma = at => MAPA[at.s] || [at.clase === 'physical' ? 'embestida' : 'orbe', {}];
export const recarga = at => 3.2 + Math.min(150, at.poder) / 26;

export class Peleador {
  constructor(l, f, b) { Object.assign(this, { l, f, b, imp: V(), vel: V(), inv: 0, aturd: 0, lento: 1, yLibre: 0, presa: null, esq: 2, tEsq: -9, corre: null, accion: null, rayo: null, combo: 0, tBas: 0, tCombo: 0, cd: f._cd ??= [0, 0, 0], cdm: f.kit.ataques.map(recarga), m: { x: 0, z: 0, ata: false, esp: -1, tEsp: 0, esq: 0, def: 0 }, ia: {}, tPaso: 0 }); this.rad = Math.min(1.05, .35 + l.W * .16); this.vuela = f.p.tipos.includes('flying') ? .5 : 0; this.rapidez = 6.7 + lim(f.ve, 40, 190) / 190 * 3.6; }
  get rival() { return tiempo.P[1 - this.b]; }
}

export const tiempo = {
  P: [null, null], epoca: 0, parado: true, op: {}, sig: 0, orbes: [],
  pon(l0, f0, l1, f1, op) { this.op = op; this.P = [new Peleador(l0, f0, 0), new Peleador(l1, f1, 1)]; this.parado = true; this.epoca++; this._fin = null; },
  // empieza (o sigue) la pelea; se resuelve con el bando que cae
  asalto() { this.reanuda(); return new Promise(r => { this._fin = r; }); },
  reanuda() { this.parado = false; camara.yaw = undefined; this._para?.(); this._para = bucle(d => { if (!this.parado) this.paso(d); }); arena.alRomper = (o, f) => this.estalla(o, f); U.uFocoR.value = 1.5; },
  // corta todas las acciones en curso (escena de cine, caída o salida)
  para() { this.orbes = []; this.parado = true; this.epoca++; this._para?.(); this._para = null; for (const p of this.P) if (p) { const l = p.l; p.accion = p.rayo = p.corre = p.presa = null; p.inv = p.aturd = p.yLibre = 0; p.lento = 1; p.imp.set(0, 0, 0); p.vel.set(0, 0, 0); Object.assign(p.m, { x: 0, z: 0, ata: false, esp: -1, esq: 0, def: 0 }); l.est = null; l.giro = 0; l.tiembla = 0; if (l.g) { l.vis = true; l.un().uOnd.value = 0; l.aura(null, 0, .1); } l.esc.set(1, 1, 1); } mundo.satura(1); mundo.oscuro(0); mundo.lineas(0); arena.torObj = 0; U.uFocoR.value = 6; U.uFoco.value.set(0, 1, 0); },

  /* ---------- cada fotograma ---------- */
  paso(d) {
    const [p, q] = this.P; for (const x of this.P) { this._mueve(x, d); if (this.parado) return; }
    if (!p.presa && !q.presa && !p.yLibre && !q.yLibre) { const dx = q.l.pos.x - p.l.pos.x, dz = q.l.pos.z - p.l.pos.z, D = Math.hypot(dx, dz) || .01, m = (p.rad + q.rad) * 1.25 + .35; if (D < m) { const k = (m - D) / D * .5; p.l.pos.x -= dx * k; p.l.pos.z -= dz * k; q.l.pos.x += dx * k; q.l.pos.z += dz * k; } }
    for (const x of this.P) { const r = x.rival, v = V(r.l.pos.x - x.l.pos.x, 0, r.l.pos.z - x.l.pos.z); if (v.lengthSq() > .04) x.l.mirando = v.normalize(); }
    if (this.parado) return; let a = p.l, b = q.l; if (this.op.modo === 'cpu') { this.tSig = (this.tSig ?? 7) - d; if (this.tSig < 0) { this.tSig = az(6, 9); this.sig = 1 - this.sig; } if (this.sig) [a, b] = [b, a]; }
    const pa = a.bando ? q : p; camara.persigue(a, b, d, { cerca: pa.accion && pa.lento < .5 ? .84 : 1, giro: this.op.modo === 'cpu' ? 0 : -p.m.x * .012 }); U.uFoco.value.copy(a.centro(.5)); this.op.refresca?.(p, q);
  },
  _mueve(P, d) {
    const l = P.l, f = P.f, m = P.m; P.inv = Math.max(0, P.inv - d); P.aturd = Math.max(0, P.aturd - d); P.esq = Math.min(2, P.esq + d / 1.35); P.tBas -= d; P.tCombo -= d; m.tEsp -= d; for (let i = 0; i < 3; i++) P.cd[i] = Math.max(0, P.cd[i] - d); if (P.tCombo < 0) P.combo = 0;
    const libre = P.aturd <= 0 && !P.presa; if (this.op.quieto || (P.b && this.op.rivalQuieto)) { /* para pruebas */ } else if (P.b || this.op.auto?.()) piensa(P, d, this); else this.op.mando?.(P);
    if (m.def) { m.def = 0; if (libre && f.furor >= 100) { this.op.definitiva(P.b); return; } }
    if (m.esq) { const e = m.esq; m.esq = 0; if (libre) this.esquiva(P, e.x, e.z); }
    if (libre && !P.accion && !P.corre) { if (m.esp >= 0 && m.tEsp > 0 && P.cd[m.esp] <= 0) { const i = m.esp; m.esp = -1; this.especial(P, i); } else if (m.ata && P.tBas <= 0) this.basico(P); }
    // velocidad propia
    let vx = 0, vz = 0; if (libre) { const k = Math.min(1, Math.hypot(m.x, m.z)); if (k > .08) { const n = Math.hypot(m.x, m.z), s = P.rapidez * k * P.lento; vx = m.x / n * s; vz = m.z / n * s; } } const ac = 1 - Math.exp(-d * (libre ? 13 : 7)); P.vel.x += (vx - P.vel.x) * ac; P.vel.z += (vz - P.vel.z) * ac;
    if (P.corre) { const c = P.corre; c.t -= d; l.pos.x += c.x * 25 * d; l.pos.z += c.z * 25 * d; if (c.t <= 0) { P.corre = null; l.est = null; } }
    if (!P.presa) { const an = Math.hypot(P.imp.x, P.imp.z); l.pos.x += (P.vel.x + P.imp.x) * d; l.pos.z += (P.vel.z + P.imp.z) * d; const r = Math.exp(-d * 4.6); P.imp.multiplyScalar(r); const t = arena.choca(l.pos, P.rad * .8); if (t && an > 8.5 && P.aturd > 0) { P.imp.multiplyScalar(-.25); this.estampa(P, t); } }
    // altura, inclinación y zancada
    if (!P.yLibre) { const v = Math.hypot(P.vel.x, P.vel.z) / 7, y = P.vuela ? P.vuela + Math.sin(reloj.t * 3 + P.b) * .12 : Math.abs(Math.sin(reloj.t * 11)) * .17 * v; P.alza = (P.alza || 0); if (P.alza > 0 || P.vy) { P.vy = (P.vy || 0) - 17 * d; P.alza += P.vy * d; if (P.alza <= 0) { P.alza = 0; P.vy = 0; Z.polvo(l.pos, 4, .7); l.aplasta(1.2, .8, .25); } } l.pos.y += (y + P.alza - l.pos.y) * Math.min(1, d * (P.alza ? 30 : 12)); }
    P.tPaso += Math.hypot(P.vel.x, P.vel.z) * d; if (P.tPaso > 2.1 && !P.vuela) { P.tPaso = 0; part.e({ n: 2, pos: V(l.pos.x, .1, l.pos.z), radio: .3, plano: true, vel: .7, vida: [.3, .55], tam: [.25, .45], fin: 1.7, tex: TX.humo, color: '#b9a994', opaco: true, alfa: .35, sube: .4 }); }
    if (!P.accion && !P.presa) { const c = camara.yaw ?? 0, la = P.vel.x * -Math.cos(c) + P.vel.z * Math.sin(c); l.giro += (lim(-la * .022, -.16, .16) - l.giro) * Math.min(1, d * 9); }
  },

  /* ---------- acciones ---------- */
  ctx(P, ac, at) {
    const R = P.rival, a = P.l, d = R.l, pal = TIPOS[at.tipo], yo = this, muerto = () => ac.ep !== yo.epoca || (ac.cancel && !ac.suelta); let total;
    const c = {
      a, d, P, D: R, pal, tipo: at.tipo, rd: R.rad,
      ang: (o = a.pos) => Math.atan2(d.pos.x - o.x, d.pos.z - o.z), dist: () => Math.hypot(d.pos.x - a.pos.x, d.pos.z - a.pos.z), pies: (o = a) => V(o.pos.x, 0, o.pos.z), cerca: (p, r) => Math.hypot(d.pos.x - p.x, d.pos.z - p.z) < r + R.rad,
      ef(f) { ac.fx.push(f); return f; }, suelta() { ac.suelta = true; if (P.accion === ac) { P.accion = null; P.lento = 1; a.est = null; } },
      async t(s) { await espera(s); if (muerto()) throw CANCELADO; },
      sigue: (dur, fn) => new Promise((ok, mal) => { let t = 0; bucle(dt => { if (muerto()) { mal(CANCELADO); return false; } t += dt; let r; try { r = fn(Math.min(1, t / dur), dt, t); } catch (e) { mal(e); return false; } if (typeof r === 'string' || r === 1) { ok(r); return false; } if (t >= dur) { ok(); return false; } }); }),
      async carga(s, { r = .32, modo = 0, punto } = {}) { P.lento = .3; a.aura(pal.a, 1.2, .1); son.carga(s); const p = punto || (() => a.boca(d)), e = c.ef(Z.esfera(p, { r, pal, modo, crece: s })), l = mundo.luz(p(), pal.a, 3.5, s + .15); let q = 0; await c.sigue(s, (k, dt) => { l.p.copy(p()); q += dt; if (q > .035) { q = 0; part.junta({ n: 4, pos: p(), radio: [1, 2.2], vida: [.18, .34], color: [pal.a, pal.c], tam: [.06, .15] }); } }); a.aura(null, 0, .2); return e; },
      // corre hacia el rival hasta tenerlo a tiro. true si llega
      async asalta(v, max, r) { const L = Math.min(max, c.dist()); a.est = { c: pal.a, v: .22 }; son.silbido(2, .2); const x = await c.sigue(L / v + .08, (k, dt) => { const an = c.ang(); a.pos.x += Math.sin(an) * v * dt; a.pos.z += Math.cos(an) * v * dt; const o = arena.choca(a.pos, .4); if (o && o !== 'borde') { arena.rompe(o, 1); return 'o'; } if (c.cerca(a.pos, r)) { if (R.inv > 0) { c.roza(); return 'x'; } return 'd'; } }); a.est = null; return x === 'd'; },
      dana(frac, o = {}) { if (muerto()) return false; total ??= yo.calcula(P, R, at); return yo.pega(P, R, Math.max(1, Math.round(total.dano * frac)), { ...o, pal, e: total.e, cr: total.cr && frac > .4 }); },
      explota(p, r, frac, f, o = {}) { Z.explosion(p, { f, pal, tex: pal.tex, color: o.color, silencio: o.silencio, escombro: p.y < 1.4 }); arena.golpea(p, r, 2); if (!o.directo && !c.cerca(p, r)) return false; const v = V(d.pos.x - p.x, 0, d.pos.z - p.z); if (v.lengthSq() < .05) v.set(Math.sin(c.ang()), 0, Math.cos(c.ang())); if (c.dana(frac, { f: 1.1, dir: v.normalize(), ...o })) { c.huella(Math.min(1, f)); return true; } return false; },
      huella: f => residuo({ a, d, pal, tipo: at.tipo, dir: a.frente(), lado: V(), pies: (o = d) => V(o.pos.x, 0, o.pos.z) }, f), roza: () => yo.roza(R),
      amenaza: s => yo.avisa(R, s), choca: () => yo.choca(P), aguanta: () => R.accion && !R.rayo && forma(R.accion.at)[0] === 'rayo', orbe: (p, r) => { const o = yo.orbe(P, p, r); o.pal = pal; return o; }, cruza: o => yo.cruza(o), orbeEn: (p, v, L) => yo.orbes.find(q => q.b !== P.b && !q.roto && (() => { const x = q.p.x - p.x, z = q.p.z - p.z, t = x * v.x + z * v.z; return t > 0 && t < L && Math.abs(x * v.z - z * v.x) < q.r + .5; })()), quitaOrbe: o => { yo.orbes = yo.orbes.filter(q => q !== o); },
    };
    return c;
  },
  lanza(P, at, fn) {
    const ac = P.accion = { ep: this.epoca, cancel: false, suelta: false, fx: [], at }, c = this.ctx(P, ac, at);
    fn(c).catch(e => { if (e !== CANCELADO) console.error(e); }).finally(() => { ac.fx.forEach(f => f.fin(.12)); if (P.accion === ac) { P.accion = null; P.lento = 1; P.yLibre = 0; P.l.est = null; } if (ac.cancel && !ac.suelta && ac.ep === this.epoca) { P.yLibre = 0; P.l.est = null; P.l.giro = 0; P.l.aura(null, 0, .1); } }); return ac;
  },
  cancela(P) { if (P.accion) { P.accion.cancel = true; P.accion = null; P.lento = 1; } },
  especial(P, i) { const at = P.f.kit.ataques[i], [n, o] = forma(at); P.cd[i] = P.cdm[i]; this.op.nombra?.(at, P.b); this.lanza(P, at, c => vivos[n](c, o)); },
  // ataque normal: combo cuerpo a cuerpo de cerca, disparo de lejos
  basico(P) {
    const R = P.rival, t = P.f.p.tipos[0] || 'normal', fis = P.f.at >= P.f.ae, D = Math.hypot(R.l.pos.x - P.l.pos.x, R.l.pos.z - P.l.pos.z);
    if (D < 4 + R.rad) { const n = P.combo++ % 3; P.tCombo = .75; P.tBas = n === 2 ? .5 : .23; const at = { s: 'basico', tipo: t, poder: n === 2 ? 42 : 25, clase: fis ? 'physical' : 'special' }; this.lanza(P, at, async c => { const { a, d, pal } = c, an = c.ang(); P.lento = .55; P.imp.x += Math.sin(an) * 7.5; P.imp.z += Math.cos(an) * 7.5; a.aplasta(1.16, .88, .16); c.amenaza(.07); await c.t(n === 2 ? .12 : .07); if (n === 2) Z.tajo(d.centro(.5), { r: 2.2, pal, giro: az(-.8, .8), dur: .2, curva: .6 }); son.silbido(1.7, .1); if (c.cerca(a.pos, 2.7)) { const h = d.centro(az(.35, .7)); if (c.dana(1, { f: n === 2 ? 1 : .55, empuje: n === 2 ? 19 : 3.5, aturde: n === 2 ? .42 : .24, pos: h })) { part.e({ n: 1, pos: h, vida: .13, tam: n === 2 ? 2.4 : 1.6, fin: 1.4, tex: TX.estrella, color: pal.c, brillo: 1.8 }); Z.aro(h, { r: n === 2 ? 2.2 : 1.4, pal, plano: 'cam', dur: .18 }); } } await c.t(n === 2 ? .16 : .06); }); }
    else { P.tBas = .3; this.lanza(P, { s: 'disparo', tipo: t, poder: 13, clase: fis ? 'physical' : 'special' }, async c => { const { a, d, pal } = c; P.lento = .8; a.aplasta(.94, 1.06, .12); const v = await proyectil(c, { de: a.boca(d), vel: 26, giro: .9, r: .32, vida: 1.05, al: p => { part.e({ n: 1, pos: p, vida: .06, tam: .5, tex: pal.tex, color: pal.c, brillo: 1.8, entra: .01, giro: 9 }); part.e({ n: 1, pos: p, vida: .05, tam: .8, tex: TX.halo, color: pal.a, brillo: .9, entra: .01 }); } }), e = c.ef(Z.estela(() => v.p, { pal, ancho: .15, largo: .1 })); son.silbido(1.9, .09); c.suelta(); const x = await v.fin; e.fin(.08); part.e({ n: 7, pos: v.p, vel: [2, 6], roce: 3, vida: [.15, .4], tam: [.08, .2], tex: pal.tex, color: [pal.a, pal.c], brillo: 1.8, giro: 6 }); if (x === 'd') c.dana(1, { f: .35, empuje: 1.4, aturde: .06, pos: v.p }); else if (x === 'o') arena.golpea(v.p, .3, .3); }); }
  },
  esquiva(P, x, z) {
    if (P.esq < 1 || P.corre) return; if (P.accion && P.yLibre) return; this.cancela(P); P.esq -= 1; let n = Math.hypot(x, z); if (n < .15) { const f = P.l.frente(), s = Math.random() < .5 ? 1 : -1; x = -f.z * s; z = f.x * s; n = 1; } P.corre = { t: .2, x: x / n, z: z / n }; P.inv = .32; P.tEsq = reloj.t; P._roz = 0; P.imp.multiplyScalar(.2); const pal = TIPOS[P.f.p.tipos[0] || 'normal']; P.l.est = { c: pal.a, v: .26 }; P.l.aplasta(1.2, .85, .25); son.silbido(1.6, .18); Z.polvo(P.l.pos, 4, .8);
  },
  // un ataque pasa rozando durante la esquiva: tiempo bala
  roza(R) { if (R._roz || reloj.t - R.tEsq > .34) return; R._roz = 1; R.inv = Math.max(R.inv, .3); gana(R.f, 13); if (!R.b || this.op.modo === 'cpu') { reloj.lenta(.28, .5); mundo.satura(.45); espera(.2).then(() => mundo.satura(1)); son.perfecto(); this.op.rotulo?.('¡Esquiva!', 'g'); } else son.silbido(2.4, .15); this.op.esquivo?.(R.b); R.l.fantasma('#9fe0ff', .5); Z.aro(R.l.centro(), { r: 2.6, pal: TIPOS.water, plano: 'cam', dur: .3, grueso: .08 }); this.op.vida?.(R.b); },
  avisa(R, s) { const ep = this.epoca; R.ia.amenaza?.(s); if (!R.b) espera(Math.max(0, s - .4)).then(() => { if (ep === this.epoca) this.op.alerta?.(Math.min(s, .4)); }); },

  /* ---------- golpes ---------- */
  calcula(P, R, at) { const r = calcula(P.f, R.f, { ...at, def: false }); const b = at.s === 'basico' || at.s === 'disparo'; r.dano = Math.min(r.dano * Math.pow(r.e, -.3) * (b ? .46 : .4), R.f.max * (b ? .07 : .3)); return r; },
  pega(P, R, q, { f = 1, empuje = 0, aturde = 0, pos, dir, pal, e = 1, cr, alza, fijo } = {}) {
    if (this.parado || R.f.ps <= 0) return false; if (R.inv > 0 && !fijo) { this.roza(R); return false; } const l = R.l; if (cr) q = Math.round(q); R.f.ps = Math.max(0, R.f.ps - q); gana(P.f, q / R.f.max * 88); gana(R.f, q / R.f.max * 72);
    l.tine(pal.a, .55 + .45 * Math.min(1, f), .16); l.aplasta(1 + .2 * f, 1 - .16 * f, .28); l.tiembla = Math.max(l.tiembla, f * .8); const t0 = l._tt = (l._tt || 0) + 1; espera(.22).then(() => { if (l._tt === t0) l.tiembla = 0; }); Z.chispas(pos || l.centro(), pal, Math.round(6 + 10 * f), .7 + f * .5); son.golpe(.4 + f * .7); camara.tiembla(.1 + .22 * f); if (f >= .9) { reloj.congela(.03 + .045 * f); if (this.op.vibra && (!R.b || !P.b)) navigator.vibrate?.(16 + 22 * f); }
    if (aturde && !R.presa) { if (aturde > .1 && !(R.accion && R.yLibre)) this.cancela(R); R.aturd = Math.max(R.aturd, aturde); } if (dir || empuje) { const v = dir || V(l.pos.x - P.l.pos.x, 0, l.pos.z - P.l.pos.z).normalize(); const em = empuje * (empuje > 6 ? 1.4 : 1); R.imp.x += v.x * em; R.imp.z += v.z * em; } if (alza) { R.alza = Math.max(.05, R.alza || 0); R.vy = Math.sqrt(2 * 17 * alza); }
    this.op.golpe?.(P.b, q, { e, cr, f, pos: l.centro(.75) }); this.op.vida?.(R.b); this.op.vida?.(P.b); if (R.f.ps <= 0) this.ko(R.b); return true;
  },
  ko(b) { if (this.parado) return; reloj.congela(.14); reloj.lenta(.22, .8); mundo.marcoImpacto('#0b0b0f', '#ffffff', .07); mundo.zoom(.14, this.P[b].l.centro()); this.para(); const f = this._fin; this._fin = null; f?.(b); },
  // sale despedido contra un obstáculo o contra el borde
  estampa(P, t) { if (reloj.t - (P._es || -9) < .5) return; P._es = reloj.t; const l = P.l; son.explosion(.6); camara.tiembla(.5); mundo.onda(l.centro(), .5); Z.polvo(l.pos, 10, 1.2); if (t !== 'borde') arena.rompe(t, 1.6); else { Z.cupula(l.centro(), { r: 2.4, pal: TIPOS[P.rival.f.p.tipos[0] || 'normal'], dur: .4 }); } P.aturd = Math.max(P.aturd, .4); this.op.rotulo?.('¡Estampado!', 'b'); this.op.estampa?.(P.b); this.pega(P.rival, P, Math.round(P.f.max * .035), { f: .7, aturde: .3, pal: TIPOS.normal, fijo: true }); },
  estalla(o, f) { const p = V(o.x, o.h * .4, o.z); Z.escombros(p.clone().setY(.2), { n: 18, vel: [3, 9], color: o.c, tam: [.12, .45], radio: o.r }); for (let i = 0; i < 3; i++) Z.escombros(V(o.x, o.h * (.3 + i * .25), o.z), { n: 5, vel: [2, 6], color: o.c, tam: [.1, .35], radio: o.r }); Z.polvo(p, 12, 1.4, o.c); part.e({ n: 14, pos: p, radio: o.r, vel: [1, 4], roce: 2.5, vida: [.6, 1.3], tam: [.8, 1.6], fin: 1.7, tex: TX.humo, color: [o.c, '#6f675f'], opaco: true, alfa: .45, sube: .8 }); son.tierra(.5); son.explosion(.55); camara.tiembla(.35); mundo.onda(p, .4); this.op.roto?.(); },

  // esferas en vuelo: si dos se cruzan, o un rayo pilla una, estallan en el aire
  orbe(P, p, r) { const o = { b: P.b, p, r, roto: false }; this.orbes.push(o); return o; },
  cruza(o) { for (const q of this.orbes) if (q.b !== o.b && !q.roto && q.p.distanceTo(o.p) < q.r + o.r + .5) { q.roto = o.roto = true; const m = V().lerpVectors(q.p, o.p, .5); this.op.rotulo?.('¡Choque!', 'choque'); this.op.cruce?.(); mundo.marcoImpacto('#0b0b0f', '#ffffff', .05); Z.explosion(m, { f: 1.5, pal: o.pal || TIPOS.normal, suelo: false }); mundo.onda(m, 1); reloj.lenta(.35, .3); return true; } return false; },

  /* ---------- dos rayos que se encuentran ---------- */
  choca(P) { const R = P.rival; if (!P.rayo || !R.rayo || this.parado) return false; const x = P.accion?.at, y = R.accion?.at; if (!x || !y) return false; const [a, b] = P.b ? [y, x] : [x, y]; this.para(); this.op.choque(a, b); return true; },
};
