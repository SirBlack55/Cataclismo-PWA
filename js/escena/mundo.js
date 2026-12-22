// Render por capas, todo con el mismo tamaño de píxel:
//   0 · mundo (cielo, suelo, decorado, rocas)  -> a baja resolución y con tramado
//   1 · Pokémon                                -> nítidos, encima, con la profundidad del mundo
//   2 · efectos (explosiones, humo, rayos)     -> a baja resolución y con tramado
// Después, brillo y posproceso de anime.
import * as T from '../vendor/three.min.js';
import { reloj, lim } from '../nucleo/reloj.js';
T.ColorManagement.enabled = false;
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const C = h => new T.Color(h);

/* ---------- textura de ruido (R suave, G rugoso, B celdas, A grietas) ---------- */
function texRuido(N = 256) {
  const d = new Uint8Array(N * N * 4);
  const capa = (cel, sem) => { const g = []; let s = sem; for (let i = 0; i < cel * cel; i++) { s = (s * 16807) % 2147483647; g.push(s / 2147483647); } return (x, y) => { const X = x * cel, Y = y * cel, i = X | 0, j = Y | 0; let u = X - i, v = Y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => g[(b % cel) * cel + a % cel]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const o = [4, 8, 16, 32, 64].map((c, i) => capa(c, 77 + i * 131)), r = [4, 8, 16, 32].map((c, i) => capa(c, 991 + i * 71));
  const K = 7, pts = []; let s = 4243; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < K * K; i++) pts.push([rnd(), rnd()]);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const u = x / N, v = y / N; let a = 0, p = .5, b = 0;
    for (const f of o) { a += f(u, v) * p; p *= .5; } p = .5; for (const f of r) { b += (1 - Math.abs(f(u, v) * 2 - 1)) * p; p *= .5; }
    const X = u * K, Y = v * K, ci = X | 0, cj = Y | 0; let f1 = 9, f2 = 9;
    for (let m = -1; m < 2; m++) for (let n = -1; n < 2; n++) { const q = pts[((cj + m + K) % K) * K + (ci + n + K) % K], e = Math.hypot(ci + n + q[0] - X, cj + m + q[1] - Y); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
    d[i] = lim((a - .22) * 1.75, 0, 1) * 255; d[i + 1] = lim(b * b * 1.35, 0, 1) * 255; d[i + 2] = lim(f1, 0, 1) * 255; d[i + 3] = lim((f2 - f1) * 2.2, 0, 1) * 255;
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}

/* ---------- uniformes compartidos por todos los materiales ---------- */
export const PX = .034; // cuánto mide un píxel de sprite en la arena
// mezcla aditiva que no ensucia la transparencia de la capa de efectos
export const SUMA = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.SrcAlphaFactor, blendDst: T.OneFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
// manda cada malla a su capa según sea opaca o transparente
export const capa = ob => { ob.traverse(o => { if (o.material) o.layers.set(o.material.transparent ? 2 : 0); }); return ob; };
export const NL = 4;
export const U = {
  uRuido: { value: null }, uT: { value: 0 }, uLuzP: { value: Array.from({ length: NL }, () => V()) }, uLuzC: { value: Array.from({ length: NL }, () => V()) },
  uOsc: { value: 0 }, uOscC: { value: C('#101020') }, uNie: { value: C('#888888') }, uAmb: { value: C('#8a8a99') }, uSolC: { value: C('#ffffff') }, uSolD: { value: V(.4, .7, .3).normalize() },
  uFoco: { value: V() }, uFocoR: { value: 6 }, uSombra: { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] },
};
export const GLSL = `
uniform sampler2D uRuido; uniform float uT;
vec4 ru(vec2 p){ return texture2D(uRuido,p); }
float pw(float a,float b){ return pow(max(a,1e-5),b); } // pow seguro: una base negativa daría píxeles rotos
`;
export const GLSL_LUZ = `
uniform vec3 uLuzP[${NL}]; uniform vec3 uLuzC[${NL}]; uniform float uOsc; uniform vec3 uOscC,uNie,uAmb,uSolC,uSolD;
vec3 luces(vec3 p, vec3 n){ vec3 s=vec3(0.); for(int i=0;i<${NL};i++){ vec3 d=uLuzP[i]-p; float q=dot(d,d); s+=uLuzC[i]*(.35+.65*max(dot(n,normalize(d)),0.))/(1.+q*.09); } return s/(1.+max(s.r,max(s.g,s.b))*.3); }
vec3 apaga(vec3 c){ float l=dot(c,vec3(.3,.6,.1)); return mix(c, uOscC*(.15+l*.9), uOsc); }
`;

const VPANT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const mat = (fs, un, x = {}) => new T.ShaderMaterial({ vertexShader: VPANT, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, ...x });

class Mundo {
  inicia(canvas, { calidad = 'auto', destellos = true } = {}) {
    this.r = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, powerPreference: 'high-performance' });
    this.r.outputColorSpace = T.LinearSRGBColorSpace; this.r.autoClear = false;
    const e = this.r.extensions; this.hdr = e.has('EXT_color_buffer_float') || e.has('EXT_color_buffer_half_float');
    this.destellos = destellos; this.calidad = calidad;
    this.escena = new T.Scene(); this.cam = new T.PerspectiveCamera(45, 1, .1, 260); this.escena.add(this.cam);
    U.uRuido.value = texRuido();
    this.pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.pq = new T.Mesh(new T.PlaneGeometry(2, 2)); this.pe = new T.Scene(); this.pe.add(this.pq); this.pq.frustumCulled = false;
    this.mBaja = mat(`varying vec2 vUv; uniform sampler2D uM; uniform vec2 uP; uniform float uU; void main(){
      vec3 a=texture2D(uM,vUv+uP*vec2(-1.,-1.)).rgb,b=texture2D(uM,vUv+uP*vec2(1.,-1.)).rgb,c=texture2D(uM,vUv+uP*vec2(-1.,1.)).rgb,d=texture2D(uM,vUv+uP).rgb;
      vec3 s=(a+b+c+d)*.25; if(!(s.r+s.g+s.b<1e4)) s=vec3(0.); s=clamp(s,vec3(0.),vec3(12.)); if(uU>0.){ float l=max(s.r,max(s.g,s.b)); s*=max(l-uU,0.)/max(l,.001); } gl_FragColor=vec4(s,1.); }`, { uM: { value: null }, uP: { value: new T.Vector2() }, uU: { value: 0 } });
    this.mSube = mat(`varying vec2 vUv; uniform sampler2D uM; uniform vec2 uP; uniform float uK; void main(){ vec3 s=texture2D(uM,vUv).rgb*4.;
      s+=(texture2D(uM,vUv+uP*vec2(1.,0.)).rgb+texture2D(uM,vUv-uP*vec2(1.,0.)).rgb+texture2D(uM,vUv+uP*vec2(0.,1.)).rgb+texture2D(uM,vUv-uP*vec2(0.,1.)).rgb)*2.;
      s+=texture2D(uM,vUv+uP).rgb+texture2D(uM,vUv-uP).rgb+texture2D(uM,vUv+uP*vec2(1.,-1.)).rgb+texture2D(uM,vUv+uP*vec2(-1.,1.)).rgb; gl_FragColor=vec4(s/16.*uK,1.); }`,
      { uM: { value: null }, uP: { value: new T.Vector2() }, uK: { value: 1 } }, { blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
    const BAY = `float b2(vec2 a){ a=floor(a); return fract(a.x*.5+a.y*a.y*.75); } float b4(vec2 a){ return b2(a*.5)*.25+b2(a); }`;
    this.mMedia = mat(`varying vec2 vUv; uniform sampler2D uM; uniform vec2 uR; ${BAY} void main(){ vec3 c=texture2D(uM,vUv).rgb; if(!(c.r+c.g+c.b<1e4)) c=vec3(0.); float L=26.; vec3 q=(floor(min(c,vec3(1.))*L+b4(vUv*uR))/L); gl_FragColor=vec4(max(c-1.,0.)+q,1.); }`, { uM: { value: null }, uR: { value: new T.Vector2() } });
    this.uE = { value: new T.Vector2(1, 1) };
    this.mPone = mat(`varying vec2 vUv; uniform sampler2D uM,uD; uniform vec2 uE; void main(){ vec2 u=vUv/uE; gl_FragColor=vec4(texture2D(uM,u).rgb,1.); gl_FragDepth=texture2D(uD,u).r; }`, { uM: { value: null }, uD: { value: null }, uE: this.uE }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth });
    this.mFondo = mat(`varying vec2 vUv; uniform sampler2D uD; uniform vec2 uE; void main(){ gl_FragColor=vec4(0.); gl_FragDepth=texture2D(uD,min(vUv*uE,vec2(1.))).r; }`, { uD: { value: null }, uE: this.uE }, { depthTest: true, depthWrite: true, depthFunc: T.AlwaysDepth, colorWrite: false });
    this.mFx = mat(`varying vec2 vUv; uniform sampler2D uM; uniform vec2 uR,uE; ${BAY} void main(){ vec2 u=vUv/uE; vec4 t=texture2D(uM,u); if(!(t.r+t.g+t.b+t.a<1e4)) t=vec4(0.); float b=b4(u*uR); float a=clamp(floor(clamp(t.a,0.,1.)*4.+b*.92+.04)/4.,0.,1.); float m=max(t.r,max(t.g,t.b)); float L=m<1.?7.:4.; float q=floor(m*L+b*.92+.04)/L; vec3 c=m>.001?t.rgb/m*q:vec3(0.); gl_FragColor=vec4(c,a); }`, { uM: { value: null }, uR: { value: new T.Vector2() }, uE: this.uE }, { transparent: true, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
    this.p = {
      uE: { value: null }, uB: { value: null }, uAsp: { value: 1 }, uOnda: { value: [0, 1, 2, 3].map(() => new T.Vector4(0, 0, 0, 0)) }, uLente: { value: new T.Vector4(0, 0, .1, 0) },
      uZoom: { value: 0 }, uZc: { value: new T.Vector2(.5, .5) }, uCroma: { value: 0 }, uFl: { value: 0 }, uFlC: { value: C('#fff') }, uImp: { value: 0 }, uIa: { value: C('#0b0b0f') }, uIb: { value: C('#ffffff') },
      uLin: { value: 0 }, uLinC: { value: C('#fff') }, uSat: { value: 1 }, uVin: { value: .32 }, uT: U.uT, uBl: { value: .55 }, uNegro: { value: 0 },
    };
    this.mFin = mat(`varying vec2 vUv; uniform sampler2D uE,uB; uniform float uAsp,uZoom,uCroma,uFl,uImp,uLin,uSat,uVin,uT,uBl,uNegro; uniform vec4 uOnda[4],uLente; uniform vec2 uZc; uniform vec3 uFlC,uIa,uIb,uLinC;
      float h1(float n){ return fract(sin(n*91.7)*43758.5); }
      vec3 hom(vec3 c){ float m=max(c.r,max(c.g,c.b)); if(m<=.8) return c; float t=.8+.2*(1.-exp(-(m-.8)*1.6)); vec3 q=c/m; return mix(q,vec3(1.),smoothstep(1.4,5.5,m)*.85)*t; }
      void main(){ vec2 uv=vUv, a=vec2(uAsp,1.); float br=0.;
        for(int i=0;i<4;i++){ if(uOnda[i].w!=0.){ vec2 d=(uv-uOnda[i].xy)*a; float r=length(d)+1e-4; float k=(r-uOnda[i].z)/.085; float s=exp(-k*k)*uOnda[i].w; uv-=d/r/a*s*k*.075; br+=s*s*.05; } }
        if(uLente.w!=0.){ vec2 d=(uv-uLente.xy)*a; float r=length(d); uv+=d/a*uLente.w*exp(-r*r/(uLente.z*uLente.z)); }
        vec3 c; 
        if(uZoom>.002){ c=vec3(0.); float j=h1(dot(vUv,vec2(12.98,78.23))+uT); float w=0.; for(int i=0;i<8;i++){ float k=(float(i)+j)/8.; float q=1.-k*.6; c+=texture2D(uE,mix(uv,uZc,k*uZoom)).rgb*q; w+=q; } c/=w; }
        else if(uCroma>.0005){ vec2 d=(uv-.5)*uCroma; c=vec3(texture2D(uE,uv+d).r,texture2D(uE,uv).g,texture2D(uE,uv-d).b); }
        else c=texture2D(uE,uv).rgb;
        if(!(c.r+c.g+c.b<1e4)) c=vec3(0.);
        c+=texture2D(uB,uv).rgb*uBl; c+=br;
        float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,uSat);
        vec2 q=(vUv-uZc)*a; float r=length(q);
        if(uLin>.01){ float an=atan(q.y,q.x)*41.; float id=floor(an); float tt=floor(uT*16.); float n=h1(id+tt*7.), n2=h1(id*3.1+tt*5.); float an2=abs(fract(an)-.5); float wd=(.06+.34*n2*n2); float m=smoothstep(.16+n*.3,.5+n*.45,r); c=mix(c,uLinC,clamp(smoothstep(wd,wd*.4,an2)*m*step(.45,n)*uLin*.85,0.,1.)); }
        c=hom(c); c=mix(c,mix(uIa,uIb,smoothstep(.40,.47,l)),uImp);
        c=mix(c,uFlC,uFl); vec2 v=vUv-.5; c*=1.-uVin*smoothstep(.25,.95,length(v)*1.35);
        c*=1.-uNegro; c+=(h1(dot(vUv,vec2(127.1,311.7))+uT)-.5)/200.; gl_FragColor=vec4(c,1.); }`, this.p);
    this.ondas = []; this.luzs = Array.from({ length: NL }, () => ({ vida: 0, i: 0, c: V(), p: V() })); this.v = { fl: 0, flv: 5, zoom: 0, zoomv: 3, croma: 0, imp: 0, lin: 0, linObj: 0, sat: 1, satObj: 1, osc: 0, oscObj: 0, oscV: 5 };
    this.fx = new Set(); this.pr = 0; this.medida = []; this.off = 0; this.offObj = 0; this.offX = 0; this.offXo = 0;
    this.redimensiona(); addEventListener('resize', () => this.redimensiona());
  }
  redimensiona() {
    const w = innerWidth, h = innerHeight, d = devicePixelRatio || 1;
    const tope = this.calidad === 'alta' ? 3 : this.calidad === 'baja' ? 1.25 : this.pr || Math.min(2, d); this.pr = Math.min(d, tope); this.w = w; this.h = h;
    this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false);
    const W = Math.round(w * this.pr), H = Math.round(h * this.pr), op = { type: this.hdr ? T.HalfFloatType : T.UnsignedByteType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    // tamaño del píxel del mundo en pantalla: el mismo que tiene un sprite a la distancia normal de juego, y siempre un número entero de puntos
    const cel = Math.max(2, Math.round(this.pr * lim(PX * 1.06 * h / (2 * 9.5 * Math.tan(this.fovDe(45, w / h) * Math.PI / 360)), 1.7, 6))), lw = Math.ceil(W / cel), lh = Math.ceil(H / cel), prof = (a, b) => { const t = new T.DepthTexture(a, b, T.UnsignedIntType); t.minFilter = t.magFilter = T.NearestFilter; return t; }, SS = this.calidad === 'baja' ? 1 : 2, nit = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    this.pix = cel / this.pr; this.ex = lw * cel / W; this.ey = lh * cel / H; // la rejilla sobra un poco por arriba y por la derecha
    this.rt?.dispose(); this.rm?.dispose(); this.rb?.dispose(); this.rf?.dispose(); this.mips?.forEach(m => m.dispose()); this.lw = lw; this.lh = lh;
    this.rm = new T.WebGLRenderTarget(lw * SS, lh * SS, { ...op, depthBuffer: true, depthTexture: prof(lw * SS, lh * SS) }); this.rb = new T.WebGLRenderTarget(lw, lh, { ...op, ...nit }); this.rf = new T.WebGLRenderTarget(lw, lh, { ...op, ...nit, depthBuffer: true });
    this.rt = new T.WebGLRenderTarget(W, H, { ...op, depthBuffer: true, depthTexture: prof(W, H) });
    this.mips = [2, 4, 8, 16, 32].map(k => new T.WebGLRenderTarget(Math.max(2, W / k | 0), Math.max(2, H / k | 0), op));
    this.cam.aspect = w / h; this.p.uAsp.value = w / h; this.vertical = w < h * .8; if (this.vivo) this.dibuja(); // sin fotograma en negro al cambiar de tamaño
  }
  // campo de visión: en vertical se abre para que quepan los dos luchadores
  fov(f) { return this.fovDe(f, this.cam.aspect); }
  fovDe(f, a) { const k = lim((1 / a) ** .55, 1, 1.62); return 2 * Math.atan(Math.tan(f * Math.PI / 360) * k) * 180 / Math.PI; }
  pant(p) { const v = p.clone().project(this.cam); return { x: (v.x + 1) / 2, y: (v.y + 1) / 2, z: v.z }; }
  /* --- efectos de pantalla --- */
  destello(c = '#ffffff', f = 1, v = 5) { if (!this.destellos) f *= .22; this.p.uFlC.value.set(c); this.v.fl = Math.min(.95, f); this.v.flv = v; }
  onda(p, f = 1, vel = 1.1) { const s = this.pant(p); if (s.z > 1) return; if (this.ondas.length > 3) this.ondas.shift(); this.ondas.push({ x: s.x, y: s.y, r: .02, f, vel, f0: f }); }
  zoom(f = .12, p, v = 3) { this.v.zoom = f; this.v.zoomv = v; if (p) { const s = this.pant(p); this.p.uZc.value.set(lim(s.x, 0, 1), lim(s.y, 0, 1)); } }
  croma(f = .02) { this.v.croma = Math.max(this.v.croma, f); }
  marcoImpacto(a = '#0b0b0f', b = '#ffffff', s = .07) { if (!this.destellos) return; this.p.uIa.value.set(a); this.p.uIb.value.set(b); this.v.imp = s; }
  lineas(f = 1, c = '#ffffff', p) { this.v.linObj = f; this.p.uLinC.value.set(c); if (p) { const s = this.pant(p); this.p.uZc.value.set(lim(s.x, 0, 1), lim(s.y, 0, 1)); } }
  oscuro(o, c, v = 5) { this.v.oscObj = o; this.v.oscV = v; if (c) U.uOscC.value.set(c); }
  satura(s) { this.v.satObj = s; }
  luz(p, c, i = 3, dur = .4) { let l = this.luzs.reduce((a, b) => b.i * (b.vida > 0) < a.i * (a.vida > 0) ? b : a); if (l.fija) l = this.luzs.find(x => !x.fija) || l; l.fija = false; l.p.copy(p); const k = C(c); l.c.set(k.r, k.g, k.b); l.i = l.i0 = i; l.vida = l.dur = dur; return l; }
  limpia() { for (const f of this.fx) f.quita?.(); this.fx.clear(); this.ondas = []; Object.assign(this.v, { fl: 0, zoom: 0, croma: 0, imp: 0, lin: 0, linObj: 0, satObj: 1, oscObj: 0 }); this.p.uLente.value.w = 0; this.luzs.forEach(l => { l.vida = 0; l.fija = false; }); }
  /* --- bucle --- */
  paso(dr) {
    const d = reloj.dt, v = this.v, p = this.p; U.uT.value = reloj.t % 1000;
    for (const f of [...this.fx]) { f.t += d; if (f.paso(d) === false || (f.dur && f.t >= f.dur)) { f.quita?.(); this.fx.delete(f); } }
    this.luzs.forEach((l, i) => { if (l.vida > 0 && !l.fija) { l.vida -= d; l.i = l.i0 * Math.max(0, l.vida / l.dur); } const k = l.vida > 0 ? l.i : 0; U.uLuzP.value[i].copy(l.p); U.uLuzC.value[i].copy(l.c).multiplyScalar(k); });
    this.ondas = this.ondas.filter(o => { o.r += dr * o.vel * (reloj.escala < .5 ? .5 : 1); o.f = o.f0 * Math.max(0, 1 - o.r / 1.3); return o.f > .01; });
    for (let i = 0; i < 4; i++) { const o = this.ondas[i]; o ? p.uOnda.value[i].set(o.x, o.y, o.r, o.f) : p.uOnda.value[i].set(0, 0, 0, 0); }
    v.fl = Math.max(0, v.fl - dr * v.flv); p.uFl.value = v.fl; v.zoom = Math.max(0, v.zoom - dr * v.zoomv * .12); p.uZoom.value = v.zoom;
    v.croma = Math.max(0, v.croma - dr * .05); p.uCroma.value = v.croma; v.imp -= dr; p.uImp.value = v.imp > 0 ? 1 : 0;
    v.lin += (v.linObj - v.lin) * Math.min(1, dr * 12); p.uLin.value = v.lin; v.sat += (v.satObj - v.sat) * Math.min(1, dr * 6); p.uSat.value = v.sat;
    v.osc += (v.oscObj - v.osc) * Math.min(1, dr * v.oscV); U.uOsc.value = v.osc;
    this.off += (this.offObj - this.off) * Math.min(1, dr * 5); this.offX += (this.offXo - this.offX) * Math.min(1, dr * 5);
  }
  dibuja() {
    this.vivo = true;
    const r = this.r, pasa = (m, dst, limpia = true) => { this.pq.material = m; r.setRenderTarget(dst); if (limpia) r.clear(); r.render(this.pe, this.pc); };
    const vista = (x, y) => this.cam.setViewOffset(this.w, this.h, this.w * this.offX, this.h * (this.off - (y - 1)), this.w * x, this.h * y); this.uE.value.set(this.ex, this.ey);
    const c = this.cam, e = this.escena, u = m => m.uniforms; e.updateMatrixWorld(); e.matrixWorldAutoUpdate = false; r.setClearColor(0x000000, 1);
    vista(this.ex, this.ey); c.layers.set(0); r.setRenderTarget(this.rm); r.clear(); r.render(e, c); u(this.mMedia).uM.value = this.rm.texture; u(this.mMedia).uR.value.set(this.lw, this.lh); pasa(this.mMedia, this.rb);
    u(this.mPone).uM.value = this.rb.texture; u(this.mPone).uD.value = this.rm.depthTexture; pasa(this.mPone, this.rt); vista(1, 1); c.layers.set(1); r.render(e, c);
    r.setClearColor(0x000000, 0); u(this.mFondo).uD.value = this.rt.depthTexture; pasa(this.mFondo, this.rf); vista(this.ex, this.ey); c.layers.set(2); r.render(e, c); vista(1, 1); r.setClearColor(0x000000, 1); c.layers.enableAll(); e.matrixWorldAutoUpdate = true;
    u(this.mFx).uM.value = this.rf.texture; u(this.mFx).uR.value.set(this.lw, this.lh); pasa(this.mFx, this.rt, false);
    let src = this.rt; this.mips.forEach((m, i) => { const b = this.mBaja.uniforms; b.uM.value = src.texture; b.uP.value.set(.5 / src.width * (i ? 1 : 1), .5 / src.height); b.uU.value = i ? 0 : (this.hdr ? 1.02 : .82); pasa(this.mBaja, m); src = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const s = this.mSube.uniforms; s.uM.value = this.mips[i].texture; s.uP.value.set(1 / this.mips[i].width, 1 / this.mips[i].height); s.uK.value = .8; pasa(this.mSube, this.mips[i - 1], false); }
    this.p.uE.value = this.rt.texture; this.p.uB.value = this.mips[0].texture; pasa(this.mFin, null);
  }
  // baja la resolución si el móvil no llega
  vigila(dr) {
    if (this.calidad !== 'auto' || document.hidden) return; this.medida.push(dr); if (this.medida.length < 70) return;
    const m = [...this.medida].sort((a, b) => a - b)[35]; this.medida = [];
    if (m > .024 && this.pr > .8) { this.pr = Math.max(.75, this.pr * .82); this.redimensiona(); this.alBajar?.(this.pr); }
  }
}
export const mundo = new Mundo();
