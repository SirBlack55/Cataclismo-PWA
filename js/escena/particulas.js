// Partículas: dos sistemas (brillo aditivo y opaco) con un atlas dibujado al arrancar.
import * as T from '../vendor/three.min.js';
import { mundo, V, C, U, SUMA } from './mundo.js';
import { reloj, az } from '../nucleo/reloj.js';
export const TX = { halo: 0, punto: 1, humo: 2, llama: 3, aro: 4, estrella: 5, esquirla: 6, hoja: 7, gota: 8, nieve: 9, petalo: 10, pluma: 11, raya: 12, burbuja: 13, hex: 14, roca: 15 };
function atlas() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 4; const x = c.getContext('2d'), R = S / 2;
  const en = (i, f) => { x.save(); x.translate((i % 4) * S + R, (i / 4 | 0) * S + R); x.beginPath(); x.rect(-R + 1, -R + 1, S - 2, S - 2); x.clip(); x.fillStyle = x.strokeStyle = '#fff'; x.beginPath(); f(); x.restore(); };
  const rad = (r, ...p) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); p.forEach(([k, a]) => g.addColorStop(k, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(-R, -R, S, S); };
  en(0, () => rad(R - 2, [0, 1], [.25, .55], [.6, .13], [1, 0])); en(1, () => rad(R - 2, [0, 1], [.35, 1], [.55, .25], [1, 0]));
  en(2, () => { for (let i = 0; i < 46; i++) { const a = Math.random() * 6.28, r = Math.random() * 30, q = 14 + Math.random() * 15; x.save(); x.translate(Math.cos(a) * r, Math.sin(a) * r); const g = x.createRadialGradient(0, 0, 0, 0, 0, q); g.addColorStop(0, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-R, -R, S, S); x.restore(); } });
  en(3, () => { for (let k = 0; k < 5; k++) { x.globalAlpha = .34; x.beginPath(); const s = 1 - k * .15; x.moveTo(0, -56 * s); x.bezierCurveTo(34 * s, -14 * s, 40 * s, 20 * s, 18 * s, 44 * s); x.bezierCurveTo(6 * s, 54 * s, -6 * s, 54 * s, -18 * s, 44 * s); x.bezierCurveTo(-42 * s, 18 * s, -16 * s, -6 * s, 0, -56 * s); x.filter = `blur(${5 - k}px)`; x.fill(); } });
  en(4, () => { x.lineWidth = 7; x.arc(0, 0, 48, 0, 7); x.stroke(); });
  en(5, () => { rad(R, [0, .8], [.2, .25], [.5, 0], [1, 0]); x.fillStyle = '#fff'; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 58; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
  en(6, () => { x.moveTo(-10, 50); x.lineTo(-18, -8); x.lineTo(6, -54); x.lineTo(18, 14); x.fill(); });
  en(7, () => { x.moveTo(0, -56); x.quadraticCurveTo(38, -8, 0, 54); x.quadraticCurveTo(-38, -8, 0, -56); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, -40); x.lineTo(0, 54); x.stroke(); });
  en(8, () => { x.moveTo(0, -56); x.bezierCurveTo(8, -20, 28, 4, 28, 24); x.arc(0, 24, 28, 0, Math.PI); x.bezierCurveTo(-28, 4, -8, -20, 0, -56); x.fill(); });
  en(9, () => { x.lineWidth = 7; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -52); x.moveTo(0, -30); x.lineTo(14, -44); x.moveTo(0, -30); x.lineTo(-14, -44); x.stroke(); x.restore(); } });
  en(10, () => { x.moveTo(0, 50); x.bezierCurveTo(-52, 6, -30, -52, 0, -34); x.bezierCurveTo(30, -52, 52, 6, 0, 50); x.fill(); });
  en(11, () => { x.moveTo(0, -58); x.bezierCurveTo(26, -30, 20, 26, 0, 40); x.bezierCurveTo(-22, 20, -20, -34, 0, -58); x.fill(); x.lineWidth = 4; x.beginPath(); x.moveTo(0, 30); x.lineTo(0, 60); x.stroke(); });
  en(12, () => { const g = x.createLinearGradient(0, -R, 0, R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.filter = 'blur(2px)'; x.fillRect(-7, -R + 6, 14, S - 12); });
  en(13, () => { x.globalAlpha = .28; x.arc(0, 0, 50, 0, 7); x.fill(); x.globalAlpha = 1; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 50, 0, 7); x.stroke(); x.beginPath(); x.lineWidth = 9; x.lineCap = 'round'; x.arc(0, 0, 34, 3.5, 4.5); x.stroke(); });
  en(14, () => { for (let i = 0; i < 6; i++) x.lineTo(Math.cos(i * Math.PI / 3) * 50, Math.sin(i * Math.PI / 3) * 50); x.closePath(); x.globalAlpha = .35; x.fill(); x.globalAlpha = 1; x.lineWidth = 6; x.stroke(); });
  en(15, () => { [[-40, 10], [-22, -34], [16, -44], [44, -8], [30, 36], [-14, 44]].forEach(p => x.lineTo(...p)); x.fill(); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); [[-40, 10], [0, 4], [30, 36], [-14, 44]].forEach(p => x.lineTo(...p)); x.fill(); });
  const t = new T.CanvasTexture(c); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; return t;
}
const VS = `attribute vec3 aP; attribute vec4 aD; attribute vec4 aC; attribute vec3 aV; varying vec2 vUv; varying vec4 vC;
void main(){ vec4 mv=viewMatrix*vec4(aP,1.); vec2 q=position.xy; vec2 o;
 if(aD.w>0.){ vec2 v=(viewMatrix*vec4(aV,0.)).xy; float s=length(v); vec2 d=s>.001?v/s:vec2(0.,1.); o=d*q.y*(aD.x+s*aD.w)+vec2(-d.y,d.x)*q.x*aD.x; }
 else { float c=cos(aD.y),s=sin(aD.y); o=mat2(c,s,-s,c)*q*aD.x; }
 mv.xy+=o; vec2 cel=vec2(mod(aD.z,4.),floor(aD.z/4.+.01)); vUv=(cel+vec2(q.x+.5,.5-q.y))/4.; vC=aC; vC.a*=smoothstep(.4,1.6,-mv.z); gl_Position=projectionMatrix*mv; }`;
const FS = `varying vec2 vUv; varying vec4 vC; uniform sampler2D uA; void main(){ vec4 t=texture2D(uA,vUv); float a=t.a*vC.a; if(a<.004) discard; gl_FragColor=vec4(vC.rgb*t.rgb,a); }`;
class Sistema {
  constructor(max, aditivo, tex) {
    this.max = max; this.l = []; const g = this.g = new T.InstancedBufferGeometry(); const q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position);
    const at = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(T.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.aP = at('aP', 3); this.aD = at('aD', 4); this.aC = at('aC', 4); this.aV = at('aV', 3); g.instanceCount = 0;
    this.m = new T.Mesh(g, new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uA: { value: tex } }, transparent: true, depthWrite: false, ...(aditivo ? SUMA : {}) }));
    this.m.frustumCulled = false; this.m.layers.set(2); this.m.renderOrder = aditivo ? 40 : 30;
  }
  paso(d) {
    const P = this.aP.array, D = this.aD.array, K = this.aC.array, W = this.aV.array; let n = 0;
    for (let i = 0; i < this.l.length; i++) {
      const p = this.l[i]; p.v -= d; if (p.v <= 0) continue; if (p.esp > 0) { p.esp -= d; p.v += d; this.l[n] = p; n++; const j = n - 1; D[j * 4] = 0; K[j * 4 + 3] = 0; continue; }
      const k = 1 - p.v / p.v0, r = p.dr ? Math.exp(-p.dr * d) : 1; p.vx *= r; p.vz *= r; p.vy = p.vy * r - p.g * d; p.x += p.vx * d; p.y += p.vy * d; p.z += p.vz * d;
      if (p.w) { const a = p.w * d, cx = p.x - p.cx, cz = p.z - p.cz, s = Math.sin(a), c = Math.cos(a); p.x = p.cx + cx * c - cz * s; p.z = p.cz + cx * s + cz * c; }
      if (p.suelo && p.y < .06) { p.y = .06; p.vy = Math.abs(p.vy) * .38; p.vx *= .6; p.vz *= .6; p.gi *= .5; }
      p.r += p.gi * d; this.l[n] = p; const a = n * 3, b = n * 4; n++;
      P[a] = p.x; P[a + 1] = p.y; P[a + 2] = p.z; W[a] = p.vx; W[a + 1] = p.vy; W[a + 2] = p.vz;
      D[b] = p.t0 + (p.t1 - p.t0) * (1 - (1 - k) * (1 - k)); D[b + 1] = p.r; D[b + 2] = p.tx; D[b + 3] = p.es;
      const q = Math.min(1, k * 1.15); K[b] = p.c0.r + (p.c1.r - p.c0.r) * q; K[b + 1] = p.c0.g + (p.c1.g - p.c0.g) * q; K[b + 2] = p.c0.b + (p.c1.b - p.c0.b) * q; K[b + 3] = p.a * Math.min(1, k / p.en) * Math.min(1, (1 - k) / p.sa);
    }
    this.l.length = n; this.g.instanceCount = n; for (const a of [this.aP, this.aD, this.aC, this.aV]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; }
  }
}
const cache = new Map(); const col = (c, b) => { const k = c + '|' + b; let v = cache.get(k); if (!v) { v = C(c).multiplyScalar(b); cache.set(k, v); } return v; };
const rango = (r, d) => r === undefined ? d : Array.isArray(r) ? az(r[0], r[1]) : r;
export const part = {
  inicia() { const t = atlas(); this.b = new Sistema(2600, true, t); this.o = new Sistema(1100, false, t); mundo.escena.add(this.o.m, this.b.m); this.factor = 1; },
  // e({ n, pos, radio, dir, ang, vel, vida, tam, fin, color:[..], final, tex, grav, roce, giro, estira, brillo, opaco, alfa, suelo, orb:{x,z,w}, plano, desfase })
  e(o) {
    const s = o.opaco ? this.o : this.b, n = Math.round((o.n ?? 10) * this.factor), pos = o.pos, cs = Array.isArray(o.color) ? o.color : [o.color ?? '#fff'], br = o.brillo ?? (o.opaco ? 1 : 1.5);
    const dir = o.dir && o.dir.clone().normalize();
    for (let i = 0; i < n; i++) {
      if (s.l.length >= s.max) s.l.splice(0, 60);
      let x = az(-1, 1), y = az(-1, 1), z = az(-1, 1), q = Math.hypot(x, y, z) || 1; x /= q; y /= q; z /= q; if (o.plano) { y *= .12; q = Math.hypot(x, z) || 1; x /= q; z /= q; }
      const R = o.radio ? (o.borde ? o.radio : Math.random() ** .5 * o.radio) : 0; const px = pos.x + x * R, py = pos.y + y * R * (o.alto ?? 1), pz = pos.z + z * R;
      let vx = x, vy = y, vz = z; if (dir) { const a = o.ang ?? .3; vx = dir.x + x * a; vy = dir.y + y * a; vz = dir.z + z * a; }
      const v = rango(o.vel, 0), vi = rango(o.vida, .8), t = rango(o.tam, .3), c = cs[Math.random() * cs.length | 0];
      s.l.push({ x: px, y: py, z: pz, vx: vx * v, vy: vy * v + (o.sube ? rango(o.sube) : 0), vz: vz * v, v: vi, v0: vi, t0: t, t1: t * (o.fin ?? .1), r: o.rot ?? (o.estira ? 0 : az(0, 6.28)), gi: o.giro ? az(-o.giro, o.giro) : 0, g: o.grav ?? 0, dr: o.roce ?? 0, tx: Array.isArray(o.tex) ? o.tex[Math.random() * o.tex.length | 0] : o.tex ?? 0, es: o.estira ?? 0, c0: col(c, br), c1: col(o.final ?? c, br * (o.brilloFin ?? 1)), a: o.alfa ?? 1, en: o.entra ?? .06, sa: o.sale ?? .45, suelo: o.suelo, w: o.orb ? o.orb.w * (o.orb.az ? az(.7, 1.3) : 1) : 0, cx: o.orb?.x ?? 0, cz: o.orb?.z ?? 0, esp: o.desfase ? az(0, o.desfase) : 0 });
    }
  },
  // partículas que se juntan en un punto
  junta(o) {
    const s = this.b; for (let i = 0; i < Math.round(o.n * this.factor); i++) {
      if (s.l.length >= s.max) break; const v = V(az(-1, 1), az(-1, 1), az(-1, 1)).normalize().multiplyScalar(rango(o.radio, 2)), vi = rango(o.vida, .5), cs = [].concat(o.color); if (o.pos.y + v.y < .1) v.y = Math.abs(v.y);
      const c = col(cs[Math.random() * cs.length | 0], o.brillo ?? 1.8), t = rango(o.tam, .14);
      s.l.push({ x: o.pos.x + v.x, y: o.pos.y + v.y, z: o.pos.z + v.z, vx: -v.x / vi, vy: -v.y / vi, vz: -v.z / vi, v: vi, v0: vi, t0: t, t1: t * .5, r: az(0, 6), gi: 0, g: 0, dr: 0, tx: o.tex ?? TX.halo, es: o.estira ?? .05, c0: c, c1: c, a: 1, en: .3, sa: .1, w: o.w ?? 0, cx: o.pos.x, cz: o.pos.z, esp: 0 });
    }
  },
  paso(d) { this.b.paso(d); this.o.paso(d); },
  limpia() { this.b.l.length = this.o.l.length = 0; },
};
