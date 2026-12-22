// Lleva el combate de principio a fin: entradas, asaltos en tiempo real, definitivas de cine, caídas y puntuación.
import { mundo, V, U } from '../escena/mundo.js';
import { explosion } from '../escena/piezas.js';
import { camara, planos } from '../escena/camara.js';
import { part } from '../escena/particulas.js';
import { arena, ESC_TIPO, ESCENARIOS } from '../escena/arena.js';
import { Luchador } from '../escena/luchador.js';
import { pokemon, kit, base } from '../nucleo/api.js';
import { guardado } from '../nucleo/guardado.js';
import { son } from '../nucleo/audio.js';
import { reloj, espera, anima, suave, az, elige } from '../nucleo/reloj.js';
import { contexto, cam } from '../ataques/cine.js';
import { definitivas, choque, entrada } from '../ataques/definitivas.js';
import { ficha, calcula, rango } from './logica.js';
import { tiempo } from './tiempo.js';
import { controles } from './controles.js';
import { hud } from './hud.js';
const nunca = new Promise(() => {});
export const combate = {
  activo: null,
  sorteo(n, fuera = []) { const v = guardado.d.vistos, sin = !navigator.onLine && v.filter(i => !fuera.includes(i)).length >= n, l = base.lista.filter(x => sin ? v.includes(x.i) : !x.forma || Math.random() < .5), s = new Set(); while (s.size < n) { const x = elige(l); if (!fuera.includes(x.i)) s.add(x.i); } return [...s]; },
  async prepara(id) { const p = await pokemon(id); return ficha(p, await kit(p)); },
  sal() { this.activo = null; tiempo.parado = true; tiempo.epoca++; tiempo.P = [null, null]; controles.limpia(); U.uFocoR.value = 6; U.uFoco.value.set(0, 1, 0); reloj.vacia(); mundo.limpia(); mundo.offXo = 0; part.limpia(); hud.desmonta(); son.tension = 0; [this.L0, this.L1].forEach(l => l?.fuera()); this.L0 = this.L1 = null; document.body.classList.remove('peleando'); },
  // modo: 'duelo' | 'racha' | 'cpu'
  async juega({ mio, rival, modo, av = () => {}, escenario }) {
    const S = this.activo = { modo, pts: 0, perf: 0, choq: 0, defs: 0, max: 0, racha: 0, toques: 0, i: [0, 0], eq: [[], []] }; const vivo = () => this.activo === S, chk = async p => { const r = await p; return vivo() ? r : nunca; }; this.S = S;
    let n = 0; const tot = mio.length + rival.length + 2, ok = x => { av(++n / tot); return x; };
    const prep = async (ids, b) => Promise.all(ids.map(async id => { for (let k = 0; ; k++) { try { const f = await this.prepara(id); son.cargaGrito(f.p.grito); return ok(f); } catch (e) { if (k > 3) throw e; if (b) id = this.sorteo(1)[0]; else if (!navigator.onLine) throw e; } } })); [S.eq[0], S.eq[1]] = await chk(Promise.all([prep(mio, 0), prep(rival, 1)]));
    const trae = (f, b) => f._l ??= Luchador.carga(f.p, b).then(l => { const v = guardado.d.vistos; if (!v.includes(f.p.id)) v.push(f.p.id); return l; }); let [L0, L1] = await chk(Promise.all([trae(S.eq[0][0], 0).then(ok), trae(S.eq[1][0], 1).then(ok)])); this.L0 = L0; this.L1 = L1;
    arena.pone(escenario || ESC_TIPO[elige(S.eq[Math.random() < .6 ? 1 : 0][0].p.tipos)] || elige(Object.keys(ESCENARIOS))); av(1); await chk(espera(.35, true)); S.empieza?.(); document.body.classList.add('peleando'); hud.monta(); hud.cine(true); son.musica('combate'); const auto = () => modo === 'cpu' || guardado.d.ajustes.auto;
    const L = b => b ? this.L1 : this.L0, F = b => S.eq[b][S.i[b]]; const suma = p => { S.pts += Math.round(p); };
    const entra = async b => { const l = L(b), f = F(b); if (!l.g) l.entraEscena(); l.vis = false; hud.nombre(f, b); await chk(entrada(l, f.p.tipos[0] || 'normal', L(1 - b), f.p.grito)); hud.placa(b, f, modo === 'racha' && b ? 1 : S.eq[b].length, modo === 'racha' && b ? 0 : S.i[b]); const sg = S.eq[b][S.i[b] + 1]; if (sg) trae(sg, b).catch(() => {}); };
    L0.entraEscena(); L0.vis = false; L1.entraEscena(); L1.vis = false; await entra(1); await entra(0);
    // manos libres: los dos a su marca (para las escenas de cine)
    const marcas = () => { for (const b of [0, 1]) { const l = L(b); l.base.set(b ? .95 : -.95, 0, b ? -4 : 4); l.pos.copy(l.base); l.mirando = null; } };
    const op = {
      modo, vibra: guardado.d.ajustes.vibracion, auto, mando: P => controles.aplica(P), nivel: b => b ? Math.min(.95, .26 + S.racha * .05 + (S.i[1] * .08)) : .55,
      refresca: (p, q) => { hud.refresca(p); hud.marca(p.l, q.l); }, nombra: (a, b) => hud.ataque(a, b), rotulo: (t, c) => hud.rotulo(t, c), alerta: s => { if (!auto()) hud.alerta(s); }, vida: b => hud.vida(b, F(b)), estampa: b => { if (b) suma(150); arena.euforia.value = Math.min(1, arena.euforia.value + .3); }, roto: () => suma(40), cruce: () => { S.choq++; suma(300); }, esquivo: b => { if (!b) { S.perf++; suma(300); } },
      golpe: (b, q, { e, cr, f, pos }) => { hud.numero(pos, q, { e, cr, mini: f < .7 }); arena.euforia.value = Math.min(1, arena.euforia.value + .03 * f); if (b) return; S.max = Math.max(S.max, q); suma(q * 1.6); S.com = reloj.real - (S.tCom || 0) < 1.7 ? (S.com || 0) + 1 : 1; S.tCom = reloj.real; hud.combo(S.com); S.comMax = Math.max(S.comMax || 0, S.com); },
      definitiva: b => { tiempo.para(); definitiva(b).catch(e => console.error(e)); }, choque: (a0, a1) => choca(a0, a1).catch(e => console.error(e)),
    };
    // salto atrás para coger distancia antes de seguir peleando
    const separa = async (seg = .45) => { camara.yaw = undefined; const q = [0, 1].map(b => { const l = L(b), v = l.pos.clone().sub(L(1 - b).pos).setY(0); if (v.length() < .5) v.set(0, 0, b ? -1 : 1); const D = v.length(), p = l.pos.clone().setY(0).addScaledVector(v.normalize(), Math.max(0, (15 - D) / 2)); arena.choca(p, 1); l.mirando = v.clone().negate(); return l.ve(p, seg, suave.sal, 1.5); }); hud.cine(false); son.silbido(1.3, .3); await chk(Promise.all(q)); };
    const sigue = async () => { await separa(); tiempo.reanuda(); };
    // definitiva: se para la pelea, plano de corte y escena completa. El anillo da daño (o protege)
    const definitiva = async b => {
      const a = F(b), d = F(1 - b), l = L(b), m = L(1 - b), at = a.kit.def; hud.cine(true); a.furor = 0; if (!b || modo === 'cpu') { S.defs++; suma(900); } son.tension = 1; son.grito(l.p.grito, { tono: .82, vol: .7 }); await chk(hud.corte(a, at, () => { marcas(); l.mirando = m.mirando = null; }));
      let res, r, rep = 0; const u = { q: 0, g: 0 }, mio = !b, total = () => res.dano * [1, 1.2, 1.42][u.q] * [1, .75, .45][u.g];
      const c = contexto(l, m, at.tipo, {
        vibra: op.vibra, qte: s => { if (modo === 'cpu') return; r = hud.qte(Math.max(.25, s - .07), !mio, () => m.centro(.5)); const k = r; if (auto()) espera(k.dur - .02).then(() => { if (!k.hecho) k.cierra(Math.random() < .55 ? 2 : 1); }); },
        golpe: frac => { if (r) { if (!r.hecho && r.t >= r.dur - .02) r.cierra(0); if (r.hecho) u[mio ? 'q' : 'g'] = r.res; } res ??= calcula(a, d, at); res.dano = Math.min(res.dano, d.max * .42); const fin = frac >= 1, q = Math.max(1, Math.round(fin ? total() - rep : total() * frac)); rep += q; d.ps = Math.max(0, d.ps - q); if (mio) { S.max = Math.max(S.max, rep); suma(q * 1.2); } hud.numero(m.centro(.7), q, { e: res.e, fin }); if (fin) { if (res.e > 1) hud.rotulo('Supereficaz', 'sup'); else if (res.e < 1) hud.rotulo('Poco eficaz', 'poco'); if (d.ps <= 0) { reloj.congela(.12); reloj.lenta(.28, .6); } } return { perfecto: u.q === 2, guardia: u.g === 2 }; },
      });
      await chk(definitivas[at.tipo](c)); if (u.q === 2 || u.g === 2) { S.perf++; suma(350); } await chk(c.fin()); hud.vida(0, F(0)); hud.vida(1, F(1)); acaba(d.ps <= 0 ? 1 - b : -1);
    };
    // dos rayos se cruzan: pulso con el anillo
    const choca = async (a0, a1) => {
      hud.cine(true); S.choq++; suma(700); hud.rotulo('¡Choque!', 'choque'); const f0 = F(0), f1 = F(1); for (const b of [0, 1]) { const l = L(b); l.base.copy(l.pos).setY(0); l.pos.y = 0; } const c1 = contexto(L(0), L(1), a0.tipo), c2 = contexto(L(1), L(0), a1.tipo), fz = (a0.poder * (a0.clase === 'physical' ? f0.at : f0.ae) - a1.poder * (a1.clase === 'physical' ? f1.at : f1.ae)) / (a0.poder * 150);
      const g = await chk(choque(c1, c2, { toque: async () => { if (modo === 'cpu') { await espera(.7); return az(-.6, .6) + fz * .3; } const r = hud.qte(.72, false, () => ({ x: .5, y: .27 })); if (auto()) espera(.7).then(() => { if (!r.hecho) r.cierra(Math.random() < .5 ? 2 : 1); }); await espera(.82); if (r.res === 2) { S.perf++; suma(200); } return [-.52, .16, .5][r.res ?? 0] + fz * .25 + az(-.08, .08); } }));
      const [ga, pe, at, l, pal] = g ? [f0, f1, a0, L(1), c1.pal] : [f1, f0, a1, L(0), c2.pal], res = calcula(ga, pe, at), q = Math.round(Math.min(res.dano * 1.15, pe.max * .4)); pe.ps = Math.max(0, pe.ps - q); mundo.marcoImpacto(pal.b, pal.c, .08); mundo.destello(pal.c, .6, 5); explosion(l.centro(.45), { f: 1.7, pal, tex: pal.tex }); arena.golpea(l.pos, 3.4, 2); hud.numero(l.centro(.7), q, { e: res.e, fin: 1 }); l.encaja(g ? L(0) : L(1), 1.6, pal.a); if (g) { suma(q * 1.6); S.max = Math.max(S.max, q); } await chk(espera(.85)); mundo.oscuro(0); hud.vida(0, f0); hud.vida(1, f1); acaba(pe.ps <= 0 ? (g ? 1 : 0) : -1);
    };
    // tras una escena: o alguien ha caído o se sigue peleando
    const acaba = b => { if (b < 0) { const [p, q] = tiempo.P; p.l.pos.y = q.l.pos.y = 0; sigue(); } else { const f = tiempo._fin; tiempo._fin = null; f?.(b); } };
    const cae = async b => { const l = L(b), o = L(1 - b); l.mirando = o.pos.clone().sub(l.pos).setY(0).normalize(); o.mirando = l.mirando.clone().negate(); l.base.copy(l.pos).setY(0); o.base.copy(o.pos).setY(0); hud.cine(true); son.tension = .6; cam(planos.recibe(l, o, { lado: b ? 1 : -1, ang: .8, r: 6 }), .15); son.grito(l.p.grito, { tono: .62, vol: .5 }); hud.rotulo('¡Fuera de combate!', 'ko'); if (b) suma(600); await chk(l.cae(o, contexto(l, o, F(b).p.tipos[0] || 'normal').pal)); l.fuera(); };
    // el siguiente entra a unos metros del que sigue en pie, hacia el centro
    const cambia = async b => { S.i[b]++; const f = F(b), l = await chk(trae(f, b)), o = L(1 - b); b ? this.L1 = l : this.L0 = l; const v = o.pos.clone().setY(0); if (v.length() < 2) v.copy(o.frente()).negate(); v.normalize(); l.base.copy(o.pos).setY(0).addScaledVector(v, -13); arena.choca(l.base, 1); l.pos.copy(l.base); l.mirando = o.pos.clone().sub(l.pos).setY(0).normalize(); o.mirando = l.mirando.clone().negate(); await entra(b); };
    /* ---- asaltos ---- */
    for (;;) {
      const f0 = F(0); hud.controles(f0); tiempo.pon(L(0), f0, L(1), F(1), op); son.tension = .3; await separa(); if (S.nuevo !== 1) { S.nuevo = 1; hud.rotulo('¡A luchar!', 'choque'); S.alLuchar?.(); }
      const b = await chk(tiempo.asalto()); let fin = false; son.tension = .6; await cae(b); if (modo === 'racha' && b === 1) { S.racha++; f0.ps = Math.min(f0.max, f0.ps + Math.round(f0.max * .25)); hud.vida(0, f0); const id = this.sorteo(1)[0]; S.eq[1].push(await chk(this.prepara(id).catch(() => this.prepara(this.sorteo(1)[0])))); const q = S.eq[1].at(-1), k = 1 + S.racha * .07; son.cargaGrito(q.p.grito); q.max = q.ps = Math.round(q.max * k); q.at *= k; q.ae *= k; hud.rotulo('Racha ' + S.racha, 'choque'); }
      if (S.i[b] + 1 >= S.eq[b].length) fin = b; else await cambia(b);
      if (fin !== false) { const g = fin === 1; hud.cine(true); hud.raiz.hidden = true; mundo.offObj = mundo.vertical ? .25 : 0; mundo.offXo = mundo.vertical ? 0 : .24; const l = L(g ? 0 : 1); l.mirando = null; l.base.copy(l.pos).setY(0); l.pos.y = 0; son.callaMusica(); if (l?.g) { cam(planos.heroe(l, { lado: 1, cerca: 1.25, ang: .5, alto: .2 }), .5); cam({ ...planos.orbita(l.pos, { r: 5 + l.H, alto: 1.4, a0: g ? 2.6 : -.6, a1: g ? 4.4 : 1, y: l.H * .55 }) }, .6, suave.es, 14); g || modo === 'cpu' ? son.victoria() : 0; l.aura(null, .9); for (let i = 0; i < 6; i++) espera(i * .5).then(() => { if (vivo()) arena.euforia.value = 1; }); } await chk(espera(1.1)); return { gana: g, ...S, rango: rango(S.pts * 3 / S.eq[1].length) }; }
    }
  },
};
