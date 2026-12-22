// Entrada del jugador: joystick táctil flotante, botones, teclado y mando. Todo acaba en tiempo.P[0].m
import { camara } from '../escena/camara.js';
const $ = s => document.querySelector(s);
const e = { x: 0, y: 0, ata: 0, esp: -1, tEsp: 0, esq: false, def: false }, tec = new Set(); let gp = {}, dedo = null, ox = 0, oy = 0; const R = 52;
export const controles = {
  tocado: false,
  // pasa la entrada a un peleador, girada según la cámara
  aplica(P) {
    this.mando(); let x = e.x + (gp.x || 0), y = e.y + (gp.y || 0); if (tec.size) { x += (tec.has('d') ? 1 : 0) - (tec.has('a') ? 1 : 0); y += (tec.has('s') ? 1 : 0) - (tec.has('w') ? 1 : 0); } const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; } if (n > .1) this.tocado = true;
    const q = camara.yaw ?? 0, fx = Math.sin(q), fz = Math.cos(q), m = P.m; m.x = -fz * x - fx * y; m.z = fx * x - fz * y; m.ata = e.ata > 0 || tec.has('j') || !!gp.ata;
    if (e.esp >= 0) { m.esp = e.esp; m.tEsp = .4; e.esp = -1; } if (e.esq) { e.esq = false; m.esq = { x: m.x, z: m.z }; } if (e.def) { e.def = false; m.def = 1; }
  },
  limpia() { Object.assign(e, { x: 0, y: 0, ata: 0, esp: -1, esq: false, def: false }); tec.clear(); dedo = null; $('#palanca').classList.remove('ve'); $('#b-ata').classList.remove('on'); },
  especial(i) { this.tocado = true; if (i === 3) e.def = true; else e.esp = i; }, esquiva() { this.tocado = true; e.esq = true; },
  // mando físico (botones estándar): A atacar, B esquivar, X/Y/RB ataques, LB+RB o RT definitiva
  mando() { gp = {}; const g = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.buttons.length > 9); if (!g) return; const z = v => Math.abs(v) < .18 ? 0 : v, b = i => g.buttons[i]?.pressed; gp.x = z(g.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0); gp.y = z(g.axes[1] || 0) + (b(13) ? 1 : 0) - (b(12) ? 1 : 0); gp.ata = b(0); const an = this._g || {}; const nu = i => b(i) && !an[i]; if (nu(1) || nu(4)) this.esquiva(); if (nu(2)) this.especial(0); if (nu(3)) this.especial(1); if (nu(5)) this.especial(2); if (nu(7) || nu(6)) this.especial(3); this._g = Object.fromEntries(g.buttons.map((x, i) => [i, x.pressed])); if (g.buttons.some(x => x.pressed)) { this.tocado = true; this.alPulsar?.(); } },
  inicia() {
    const zona = $('#zona'), pa = $('#palanca'), bo = $('#palanca i'); const mueve = ev => { let x = ev.clientX - ox, y = ev.clientY - oy; const n = Math.hypot(x, y); if (n > R * 1.35) { ox += x * (1 - R * 1.35 / n); oy += y * (1 - R * 1.35 / n); pa.style.left = ox + 'px'; pa.style.top = oy + 'px'; } if (n > R) { x *= R / n; y *= R / n; } bo.style.transform = `translate(${x}px,${y}px)`; e.x = Math.abs(x) < 6 ? 0 : x / R; e.y = Math.abs(y) < 6 ? 0 : y / R; };
    zona.addEventListener('pointerdown', ev => { if (dedo !== null) return; dedo = ev.pointerId; zona.setPointerCapture(dedo); ox = ev.clientX; oy = ev.clientY; pa.style.left = ox + 'px'; pa.style.top = oy + 'px'; pa.classList.add('ve'); mueve(ev); this.tocado = true; });
    zona.addEventListener('pointermove', ev => { if (ev.pointerId === dedo) mueve(ev); }); const suelta = ev => { if (ev.pointerId !== dedo) return; dedo = null; e.x = e.y = 0; bo.style.transform = ''; pa.classList.remove('ve'); pa.style.left = pa.style.top = ''; }; zona.addEventListener('pointerup', suelta); zona.addEventListener('pointercancel', suelta);
    const ba = $('#b-ata'), dedos = new Set(), pon = () => { e.ata = dedos.size; ba.classList.toggle('on', !!dedos.size); }; ba.addEventListener('pointerdown', ev => { ba.setPointerCapture(ev.pointerId); dedos.add(ev.pointerId); pon(); this.tocado = true; }); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) ba.addEventListener(t, ev => { dedos.delete(ev.pointerId); pon(); });
    $('#b-esq').addEventListener('pointerdown', () => this.esquiva()); $('#ataques').addEventListener('pointerdown', ev => { const b = ev.target.closest('.at'); if (b) this.especial(+b.dataset.i); });
    const K = { ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd', KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', KeyJ: 'j' }; addEventListener('keydown', ev => { if (ev.target.matches?.('input')) return; const k = K[ev.code]; if (k) { tec.add(k); if (ev.code.startsWith('Arrow') && !document.querySelector('#hud').hidden) ev.preventDefault(); } if (ev.repeat) return; if (ev.code === 'Space' || ev.code === 'KeyK') this.esquiva(); const i = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, KeyU: 0, KeyI: 1, KeyO: 2, KeyL: 3 }[ev.code]; if (i !== undefined) this.especial(i); }); addEventListener('keyup', ev => { const k = K[ev.code]; if (k) tec.delete(k); }); addEventListener('blur', () => this.limpia());
  },
};
