// Escenarios: cielo, suelo, horizonte y decorado, todo por shader y con luz de los ataques.
import * as T from '../vendor/three.min.js';
import { mundo, U, V, C, GLSL, GLSL_LUZ } from './mundo.js';
import { part, TX } from './particulas.js';
import { az } from '../nucleo/reloj.js';
export const ESCENARIOS = {
  volcan: { cielo: ['#1a0a12', '#7a1f14', '#ff7a2a'], sol: ['#ff9a4a', .25, .16, -1], nub: .75, nubC: '#ff6a2a', suelo: ['#46383a', '#6e5450', '#ff5a14'], est: 0, fuera: 2, fA: '#2a0b06', fB: '#ff5a10', rad: 28, niebla: '#8a2f18', amb: '#a8868a', props: ['roca', 34, '#33282b'], mont: ['#2a1216', 1.25], part: 'ascuas' },
  costa: { cielo: ['#1667c9', '#4fb2ee', '#d9f3ff'], sol: ['#fff3cf', .5, .55, -.7], nub: .5, nubC: '#ffffff', suelo: ['#cbb489', '#e8d7ab', '#ffffff'], est: 0, fuera: 1, fA: '#0b5a94', fB: '#38c0d8', rad: 28, niebla: '#bfe6f7', amb: '#a9b8c6', props: ['roca', 22, '#8b8378'], mont: ['#5d93b5', .7], part: 'brisa' },
  pradera: { cielo: ['#2c4c9e', '#f08a5c', '#ffe0a0'], sol: ['#ffd08a', -.4, .2, -1], nub: .55, nubC: '#ffd9a8', suelo: ['#4d7d33', '#86a63c', '#ffffff'], est: 4, fuera: 0, fA: '#000', fB: '#000', rad: 99, niebla: '#f2b27a', amb: '#9a8a90', props: ['arbol', 46, '#3b6b34'], mont: ['#6b6a86', 1], part: 'semillas', hierba: 1 },
  glaciar: { cielo: ['#071437', '#123c72', '#6fc9e0'], sol: ['#cfeaff', .3, .5, -.8], nub: .2, nubC: '#9fd8f0', suelo: ['#8fc3dc', '#dff4fb', '#ffffff'], est: 2, fuera: 0, fA: '#000', fB: '#000', rad: 99, niebla: '#5fb0cf', amb: '#8aa3bd', props: ['cristal', 40, '#8fd6f2'], mont: ['#3c7ba6', 1.5], part: 'nieve', estr: 1, aur: 1 },
  estadio: { cielo: ['#0c0a1e', '#1b1640', '#3b2d73'], sol: ['#ffffff', .2, .9, .3], nub: .12, nubC: '#4a3f8a', suelo: ['#d95b2f', '#f07a3c', '#fff4dc'], est: 1, fuera: 0, fA: '#000', fB: '#000', rad: 99, niebla: '#241c4d', amb: '#a29bb0', props: null, mont: null, part: 'papel', estr: 1, gradas: 1 },
  cosmos: { cielo: ['#05030f', '#1c0f3f', '#5a2d8a'], sol: ['#e8d0ff', -.5, .45, -.9], nub: 0, nubC: '#fff', suelo: ['#3a2f56', '#5c4c80', '#b58cff'], est: 3, fuera: 3, fA: '#000', fB: '#000', rad: 27.4, niebla: '#2a1650', amb: '#9086b0', props: ['pilar', 9, '#6a5a94'], mont: null, part: 'polvo', estr: 1, neb: 1 },
};
export const ESC_TIPO = { fire: 'volcan', ground: 'volcan', rock: 'volcan', water: 'costa', flying: 'costa', grass: 'pradera', bug: 'pradera', normal: 'pradera', ice: 'glaciar', electric: 'estadio', fighting: 'estadio', steel: 'estadio', psychic: 'cosmos', ghost: 'cosmos', dark: 'cosmos', dragon: 'cosmos', fairy: 'cosmos', poison: 'volcan' };
const VW = `varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const comun = () => ({ uRuido: U.uRuido, uT: U.uT, uLuzP: U.uLuzP, uLuzC: U.uLuzC, uOsc: U.uOsc, uOscC: U.uOscC, uNie: U.uNie, uAmb: U.uAmb, uSolC: U.uSolC, uSolD: U.uSolD });
export const uniLuz = comun;
const matCielo = p => new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...comun(), uA: { value: C(p.cielo[0]) }, uB: { value: C(p.cielo[1]) }, uD: { value: C(p.cielo[2]) }, uNub: { value: p.nub }, uNC: { value: C(p.nubC) }, uEs: { value: p.estr || 0 }, uAu: { value: p.aur || 0 }, uNe: { value: p.neb || 0 }, uTor: arena.tormenta }, vertexShader: VW, fragmentShader: `${GLSL}${GLSL_LUZ}
  varying vec3 vW; uniform vec3 uA,uB,uD,uNC; uniform float uNub,uEs,uAu,uNe,uTor;
  float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
  void main(){ vec3 d=normalize(vW-vec3(0.,1.,0.)); float h=d.y;
   vec3 c=mix(uD,uB,smoothstep(-.02,.22,h)); c=mix(c,uA,smoothstep(.15,.75,h));
   if(uNe>0.){ vec2 q=d.xy*1.1+d.z*.4; float n=ru(q*.22+uT*.002).r, m=ru(q*.5-uT*.003+n*.2).g; c+=vec3(.55,.18,.75)*pw(n,2.2)*1.1+vec3(.1,.5,.9)*pw(m,3.)*.8; }
   if(uEs>0.&&h>0.){ vec2 q=d.xz/(h+.35)*46.; vec2 i=floor(q); float s=h2(i); vec2 f=fract(q)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.6; float g=smoothstep(.12,.0,length(f))*step(.86,s); c+=g*(.6+.4*sin(uT*2.+s*90.))*1.3*(1.-uTor); }
   float s=max(dot(d,uSolD),0.); c+=uSolC*(pw(s,420.)*2.6+pw(s,18.)*.3)*(1.-uTor);
   if(h>.0){ vec2 q=d.xz/(h+.14); float n=ru(q*.055+uT*.0025).r*.65+ru(q*.17-uT*.004).r*.35; float cb=max(uNub,uTor*1.05); float m=smoothstep(1.-cb*.75,1.22-cb*.6,n)*smoothstep(.0,.14,h);
     float bor=ru(q*.055+uT*.0025+uSolD.xz*.03).r*.65+ru(q*.17-uT*.004+uSolD.xz*.05).r*.35; vec3 nc=mix(uNC,mix(uB,uA,.5),clamp((bor-.3)*1.5,0.,1.)); nc=mix(nc,vec3(.07,.07,.11)+n*.1,uTor*.9); c=mix(c,nc,m*.92); c=mix(c,c*.35,uTor*.6); }
   if(uAu>0.&&h>.02){ vec2 q=d.xz/(h+.3); float n=ru(vec2(q.x*.09+uT*.01,q.y*.02)).r; float b=smoothstep(.12,.0,abs(q.y+1.6+(n-.5)*2.4)*.35)*smoothstep(.0,.2,h); float r=ru(vec2(q.x*.7+uT*.03,.3)).r; c+=mix(vec3(.1,1.,.6),vec3(.5,.3,1.),clamp(h*1.8,0.,1.))*b*(.35+r*.9)*1.1; }
   for(int i=0;i<${4};i++){ float q=max(dot(d,normalize(uLuzP[i]-vec3(0.,1.,0.))),0.); c+=uLuzC[i]*pw(q,6.)*.012*step(3.,uLuzP[i].y); }
   gl_FragColor=vec4(apaga(c),1.); }` });
const matSuelo = p => new T.ShaderMaterial({ uniforms: { ...comun(), uA: { value: C(p.suelo[0]) }, uB: { value: C(p.suelo[1]) }, uD: { value: C(p.suelo[2]) }, uEst: { value: p.est }, uFu: { value: p.fuera }, uFA: { value: C(p.fA) }, uFB: { value: C(p.fB) }, uRad: { value: p.rad }, uSombra: U.uSombra, uCi: { value: C(p.cielo[1]) } }, vertexShader: VW, fragmentShader: `${GLSL}${GLSL_LUZ}
  varying vec3 vW; uniform vec3 uA,uB,uD,uFA,uFB,uCi; uniform float uEst,uFu,uRad; uniform vec4 uSombra[2];
  float alt(vec2 p){ return ru(p*.11).r+ru(p*.43+.2).r*.4+ru(p*1.3).r*.12; }
  void main(){ vec2 p=vW.xz; float r=length(p); vec4 a=ru(p*.031), b=ru(p*.15+.3), c3=ru(p*.55);
   float rr=r+(a.r-.5)*3.+(b.r-.5)*1.4; float f=uFu>.5?smoothstep(uRad-.25,uRad+.1,rr):0.; float dc=distance(cameraPosition,vW);
   float to=floor(smoothstep(.3,.7,a.r*.55+b.r*.45)*4.+.5)/4.; vec3 c=mix(uA,uB,to); c*=.8+.4*floor(c3.r*4.+.5)/4.; float e=.22; float h=alt(p); vec3 N=normalize(vec3((h-alt(p+vec2(e,0.)))*1.6,1.,(h-alt(p+vec2(0.,e)))*1.6)); vec3 em=vec3(0.); float esp=0.;
   if(uEst>.5&&uEst<1.5){ N=normalize(mix(N,vec3(0.,1.,0.),.85)); float l=smoothstep(.07,.03,abs(r-21.))+smoothstep(.09,.04,abs(r-4.5))+smoothstep(.05,.02,abs(p.y))*step(4.5,r)*step(r,21.); vec2 g=abs(fract(p*.5)-.5); c*=.93+.07*step(.02,min(g.x,g.y)); c=mix(c,mix(uA,vec3(.16,.13,.32),.86),smoothstep(25.4,25.5,r)); c=mix(c,uD,clamp(l,0.,1.)*.9); esp=.25; }
   else if(uEst>1.5&&uEst<2.5){ float g=smoothstep(.10,.0,ru(p*.06).a); c=mix(c,uA*.6,g*.6); N=normalize(mix(N,vec3(0.,1.,0.),.5)); esp=.8; }
   else if(uEst>2.5&&uEst<3.5){ float g=smoothstep(.07,.0,ru(p*.07).a); em=uD*g*(.5+.5*sin(uT*1.5-r*.8))*.9; esp=.35; }
   else if(uEst>3.5){ c*=.8+.5*b.g*c3.r; }
   else { float g=smoothstep(.09,.0,ru(p*.075+a.r*.05).a); c*=1.-g*.55; if(uFu>1.5&&uFu<2.5) em=uD*g*smoothstep(6.,24.,r)*(1.2+.8*sin(uT*1.3+a.r*20.)); }
   vec3 vd=normalize(cameraPosition-vW); float so=1.; for(int i=0;i<2;i++){ vec2 q=(p-uSombra[i].xy)*vec2(1.,1.45); so*=1.-uSombra[i].w*smoothstep(uSombra[i].z,uSombra[i].z*.25,length(q)); }
   vec3 l=uAmb*(.55+.45*so)+uSolC*max(dot(N,uSolD),0.)*.85*so; vec3 pl=luces(vW,N); c=c*(l+pl)*mix(.42,1.,so)+em+esp*(uSolC*pw(max(dot(reflect(-vd,N),uSolD),0.),40.)*.7*so+pl*pw(max(dot(N,vd),0.),4.)*.08);
   if(f>0.){ vec3 o;
     if(uFu<1.5){ vec2 q=p*.05; float w=ru(q+uT*.012).r, w2=ru(q*1.9-uT*.016).r; vec3 n=normalize(vec3((w-ru(q+vec2(.012,0.)+uT*.012).r)*5.+(w2-ru(q*1.9+vec2(.014,0.)-uT*.016).r)*3.,1.,(w-ru(q+vec2(0.,.012)+uT*.012).r)*5.+(w2-ru(q*1.9+vec2(0.,.014)-uT*.016).r)*3.)); float fr=pw(1.-max(dot(n,vd),0.),3.); o=mix(mix(uFB,uFA,smoothstep(uRad,uRad+9.,rr)),uNie,fr*.75); o+=uSolC*pw(max(dot(reflect(-vd,n),uSolD),0.),70.)*1.6; o=mix(o,vec3(1.),smoothstep(.62,.72,w2+.25*smoothstep(1.6,0.,rr-uRad+sin(uT*1.2)*.25))*.7*smoothstep(3.5,0.,rr-uRad)); o+=luces(vW,n)*.35; }
     else if(uFu<2.5){ vec2 q=p*.045; float w=ru(q+ru(q*.6+uT*.004).rg*.35+uT*.006).r; float k=smoothstep(.62,.28,w); o=mix(uFA,uFB*(1.1+k*1.4),k); o+=vec3(1.,.8,.3)*smoothstep(.75,1.,k)*.8; }
     else discard;
     c=mix(c*(1.-.55*smoothstep(uRad-1.4,uRad,rr)),o,f); }
   c=mix(c,uNie,smoothstep(30.,104.,dc)*.96); gl_FragColor=vec4(apaga(c),1.); }` });
export const matSolido = (color, x = {}) => new T.ShaderMaterial({ side: x.lado ?? T.FrontSide, uniforms: { ...comun(), uA: { value: C(color) }, uFr: { value: x.fresnel || 0 }, uFc: { value: C(x.fresnelC || '#ffffff') }, uEm: { value: x.emite || 0 }, uNi: { value: x.niebla ?? 1 }, uVi: { value: x.viento || 0 }, uAl: { value: 1 }, uPr: { value: x.decor || 0 }, uFoco: U.uFoco, uFocoR: U.uFocoR }, transparent: !!x.trans, vertexShader: `varying vec3 vW; varying float vY,vOc; uniform float uVi,uT,uPr; uniform vec3 uFoco; varying float vR;
  void main(){ vec4 w=vec4(position,1.); vY=position.y; vR=0.; vec4 o=vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
   vR=fract(instanceMatrix[3][0]*7.31+instanceMatrix[3][2]*3.7); w=instanceMatrix*w; o=instanceMatrix*o;
  #endif
   vOc=0.; if(uPr>.5){ vec2 oo=(modelMatrix*o).xz-cameraPosition.xz, k=uFoco.xz-cameraPosition.xz; float L=max(length(k),.01); k/=L; float q=dot(oo,k), la=abs(oo.x*k.y-oo.y*k.x); vOc=smoothstep(L-.1,L-1.5,q)*smoothstep(4.2,3.,la); }
   w=modelMatrix*w; w.x+=uVi*sin(uT*2.2+w.x*.5+w.z*.7)*vY*vY; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `${GLSL}${GLSL_LUZ}
  varying vec3 vW; varying float vY,vR,vOc; uniform vec3 uA,uFc; uniform float uFr,uEm,uNi,uAl,uPr;
  uniform vec3 uFoco; uniform float uFocoR;
  void main(){ if(vOc>.01){ vec2 t=mod(floor(gl_FragCoord.xy*.5),4.); vec2 h=mod(t,2.), g2=floor(t*.5); float b=(4.*mod(h.x*2.+h.y*3.,4.)+mod(g2.x*2.+g2.y*3.,4.)+.5)/16.; if(b<vOc*.95) discard; } if(uPr>.1){ float cd=distance(cameraPosition,vW); if(cd<3.6+vR) discard; if(uPr>.5){ vec3 k=uFoco-cameraPosition; float L=length(k); k/=L; float q=dot(vW-cameraPosition,k); float la=length(vW-cameraPosition-k*q); float R=uFocoR*(.45+.55*clamp(q/L,0.,1.)); if(q<L-.6&&la<R-.7*fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)) discard; } } vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); vec3 vd=normalize(cameraPosition-vW); if(dot(N,vd)<0.) N=-N; vec3 c=uA*(.78+.44*vR)*(.85+.3*ru(vW.xz*.2+vW.y*.2).r);
   c=c*(uAmb*(.98+.32*N.y)+uSolC*max(dot(N,uSolD),0.)*.8+luces(vW,N)); float f=pw(1.-max(dot(N,vd),0.),2.); c+=uFc*(f*uFr+uEm);
   c=mix(c,uNie,smoothstep(30.,104.,distance(cameraPosition,vW))*.96*uNi); gl_FragColor=vec4(apaga(c),uAl); }` });
export const geoRoca = (() => { let g; return () => { if (g) return g; g = new T.IcosahedronGeometry(1, 1); const p = g.attributes.position, m = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, .72 + Math.random() * .5); const s = m.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } return g; }; })();
export const geoCristal = (() => { let g; return () => { if (g) return g; g = new T.CylinderGeometry(0, .3, 1, 5, 1); g.translate(0, .5, 0); const a = g.attributes.position; for (let i = 0; i < a.count; i++) if (a.getY(i) > .9) { a.setX(i, .08); } return g; }; })();
const geoArbol = () => { const a = new T.ConeGeometry(1, 2.2, 6), g = new T.BufferGeometry(), v = []; for (const [s, y] of [[1, 1.4], [.78, 2.5], [.5, 3.5]]) { const q = a.toNonIndexed().attributes.position; for (let i = 0; i < q.count; i++) v.push(q.getX(i) * s, q.getY(i) * s * .8 + y, q.getZ(i) * s); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3)); return g; };
export const arena = {
  tormenta: { value: 0 }, torObj: 0, g: null, nombre: '',
  pone(n) {
    if (this.g) { mundo.escena.remove(this.g); this.g.traverse(o => { if (o.geometry && !o.geometry.fija) o.geometry.dispose(); }); }
    const p = this.p = ESCENARIOS[n], g = this.g = new T.Group(); this.nombre = n; this.torObj = this.tormenta.value = 0;
    U.uNie.value.set(p.niebla); U.uAmb.value.set(p.amb); U.uSolC.value.set(p.sol[0]); U.uSolD.value.set(...p.sol.slice(1)).normalize();
    const ci = new T.Mesh(new T.SphereGeometry(150, 32, 20), matCielo(p)); ci.renderOrder = -10; ci.frustumCulled = false; g.add(ci);
    const su = new T.Mesh(new T.CircleGeometry(p.fuera === 3 ? 31 : 140, 48).rotateX(-Math.PI / 2), matSuelo(p)); su.renderOrder = -5; g.add(su);
    if (p.fuera === 3) { const b = new T.IcosahedronGeometry(26.5, 4), q = b.attributes.position; for (let i = 0; i < q.count; i++) { const y = q.getY(i); q.setY(i, y > 0 ? -.05 : y * .42 - Math.abs(Math.sin(q.getX(i) * 3 + q.getZ(i) * 2)) * 1.4); } g.add(new T.Mesh(b, matSolido('#4a3c6e', { niebla: 0 }))); }
    const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
    const inst = (geo, mat, n, f) => { const m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; for (let i = 0; i < n; i++) { const [x, y, z, s, sy, r, rx] = f(i); Q.setFromEuler(E.set(rx || 0, r, rx ? az(-rx, rx) : 0)); m.setMatrixAt(i, M.compose(V(x, y, z), Q, V(s, sy, s))); } g.add(m); return m; };
    const fuera = (a, b) => { const an = Math.random() * 6.28, r = az(a, b); return [Math.cos(an) * r, Math.sin(an) * r]; };
    if (p.props) { const [k, n, c] = p.props;
      if (k === 'roca') { inst(geoRoca(), matSolido(c, { decor: 1 }), n, i => { const [x, z] = fuera(29.5, p.fuera ? 44 : 60), s = az(.35, 1.5) * (i % 6 ? 1 : 2.2); return [x, s * .15, z, s, s * az(.7, 1.5), az(0, 6)]; }); }
      if (k === 'arbol') { inst(geoArbol(), matSolido(c, { viento: .004, decor: 1 }), n, () => { const [x, z] = fuera(31, 66), s = az(.9, 2.1); return [x, 0, z, s, s * az(.9, 1.4), az(0, 6)]; }); inst(geoRoca(), matSolido('#7d7a70', { decor: 1 }), 12, () => { const [x, z] = fuera(29, 44), s = az(.4, 1.3); return [x, s * .2, z, s, s * .8, az(0, 6)]; }); }
      if (k === 'cristal') { inst(geoCristal(), matSolido(c, { fresnel: .55, fresnelC: '#bff4ff', emite: .04, decor: 1 }), n, i => { const [x, z] = fuera(29, 54), s = az(2.6, 8); return [x, -.2, z, s, s * az(1, 1.8), az(0, 6), .35]; }); }
      if (k === 'pilar') { inst(new T.CylinderGeometry(.6, .7, 1, 8).translate(0, .5, 0), matSolido(c, { niebla: .3, fresnel: .3, fresnelC: '#c79bff', decor: 1 }), n, i => { const a = i / n * 6.28 + .3; return [Math.cos(a) * 25.8, -.1, Math.sin(a) * 25.8, 1.7, az(2.5, 10), a]; });
        inst(geoRoca(), matSolido(c, { niebla: .2, fresnel: .25, fresnelC: '#c79bff', decor: 1 }), 26, () => { const [x, z] = fuera(36, 68), s = az(.8, 4.4); return [x, az(-6, 9), z, s, s, az(0, 6), 1]; }); } }
    if (p.mont) for (const [R, k, m] of [[112, 1.35, .72], [84, .85, .35]]) { const geo = new T.CylinderGeometry(R, R, 1, 90, 1, true), q = geo.attributes.position, h = i => (Math.abs(Math.sin(i * .71 + R)) * 9 + Math.abs(Math.sin(i * 1.9 + R)) * 5 + Math.abs(Math.sin(i * .23)) * 8) * k * p.mont[1]; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) > 0 ? h(i % 91 === 90 ? 0 : i % 91) : -2); const c = C(p.mont[0]).lerp(C(p.niebla), m); const me = new T.Mesh(geo, new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...comun(), uA: { value: c } }, vertexShader: VW, fragmentShader: `${GLSL}${GLSL_LUZ} varying vec3 vW; uniform vec3 uA; void main(){ vec3 c=mix(uNie,uA,smoothstep(-1.,9.,vW.y)); c*=.92+.16*ru(vW.xy*.02+vW.z*.013).r; gl_FragColor=vec4(apaga(c),1.); }` })); me.renderOrder = -8; g.add(me); }
    if (p.hierba) { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array([-.05, 0, 0, .05, 0, 0, .02, .55, .06]), 3)); inst(b, matSolido('#7fa53a', { lado: T.DoubleSide, viento: .28, decor: .3 }), 5200, () => { const [x, z] = fuera(0, 1), r = 1.2 + Math.random() ** .6 * 40, a = az(.6, 1.5), q = Math.hypot(x, z); return [x / q * r, 0, z / q * r, a * 1.3, a * (r < 25 ? .62 : 1.1), az(0, 6), .25]; }); }
    if (p.gradas) {
      const m = new T.Mesh(new T.CylinderGeometry(58, 35, 21, 72, 1, true).translate(0, 11.6, 0), new T.ShaderMaterial({ side: T.BackSide, uniforms: { ...comun(), uEu: this.euforia }, vertexShader: VW, fragmentShader: `${GLSL}${GLSL_LUZ} varying vec3 vW; varying vec2 vUv; uniform float uEu; float h2(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5); }
        void main(){ vec2 q=vUv*vec2(300.,18.); vec2 i=floor(q); q.x+=step(.5,fract(i.y*.5))*.5; i=floor(q); float s=h2(i); vec2 f=fract(q)-vec2(.5,.42-.16*uEu*abs(sin(uT*7.+s*6.))); vec3 c=vec3(.07,.05,.15); vec3 ro=mix(mix(vec3(.9,.25,.3),vec3(.2,.5,.95),step(.33,s)),mix(vec3(1.,.8,.25),vec3(.9),step(.8,s)),step(.6,s));
        float cu=smoothstep(.42,.36,length(f*vec2(1.,1.1)+vec2(0.,.2))); float ca=smoothstep(.22,.17,length(f-vec2(0.,.2))); c=mix(c,ro*.42,cu); c=mix(c,vec3(.72,.52,.42)*.7,ca); c*=.55+.5*vUv.y; float fl=step(.9975-.012*uEu,h2(i+floor(uT*9.))); c+=fl*vec3(2.4); c+=luces(vW,vec3(0.,.6,.8)*sign(-vW))*.12; c=mix(c,vec3(.95,.93,1.)*1.4,smoothstep(.985,.992,vUv.y)); c=mix(vec3(.13,.09,.3)*1.2,c,smoothstep(.03,.032,vUv.y)); gl_FragColor=vec4(apaga(c),1.); }` })); m.renderOrder = -7; g.add(m);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .5, f = new T.Mesh(new T.ConeGeometry(8, 40, 20, 1, true).translate(0, -20, 0), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uOsc: U.uOsc }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec2 vUv; uniform float uOsc; void main(){ gl_FragColor=vec4(vec3(.7,.75,1.),pow(clamp(vUv.y,.0001,1.),2.2)*.10*(1.-uOsc)); }` })); f.position.set(Math.cos(a) * 42, 27, Math.sin(a) * 42); f.lookAt(0, 0, 0); f.rotateX(-Math.PI / 2); f.renderOrder = 20; g.add(f); }
    }
    mundo.escena.add(g); this._ac = 0; this.giros = []; this.humo = null; this.hitos(n, g, inst); this.siembra(n);
  },
  // lo que hace único a cada escenario, a lo lejos y en el borde
  hitos(n, g, inst) {
    const M = (geo, c, o = {}) => new T.Mesh(geo, matSolido(c, o)), pon = (m, x, y, z, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; }, cil = (a, b, h, s = 9) => new T.CylinderGeometry(a, b, h, s).translate(0, h / 2, 0), caja = (x, y, z) => new T.BoxGeometry(x, y, z).translate(0, y / 2, 0), anillo = (R, k) => { const a = az(0, 6.283); return [Math.cos(a) * R, Math.sin(a) * R, a]; };
    if (n === 'volcan') {
      pon(M(cil(6.5, 36, 30, 11), '#4a2a2c', { niebla: .5 }), 14, -3, -98); pon(M(cil(5.7, 6.3, 1.1, 11), '#ff6a1a', { emite: 1.1, fresnelC: '#ff7a1a', niebla: 0 }), 14, 26.4, -98); this.humo = V(14, 29, -98);
      for (const [a, w, L] of [[1.15, .8, 17], [1.62, 1.5, 27], [1.95, .7, 12], [2.35, 1, 20]]) { const m = M(caja(w, 1, .7), '#ff4a0c', { emite: .55, fresnelC: '#ff5a10', niebla: .15 }), dx = Math.cos(a), dz = Math.sin(a), k = L / 41.9; m.scale.y = L; const p0 = V(14 + dx * 6.5, 27, -98 + dz * 6.5), p1 = V(14 + dx * 36, -3, -98 + dz * 36); m.position.copy(p0); m.quaternion.setFromUnitVectors(V(0, 1, 0), p1.sub(p0).normalize()); g.add(m); }
      inst(cil(.5, 1.5, 1, 6), matSolido('#2c2124', { niebla: .7, decor: 1 }), 26, () => { const [x, z] = anillo(az(34, 64)); return [x, -.6, z, az(1, 2.6), az(4, 13), 0]; });
    }
    if (n === 'costa') {
      for (const [x, z, s] of [[-46, -52, 11], [58, -34, 8], [30, -76, 15], [-70, 22, 12], [44, 58, 10], [-30, 74, 9]]) { const r = M(geoRoca(), '#a59a84', { niebla: .8 }), v = M(geoRoca(), '#5f9a48', { niebla: .8 }); r.scale.set(s, s * .55, s); v.scale.set(s * .86, s * .4, s * .86); pon(r, x, -.6, z, x); pon(v, x, s * .3, z, z); }
      const P = Array.from({ length: 17 }, () => [...anillo(az(25.8, 27)), az(.85, 1.35)]), tr = []; P.forEach(p => { for (let k = 0; k < 7; k++) tr.push([p, k]); });
      inst(cil(.16, .24, 1, 6), matSolido('#9a7348', { decor: 1 }), tr.length, i => { const [p, k] = tr[i], s = p[3], c = k * k * .035 * s; return [p[0] + Math.cos(p[2]) * c, k * .82 * s, p[1] + Math.sin(p[2]) * c, s, .95 * s, 0]; });
      const ho = []; P.forEach(p => { for (let k = 0; k < 7; k++) ho.push([p, k]); }); const h = new T.ConeGeometry(.42, 3.1, 3).rotateX(Math.PI / 2).translate(0, 0, 1.45); h.scale(1, .25, 1); const im = inst(h, matSolido('#4fae4a', { viento: .01, lado: T.DoubleSide, decor: 1 }), ho.length, () => [0, 0, 0, 1, 1, 0]), Q = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), W = new T.Matrix4(); ho.forEach(([p, k], i) => { const s = p[3], c = 1.72 * s; im.setMatrixAt(i, W.compose(V(p[0] + Math.cos(p[2]) * c, 5.75 * s, p[1] + Math.sin(p[2]) * c), Q.setFromEuler(E.set(.42 + (k % 2) * .18, k / 7 * 6.283 + p[2], 0)), V(s, s, s))); });
      const f = new T.Group(); for (let i = 0; i < 6; i++) f.add(M(cil(2.5 - (i + 1) * .16, 2.5 - i * .16, 3, 10), i % 2 ? '#d8433a' : '#f6f1e6', { niebla: .4 })); f.children.forEach((m, i) => { m.position.y = i * 3; }); const luz = M(cil(1.2, 1.2, 1.8, 8), '#fff0a8', { emite: 1, fresnelC: '#ffe27a', niebla: 0 }); luz.position.y = 18; const te = M(new T.ConeGeometry(1.9, 1.8, 10), '#d8433a', { niebla: .4 }); te.position.y = 20.6; f.add(luz, te); pon(f, -46, 3.4, -52);
    }
    if (n === 'pradera') {
      const f = new T.Group(), to = M(cil(2.1, 3.3, 12, 8), '#efe6d2', { niebla: .5 }), ca = M(new T.ConeGeometry(2.9, 2.6, 8), '#b8452f', { niebla: .5 }), as = new T.Group(); ca.position.y = 13.2; as.position.set(0, 11.4, 2.7); for (let i = 0; i < 4; i++) { const a = M(new T.BoxGeometry(1.5, 8.2, .18).translate(0, 4.6, 0), '#f7efdd', { niebla: .4 }); a.rotation.z = i * Math.PI / 2; as.add(a); } f.add(to, ca, as); pon(f, 17, 0, -44, -.3); this.giros.push([as, .55]);
      for (const [x, z, c, r] of [[-34, -44, '#f3dfb8', .4], [-45, -36, '#e9cfa4', .9], [48, 30, '#f3dfb8', 2], [-20, 58, '#e9cfa4', 3]]) { const h = new T.Group(), a = M(caja(6, 3.6, 5), c, { niebla: .6 }), t = M(new T.ConeGeometry(5.2, 3.2, 4).rotateY(Math.PI / 4), '#b8452f', { niebla: .6 }); t.position.y = 5.2; h.add(a, t); pon(h, x, 0, z, r); }
      const N = 74, po = i => i / N * 6.283; inst(caja(.26, 1.5, .26), matSolido('#a97b4c', { decor: 1 }), N, i => [Math.cos(po(i)) * 26.4, 0, Math.sin(po(i)) * 26.4, 1, 1, 0]); inst(new T.BoxGeometry(.12, .2, 2.26), matSolido('#c08e5a', { decor: 1 }), N * 2, i => { const a = po((i >> 1) + .5); return [Math.cos(a) * 26.4, .55 + (i % 2) * .55, Math.sin(a) * 26.4, 1, 1, -a]; });
      for (const c of ['#ffffff', '#ff6f8f', '#ffd23a', '#b98cff']) inst(new T.OctahedronGeometry(.13), matSolido(c, { emite: .12, fresnelC: c, decor: .3 }), 130, () => { const [x, z] = anillo(4 + Math.random() ** .6 * 34); return [x, az(.2, .42), z, 1, .8, 0]; });
    }
    if (n === 'glaciar') {
      for (const [x, z, r, s] of [[8, -40, .25, 1.5], [-40, 8, 1.7, 1.15], [38, 28, -.8, 1.3]]) { const a = M(new T.TorusGeometry(9, 2.1, 5, 9, Math.PI), '#a9def2', { fresnel: .7, fresnelC: '#e6fbff', emite: .03, niebla: .6 }); a.scale.setScalar(s); pon(a, x, -1, z, r); }
      for (const [x, z, s] of [[-34, -56, 13], [52, -40, 10], [-58, 40, 14], [20, 66, 11]]) { const a = M(geoRoca(), '#cfeefa', { fresnel: .5, fresnelC: '#ffffff', niebla: .7 }); a.scale.set(s, s * 1.3, s); pon(a, x, s * .2, z, x); }
    }
    if (n === 'estadio') {
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .4, m = new T.Mesh(new T.PlaneGeometry(22, 10), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...comun(), uEu: this.euforia }, vertexShader: VW, fragmentShader: `${GLSL}${GLSL_LUZ} varying vec3 vW; varying vec2 vUv; uniform float uEu; void main(){ vec2 q=floor(vUv*vec2(44.,20.)); float t=floor(uT*8.); float h=ru(vec2(q.x*.071+.3,t*.037)).r*(9.+9.*uEu)+2.; float b=step(abs(q.y-9.5),h*.55); vec3 c=mix(vec3(1.,.83,0.),vec3(1.,.25,.2),clamp(abs(q.y-9.5)/8.,0.,1.)); c=mix(vec3(.05,.04,.1),c,b*step(.5,mod(q.x,2.))); vec2 e=step(vec2(.5),q)*step(q,vec2(42.5,18.5)); c=mix(vec3(.9),c,e.x*e.y); gl_FragColor=vec4(apaga(c)*1.15,1.); }` })); m.scale.setScalar(.86); m.position.set(Math.cos(a) * 54, 25.4, Math.sin(a) * 54); m.lookAt(0, 12, 0); g.add(m); }
      const B = 40; inst(caja(.18, 5, .18), matSolido('#e9e4ff'), B, i => { const a = i / B * 6.283; return [Math.cos(a) * 57, 21.6, Math.sin(a) * 57, 1, 1, 0]; }); ['#ff4f5e', '#ffd23a', '#3ab7ff'].forEach((c, k) => inst(new T.BoxGeometry(.1, 1.6, 2.8).translate(0, 0, 1.4), matSolido(c, { viento: 0 }), Math.floor(B / 3), i => { const a = (i * 3 + k) / B * 6.283; return [Math.cos(a) * 57, 25.6, Math.sin(a) * 57, 1, 1, -a]; }));
    }
    if (n === 'cosmos') {
      const pl = M(new T.SphereGeometry(20, 26, 18), '#e0885a', { niebla: 0, fresnel: .5, fresnelC: '#ffd0a0' }); pon(pl, 24, 25, -112); pl.material.uniforms.uEm.value = .16; pl.material.uniforms.uFc.value.set('#ffa070'); const an = M(new T.TorusGeometry(32, 4.4, 2, 56), '#e8c79a', { niebla: 0, emite: .3, fresnelC: '#e8c79a', lado: T.DoubleSide }); an.scale.z = .03; pon(an, 24, 25, -112); an.rotation.set(1.25, .35, 0); this.giros.push([pl, .03]);
      pon(M(new T.SphereGeometry(7, 18, 12), '#8fb4ff', { niebla: 0, fresnel: .8, fresnelC: '#dbe8ff' }), -64, 40, -50); for (const [x, y, z, s] of [[-40, 6, -46, 6], [50, 12, 14, 7], [-48, 14, 36, 8], [16, 9, 60, 6]]) { const i = new T.Group(), a = M(geoRoca(), '#5a4a86', { niebla: .1 }), b = M(geoCristal(), '#c79bff', { niebla: 0, fresnel: .9, fresnelC: '#f0dcff', emite: .1 }), c = M(cil(s * .95, s * .8, 1, 9), '#6fbf8a', { niebla: .1 }); a.scale.set(s, s * .9, s); a.position.y = -s * .75; b.scale.set(s, s * 1.1, s); i.add(a, c, b); pon(i, x, y, z); }
    }
  },
  euforia: { value: 0 }, R: 24.4, obst: [], giros: [],
  // obstáculos de la arena: tapan disparos, frenan el paso y se rompen
  siembra(n) {
    this.obst = []; const T0 = { volcan: ['roca', '#4a3b3e', '#4a3b3e'], costa: ['roca', '#9a9184', '#8b8378'], pradera: ['roca', '#8a877c', '#7d7a70'], glaciar: ['cristal', '#8fd6f2', '#bdeeff'], estadio: ['bloque', '#f3ead8', '#d9cfba'], cosmos: ['pilar', '#7a68a8', '#6a5a94'] }[n], N = 17, ya = [];
    for (let i = 0; i < N; i++) { const den = i < 5; let a, R, x, z, r = den ? az(.8, 1.2) : az(.95, 2), k = 0;
      do { a = az(0, 6.283); R = den ? az(8, 12) : az(13.5, 22.4); x = Math.cos(a) * R; z = Math.sin(a) * R; } while (k++ < 60 && ((Math.abs(x) < 3.6 && Math.abs(z) < 11) || ya.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r + 3))); ya.push({ x, z, r });
      const h = { roca: r * 1.7, cristal: r * 3, bloque: r * 1.7, pilar: az(2.6, 5.6) }[T0[0]]; let m; const cu = ['#ffd23a', '#3ab7ff', '#ff5a5e', '#f3ead8'][i % 4], o = { roca: { decor: 1 }, cristal: { decor: 1, fresnel: .7, fresnelC: '#d8fbff', emite: .06 }, bloque: { decor: 1 }, pilar: { decor: 1, fresnel: .35, fresnelC: '#c79bff' } }[T0[0]];
      if (T0[0] === 'roca') { m = new T.Mesh(geoRoca(), matSolido(T0[1], o)); m.scale.set(r * 1.15, h * .8, r * 1.15); m.position.y = h * .3; }
      else if (T0[0] === 'cristal') { m = new T.Group(); for (let k = 0; k < 4; k++) { const c = new T.Mesh(geoCristal(), matSolido(T0[1], o)); const s = k ? .6 : 1; c.scale.set(r * 2.3 * s, h * s, r * 2.3 * s); c.position.set(k ? Math.cos(k * 2.1) * r * .5 : 0, -.1, k ? Math.sin(k * 2.1) * r * .5 : 0); c.rotation.set(k ? Math.sin(k * 2.1) * .35 : 0, k, k ? -Math.cos(k * 2.1) * .35 : 0); m.add(c); } }
      else if (T0[0] === 'bloque') { m = new T.Mesh(new T.BoxGeometry(r * 1.7, h, r * 1.7), matSolido(cu, o)); m.position.y = h / 2; }
      else { m = new T.Mesh(new T.CylinderGeometry(r * .7, r * .85, h, 8), matSolido(T0[1], o)); m.position.y = h / 2; }
      m.position.x = Math.cos(a) * R; m.position.z = Math.sin(a) * R; m.rotation.y += az(0, 6); this.g.add(m); this.obst.push({ m, x: m.position.x, z: m.position.z, r: r * (T0[0] === 'pilar' ? .85 : 1.05), h, v: 2, c: T0[0] === 'bloque' ? cu : T0[2] }); }
  },
  // empuja p fuera de los obstáculos y del borde. Devuelve el obstáculo tocado
  choca(p, rad) { let t = null; for (const o of this.obst) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz) || .01, m = o.r + rad; if (d < m) { p.x = o.x + dx / d * m; p.z = o.z + dz / d * m; t = o; } } const q = Math.hypot(p.x, p.z), L = this.R - rad; if (q > L) { p.x *= L / q; p.z *= L / q; t ??= 'borde'; } return t; },
  // primer obstáculo en la recta que sale de p con dirección v (unitaria, horizontal)
  corta(p, v, L, rad = 0) { let b = null; for (const o of this.obst) { if (o.h < p.y - .3) continue; const dx = o.x - p.x, dz = o.z - p.z, t = dx * v.x + dz * v.z; if (t < 0 || t > L) continue; const la = Math.hypot(dx - v.x * t, dz - v.z * t), R = o.r + rad; if (la < R) { const e = Math.max(0, t - Math.sqrt(R * R - la * la)); if (!b || e < b.t) b = { t: e, o }; } } return b; },
  rompe(o, f = 1) { const i = this.obst.indexOf(o); if (i < 0) return; this.obst.splice(i, 1); this.g.remove(o.m); this.alRomper?.(o, f); },
  // onda expansiva: daña los obstáculos cercanos
  golpea(p, r, f = 1) { for (const o of [...this.obst]) if (Math.hypot(p.x - o.x, p.z - o.z) < r + o.r) { o.v -= f; if (o.v <= 0) this.rompe(o, f); else o.m.position.y -= .12; } },
  paso(d) {
    this.tormenta.value += (this.torObj - this.tormenta.value) * Math.min(1, d * 3.5); this.euforia.value = Math.max(0, this.euforia.value - d * .25); for (const [o, v] of this.giros) o.rotation[o.isGroup ? 'z' : 'y'] += v * d; this._ac = (this._ac || 0) + d; if (this._ac < .12 || !this.p) return; this._ac = 0;
    const k = this.p.part, o = V(0, 4, 0); if (this.humo && Math.random() < .3) part.e({ n: 1, pos: this.humo, radio: 3, sube: [3, 6], vel: .8, vida: [5, 8], tam: [9, 15], fin: 2.1, tex: TX.humo, color: ['#4a2a2a', '#6b3a2c'], opaco: true, alfa: .5, giro: .2 });
    if (k === 'ascuas') part.e({ n: 4, pos: V(0, .5, 0), radio: 24, alto: .3, sube: [.8, 2], vel: .4, vida: [2, 4], tam: [.05, .12], color: ['#ff8a2a', '#ffd06a'], brillo: 2 });
    if (k === 'nieve') part.e({ n: 7, pos: V(0, 9, 0), radio: 24, alto: .3, sube: [-1.6, -.9], vel: .5, vida: [4, 6], tam: [.05, .13], fin: 1, color: '#eafaff', brillo: .9 });
    if (k === 'semillas') part.e({ n: 1, pos: V(0, 2, 0), radio: 22, alto: .25, sube: [-.1, .4], vel: .5, vida: [3, 5], tam: [.06, .12], fin: 1, color: '#fff0b8', brillo: 1.1 });
    if (k === 'papel' && Math.random() < .25 + this.euforia.value * 2) part.e({ n: 1 + Math.round(this.euforia.value * 6), pos: V(0, 12, 0), radio: 20, alto: .2, sube: [-1.5, -.8], vel: .6, vida: [5, 7], tam: [.1, .2], fin: 1, color: ['#ff4f5e', '#ffd23a', '#3ab7ff', '#ffffff'], tex: TX.hex, giro: 4, opaco: true });
    if (k === 'polvo') part.e({ n: 4, pos: o, radio: 24, alto: .5, vel: .15, vida: [2, 5], tam: [.04, .1], fin: 1, color: ['#caa6ff', '#8fd8ff'], brillo: 1.4 });
    if (k === 'brisa' && Math.random() < .3) part.e({ n: 2, pos: V(0, 1, 0), radio: 24, alto: .1, sube: [.3, .7], vel: .4, vida: [1.5, 3], tam: [.05, .1], fin: 1, color: '#ffffff', brillo: .9 });
  },
};
