// Piezas de efectos: cintas, rayos, relámpagos, esferas, explosiones, aros, columnas, grietas, púas, tajos, olas...
import * as T from '../vendor/three.min.js';
import { mundo, U, V, C, GLSL, SUMA, capa } from './mundo.js';
import { uniLuz, matSolido, geoRoca, geoCristal } from './arena.js';
import { part, TX } from './particulas.js';
import { camara } from './camara.js';
import { son } from '../nucleo/audio.js';
import { reloj, az, lim, suave } from '../nucleo/reloj.js';
const AD = { ...SUMA, side: T.DoubleSide };
const PM = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, side: T.DoubleSide };
const NO = { transparent: true, depthWrite: false, side: T.DoubleSide };
const VF = `varying vec2 vUv; varying vec3 vN,vVd,vP,vW; void main(){ vUv=uv; vP=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vVd=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const cab = `${GLSL} varying vec2 vUv; varying vec3 vN,vVd,vP,vW; uniform float uK,uAl; uniform vec3 uA,uB,uD;`;
const mfx = (fs, u, modo = AD, vs = VF) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: cab + fs, uniforms: { uRuido: U.uRuido, uT: U.uT, uK: { value: 0 }, uAl: { value: 1 }, uA: { value: C(u.a || '#fff') }, uB: { value: C(u.b || '#fff') }, uD: { value: C(u.d || '#fff') }, ...u.x }, ...modo });
const pon = (o, orden = 25) => { o.renderOrder = orden; o.frustumCulled = false; mundo.escena.add(o); return capa(o); };
// registra un efecto vivo: paso(d) se llama cada fotograma
export function vive(ob, dur, paso = () => {}) {
  capa(ob);
  const f = { t: 0, dur, ob, paso: d => paso(dur ? Math.min(1, f.t / dur) : 0, d, f), quita: () => { mundo.escena.remove(ob); ob.traverse?.(o => { if (o.geometry && !o.geometry.fija) o.geometry.dispose(); }); }, fin(s = .25) { if (f.muere) return; f.muere = true; const m = [].concat(ob.isGroup ? ob.children : ob).map(o => o.material).filter(m => m?.uniforms?.uAl), a0 = m.map(x => x.uniforms.uAl.value); const pa = f.paso; let q = 0; f.dur = 0; f.paso = d => { q += d; m.forEach((x, i) => x.uniforms.uAl.value = a0[i] * Math.max(0, 1 - q / s)); if (pa(d) === false || q >= s) return false; }; } };
  mundo.fx.add(f); return f;
}
const G = {}; const geo = (k, f) => { if (!G[k]) { G[k] = f(); G[k].fija = true; } return G[k]; };
const quad = () => geo('q', () => new T.PlaneGeometry(2, 2)), suelo = () => geo('s', () => new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), esf = () => geo('e', () => new T.IcosahedronGeometry(1, 9)), esfG = () => geo('eg', () => new T.IcosahedronGeometry(1, 22)), cil = () => geo('c', () => new T.CylinderGeometry(1, 1, 1, 40, 12, true).translate(0, .5, 0));

/* ================= CINTA: banda que mira a la cámara ================= */
export class Cinta {
  constructor(n, material, orden = 26) {
    this.n = n; const g = this.g = new T.BufferGeometry(); this.p = new Float32Array(n * 6); const uv = new Float32Array(n * 4), ix = [];
    for (let i = 0; i < n; i++) { uv.set([i / (n - 1), -1, i / (n - 1), 1], i * 4); if (i < n - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new T.BufferAttribute(this.p, 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 6), 3)); g.setIndex(ix); this.ob = pon(new T.Mesh(g, material), orden);
  }
  pon(pts, ancho) {
    const c = mundo.cam.position, a = V(), b = V(), s = V();
    for (let i = 0; i < this.n; i++) { const p = pts[i]; a.copy(pts[Math.min(i + 1, this.n - 1)]).sub(pts[Math.max(i - 1, 0)]); b.copy(c).sub(p); s.crossVectors(a, b).normalize().multiplyScalar(typeof ancho === 'function' ? ancho(i / (this.n - 1)) : ancho); this.p.set([p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z], i * 6); }
    this.g.attributes.position.needsUpdate = true;
  }
}
const recta = (a, b, n, f) => Array.from({ length: n }, (_, i) => { const p = V().lerpVectors(a, b, i / (n - 1)); f?.(p, i / (n - 1)); return p; });

const FRayo = `uniform float uLa,uRu,uVe,uCo; void main(){ float x=vUv.x, y=vUv.y; float n=ru(vec2(x*uLa*.09-uT*uVe,y*.22+.1)).r, m=ru(vec2(x*uLa*.22-uT*uVe*1.7,y*.5+.6)).g;
  float r=abs(y)+(n-.5)*uRu+(m-.5)*uRu*.6; float cu=smoothstep(uK+.001,uK-.05,x)*smoothstep(uCo-.001,uCo+.06,x+.001*step(uCo,0.)); float pun=mix(1.,smoothstep(0.,.05,x),step(uCo,.0));
  float ha=smoothstep(1.,.15,r), nu=smoothstep(.46,.1,r); vec3 c=mix(uB,uA,ha); c=mix(c,uD*1.45,nu*(.55+.45*m)); gl_FragColor=vec4(c*(.75+.5*m),ha*cu*pun*uAl); }`;
// Rayo de energía entre dos puntos (pueden ser funciones)
export function rayo(A, B, { ancho = .6, pal, dur = 1, sale = .16, ru = .5, vel = 1.6, halo = true, espiral = 0, normal } = {}) {
  const f = v => typeof v === 'function' ? v() : v, N = 28, m = mfx(FRayo, { a: pal.a, b: pal.b, d: pal.c, x: { uLa: { value: 10 }, uRu: { value: ru }, uVe: { value: vel }, uCo: { value: 0 } } }, normal ? NO : AD), ci = new Cinta(N, m), g = new T.Group(); mundo.escena.add(g); g.add(ci.ob);
  let h, es = []; if (halo) { h = new Cinta(N, mfx(FRayo, { a: pal.b, b: pal.b, d: pal.a, x: { uLa: { value: 10 }, uRu: { value: .3 }, uVe: { value: vel * .6 }, uCo: { value: 0 } } }), 25); h.ob.material.uniforms.uAl.value = .28; g.add(h.ob); }
  for (let i = 0; i < espiral; i++) { const e = new Cinta(60, mfx(FRayo, { a: pal.a, b: pal.b, d: pal.c, x: { uLa: { value: 6 }, uRu: { value: .2 }, uVe: { value: 2 }, uCo: { value: 0 } } }), 27); g.add(e.ob); es.push(e); }
  const o = vive(g, dur, (k, d, q) => {
    const a = f(A), b = f(B), L = a.distanceTo(b), cabz = Math.min(1.05, q.t / sale * 1.05), w = ancho * (1 + .13 * Math.sin(q.t * 47)) * (q.grosor ?? 1) * (dur && !q.muere ? Math.min(1, (1 - k) * 9) : 1), pt = recta(a, b, N);
    ci.pon(pt, x => w * (.55 + .45 * Math.min(1, x * 7))); m.uniforms.uK.value = cabz; m.uniforms.uLa.value = L; if (h) { h.pon(pt, w * 2.6); h.ob.material.uniforms.uK.value = cabz; }
    if (es.length) { const di = b.clone().sub(a).normalize(), s = V(-di.z, 0, di.x).normalize(), u = V().crossVectors(s, di); es.forEach((e, i) => { const fa = i / es.length * 6.28; e.pon(recta(a, b, 60, (p, x) => { const an = x * L * 1.5 - q.t * 16 + fa, R = ancho * 1.5 * Math.min(1, x * 5); p.addScaledVector(s, Math.cos(an) * R).addScaledVector(u, Math.sin(an) * R); }), ancho * .16); e.ob.material.uniforms.uK.value = cabz; }); }
  });
  o.quita = () => { mundo.escena.remove(g); [ci, h, ...es].forEach(c => c?.g.dispose()); }; return o;
}
const FTrueno = `void main(){ float r=abs(vUv.y); float n=smoothstep(.34,.05,r), h=pw(max(1.-r,0.),2.4); gl_FragColor=vec4(mix(uB,uA,h)*h*1.2+uD*n*2.4,(h*.75+n)*uAl); }`;
// Relámpago en zigzag con ramas; se redibuja solo
export function relampago(A, B, { pal, dur = .35, ancho = .16, zig = .16, ramas = 4, ritmo = .045, n = 26 } = {}) {
  const f = v => typeof v === 'function' ? v() : v, m = mfx(FTrueno, { a: pal.a, b: pal.b, d: pal.c }), g = new T.Group(); mundo.escena.add(g); const pr = new Cinta(n, m, 27), rs = Array.from({ length: ramas }, () => new Cinta(9, m, 27)); g.add(pr.ob, ...rs.map(r => r.ob));
  const quiebra = (a, b, n, z) => { const L = a.distanceTo(b), q = recta(a, b, n), o = V(); for (let i = 1; i < n - 1; i++) { const k = L * z * .5, e = Math.sin(i / (n - 1) * Math.PI) * .5 + .5; o.set(az(-k, k), az(-k, k), az(-k, k)).multiplyScalar(e * .55); q[i].add(o); } return q; };
  let u = 9, pts, rp; const o = vive(g, dur, (k, d) => { u += d; if (u > ritmo) { u = 0; const a = f(A), b = f(B), L = a.distanceTo(b); pts = quiebra(a, b, n, zig); rp = rs.map(() => { const i = az(2, n - 5) | 0, e = b.clone().sub(a).normalize().multiplyScalar(L * az(.14, .34)).add(V(az(-1, 1), az(-1, .6), az(-1, 1)).multiplyScalar(L * .16)); return quiebra(pts[i], pts[i].clone().add(e), 9, .25); }); } const w = ancho * az(.7, 1.3) * (dur ? 1 - k * k * .7 : 1); pr.pon(pts, w * 2.2); rs.forEach((r, i) => r.pon(rp[i], x => w * 1.2 * (1 - x * .8))); m.uniforms.uAl.value = Math.random() < .12 ? .35 : 1; });
  o.quita = () => { mundo.escena.remove(g); [pr, ...rs].forEach(c => c.g.dispose()); }; return o;
}
// Estela que persigue a un punto móvil
const FEst = `void main(){ float r=abs(vUv.y); float n=ru(vec2(vUv.x*1.2-uT*1.5,vUv.y*.3)).r; float k=pw(1.-vUv.x,1.3); float h=smoothstep(1.,.1,r+(n-.5)*.7*(vUv.x+.2)); vec3 c=mix(uB,uA,k); c=mix(c,uD*1.6,smoothstep(.5,.0,r)*k*k); gl_FragColor=vec4(c*1.25,h*k*uAl); }`;
export function estela(P, { pal, ancho = .4, n = 24, largo = .35, dur = 0, normal } = {}) {
  const ci = new Cinta(n, mfx(FEst, { a: pal.a, b: pal.b, d: pal.c }, normal ? NO : AD)), h = []; const o = vive(ci.ob, dur, (k, d, q) => { h.unshift({ p: P().clone(), t: q.t }); while (h.length > 2 && q.t - h[h.length - 1].t > largo) h.pop(); const pts = []; for (let i = 0; i < n; i++) { const x = i / (n - 1) * (h.length - 1), a = x | 0, b = Math.min(a + 1, h.length - 1); pts.push(V().lerpVectors(h[a].p, h[b].p, x - a)); } ci.pon(pts, x => ancho * (1 - x * .75)); }); return o;
}
/* ================= ESFERA de energía ================= */
const FEsf = `uniform float uMo; void main(){ float f=1.-abs(dot(vN,vVd)); vec2 q=vec2(atan(vP.z,vP.x)*.32,vP.y*.35); float n=ru(q+vec2(uT*.22,-uT*.35)).r, m=ru(q*2.1-vec2(uT*.4,uT*.2)).g; vec3 c; float a;
  if(uMo<.5){ float k=smoothstep(.95,.25,f+(n-.5)*.7); c=mix(uB,uA,k)*(.8+m*.5); c=mix(c,uD*1.5,smoothstep(.45,.0,f+(m-.5)*.5)); a=smoothstep(1.02,.5,f+(n-.5)*.35); }
  else if(uMo<1.5){ float k=smoothstep(.35,.95,f+(n-.5)*.6); c=mix(uD*.05,uA*1.5,k); c+=uB*smoothstep(.62,.8,m)*.9; a=smoothstep(1.03,.86,f); }
  else { float k=pw(f,1.6); c=mix(uB*.55,uA,k)+vec3(1.)*smoothstep(.72,.85,m)*.5+vec3(1.4)*smoothstep(.93,.98,dot(vN,normalize(vVd+vec3(.4,.8,.1)))); a=.55+.45*k; }
  gl_FragColor=vec4(c,a*uAl); }`;
export function esfera(P, { r = .6, pal, modo = 0, dur = 0, crece = .2 } = {}) {
  const f = v => typeof v === 'function' ? v() : v, m = mfx(FEsf, { a: pal.a, b: pal.b, d: pal.c, x: { uMo: { value: modo } } }, modo === 0 ? { ...AD, side: T.FrontSide } : { ...NO, side: T.FrontSide }), o = pon(new T.Mesh(esf(), m), 28);
  const h = pon(new T.Mesh(quad(), mfx(`void main(){ float r=length(vUv-.5)*2.; float n=ru(vec2(atan(vUv.y-.5,vUv.x-.5)*.5,r*.2-uT*.3)).r; gl_FragColor=vec4(uA,pw(max(1.-r,0.),2.2)*(.4+.45*n)*uAl); }`, { a: modo === 1 ? pal.b : pal.a })), 27), g = new T.Group(); mundo.escena.add(g); g.add(o, h);
  return vive(g, dur, (k, d, q) => { const p = f(P), s = Math.min(1, q.t / crece) * f(q.r ?? r) * (1 + .05 * Math.sin(q.t * 31)); o.position.copy(p); o.scale.setScalar(Math.max(.001, s)); o.rotation.y += d * 2; h.position.copy(p); h.quaternion.copy(mundo.cam.quaternion); h.scale.setScalar(Math.max(.001, s * 2.6)); });
}
/* ================= EXPLOSIÓN volumétrica ================= */
const VBola = `uniform sampler2D uRuido; uniform float uT,uK,uSe; varying float vR; varying vec3 vN,vVd,vP,vW; varying vec2 vUv; void main(){ vUv=uv; vP=position; vec2 q=vec2(atan(position.z,position.x)*.318,position.y*.42)+uSe; float n=texture2D(uRuido,q+vec2(0.,-uK*.18)).r*.7+texture2D(uRuido,q*2.3-uK*.12).g*.45; vR=n; vec3 p=position*(.62+n*.75); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vVd=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FBola = `varying float vR; uniform float uSe; void main(){ vec2 q=vec2(atan(vP.z,vP.x)*.318,vP.y*.42)+uSe; float n=ru(q+vec2(0.,-uK*.18)).r*.55+ru(q*2.3-uK*.12).g*.38+ru(q*4.7-uK*.3).r*.24; float f=abs(dot(vN,vVd)); float c=n+f*.3-uK*1.2; vec3 col=mix(uB*.14,uB*.95,smoothstep(-.34,.0,c)); col=mix(col,uA*1.25,smoothstep(.02,.36,c)); col=mix(col,uD*1.9,smoothstep(.42,.86,c)); float di=smoothstep(uK*1.5-.85,uK*1.5-.66,n); float a=di*smoothstep(.04,.42,f+(n-.5)*.35)*uAl; if(a<.03) discard; gl_FragColor=vec4(col,a); }`;
export function bola(p, { r = 2, pal, dur = .9 } = {}) {
  const o = pon(new T.Mesh(esfG(), mfx(FBola, { a: pal.a, b: pal.b, d: pal.c, x: { uSe: { value: Math.random() } } }, { ...NO, side: T.FrontSide }, VBola)), 24); o.position.copy(p); o.rotation.y = az(0, 6);
  return vive(o, dur, (k) => { o.scale.setScalar(r * (.25 + .85 * (1 - (1 - k) ** 4))); o.position.y = p.y + k * r * .25; o.material.uniforms.uK.value = k; });
}
const FAro = `uniform float uGr; void main(){ vec2 q=vUv-.5; float r=length(q)*2.; float n=ru(vec2(atan(q.y,q.x)*.955,r*.3-uK*.4)).r; float w=uGr*(1.-uK*.75); float b=smoothstep(w,.0,abs(r-.86-(n-.5)*.16*uGr*3.)); gl_FragColor=vec4(mix(uB,uA,b)*(1.+b),b*(1.-uK)*(1.-uK)*uAl); }`;
// Aro expansivo. plano: 'suelo' | 'cam' | Vector3 normal
export function aro(p, { r = 3, pal, dur = .55, grueso = .22, plano = 'suelo', r0 = .1 } = {}) {
  const o = pon(new T.Mesh(quad(), mfx(FAro, { a: pal.a, b: pal.b, x: { uGr: { value: grueso } } })), 26); o.position.copy(p); if (plano === 'suelo') o.rotation.x = -Math.PI / 2; else if (plano.isVector3) o.lookAt(p.clone().add(plano));
  return vive(o, dur, k => { if (plano === 'cam') o.quaternion.copy(mundo.cam.quaternion); o.scale.setScalar(r * (r0 + (1 - r0) * (1 - (1 - k) ** 3))); o.material.uniforms.uK.value = k; });
}
/* ================= COLUMNA / TORNADO ================= */
const VCol = `uniform float uAb,uTo,uT,uFi; varying vec2 vUv; varying vec3 vN,vVd,vP,vW; void main(){ vUv=uv; vP=position; float y=position.y; float r=mix(1.,.28+pow(y,1.5)*1.25,uAb); vec3 p=vec3(position.x*r,y,position.z*r); p.x+=sin(y*5.-uT*7.)*.14*uTo*y; p.z+=cos(y*4.3-uT*6.)*.14*uTo*y; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(position.x,0.,position.z)); vVd=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FCol = `uniform float uAb,uTo,uGi,uFi; void main(){ float f=abs(dot(vN,vVd)); vec2 q=vec2(vUv.x*2.+uT*uGi+vUv.y*uGi*.6,vUv.y*uFi-uT*1.3*(1.-uTo*.6)); float n=ru(q).r, m=ru(q*vec2(1.,2.1)+.4).g; float a=mix(smoothstep(.0,.55,f),smoothstep(.0,.35,f)*smoothstep(.38,.68,n),uTo); a*=smoothstep(1.,.72,vUv.y)*smoothstep(0.,.03,vUv.y+uTo); a*=mix(.62+n*.6,1.,uTo); vec3 c=mix(uB,uA,clamp(n*.8+f*.4,0.,1.)); c=mix(c,uD*1.3,smoothstep(.72,1.12,f*.6+m*.6)*(1.-uTo*.55)); gl_FragColor=vec4(c*(.5+m*.6),a*uAl*mix(.8,.55,uTo)); }`;
export function columna(p, { r = 1.2, h = 8, pal, dur = 1.2, tornado = 0, giro = .4, sube = .12, normal, vetas = .5, tras } = {}) {
  const g = new T.Group(); mundo.escena.add(g); const P = typeof p === 'function' ? p : () => p; const l = (tornado ? [1, .72, .48] : [1, .6]).map((s, i) => { const o = new T.Mesh(cil(), mfx(FCol, { a: pal.a, b: pal.b, d: pal.c, x: { uAb: { value: tornado }, uTo: { value: tornado }, uGi: { value: giro * (1 + i * .5) }, uFi: { value: vetas } } }, { ...(normal ? NO : AD), side: tras ? T.BackSide : T.DoubleSide }, VCol)); o.frustumCulled = false; o.renderOrder = 23 + i; o.s = s; g.add(o); return o; });
  return vive(g, dur, (k, d, q) => { g.position.copy(P()); const a = Math.min(1, q.t / sube), z = dur && !q.muere ? Math.min(1, (1 - k) * 5) : 1; l.forEach(o => o.scale.set(r * o.s * (tornado ? .4 + a * .6 : z), h * (a * a * (3 - 2 * a)), r * o.s * (tornado ? .4 + a * .6 : z))); if (dur && !q.muere) l.forEach(o => o.material.uniforms.uAl.value = Math.min(1, (1 - k) * 4)); });
}
/* ================= GRIETA en el suelo ================= */
const FGri = `uniform float uEm,uSe; void main(){ vec2 q=(vUv-.5)*2.; float r=length(q); float n=ru(q*.35+uSe).r; float e=ru(q*uEm+uSe).a; float R=min(uK*6.,1.); float m=smoothstep(R,R-.35,r+(n-.5)*.5); float g=smoothstep(.13*(1.15-r),.0,e)*m; float q2=smoothstep(.9,.1,r+(n-.5)*.5)*m; float br=max(0.,1.-uK*1.25); gl_FragColor=vec4((uA*g*2.2*br+uB*q2*.35*br)*uAl,clamp(g*.85+q2*.5,0.,1.)*uAl*min(1.,(1.-uK)*4.)); }`;
export function grieta(p, { r = 3, pal, dur = 3.5, densidad = .32 } = {}) { const o = pon(new T.Mesh(suelo(), mfx(FGri, { a: pal.a, b: pal.b, x: { uEm: { value: densidad }, uSe: { value: Math.random() } } }, { ...PM, polygonOffset: true, polygonOffsetFactor: -2 })), 2); o.position.set(p.x, .03 + Math.random() * .02, p.z); o.scale.setScalar(r); return vive(o, dur, k => { o.material.uniforms.uK.value = k; }); }
/* ================= PÚAS (hielo, roca, cristal) ================= */
export function puas(lista, { color = '#9fe6ff', dur = 1.6, hielo = false, roca = false, brilla = .1 } = {}) {
  const m = matSolido(color, { fresnel: hielo ? 1.1 : roca ? 0 : .9, fresnelC: hielo ? '#d8fbff' : '#ffffff', emite: roca ? 0 : brilla, niebla: .3, trans: hielo }); if (hielo) m.uniforms.uAl.value = .9; const I = new T.InstancedMesh(roca ? geoPua() : geoCristal(), m, lista.length); geoCristal().fija = true; pon(I, 6); const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
  lista.forEach(l => { l.r ??= az(0, 6); l.ix ??= az(-.25, .25); l.iz ??= az(-.25, .25); l.g ??= .55; });
  return vive(I, dur, (k, d, q) => { lista.forEach((l, i) => { const t = q.t - (l.d || 0), a = t <= 0 ? 0 : suave.reb(Math.min(1, t / .16)), z = lim((dur - q.t) / .22, 0, 1); Q.setFromEuler(E.set(l.ix, l.r, l.iz)); I.setMatrixAt(i, M.compose(V(l.p.x, l.p.y - .1, l.p.z), Q, V(l.g * l.h * (.3 + .7 * z), Math.max(.0001, l.h * a * z), l.g * l.h * (.3 + .7 * z)))); if (t > 0 && !l.ya) { l.ya = 1; l.al?.(l); } }); I.instanceMatrix.needsUpdate = true; });
}
const geoPua = () => geo('pua', () => { const g = new T.ConeGeometry(.42, 1, 6, 3).toNonIndexed(); g.translate(0, .5, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = Math.sin(x * 31 + y * 17) * .06; p.setXYZ(i, x + n, y, z + Math.cos(z * 29 + y * 13) * .06); } return g; });
/* ================= ESCOMBROS con física ================= */
export function escombros(p, { n = 14, vel = [3, 8], tam = [.08, .3], color = '#6b5a4c', dur = 2.2, arriba = 1, radio = .5, emite = 0, emC } = {}) {
  geoRoca().fija = true; const I = pon(new T.InstancedMesh(geoRoca(), matSolido(color, { niebla: .3, emite, fresnelC: emC || '#fff' }), n), 5), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), l = Array.from({ length: n }, () => { const a = az(0, 6.28), v = az(...vel); return { p: V(p.x + Math.cos(a) * radio * Math.random(), p.y + .1, p.z + Math.sin(a) * radio * Math.random()), v: V(Math.cos(a) * v * .6, v * az(.5, 1.1) * arriba, Math.sin(a) * v * .6), s: az(...tam), r: V(az(0, 6), az(0, 6), 0), w: az(-9, 9) }; });
  return vive(I, dur, (k, d) => { l.forEach((o, i) => { o.v.y -= 15 * d; o.p.addScaledVector(o.v, d); if (o.p.y < o.s * .5) { o.p.y = o.s * .5; o.v.y *= -.35; o.v.x *= .6; o.v.z *= .6; o.w *= .5; } o.r.x += o.w * d; o.r.y += o.w * .7 * d; const s = o.s * Math.min(1, (1 - k) * 4); I.setMatrixAt(i, M.compose(o.p, Q.setFromEuler(E.set(o.r.x, o.r.y, 0)), V(s, s, s))); }); I.instanceMatrix.needsUpdate = true; });
}
/* roca grande suelta, controlada desde fuera */
export function roca({ r = 1, color = '#6b5a4c', emite = 0, emC = '#ff7a2a', dur = 0 } = {}) { geoRoca().fija = true; const o = pon(new T.Mesh(geoRoca(), matSolido(color, { emite: 0, fresnel: emite, fresnelC: emC, niebla: .2 })), 5); o.scale.setScalar(r); o.rotation.set(az(0, 6), az(0, 6), 0); const f = vive(o, dur, (k, d) => { o.rotation.x += d * (f.w ?? 1.5); o.rotation.y += d * (f.w ?? 1.5) * .6; }); return f; }
/* ================= TAJO ================= */
const FTaj = `uniform float uCu; void main(){ vec2 q=(vUv-.5)*2.; float d=abs(q.y-(uCu*(1.-q.x*q.x)-uCu*.5)); float w=.13*(1.-q.x*q.x)*(1.-uK*.8); float c=smoothstep(uK*3.2-1.,uK*3.2-1.35,q.x); float n=smoothstep(w,.0,d), h=smoothstep(w*3.4,.0,d); gl_FragColor=vec4(uA*h*.8+uD*n*2.6,(h*.6+n)*c*(1.-uK*uK)*uAl); }`;
export function tajo(p, { r = 2.4, pal, dur = .28, giro = 0, curva = .5 } = {}) { const o = pon(new T.Mesh(quad(), mfx(FTaj, { a: pal.a, d: pal.c, x: { uCu: { value: curva } } }, { ...AD, depthTest: false })), 45); o.position.copy(p); return vive(o, dur, k => { o.quaternion.copy(mundo.cam.quaternion); o.rotateZ(giro); o.scale.set(r, r, 1); o.material.uniforms.uK.value = k; }); }
/* ================= OLA ================= */
const VOla = `uniform sampler2D uRuido; uniform float uT; varying vec2 vUv; varying vec3 vN,vVd,vP,vW; varying float vH; void main(){ vUv=uv; float x=uv.x*2.-1., y=uv.y; float e=pow(max(1.-x*x*.8,0.),.55); float a=y*4.1; float R=1.; vec3 p=vec3(position.x,0.,0.); float n=texture2D(uRuido,vec2(uv.x*1.5,uT*.25)).r-.5; p.y=(1.-cos(min(a,3.14)))*.5*(1.+n*.5)*e; p.z=-sin(a)*.42*smoothstep(0.,.5,y)-(1.-y)*.95+n*.25; if(a>3.14){ p.y=e*(1.+n*.5)-(a-3.14)*.42*e; p.z=.3*(a-3.14)*2.2-.05+n*.25; } vH=y; vP=p; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=vec3(0.,1.,0.); vVd=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`;
const FOla = `varying float vH; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(N,vVd)<0.) N=-N; float n=ru(vec2(vUv.x*3.,vUv.y*1.2-uT*.9)).r, m=ru(vec2(vUv.x*7.,vUv.y*2.-uT*1.4)).g; vec3 c=mix(uB,uA,vUv.y*.7+n*.4); c+=uA*pw(1.-max(dot(N,vVd),0.),2.)*.8; float es=smoothstep(.72,.98,m*.6+vUv.y*.5)+smoothstep(.12,.0,vUv.y)*m; c=mix(c,vec3(1.35),clamp(es,0.,1.)); c+=vec3(.8)*pw(max(dot(N,normalize(vec3(.3,.8,.4))),0.),22.); gl_FragColor=vec4(c,(.9)*smoothstep(1.,.93,abs(vUv.x*2.-1.))*uAl); }`;
export function ola({ ancho = 7, alto = 4, pal }) { const o = pon(new T.Mesh(geo('ola', () => new T.PlaneGeometry(2, 1, 60, 26)), mfx(FOla, { a: pal.a, b: pal.b }, { ...NO, depthWrite: true }, VOla)), 22); const f = vive(o, 0, () => { o.scale.set(ancho, alto * (f.k ?? 1), alto * .8); }); return f; }
/* ================= AGUJERO NEGRO, LUNA, FLOR, CÚPULA, SELLO ================= */
export function agujero(P, { r = 1.2, pal, dur = 0 } = {}) {
  const g = new T.Group(); mundo.escena.add(g); const n = new T.Mesh(esf(), mfx(`void main(){ float f=1.-abs(dot(vN,vVd)); gl_FragColor=vec4(uA*pw(f,5.)*3.,uAl); }`, { a: pal.a }, { ...NO, depthWrite: true, side: T.FrontSide })); n.renderOrder = 24;
  const d = new T.Mesh(quad(), mfx(`void main(){ vec2 q=(vUv-.5)*2.; float r=length(q), a=atan(q.y,q.x); float n=ru(vec2(a*.318*2.+uT*.9+1.6/(r+.2),r*1.1-uT*.25)).r, m=ru(vec2(a*.318*3.+uT*1.4+2.2/(r+.2),r*2.)).g; float k=smoothstep(.3,.42,r)*smoothstep(1.,.5,r); vec3 c=mix(uB,uA,n); c=mix(c,uD*2.4,smoothstep(.7,.3,r)*m); gl_FragColor=vec4(c*1.5,k*(n*.8+m*.7)*uAl); }`, { a: pal.a, b: pal.b, d: pal.c })); d.renderOrder = 25; g.add(n, d);
  return vive(g, dur, (k, dt, q) => { const s = (q.r ?? r) * Math.min(1, q.t / .4); g.position.copy(P()); n.scale.setScalar(Math.max(.001, s)); d.scale.setScalar(s * 3.4); d.quaternion.copy(mundo.cam.quaternion); d.rotateX(-1.05); });
}
export function luna(p, { r = 5, pal, dur = 0, sube = .8 } = {}) { const o = pon(new T.Mesh(quad(), mfx(`void main(){ vec2 q=(vUv-.5)*2.6; float r=length(q); float z=sqrt(max(1.-r*r,0.)); vec2 e=q/(1.+z)*.9; float n=ru(e*.35+.2).r, c=ru(e*.42).b; vec3 l=mix(uB,uD,smoothstep(.25,.75,n))*(.82+.25*smoothstep(.1,.3,c)); l*=1.+.5*(1.-z); float m=smoothstep(1.,.985,r); float h=pw(max(1.3-r,0.)/1.3,2.6)*(1.-m); gl_FragColor=vec4(l*1.15*m+uA*h*2.2,(m+h)*uAl); }`, { a: pal.a, b: pal.b, d: pal.c }, { ...NO, depthTest: false })), 1); return vive(o, dur, (k, d, q) => { const s = suave.sal(Math.min(1, q.t / sube)); o.position.copy(p); o.position.y += (1 - s) * 2;  o.quaternion.copy(mundo.cam.quaternion); o.scale.setScalar(r * 1.3); o.material.uniforms.uAl.value = Math.min(s, q.muere ? o.material.uniforms.uAl.value : 1); }); }
export function flor(p, { r = 5, pal, dur = 2, n = 5, sube = .5 } = {}) { const o = pon(new T.Mesh(suelo(), mfx(`uniform float uN; void main(){ vec2 q=(vUv-.5)*2.; float r=length(q)/max(uK,.001), a=atan(q.y,q.x); float s=0.; for(int i=0;i<3;i++){ float f=float(i); float R=(.94-f*.26)*(.62+.38*abs(cos((a+uT*.25*(1.-f)+f*.6)*uN*.5))); float e=smoothstep(R,R-.02,r); float b=smoothstep(.05,.0,abs(r-R+.02)); s=max(s,b*1.2); s+=e*.16*(1.-r*.5); s+=e*smoothstep(.03,.0,abs(sin((a+uT*.25*(1.-f)+f*.6)*uN*.5))*r)*.4; } vec3 c=mix(uB,uA,1.-r); c=mix(c,uD*2.,smoothstep(.28,.0,r)); gl_FragColor=vec4(c*1.5,clamp(s,0.,1.)*uAl); }`, { a: pal.a, b: pal.b, d: pal.c, x: { uN: { value: n } } }, { ...AD, polygonOffset: true, polygonOffsetFactor: -3 })), 21); o.position.set(p.x, p.y + .07, p.z); o.scale.setScalar(r); return vive(o, dur, (k, d, q) => { o.material.uniforms.uK.value = suave.sal(Math.min(1, q.t / sube)); if (dur && !q.muere) o.material.uniforms.uAl.value = Math.min(1, (1 - k) * 4); }); }
export function cupula(P, { r = 2, pal, dur = .5, celdas = 1.1 } = {}) { const o = pon(new T.Mesh(esf(), mfx(`uniform float uCe; void main(){ float f=1.-abs(dot(vN,vVd)); vec2 q=vec2(atan(vP.z,vP.x)*.5,vP.y*.6)*uCe; float e=smoothstep(.12,.0,ru(q).a); gl_FragColor=vec4(uA*(f*f*1.5+e*.9)+uD*pw(f,5.)*1.5,(f*f+e*.7+.08)*uAl); }`, { a: pal.a, d: pal.c, x: { uCe: { value: celdas } } }, { ...AD, side: T.FrontSide })), 29); return vive(o, dur, (k, d, q) => { o.position.copy(typeof P === 'function' ? P() : P); o.scale.setScalar(r * suave.reb(Math.min(1, q.t / .12))); if (!q.muere) o.material.uniforms.uAl.value = dur ? 1 - k * k : 1; }); }
/* aviso en el suelo: aquí va a caer algo */
export function marca(p, { r = 2, pal, dur = .7 } = {}) { const o = pon(new T.Mesh(suelo(), mfx(`void main(){ vec2 q=(vUv-.5)*2.; float r=length(q); float b=smoothstep(.07,.02,abs(r-.93)); float f=smoothstep(uK+.01,uK-.03,r)*.38; float a=atan(q.y,q.x); float g=smoothstep(.05,.02,abs(r-.78))*step(.5,fract(a*1.91+uT*.6)); gl_FragColor=vec4(mix(uA,vec3(1.),.25)*1.4,(b+f+g*.8)*step(r,1.)*uAl); }`, { a: pal.a }, { ...NO, polygonOffset: true, polygonOffsetFactor: -4 })), 3); o.position.set(p.x, .06, p.z); o.scale.setScalar(r); return vive(o, dur, (k, d, q) => { o.material.uniforms.uK.value = q.muere ? 1 : k; }); }
/* abanico de luz detrás de algo (entradas y poses) */
export function halo(P, { r = 4, pal, dur = 1.2 } = {}) { const o = pon(new T.Mesh(quad(), mfx(`void main(){ vec2 q=(vUv-.5)*2.; float r=length(q), a=atan(q.y,q.x); float s=ru(vec2(a*.318*2.+uT*.05,uT*.1)).r*ru(vec2(a*.318*5.-uT*.08,.4)).r; gl_FragColor=vec4(mix(uB,uA,1.-r)*1.6,pw(max(1.-r,0.),1.6)*(.25+s*2.2)*uAl); }`, { a: pal.a, b: pal.b })), 1); return vive(o, dur, (k, d, q) => { const p = P(); o.position.copy(p).addScaledVector(p.clone().sub(mundo.cam.position).normalize(), 1.2); o.quaternion.copy(mundo.cam.quaternion); o.scale.setScalar(r * (.4 + .6 * suave.sal(Math.min(1, q.t / .25)))); if (dur && !q.muere) o.material.uniforms.uAl.value = Math.min(1, (1 - k) * 3); }); }

/* ================= COMPUESTOS ================= */
export function explosion(p, { f = 1, pal, tex = TX.punto, suelo: enSuelo = true, humo = true, escombro, color, silencio } = {}) {
  bola(p, { r: 1.5 * f, pal, dur: .55 + .3 * f }); aro(V(p.x, .08, p.z), { r: 4.2 * f, pal, dur: .5 + f * .12 }); aro(p, { r: 2.9 * f, pal, plano: 'cam', dur: .34, grueso: .14 });
  part.e({ n: 34 * f, pos: p, vel: [5 * f, 14 * f], roce: 2.4, vida: [.25, .7], tam: [.05, .13], estira: .05, tex: TX.punto, color: [pal.a, pal.c], brillo: 2.6, grav: 5 });
  part.e({ n: 16 * f, pos: p, vel: [2 * f, 7 * f], roce: 2, vida: [.5, 1.2], tam: [.16 * f, .4 * f], fin: .3, tex, color: [pal.a, pal.b], brillo: 1.5, giro: 6, grav: 2 });
  if (humo) part.e({ n: 12 * f, pos: p, radio: .6 * f, vel: [1.5 * f, 4 * f], roce: 2.6, vida: [.8, 1.7], tam: [.9 * f, 1.7 * f], fin: 1.9, tex: TX.humo, color: [pal.h || '#4a4450', '#2a2630'], opaco: true, alfa: .5, sube: .8, giro: 1, entra: .1 });
  if (enSuelo) grieta(p, { r: 2.6 * f, pal, dur: 3.2 }); if (escombro ?? enSuelo) escombros(V(p.x, .1, p.z), { n: Math.round(9 * f), vel: [3, 7 + 2 * f], color: color || '#5d5148', tam: [.07, .22 * f] });
  mundo.luz(p, pal.a, 9 * f, .55); mundo.onda(p, .75 * Math.min(1.4, f), 1.25); mundo.croma(.018 * f); camara.tiembla(.5 * f); camara.patada(5 * f); if (!silencio) son.explosion(f);
}
export function chispas(p, pal, n = 18, f = 1) { part.e({ n, pos: p, vel: [4 * f, 11 * f], roce: 3, vida: [.18, .45], tam: [.04, .1], estira: .05, tex: TX.punto, color: [pal.c, pal.a], brillo: 2.8, grav: 9, suelo: true }); }
export function polvo(p, n = 10, f = 1, color = '#b9a68c') { part.e({ n, pos: V(p.x, .15, p.z), plano: true, vel: [2 * f, 5 * f], roce: 3.4, vida: [.6, 1.2], tam: [.5 * f, 1.1 * f], fin: 2, tex: TX.humo, color: [color, '#8f8074'], opaco: true, alfa: .42, sube: .5, giro: 1 }); }

/* mandíbulas de energía: abre y luego cierra(k) de 0 a 1 */
export function fauces(P, { r = 1.4, pal } = {}) {
  const g = new T.Group(), m = []; for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const an = (i / 8 - .5) * 2.5, o = new T.Mesh(new T.ConeGeometry(.2 * r, .95 * r * (1 - Math.abs(i - 4) * .08) * (i % 3 === 1 ? 1.35 : 1), 5).rotateX(s > 0 ? Math.PI : 0), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: C(pal.a) }, uD: { value: C(pal.c) }, uAl: { value: 0 } }, vertexShader: `varying vec3 vN; void main(){ vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec3 vN; uniform vec3 uA,uD; uniform float uAl; void main(){ float f=1.-abs(vN.z); gl_FragColor=vec4(mix(uD*1.15,uA*1.7,f),uAl*(.72+.28*f)); }` })); o.renderOrder = 26; o.position.set(Math.sin(an) * r * 1.35, 0, Math.cos(an) * r * 1.1); g.add(o); m.push([o, s]); }
  mundo.escena.add(g); const f = vive(g, 0, () => { const p = P(); g.position.copy(p); g.rotation.y = Math.atan2(mundo.cam.position.x - p.x, mundo.cam.position.z - p.z); m.forEach(([o, s]) => { o.position.y = s * r * (2.5 - 2.02 * f.k); if (!f.muere) o.material.uniforms.uAl.value = Math.min(1, f.t / .2); }); }); f.k = 0; return f;
}
