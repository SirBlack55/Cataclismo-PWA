// Arranque, bucle principal y navegación.
import { mundo, V } from './escena/mundo.js';
import { camara, planos } from './escena/camara.js';
import { part, TX } from './escena/particulas.js';
import { arena, ESC_TIPO } from './escena/arena.js';
import { Luchador } from './escena/luchador.js';
import * as Z from './escena/piezas.js';
import { reloj, espera, anima, suave, az } from './nucleo/reloj.js';
import { guardado } from './nucleo/guardado.js';
import { base, cargaBase, pokemon, mini } from './nucleo/api.js';
import { son } from './nucleo/audio.js';
import { TIPOS } from './ataques/tipos.js';
import { combate } from './combate/director.js';
import { hud } from './combate/hud.js';
import { tiempo } from './combate/tiempo.js';
import { controles } from './combate/controles.js';
import * as P from './ui/pantallas.js';
const { $, $$ } = P;

/* ---------- bucle ---------- */
let ant = 0, pausa = false;
export function paso(dr, dibuja = true) {
  reloj.tick(dr); const d = reloj.dt; camara.paso(dr); combate.L0?.paso(d); combate.L1?.paso(d); muestra?.paso(d); mundo.paso(dr); part.paso(d); arena.paso(d); son.paso(); if (dibuja) mundo.dibuja();
}
let muestra = null, fallo = 0;
function bucle(t) { requestAnimationFrame(bucle); const dr = Math.min(.1, (t - ant) / 1000 || .016); ant = t; if (pausa || window.__parado || !visible()) return; try { paso(dr); mundo.vigila(dr); } catch (e) { if (fallo++ < 3) console.error(e); } }
const visible = () => arena.g && !$('#p-equipo').classList.contains('ve');

/* ---------- escaparate del inicio: tu líder en la arena ---------- */
let vez = 0;
async function escaparate() {
  const yo = ++vez, i = guardado.d.equipo[0]; muestra?.fuera(); muestra = null; const t = P.tipoDe(i); if (arena.nombre !== ESC_TIPO[t]) arena.pone(ESC_TIPO[t] || 'estadio'); reloj.vacia(); mundo.limpia(); part.limpia(); const g = () => mundo.vertical;
  const enc = (H, W) => { const r = Math.max(5.6, 2.6 + H * 1.25 + W * .75); camara.plano({ pos: k => V(Math.sin(-.7 + k * 1.4) * r, 1.2, Math.cos(-.7 + k * 1.4) * r), mira: V(0, .5 + H * .42, 0), fov: 44 }, 0, suave.lin, 40); }; enc(2.6, 2); mundo.offObj = mundo.off = g() ? .13 : 0; mundo.offXo = mundo.offX = g() ? 0 : .2;
  try { const p = await pokemon(i), l = await Luchador.carga(p, 1); if (yo !== vez || combate.activo) { return; } l.base.set(0, 0, 0); l.pos.copy(l.base); l.entraEscena(); l.p = p; muestra = l; enc(l.H, l.W); l.un().uAuC.value.set(TIPOS[t].a); l.un().uAu.value = .55; l.aparece(TIPOS[t]); Z.aro(V(0, .1, 0), { r: 6, pal: TIPOS[t], dur: .7 }); mundo.luz(V(2, 3, 3), TIPOS[t].a, 2.5, 1e9).fija = true;
    const pul = async () => { while (yo === vez && muestra === l) { await espera(az(2.4, 4)); Z.aro(V(l.pos.x, .1, 0), { r: 7, pal: TIPOS[t], dur: 1.1, grueso: .1 }); part.e({ n: 26, pos: V(l.pos.x, 0, 0), radio: 2, plano: true, sube: [1.5, 5], vida: [.8, 1.8], tam: [.1, .32], tex: TIPOS[t].tex, color: [TIPOS[t].a, TIPOS[t].c], brillo: 1.5, giro: 3 }); mundo.onda(l.centro(), .2, .8); } }; pul();
  } catch { /* sin conexión: queda la arena sola */ }
}
function inicio() { pausa = false; combate.sal(); P.pintaInicio(); P.ver('p-inicio'); escaparate(); son.musica('menu'); }

/* ---------- combate ---------- */
let ultimo = null, candado;
async function pelea(modo, repite) {
  son.desbloquea(); const n = guardado.d.ajustes.trio ?? 3, eq = guardado.d.equipo; const a = repite || { modo, mio: modo === 'cpu' ? combate.sorteo(1) : modo === 'racha' ? [...eq] : eq.slice(0, n), rival: [] }; a.rival = combate.sorteo(modo === 'duelo' ? a.mio.length : 1, a.mio); if (modo === 'cpu') a.mio = combate.sorteo(1, a.rival); ultimo = a; son.confirma(); son.callaMusica();
  vez++; muestra?.fuera(); muestra = null; combate.sal(); reloj.velocidad = guardado.d.ajustes.velocidad; P.abreVS(a.mio[0], a.rival[0]); try { candado = await navigator.wakeLock?.request('screen'); } catch { /* da igual */ }
  const t0 = performance.now(); let S; try {
    const p = combate.juega({ ...a, av: P.avanceVS }); S = combate.activo; S.empieza = () => { P.ver(''); mandos(); }; S.alLuchar = guia; const r = await p; const m = guardado.d.marcas; m.combates++; if (r.gana && modo !== 'cpu') m.victorias++; if (modo === 'racha') { if (r.racha > m.racha) { m.racha = r.racha; r.record = 1; } } m.espectaculo = Math.max(m.espectaculo, modo === 'cpu' ? 0 : r.pts); m.perfectos += r.perf; m.choques += r.choq; m.definitivas += r.defs; guardado.guarda(); P.abreFin(r); if (r.record) P.aviso('¡Nuevo récord de racha!');
  } catch (e) { console.error(e); if (combate.activo && combate.activo !== S) return; inicio(); P.aviso(navigator.onLine ? 'No se han podido cargar los datos. Inténtalo otra vez.' : 'Sin conexión: este combate necesita Pokémon que aún no has descargado.', 4200); } finally { candado?.release?.().catch(() => {}); }
}
function mandos() { const a = guardado.d.ajustes, c = combate.S?.modo === 'cpu'; $('#hud').classList.toggle('solo', c || a.auto); $('#b-auto').hidden = c; $('#b-auto').setAttribute('aria-pressed', a.auto); $('#b-vel').textContent = 'x' + String(a.velocidad).replace('.', ','); }
// la primera vez enseña los controles hasta que te mueves
function guia() { const m = guardado.d.marcas; if (m.guia || guardado.d.ajustes.auto || combate.S?.modo === 'cpu') return; controles.tocado = false; const g = $('#guia'); g.hidden = false; const t0 = reloj.real, iv = setInterval(() => { if (!combate.activo || (controles.tocado && reloj.real - t0 > 5) || reloj.real - t0 > 14) { clearInterval(iv); g.hidden = true; if (controles.tocado) { m.guia = 1; guardado.guarda(); } } }, 200); }
const para = si => { pausa = si; controles.limpia(); if (si) son.callaMusica(); else if (combate.activo) son.musica('combate'); };
$('#b-auto').onclick = e => { e.stopPropagation(); const a = guardado.d.ajustes; a.auto = !a.auto; guardado.guarda(); mandos(); son.ui(); };
$('#b-vel').onclick = e => { e.stopPropagation(); const a = guardado.d.ajustes; a.velocidad = { 1: 1.5, 1.5: 2, 2: 1 }[a.velocidad] || 1; reloj.velocidad = a.velocidad; guardado.guarda(); mandos(); son.ui(); };
$('#b-pausa').onclick = e => { e.stopPropagation(); para(true); $('#d-pausa').showModal(); };
$('#d-pausa').addEventListener('close', () => { if (combate.activo && !$('#d-ajustes').open) para(false); });
$('#d-ajustes').addEventListener('close', () => { if (combate.activo) para(false); });
document.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; if (a === 'sigue') $('#d-pausa').close(); if (a === 'cierra') $('#d-ajustes').close(); if (a === 'sale') { combate.activo = null; $('#d-pausa').close(); inicio(); } if (a === 'ajustes') { P.abreAjustes(); $('#d-pausa').close(); } });

/* ---------- entradas ---------- */
addEventListener('pointerdown', e => { son.desbloquea(); if (!e.target.closest('button,dialog,input')) hud.toque(); if (!son._mt && !combate.activo && $('#p-inicio').classList.contains('ve')) son.musica('menu'); }, { passive: true });
addEventListener('keydown', e => { if (e.repeat || e.target.matches('input') || !combate.activo) return; if (e.code === 'Space' || e.code === 'Enter') { if (!e.target.closest('button')) { e.preventDefault(); hud.toque(); } } if (e.key === 'Escape' && !$('dialog[open]')) $('#b-pausa').click(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && combate.activo && !$('dialog[open]') && !$('#hud').hidden) $('#b-pausa').click(); });
document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
controles.inicia(); controles.alPulsar = () => hud.toque();
$('#b-duelo').onclick = () => pelea('duelo'); $('#b-racha').onclick = () => pelea('racha'); $('#b-cpu').onclick = () => pelea('cpu'); $('#b-equipo').onclick = $('#b-eq2').onclick = () => { son.desbloquea(); son.ui(); if (combate.activo) combate.sal(); P.abreEquipo(); }; $('#b-listo').onclick = () => { son.confirma(); inicio(); }; $('#b-casa').onclick = inicio; $('#b-otra').onclick = () => pelea(ultimo.modo); $('#b-ajustes').onclick = () => { son.desbloquea(); P.abreAjustes(); }; $$('.seg button').forEach(b => { b.onclick = () => { guardado.d.ajustes.trio = +b.dataset.n; guardado.guarda(); son.ui(); P.pintaInicio(); }; });

/* ---------- PWA ---------- */
let instala; addEventListener('beforeinstallprompt', e => { e.preventDefault(); instala = e; $('#b-instala').hidden = false; }); addEventListener('appinstalled', () => { $('#b-instala').hidden = true; });
$('#b-instala').onclick = async () => { await instala?.prompt(); instala = null; $('#b-instala').hidden = true; };
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.__unArchivo) navigator.serviceWorker.register('sw.js').catch(() => {});

/* ---------- arranque ---------- */
// dibuja una vez cada efecto fuera de cámara para que no haya tirones la primera vez
function calienta() { const pal = TIPOS.fire, p = V(0, -40, 0), q = V(0, -40, 1); [() => Z.rayo(p, q, { pal, dur: .02, espiral: 1 }), () => Z.rayo(p, q, { pal, dur: .02, normal: true }), () => Z.relampago(p, q, { pal, dur: .02 }), () => Z.estela(() => p, { pal, dur: .02 }), ...[0, 1, 2].map(m => () => Z.esfera(p, { pal, modo: m, dur: .02 })), () => Z.bola(p, { pal, dur: .02 }), () => Z.aro(p, { pal, dur: .02 }), () => Z.columna(p, { pal, dur: .02 }), () => Z.columna(p, { pal, dur: .02, normal: true }), () => Z.grieta(p, { pal, dur: .02 }), () => Z.puas([{ p, h: 1 }], { dur: .02, hielo: true }), () => Z.puas([{ p, h: 1 }], { dur: .02, roca: true }), () => Z.escombros(p, { n: 1, dur: .02 }), () => Z.roca({ dur: .02 }).ob.position.copy(p), () => Z.tajo(p, { pal, dur: .02 }), () => Z.agujero(() => p, { pal, dur: .02 }), () => Z.luna(p, { pal, dur: .02 }), () => Z.flor(p, { pal, dur: .02 }), () => Z.cupula(p, { pal, dur: .02 }), () => Z.halo(() => p, { pal, dur: .02 }), () => Z.marca(p, { pal, dur: .02 }), () => { Z.fauces(() => p, { pal }).dur = .02; }].forEach(f => f()); Z.ola({ pal }).dur = .02; mundo.r.compile(mundo.escena, mundo.cam); }
async function arranca() {
  P.ver('p-carga'); $('#b-reintenta').hidden = true; $('#carga-t').textContent = 'Preparando la arena'; await guardado.carga(); P.aplicaAjustes();
  if (!mundo.r) { try { mundo.inicia($('#c'), { calidad: guardado.d.ajustes.calidad, destellos: guardado.d.ajustes.destellos }); } catch (e) { console.error(e); $('#carga-t').textContent = 'Este navegador no tiene gráficos 3D (WebGL). Prueba con Chrome o Safari actualizado.'; return; } part.inicia(); mundo.alBajar = pr => { part.factor = pr < 1 ? .65 : .85; }; arena.pone('estadio'); calienta(); requestAnimationFrame(bucle); }
  try { await cargaBase(k => $('#p-carga .barra').style.setProperty('--k', k)); } catch (e) { console.error(e); $('#carga-t').textContent = navigator.onLine ? 'No llego a la PokéAPI. Si estás viendo una vista previa, abre el juego en el navegador.' : 'La primera vez hace falta conexión para descargar los datos.'; $('#b-reintenta').hidden = false; return; }
  guardado.d.equipo = guardado.d.equipo.filter(i => base.porId.has(i)); while (guardado.d.equipo.length < 3) guardado.d.equipo.push(combate.sorteo(1)[0]); inicio();
}
$('#b-reintenta').onclick = arranca;
window.__juego = { tiempo, controles, sinMuestra() { vez++; muestra?.fuera(); muestra = null; }, paso, combate, mundo, reloj, camara, arena, part, guardado, son, base, hud };
arranca();
