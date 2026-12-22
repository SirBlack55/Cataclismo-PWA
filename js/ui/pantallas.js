// Pantallas y menús.
import { guardado } from '../nucleo/guardado.js';
import { base, mini, vivo, NT } from '../nucleo/api.js';
import { TIPOS } from '../ataques/tipos.js';
import { son } from '../nucleo/audio.js';
import { mundo } from '../escena/mundo.js';
import { camara } from '../escena/camara.js';
import { reloj } from '../nucleo/reloj.js';
export const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
export const ver = id => { $$('.pan').forEach(p => p.classList.toggle('ve', p.id === id)); };
let tA; export const aviso = (t, ms = 2600) => { const e = $('#aviso'); e.textContent = t; e.classList.add('ve'); clearTimeout(tA); tA = setTimeout(() => e.classList.remove('ve'), ms); };
export const tipoDe = i => base.tiposDe.get(i)?.[0] || 'normal';
export const tinta = i => { const t = TIPOS[tipoDe(i)]; document.documentElement.style.setProperty('--t', t.ui); document.documentElement.style.setProperty('--tx', t.tx); };
export const nombre = i => base.porId.get(i)?.n || '';
const img = (src, alt = '') => { const e = new Image(); e.alt = alt; e.src = src; e.onerror = () => { e.style.visibility = 'hidden'; }; return e; };

/* ---------- inicio ---------- */
export function pintaInicio() { const d = guardado.d; tinta(d.equipo[0]); $('#mi-trio').replaceChildren(...d.equipo.map(i => img(mini(i), nombre(i)))); $('#r-racha').textContent = d.marcas.racha ? 'Récord: ' + d.marcas.racha : 'Hasta caer'; $$('.seg button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === (d.ajustes.trio ?? 3))); }

/* ---------- equipo ---------- */
let hueco = 0, filtro = '', busca = '', sello = 0; const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function abreEquipo() {
  hueco = 0; pintaRanuras(); const f = $('#f-tipos'); if (!f.children.length) { const pon = (v, n, t) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.v = v; if (t) { b.style.setProperty('--t', t.ui); b.style.setProperty('--tx', t.tx); } b.onclick = () => { filtro = filtro === v ? '' : v; son.ui(); pintaRejilla(); }; f.append(b); }; const cl = { ui: '#fff', tx: '#14110f' }; pon('', 'Todos', cl); pon('formas', 'Megas y formas', cl); NT.forEach(t => pon(t, TIPOS[t].n, TIPOS[t])); $('#busca').oninput = e => { busca = norm(e.target.value.trim()); pintaRejilla(); }; } pintaRejilla(); ver('p-equipo');
}
function pintaRanuras() { const d = guardado.d; tinta(d.equipo[hueco]); $('#ranuras').replaceChildren(...d.equipo.map((i, k) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', k === hueco); b.setAttribute('aria-label', `Puesto ${k + 1}: ${nombre(i)}`); const n = document.createElement('b'); n.textContent = nombre(i); b.append(img(mini(i)), n); b.onclick = () => { hueco = k; son.ui(k); pintaRanuras(); marca(); }; return b; })); }
const marca = () => $$('#rejilla button').forEach(b => b.classList.toggle('mio', guardado.d.equipo.includes(+b.dataset.i)));
function pintaRejilla() {
  $$('#f-tipos button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === filtro)); const l = base.lista.filter(x => (filtro === 'formas' ? x.forma : !filtro ? (busca || !x.forma) : base.tiposDe.get(x.i)?.includes(filtro)) && (!busca || norm(x.n).includes(busca) || String(x.i) === busca)); const r = $('#rejilla'), yo = ++sello; r.replaceChildren(); r.scrollTop = 0; if (!l.length) { const p = document.createElement('p'); p.textContent = 'Ninguno coincide. Prueba con otro nombre o quita el filtro.'; r.append(p); return; }
  const tanda = k => { if (yo !== sello) return; const f = document.createDocumentFragment(); l.slice(k, k + 90).forEach(x => { const b = document.createElement('button'), t = base.tiposDe.get(x.i) || ['normal'], n = document.createElement('b'), m = img(mini(x.i)); m.loading = 'lazy'; b.type = 'button'; b.dataset.i = x.i; b.style.setProperty('--t', TIPOS[t[0]].ui); b.style.setProperty('--t2', TIPOS[t[1] || t[0]].ui); n.textContent = x.n; b.append(m, n); f.append(b); }); r.append(f); marca(); if (k + 90 < l.length) requestAnimationFrame(() => tanda(k + 90)); }; tanda(0);
}
$('#rejilla').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i, d = guardado.d, ya = d.equipo.indexOf(i); if (ya >= 0) { [d.equipo[ya], d.equipo[hueco]] = [d.equipo[hueco], d.equipo[ya]]; } else d.equipo[hueco] = i; son.confirma(); hueco = (hueco + 1) % 3; guardado.guarda(); pintaRanuras(); marca(); });
$('#b-azar').onclick = () => { const l = base.lista.filter(x => !x.forma), s = new Set(); while (s.size < 3) s.add(l[Math.random() * l.length | 0].i); guardado.d.equipo = [...s]; guardado.guarda(); son.confirma(); hueco = 0; pintaRanuras(); marca(); };

/* ---------- versus y final ---------- */
export function abreVS(a, b) { const pon = (s, i) => { const e = $(s), m = e.querySelector('img'); e.style.setProperty('--t', TIPOS[tipoDe(i)].ui); m.style.width = ''; m.onload = () => { const k = Math.min(innerWidth * (innerWidth > innerHeight ? .36 : .78), innerHeight * (innerWidth > innerHeight ? .62 : .4)) / 76, q = Math.min(1, (innerWidth > innerHeight ? innerWidth * .4 : innerWidth * .86) / (m.naturalWidth * k), innerHeight * (innerWidth > innerHeight ? .7 : .42) / (m.naturalHeight * k)); m.style.width = Math.round(m.naturalWidth * k * q) + 'px'; }; m.src = vivo(i); m.onerror = () => { m.onerror = null; m.src = mini(i); }; e.querySelector('b').textContent = nombre(i); }; pon('.l0', a); pon('.l1', b); $('#p-vs .barra').style.setProperty('--k', 0); $$('#p-vs .lado,#p-vs strong').forEach(e => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; }); ver('p-vs'); }
export const avanceVS = k => $('#p-vs .barra').style.setProperty('--k', k);
export function abreFin(r) {
  const c = r.modo === 'cpu', id = r.eq[r.gana ? 0 : 1][Math.min(r.i[r.gana ? 0 : 1], r.eq[r.gana ? 0 : 1].length - 1)].p; tinta(id.id); $('#fin-t').textContent = r.modo === 'racha' ? `Racha de ${r.racha}` : c ? `Gana ${id.nombre}` : r.gana ? 'Victoria' : 'Derrota'; $('#fin-r').textContent = c ? '' : r.rango; const f = [['Espectáculo', r.pts.toLocaleString('es')], ['Toques perfectos', r.perf], ['Choques', r.choq], ['Definitivas', r.defs], ['Mayor golpe', r.max]]; $('#fin-d').replaceChildren(...(c ? f.slice(2, 4) : f).flatMap(([a, b]) => { const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; return [x, y]; })); ver('p-fin');
}

/* ---------- ajustes ---------- */
const OP = [['sonido', 'Efectos y gritos', v => { son.on.sonido = v; }], ['musica', 'Música', v => son.volMusica(v)], ['vibracion', 'Vibración'], ['destellos', 'Destellos fuertes', v => { mundo.destellos = v; }]];
export function abreAjustes() {
  const a = guardado.d.ajustes, z = $('#aj'); z.replaceChildren(); for (const [k, n, f] of OP) { const b = document.createElement('button'); b.type = 'button'; b.className = 'opc'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', a[k]); const s = document.createElement('span'); s.textContent = n; b.append(s, document.createElement('i')); b.onclick = () => { a[k] = !a[k]; b.setAttribute('aria-checked', a[k]); f?.(a[k]); guardado.guarda(); son.ui(); }; z.append(b); }
  const b = document.createElement('button'), s = document.createElement('span'), v = document.createElement('span'), N = { auto: 'Automática', alta: 'Alta', baja: 'Baja' }; b.type = 'button'; b.className = 'opc'; s.textContent = 'Calidad gráfica'; v.textContent = N[a.calidad]; b.append(s, v); b.onclick = () => { a.calidad = { auto: 'alta', alta: 'baja', baja: 'auto' }[a.calidad]; v.textContent = N[a.calidad]; mundo.calidad = a.calidad; mundo.pr = 0; mundo.redimensiona(); guardado.guarda(); son.ui(); }; z.append(b);
  const c = document.createElement('button'), n = document.createElement('span'), w = document.createElement('span'); c.type = 'button'; c.className = 'opc'; n.textContent = 'Cámara'; const T3 = { cerca: 'Cerca', normal: 'Normal', lejos: 'Lejos' }; w.textContent = T3[a.camara]; c.append(n, w); c.onclick = () => { a.camara = { cerca: 'normal', normal: 'lejos', lejos: 'cerca' }[a.camara] || 'normal'; w.textContent = T3[a.camara]; camara.lejania = LEJ[a.camara]; guardado.guarda(); son.ui(); }; z.append(c); $('#d-ajustes').showModal();
}
const LEJ = { cerca: .72, normal: 1, lejos: 1.35 };
export function aplicaAjustes() { camara.lejania = LEJ[guardado.d.ajustes.camara] || 1; const a = guardado.d.ajustes; son.on.sonido = a.sonido; son.on.musica = a.musica; mundo.destellos = a.destellos; reloj.velocidad = a.velocidad; }
$('#b-exporta').onclick = () => { const u = URL.createObjectURL(new Blob([guardado.exporta()], { type: 'application/json' })), l = document.createElement('a'); l.href = u; l.download = 'cataclismo-partida.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
$('#b-importa').onclick = () => $('#f-importa').click();
$('#f-importa').onchange = async e => { try { await guardado.importa(await e.target.files[0].text()); aplicaAjustes(); pintaInicio(); aviso('Partida importada'); } catch { aviso('Ese archivo no es una partida de Cataclismo'); } e.target.value = ''; };
