// Un Pokémon en la arena: sprite animado de frente y de espaldas según dónde esté la cámara.
import * as T from '../vendor/three.min.js';
import { mundo, U, V, C, GLSL, SUMA, PX } from './mundo.js';
import { uniLuz } from './arena.js';
import { part, TX } from './particulas.js';
import { gifAHoja, pngAHoja } from '../nucleo/gif.js';
import { reloj, anima, espera, suave, az, lim } from '../nucleo/reloj.js';
import { GLSL_LUZ } from './mundo.js';
const VS = `uniform vec4 uM; uniform float uEsp,uPad,uOnd,uT; varying vec2 vUv,vL; varying vec3 vW; void main(){ vec2 q=position.xy*vec2(1.+uPad*2.,1.+uPad*2.)-vec2(0.,uPad); vL=q+vec2(.5,0.); vec2 u=vL; if(uEsp>.5) u.x=1.-u.x; vUv=vec2(uM.x+u.x*uM.z,uM.y+(1.-u.y)*uM.w); vec3 p=vec3(q,0.); p.x+=sin(q.y*5.+uT*22.)*uOnd*.08; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `${GLSL}${GLSL_LUZ} varying vec2 vUv,vL; varying vec3 vW; uniform sampler2D uMap; uniform vec4 uM; uniform vec2 uPx; uniform vec3 uTin,uAuC; uniform float uTi,uAu,uDi,uSil,uAl,uFan; const float uEspF=1.;
 vec2 gW;
 // píxel nítido: cada píxel del sprite se ve cuadrado y solo se suaviza el canto (un píxel de pantalla)
 vec4 mu(vec2 u){ if(u.x<uM.x||u.y<uM.y||u.x>uM.x+uM.z||u.y>uM.y+uM.w) return vec4(0.); vec2 t=u/uPx, b=floor(t+.5); return texture2D(uMap,(b+clamp((t-b)/gW,-.5,.5))*uPx); }
 void main(){ gW=max(fwidth(vUv/uPx),vec2(.0001)); vec4 t=mu(vUv); float a=smoothstep(.28,.62,t.a); vec3 c=t.rgb/max(t.a,.01);
  if(uFan>.5){ if(a<.1) discard; float l=dot(c,vec3(.3,.6,.1)); gl_FragColor=vec4(uTin*(.35+l*1.3),a*uAl); return; }
  vec3 lz=luces(vW,normalize(cameraPosition-vW)); lz=lz/(1.+max(lz.r,max(lz.g,lz.b))*.55); c=c*(.6+uAmb*.42+uSolC*.14)+c*lz*.34+lz*.03; c=min(c,vec3(1.05)); c=mix(c,uOscC*.3,uSil); c=mix(c,uTin,uTi);
  vec2 pU=(floor(vUv/uPx)+.5)*uPx, pL=vL+(pU-vUv)/uM.zw*vec2(uEspF,-1.); float n=ru(pL*vec2(.6,.6)).r; if(uDi>0.){ float d=uDi*1.25-.12; if(n<d) a=0.; c=mix(c,uAuC*3.,smoothstep(d+.13,d,n)); }
  float g=0.; if(uAu>0.){ for(int i=0;i<10;i++){ float an=float(i)*.6283; float r=(.9+uAu*1.7)*(.75+.5*ru(vec2(an*.3,pL.y*.6-uT*.9)).r); g+=mu(pU+vec2(cos(an),sin(an)-.35)*uPx*r).a; } g=floor(clamp(g*.17,0.,1.)*3.+.5)/3.*min(uAu*1.4,1.)*(1.-step(.001,uDi)); }
  vec3 o=mix(uAuC*(1.15+uAu*.7),c,a); float A=max(a,g*(1.-a)); if(A<.03) discard; gl_FragColor=vec4(o,A*uAl); }`;
const matL = (fan) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: !fan, side: T.DoubleSide, ...(fan ? SUMA : {}), uniforms: { ...uniLuz(), uMap: { value: null }, uM: { value: new T.Vector4(0, 0, 1, 1) }, uPx: { value: new T.Vector2(1, 1) }, uEsp: { value: 0 }, uPad: { value: .14 }, uOnd: { value: 0 }, uTin: { value: C('#fff') }, uTi: { value: 0 }, uAu: { value: 0 }, uAuC: { value: C('#fff') }, uDi: { value: 0 }, uSil: { value: 0 }, uAl: { value: 1 }, uFan: { value: fan ? 1 : 0 } } });
const PL = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
async function traeHoja(urls) {
  for (const u of urls) { if (!u) continue; try { const r = await fetch(u); if (!r.ok) continue; return u.endsWith('.gif') ? await gifAHoja(await r.arrayBuffer()) : await pngAHoja(await r.blob()); } catch { /* probamos el siguiente */ } }
  throw new Error('Sin sprite');
}
const aTex = h => { const t = new T.DataTexture(h.datos, h.A, h.B, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; h.tex = t; h.dur = h.ms.reduce((a, b) => a + b, 0); return h; };
export class Luchador {
  constructor(p, bando) { this.p = p; this.bando = bando; this.base = V(bando ? .95 : -.95, 0, bando ? -4 : 4); this.pos = this.base.clone(); this.alt = 0; this.esc = V(1, 1, 1); this.giro = 0; this.vis = false; this.ta = Math.random() * 2; this.u = 0; this.H = 2.5; this.W = 2; this.fant = []; this.tiembla = 0; }
  static async carga(p, bando) {
    const l = new Luchador(p, bando), s = p.sprites;
    const [fr, es] = await Promise.all([traeHoja([s.frente, s.fijo]), traeHoja([s.espalda, s.fijoEsp, s.fijo])]);
    // todos comparten la misma escala: un píxel de sprite mide siempre PX metros de arena (salvo los diminutos y los gigantes)
    l.fr = aTex(fr); l.es = aTex(es); l.H = lim(fr.hm * PX, 1.3, 3.8); l.px = l.H / fr.hm; if (fr.wm * l.px > 4.4) { l.px = 4.4 / fr.wm; l.H = fr.hm * l.px; } l.W = fr.wm * l.px;
    return l;
  }
  entraEscena() { this.g = new T.Group(); this.m = new T.Mesh(PL, matL(0)); this.m.frustumCulled = false; this.m.renderOrder = 8; this.m.layers.set(1); this.g.add(this.m); mundo.escena.add(this.g); this.fant = Array.from({ length: 7 }, () => { const m = new T.Mesh(PL, matL(1)); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; m.layers.set(2); mundo.escena.add(m); return { m, v: 0 }; }); this.vis = true; this.paso(0); }
  frente() { return this.mirando ? this.mirando.clone() : V(0, 0, this.bando ? 1 : -1); }
  hacia(o) { return o.pos.clone().sub(this.pos).setY(0).normalize(); }
  centro(k = .52) { return V(this.pos.x, this.pos.y + this.H * k, this.pos.z); }
  boca(o) { const d = o ? this.hacia(o) : this.frente(); return this.centro(.6).addScaledVector(d, Math.min(1.2, this.W * .42)); }
  un() { return this.m.material.uniforms; }
  paso(d) {
    if (!this.g) return; const c = mundo.cam.position, vx = c.x - this.pos.x, vz = c.z - this.pos.z, L = Math.hypot(vx, vz) || 1, f = this.mirando || this.frente(), fr = (vx * f.x + vz * f.z) / L;
    if (this._fr === undefined || Math.abs(fr) > .1) this._fr = fr >= 0; const h = this._fr ? this.fr : this.es, rx = vz / L, rz = -vx / L, s = f.x * rx + f.z * rz; if (this._s === undefined || Math.abs(s) > .12) this._s = s > 0; const esp = this._fr ? this._s : !this._s;
    this.ta += d * (this.ritmo ?? 1); let t = (this.ta * 1000) % h.dur, i = 0; while (i < h.n - 1 && t >= h.ms[i]) t -= h.ms[i++];
    const ah = h.h * this.px, aw = h.w * this.px, u = this.un(), col = i % h.col, fil = i / h.col | 0; this.h = h;
    u.uMap.value = h.tex; u.uPx.value.set(1 / h.A, 1 / h.B); u.uM.value.set((col * h.cw + 1) / h.A, (fil * h.ch + 1) / h.B, h.w / h.A, h.h / h.B); u.uEsp.value = esp ? 1 : 0;
    const re = 1 + Math.sin(reloj.t * 2.6 + this.bando * 2) * (h.n < 6 ? .032 : .012), q = this.tiembla ? this.tiembla * .12 : 0; this.g.position.set(this.pos.x + az(-q, q), this.pos.y, this.pos.z + az(-q, q)); const pit = Math.atan2(c.y - this.pos.y - this.H * .5, L); this.g.rotation.set(0, Math.atan2(vx, vz), 0); this.m.rotation.set(-lim(pit, -.2, 1.2) * .42, 0, 0);
    // giro en el plano de pantalla alrededor del centro
    this.m.position.set(0, 0, 0); this.m.rotation.z = this.giro; if (this.giro) { const cy = ah * .5; this.m.position.x = Math.sin(this.giro) * cy; this.m.position.y = cy - Math.cos(this.giro) * cy; }
    this.m.scale.set(aw * this.esc.x, ah * this.esc.y * re, 1); this.g.visible = this.vis; const so = U.uSombra.value[this.bando]; so.set(this.pos.x, this.pos.z, this.W * .62 * Math.max(.4, 1 - this.pos.y * .08), this.vis ? .62 * Math.max(0, 1 - this.pos.y * .12) * (1 - u.uDi.value) : 0);
    for (const x of this.fant) if (x.v > 0) { x.v -= d; x.m.material.uniforms.uAl.value = Math.max(0, x.v / x.v0) * .62; if (x.v <= 0) x.m.visible = false; }
    if (this.est && d) { this._e = (this._e || 0) + d; if (this._e > .035) { this._e = 0; this.fantasma(this.est.c, this.est.v); } }
    if (this.arde && d) this.arde(d);
  }
  fantasma(c = '#ffffff', v = .3) { const x = this.fant.reduce((a, b) => a.v < b.v ? a : b); this.g.updateMatrixWorld(true); x.m.matrixAutoUpdate = false; x.m.matrix.copy(this.m.matrixWorld); x.m.matrixWorldNeedsUpdate = true; const a = x.m.material.uniforms, b = this.un(); a.uMap.value = b.uMap.value; a.uPx.value.copy(b.uPx.value); a.uM.value.copy(b.uM.value); a.uEsp.value = b.uEsp.value; a.uTin.value.set(c); x.v = x.v0 = v; x.m.visible = true; }
  aura(c, f = 1, dur = .25) { const u = this.un(); if (c) u.uAuC.value.set(c); const a = u.uAu.value; return anima(dur, k => { u.uAu.value = a + (f - a) * k; }); }
  tine(c, f = 1, dur = .2) { const u = this.un(); u.uTin.value.set(c); this._tid = (this._tid || 0) + 1; const id = this._tid; return anima(dur, k => { if (this._tid === id) u.uTi.value = f * (1 - k); }); }
  ve(pos, dur, e = suave.es, alto = 0) { const a = this.pos.clone(), b = pos.clone(); return anima(dur, (k, d, u) => { this.pos.lerpVectors(a, b, k); this.pos.y += Math.sin(u * Math.PI) * alto; }, e); }
  vuelve(dur = .35, alto = .8) { this.est = null; this.mirando = null; return this.ve(this.base, dur, suave.es, alto).then(() => { this.giro = 0; }); }
  aplasta(x, y, dur = .3) { this.esc.set(x, y, 1); return anima(dur, k => { this.esc.set(x + (1 - x) * k, y + (1 - y) * k, 1); }, suave.reb); }
  // recibe un golpe: destello, sacudida y empujón
  async encaja(o, f = 1, c = '#ffffff') { const d = o.hacia(this); this.tine(c, 1, .22); this.aplasta(1 + .22 * f, 1 - .18 * f, .4); this.tiembla = f; anima(.38, k => { this.tiembla = f * (1 - k); }); const a = this.pos.clone(), l = Math.min(1.6, .55 * f); await anima(.09, k => { this.pos.copy(a).addScaledVector(d, l * k); }, suave.sal); if (this.ko) return; await anima(.32, k => { this.pos.copy(a).addScaledVector(d, l * (1 - k)); }, suave.es); }
  async aparece(pal) { const u = this.un(); u.uAuC.value.set(pal.a); u.uTi.value = 1; u.uTin.value.set('#ffffff'); this.vis = true; this.esc.set(.05, 1.9, 1); this.tine('#ffffff', 1, .7); await anima(.45, k => { this.esc.set(.05 + .95 * k, 1.9 - .9 * k, 1); }, suave.reb); }
  async cae(o, pal) { this.ko = true; const u = this.un(), d = o.hacia(this), a = this.pos.clone(), s = this.bando ? 1 : -1; await anima(.55, (k, _, t) => { this.pos.copy(a).addScaledVector(d, 2.6 * k); this.pos.y = Math.sin(t * Math.PI) * 1.7; this.giro = s * k * 1.35; }, suave.sal); part.e({ n: 16, pos: V(this.pos.x, .2, this.pos.z), plano: true, vel: [1.5, 4], roce: 3, vida: [.5, 1], tam: [.6, 1.1], fin: 2, tex: TX.humo, color: '#b5a690', opaco: true, alfa: .45 }); await espera(.35); u.uAuC.value.set(pal.a); await anima(.9, k => { u.uDi.value = Math.max(.001, k); if (Math.random() < .8) part.e({ n: 3, pos: this.centro(.35), radio: this.W * .4, vel: .4, sube: [1, 3], vida: [.5, 1.1], tam: [.06, .18], color: [pal.a, pal.c], brillo: 2.2 }); }); this.vis = false; }
  fuera() { if (!this.g) return; mundo.escena.remove(this.g); this.fant.forEach(x => mundo.escena.remove(x.m)); this.g = null; this.fr.tex.dispose(); this.es.tex.dispose(); U.uSombra.value[this.bando].w = 0; }
}
