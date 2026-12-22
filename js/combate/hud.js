// Interfaz del combate (HTML encima del 3D): barras, botones, anillo de ritmo, rótulos y números.
import { mundo, V } from '../escena/mundo.js';
import { TIPOS } from '../ataques/tipos.js';
import { anima, espera, reloj, suave } from '../nucleo/reloj.js';
import { son } from '../nucleo/audio.js';
import { DIBUJO } from '../ataques/vivos.js';
import { forma } from './tiempo.js';
const $ = s => document.querySelector(s), h = (t, c, x = '') => { const e = document.createElement(t); e.className = c; e.textContent = x; return e; };
const col = (e, t) => { e.style.setProperty('--t', TIPOS[t].ui); e.style.setProperty('--tx', TIPOS[t].tx); return e; };
export const hud = {
  raiz: $('#hud'), manual: true,
  monta() { this.raiz.hidden = false; this.raiz.classList.remove('cine'); this._e = -1; $('#numeros').replaceChildren(); $('#rotulo').replaceChildren(); },
  desmonta() { this.raiz.hidden = true; this._r = null; $('#anillo').hidden = true; $('#corte').className = ''; this.combo(0); },
  cine(si) { this.raiz.classList.toggle('cine', si); mundo.offObj = si ? 0 : (mundo.vertical ? .1 : 0); mundo.offXo = si || mundo.vertical ? 0 : .07; if (si) this.combo(0); },
  placa(b, f, equipo, i) {
    const e = $(b ? '#rival' : '#mio'); e.replaceChildren(); const n = h('div', 'nom'); n.append(h('b', '', f.p.nombre)); f.p.tipos.forEach(t => n.append(col(h('i', 'tipo', TIPOS[t].n), t))); const v = h('div', 'vida'); v.innerHTML = '<s></s><u></u><em></em>'; const pie = h('div', 'pie'), pu = h('div', 'puntos'); for (let k = 0; k < equipo; k++) pu.append(h('i', k < i ? 'x' : k === i ? 'o' : '')); const fu = h('div', 'furor'); fu.append(h('u', '')); pie.append(pu, fu); e.append(n, v, pie); e.classList.remove('entra'); void e.offsetWidth; e.classList.add('entra'); this.vida(b, f);
  },
  vida(b, f) { const e = $(b ? '#rival' : '#mio'), k = Math.max(0, f.ps / f.max), v = e.querySelector('.vida'); if (!v) return; v.style.setProperty('--k', k); v.dataset.n = k > .5 ? '' : k > .22 ? 'm' : 'b'; v.querySelector('em').textContent = Math.max(0, f.ps); const u = e.querySelector('.furor'); u.style.setProperty('--k', f.furor / 100); u.classList.toggle('lleno', f.furor >= 100); },
  // botones de ataque del Pokémon activo
  controles(f) {
    const z = $('#ataques'); z.replaceChildren(); const pon = (a, i, forma) => { const b = col(h('button', 'at' + (a.def ? ' def' : '')), a.tipo); b.type = 'button'; b.dataset.i = i; b.innerHTML = `<svg viewBox="0 0 24 24"><path d="${a.def ? 'M12 2l2.600 6.600L21 7l-4.500 5 4.500 5-6.400-1.600L12 22l-2.600-6.600L3 17l4.500-5L3 7l6.400 1.600z' : DIBUJO[forma]}"/></svg>`; const n = h('b', '', a.n); if (a.n.length > 11) n.classList.add('largo'); b.append(n); z.append(b); return b; };
    this._bot = [pon(f.kit.def, 3), ...f.kit.ataques.map((a, i) => pon(a, i, forma(a)[0]))]; this._k = [];
  },
  // flecha sobre el rival cuando está lejos, para no perderlo de vista
  marca(a, b) { const m = $('#mira'), D = Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z), q = D > 6.5 && b.vis !== false ? mundo.pant(b.pos.clone().setY(b.pos.y + b.H + .35)) : null, ve = !!q && q.z < 1 && q.x > .03 && q.x < .97; if (ve !== this._mv) { this._mv = ve; m.classList.toggle('ve', ve); } if (ve) m.style.transform = `translate(${(q.x * mundo.w).toFixed(1)}px,${((1 - q.y) * mundo.h).toFixed(1)}px)`; },
  refresca(P) { const b = this._bot; if (!b) return; [P.f.furor / 100, ...P.cd.map((c, i) => 1 - c / P.cdm[i])].forEach((k, i) => { const q = Math.round(k * 50) / 50; if (this._k[i] === q) return; const antes = this._k[i]; this._k[i] = q; b[i].style.setProperty('--k', q); b[i].classList.toggle('no', q < 1); if (q >= 1 && antes < 1) { b[i].classList.remove('ya'); void b[i].offsetWidth; b[i].classList.add('ya'); } }); const e = Math.floor(P.esq); if (this._e !== e) { this._e = e; $('#b-esq').dataset.n = e; } },
  alerta(s) { const e = $('#b-esq'); e.classList.remove('peligro'); void e.offsetWidth; e.style.setProperty('--d', Math.max(.25, s) + 's'); e.classList.add('peligro'); },
  combo(n) { const e = $('#combo'); if (n < 3) { e.hidden = true; return; } e.hidden = false; e.firstChild.textContent = n; e.classList.remove('ve'); void e.offsetWidth; e.classList.add('ve'); },
  /* --- anillo de ritmo: devuelve 0 fallo, 1 bien, 2 perfecto --- */
  qte(seg, defensa, donde) {
    this._r?.cierra(0); const e = $('#anillo'); e.hidden = false; e.className = defensa ? 'def' : 'atq'; e.querySelector('span').textContent = defensa ? '¡Defiende!' : '¡Toca!'; const r = { t: 0, dur: seg, res: null, hecho: false, cierra: q => { if (r.hecho) return; r.hecho = true; r.res = q; e.className += ' f' + q; setTimeout(() => { if (this._r === r) e.hidden = true; }, 220); if (q === 2) { son.perfecto(); this.rotulo('¡Perfecto!', defensa ? 'g' : 'p'); } else if (q === 1) { son.bien(); this.rotulo('¡Bien!', 'b'); } } }; this._r = r; r.donde = donde;
    anima(seg + .1, (k, dt) => { if (r.hecho) return; r.t += dt; const u = Math.min(1, r.t / r.dur), w = donde?.() || { x: .5, y: .5 }, q = w.isVector3 ? mundo.pant(w) : w; e.style.left = Math.max(22, Math.min(78, q.x * 100)) + '%'; e.style.top = Math.max(20, Math.min(72, (1 - q.y) * 100)) + '%'; e.style.setProperty('--s', 1 + (1 - u) * 1.5); }).then(() => { if (!r.hecho) r.cierra(0); }); return r;
  },
  toque() { const r = this._r; if (!r || r.hecho || r.t < .08) return; const f = Math.abs(r.dur - r.t) / reloj.velocidad; r.cierra(f < .085 ? 2 : f < .2 ? 1 : 0); if (r.res === 0) son.fallo(); },
  numero(p, n, { e = 1, cr, fin, mini } = {}) { const s = mundo.pant(p); if (s.z > 1) return; const x = h('div', 'num' + (e > 1 ? ' sup' : e < 1 ? ' poco' : '') + (fin ? ' fin' : '') + (mini ? ' mini' : ''), n); x.style.left = Math.max(12, Math.min(88, s.x * 100 + (Math.random() * 14 - 7))) + '%'; x.style.top = Math.max(16, Math.min(80, (1 - s.y) * 100 - 4 - Math.random() * 7)) + '%'; if (cr) x.append(h('small', '', 'Crítico')); $('#numeros').append(x); setTimeout(() => x.remove(), 1150); },
  rotulo(t, c = '') { const x = h('div', 'rot ' + c, t); $('#rotulo').append(x); setTimeout(() => x.remove(), 1000); },
  // nombre del ataque en banda diagonal
  ataque(a, b) { $('#rotulo').querySelector('.banda.' + (b ? 'riv' : 'yo'))?.remove(); const x = col(h('div', 'banda ' + (b ? 'riv' : 'yo')), a.tipo); x.append(h('b', '', a.n)); $('#rotulo').append(x); setTimeout(() => x.remove(), 1200); },
  // plano de corte de la definitiva
  async corte(f, a, alDestello) {
    const e = col($('#corte'), a.tipo); const im = e.querySelector('img'); im.src = f.p.sprites.frente || f.p.sprites.fijo || ''; e.querySelector('b').textContent = a.n; e.querySelector('i').textContent = f.p.nombre; e.className = ''; void e.offsetWidth; e.className = 've'; son.definitiva(); mundo.oscuro(.8, '#000'); await espera(1.45); e.className = 've sale'; mundo.destello('#fff', .9, 3.4); alDestello?.(); await espera(.12); e.className = '';
  },
  async nombre(f, b) { const x = col(h('div', 'gran ' + (b ? 'riv' : 'yo')), f.p.tipos[0] || 'normal'); x.append(h('b', f.p.nombre.length > 11 ? 'largo' : '', f.p.nombre)); $('#rotulo').append(x); setTimeout(() => x.remove(), 1500); },
};
