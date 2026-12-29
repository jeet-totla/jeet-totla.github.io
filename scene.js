// The 3D world. Three places, shown one at a time and joined by a flash of light:
//  A  the tree on its field of rings (hero, and again from above at the end)
//  B  the inside of the trunk (about)
//  C  the climb: one branch per experience, one halo per year
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + (b - a) * rnd(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const V = (x, y, z) => new T.Vector3(x, y, z);
const NOISE = `float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
const uT = { value: 0 }, uAmb = { value: new T.Color(1, .7, .45) };
const glow = (o) => new T.ShaderMaterial(Object.assign({ transparent: true, depthWrite: false, blending: T.AdditiveBlending }, o));

// ---------- light-trail rings, as on the reference long exposures ----------
const ringFrag = `varying vec2 vP;uniform float uT,uR0,uR1,uHero,uGain,uRipT;uniform vec2 uRip;uniform vec3 uC;${NOISE}
vec3 pal(float r){ // hero colours by distance from the trunk
  vec3 c=vec3(1.,.86,.68);
  c=mix(c,vec3(1.,.42,.12),smoothstep(1.6,2.6,r));c=mix(c,vec3(1.,.09,.04),smoothstep(2.8,3.8,r));
  c=mix(c,vec3(.03,.05,.12),smoothstep(5.4,5.9,r));c=mix(c,vec3(.12,.3,1.),smoothstep(6.,6.8,r));
  c=mix(c,vec3(.8,.92,1.),smoothstep(7.2,8.,r));c=mix(c,vec3(.12,.28,.95),smoothstep(8.6,10.,r));
  c=mix(c,vec3(.45,.1,.75),smoothstep(13.,17.,r));c=mix(c,vec3(.9,.12,.1),smoothstep(18.,24.,r));
  return mix(c,vec3(.05,.35,.5),smoothstep(26.,36.,r));}
float lay(float r,float a,float f,float s){
  float x=r*f,id=floor(x),fr=abs(fract(x)-.5),h=h1(id+s),k=h1(id*3.7+s),aa=fwidth(x);
  float w=mix(.05,.34,h*h),l=1.-smoothstep(w,w+max(aa,.08),fr);
  l=mix(l,w*1.6,smoothstep(.35,1.2,aa));
  float n=1.+floor(h*3.),t=uT*(k-.35)*.9;
  float arc=smoothstep(-.35,1.,sin(a*n+t+k*40.));
  return l*(.12+arc*arc)*(.25+k);}
void main(){float r=length(vP),a=atan(vP.y,vP.x);
  float wob=r+.05*sin(a*3.+r*.4)+.03*sin(a*5.-uT*.2);
  float L=lay(wob,a,1.6,1.)*1.1+lay(wob,a,4.3,17.)*.8+lay(wob,a,11.,43.)*.45;
  vec3 c;float g;
  if(uHero>.5){c=pal(wob);g=mix(1.25,.2,smoothstep(7.,30.,r))*(1.-smoothstep(34.,60.,r));
    g+=.55*exp(-pow((r-8.1)*1.6,2.))+.5*exp(-pow((r-1.4)*1.4,2.));
    float d=length(vP-uRip),R=uRipT*11.;g+=2.6*exp(-pow((d-R)*.9,2.))*exp(-uRipT*1.1);
    g*=.85+.3*sin(r*.9-uT*.9);}
  else{float e=(r-uR0)/(uR1-uR0);c=mix(vec3(1.),uC,smoothstep(0.,.3,e));c=mix(c,uC*uC,e);
    g=smoothstep(0.,.05,e)*(1.-smoothstep(.25,1.,e))*1.3;}
  c=mix(c,vec3(1.),clamp(L*g-1.1,0.,.6));
  gl_FragColor=vec4(c*L*g*uGain,1.);}`;
const ringMat = o => glow({ side: T.DoubleSide, uniforms: Object.assign({ uT, uR0: { value: 0 }, uR1: { value: 1 }, uHero: { value: 0 }, uGain: { value: 1 }, uC: { value: new T.Color() }, uRip: { value: new T.Vector2() }, uRipT: { value: 9 } }, o),
  vertexShader: `varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, fragmentShader: ringFrag });

// ---------- tapered tubes: trunk, limbs, light fibres ----------
class Tubes {
  constructor() { this.p = []; this.n = []; this.d = []; this.i = []; }
  add(pts, rad, sides, L0 = 0, s = rnd()) {
    const base = this.p.length / 3, up = V(0, 0, 0), q = V(0, 0, 0), b = V(0, 0, 0), t = V(0, 0, 0); let L = L0;
    let ref = V(.3, .1, 1).normalize();
    pts.forEach((c, j) => {
      t.subVectors(pts[Math.min(j + 1, pts.length - 1)], pts[Math.max(j - 1, 0)]).normalize();
      up.copy(ref).addScaledVector(t, -ref.dot(t)).normalize(); ref.copy(up); b.crossVectors(t, up);
      if (j) L += c.distanceTo(pts[j - 1]);
      for (let k = 0; k <= sides; k++) {
        const a = k / sides * Math.PI * 2; q.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(b, Math.sin(a));
        const r = typeof rad === 'function' ? rad(j / (pts.length - 1), a) : rad[j];
        this.p.push(c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); this.n.push(q.x, q.y, q.z); this.d.push(L, k / sides, s);
        if (j && k) { const x = base + j * (sides + 1) + k; this.i.push(x - 1, x, x - sides - 1, x - 1, x - sides - 1, x - sides - 2); }
      }
    });
    return L;
  }
  geo() {
    const g = new T.BufferGeometry(); const f = (n, a) => g.setAttribute(n, new T.Float32BufferAttribute(a, 3));
    f('position', this.p); f('normal', this.n); f('aD', this.d); g.setIndex(this.i); return g;
  }
}
const barkMat = (o = {}) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({ uT, uAmb, uGrow: { value: 9999 }, uN: { value: 9 }, uGain: { value: 1 } }, o),
  vertexShader: `varying vec3 vN,vV,vD;attribute vec3 aD;void main(){vD=aD;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec3 vN,vV,vD;uniform float uT,uGrow,uN,uGain;uniform vec3 uAmb;${NOISE}
  void main(){ if(vD.x>uGrow)discard;
    float L=vD.x,u=vD.y;
    float rim=pow(clamp(1.-abs(dot(normalize(vN),normalize(vV))),0.,1.),2.4);
    float x=u*uN+.35*sin(L*.9+u*6.283)+.2*sin(L*2.1),id=mod(floor(x),uN),fr=abs(fract(x)-.5),h=h1(id+floor(vD.z*50.)),k=h1(id*2.3+vD.z*9.);
    float line=1.-smoothstep(.04+.16*h,.16+.3*h,fr);
    float fl=pow(.5+.5*sin(L*(.7+h)-uT*(.8+k*1.8)+k*30.),4.);
    float x2=u*uN*4.+sin(L*1.7),fi=(1.-smoothstep(.1,.42,abs(fract(x2)-.5)))*vn(vec2(floor(mod(x2,uN*4.))*3.,L*1.4-uT*.5));
    vec3 hot=k>.8?vec3(.25,.55,1.):k<.16?vec3(1.,.16,.08):mix(uAmb,vec3(1.,.93,.84),.22),cool=mix(vec3(.35,.7,1.),uAmb,.35);
    vec3 c=uAmb*.03+hot*line*(.1+fl*1.5)*(.3+k)+mix(uAmb,cool,h)*fi*.4+mix(uAmb,vec3(1.,.9,.8),.3)*rim*.85;
    c+=vec3(1.,.9,.75)*exp(-pow((uGrow-L)*3.,2.))*1.6;
    gl_FragColor=vec4(c*uGain,1.);}` });

// ---------- points: leaves, dust, embers ----------
const dotMat = (o = {}) => glow({ uniforms: Object.assign({ uT, uPx: { value: 1 }, uGrow: { value: 1 }, uSway: { value: .05 }, uRise: { value: 0 }, uGain: { value: 1 } }, o),
  vertexShader: `attribute vec4 aC;attribute float aS;varying vec4 vC;uniform float uT,uPx,uGrow,uSway,uRise;
  void main(){vec3 p=position;float s=aS*6.283;p+=uSway*vec3(sin(uT*.7+s*3.+p.y),sin(uT*.9+s*5.)*.6,cos(uT*.6+s*4.+p.x));
    if(uRise>0.)p.y=mod(p.y+uT*(.1+.35*aS),uRise);
    vec4 m=modelViewMatrix*vec4(p,1.);float tw=.45+.55*sin(uT*(.6+aS*2.4)+s*7.);
    vC=vec4(aC.rgb*(.35+tw*tw),1.)*smoothstep(aS*.6,aS*.6+.4,uGrow);
    gl_PointSize=min(aC.a*uPx/-m.z,uPx*.09);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec4 vC;uniform float uGain;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*4.)*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(vC.rgb*a*uGain,1.);}` });
class Dots {
  constructor() { this.p = []; this.c = []; this.s = []; }
  add(v, col, size) { this.p.push(v.x, v.y, v.z); this.c.push(col[0], col[1], col[2], size); this.s.push(rnd()); }
  mesh(m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(this.c, 4)); g.setAttribute('aS', new T.Float32BufferAttribute(this.s, 1)); const o = new T.Points(g, m); o.frustumCulled = false; return o; }
}
const curve = (a, dir, len, n, bend, wob) => { // a wandering limb
  const out = [a.clone()], d = dir.clone().normalize(), p = a.clone(), w = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(wob);
  for (let i = 1; i <= n; i++) { d.addScaledVector(w, 1 / n).add(V(0, bend / n, 0)).normalize(); if (i % 2) w.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).multiplyScalar(wob); p.addScaledVector(d, len / n); out.push(p.clone()); }
  return { pts: out, end: p, dir: d };
};

export function start({ years, all, still }) {
  const canvas = document.getElementById('gl'), root = document.documentElement, $ = s => document.querySelector(s);
  const gl = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.setClearColor(0x040205); gl.toneMapping = T.NoToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .05, 220), A = new T.Group(), B = new T.Group(), C = new T.Group();
  scene.add(A, B, C);
  const px = { value: 800 };

  // sky: faint drifting nebula, tinted by the current light
  const sky = new T.Mesh(new T.SphereGeometry(100, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uT, uAmb },
    vertexShader: `varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vP;uniform float uT;uniform vec3 uAmb;${NOISE}void main(){vec2 p=vec2(vP.x+vP.z*.7,vP.y*1.6-vP.z*.2)*2.2;
      float n=vn(p+uT*.01)*.55+vn(p*2.3-uT*.012)*.3+vn(p*5.1)*.15;n=smoothstep(.42,.95,n);
      gl_FragColor=vec4(mix(vec3(.09,.05,.2),uAmb*.22,vn(p*.8+9.))*n*.75+vec3(.012,.006,.014),1.);}` }));
  scene.add(sky);

  // ===== A: the tree on its rings =====
  const ground = new T.Mesh(new T.CircleGeometry(60, 96), ringMat({ uHero: { value: 1 } })); ground.rotation.x = -Math.PI / 2; A.add(ground);
  { const tb = new Tubes(), leaf = new Dots();
    const tint = [[1, .9, .78], [1, .9, .78], [.55, .75, 1], [.45, .65, 1], [1, .42, .16], [1, .13, .08], [.2, .8, .8]];
    const trunk = [0, .4, .8, 1.2, 1.6, 2, 2.4, 2.8, 3.2, 3.5].map(y => V(Math.sin(y * 1.1) * .1, y, Math.cos(y * .9) * .08 - .08));
    const L = tb.add(trunk, t => (.36 + .42 * Math.pow(1 - t, 5)) * (t > .75 ? Math.sqrt(Math.max(0, 1 - ((t - .75) / .25) ** 2)) : 1) + .01, 22, 0);
    for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + rr(-.2, .2), d = V(Math.cos(a), -.16, Math.sin(a)); // roots
      const c = curve(V(d.x * .3, .3, d.z * .3), d, rr(1.2, 2.4), 7, .02, .35); c.pts.forEach(p => p.y = Math.max(p.y, .01)); tb.add(c.pts, t => .17 * (1 - t) + .008, 7, 0); }
    const grow = (p, d, len, r, depth, L0) => {
      const c = curve(p, d, len, 6, depth > 3 ? .3 : .1, .5), end = r * .62, L1 = tb.add(c.pts, t => mix(r, end, t), depth > 3 ? 9 : 5, L0);
      if (depth <= 3) for (let i = 0; i < (depth ? 14 : 46); i++) { const q = c.pts[1 + Math.floor(rnd() * 6)], s = depth ? .32 : .62;
        leaf.add(V(q.x + rr(-s, s) * rnd() * 1.5, q.y + rr(-s, s) * rnd(), q.z + rr(-s, s) * rnd() * 1.5), tint[Math.floor(rnd() * tint.length)], rnd() < .04 ? .16 : rr(.03, .075)); }
      if (!depth) return;
      const n = depth > 3 ? 3 : rnd() < .55 ? 3 : 2;
      for (let i = 0; i < n; i++) { const a = rr(0, 6.283), sp = rr(.45, .95), nd = c.dir.clone().multiplyScalar(1).add(V(Math.cos(a) * sp, rr(-.12, .42), Math.sin(a) * sp));
        const from = i && depth < 5 ? c.pts[3 + Math.floor(rnd() * 3)] : c.end; grow(from, nd, len * rr(.66, .84), end * .84, depth - 1, L1); } };
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .3, up = i % 2 ? .95 : .5; grow(trunk[6 + i % 3], V(Math.cos(a), up, Math.sin(a) * .9), rr(1.7, 2.1), .25, 5, L); }
    A.add(new T.Mesh(tb.geo(), barkMat({ uGain: { value: .62 } }))); A.add(leaf.mesh(dotMat({ uPx: px, uSway: { value: .045 }, uGain: { value: .62 } })));
    const em = new Dots(); for (let i = 0; i < 900; i++) { const a = rr(0, 6.283), r = Math.pow(rnd(), .6) * 14; em.add(V(Math.cos(a) * r, rr(0, 11), Math.sin(a) * r), r < 6 ? [1, .45, .2] : [.45, .65, 1], rr(.02, .07)); }
    A.add(em.mesh(dotMat({ uPx: px, uRise: { value: 11 }, uSway: { value: .25 } }))); }
  const stars = new Dots(); for (let i = 0; i < 1600; i++) { const v = V(rr(-1, 1), rr(-.2, 1), rr(-1, 1)).normalize().multiplyScalar(80); stars.add(v, [.7, .75, .9], rr(.15, .5)); }
  A.add(stars.mesh(dotMat({ uPx: px, uSway: { value: 0 } })));

  // ===== B: inside the trunk =====
  const uZ = { value: 0 }, uB = { value: 0 };
  const tun = new T.Mesh(new T.CylinderGeometry(3, 3, 90, 96, 90, true), glow({ side: T.BackSide, uniforms: { uT, uZ, uB },
    vertexShader: `varying vec2 vU;varying float vD;uniform float uZ;void main(){vec3 p=position;float z=p.y;float k=1.+.3*sin((z+uZ)*.16)+.12*sin((z+uZ)*.37);p.xz*=k;p.x+=sin((z+uZ)*.07)*1.1*smoothstep(0.,30.,abs(45.-z));
      vU=vec2(uv.x,z);vec4 m=modelViewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 vU;varying float vD;uniform float uT,uZ,uB;${NOISE}
    vec3 pal(float h){vec3 a=mix(vec3(1.,.12,.06),vec3(1.,.62,.24),h),b=mix(vec3(.1,.35,1.),vec3(.4,.95,.95),h),c=mix(vec3(.65,.2,1.),vec3(1.,.8,.65),h);
      return uB<.5?mix(a,b,smoothstep(.15,.5,uB)):mix(b,c,smoothstep(.5,.95,uB));}
    float lay(float N,float s,float z){float x=fract(vU.x+z*.0035)*N,id=floor(x),f=abs(fract(x)-.5),h=h1(id+s),k=h1(id*1.7+s);
      float w=.03+.2*h*h,l=1.-smoothstep(w,w+.16,f);float m=.5+.5*sin(z*(.12+.3*k)+uT*(.5+1.6*h)+k*50.);return l*(.06+pow(m,5.)*1.4)*(.2+h);}
    void main(){float z=vU.y+uZ;float a=lay(76.,1.,z),b=lay(190.,9.,z)*.7;
      float ring=pow(.5+.5*sin(z*1.3+sin(vU.x*6.283*2.)*.5),40.)*.35;
      float hu=h1(floor(fract(vU.x+z*.0035)*76.)+5.);vec3 c=pal(hu)*a+pal(1.-hu)*b+pal(.5)*ring;c+=vec3(1.,.95,.9)*pow(a,3.)*.35;
      c*=smoothstep(3.,14.,vD)*exp(-vD*.024);
      gl_FragColor=vec4(c*.95,1.);}` })); tun.rotation.x = Math.PI / 2; tun.position.z = -42; B.add(tun);
  { const d = new Dots(); for (let i = 0; i < 1400; i++) { const a = rr(0, 6.283), r = rr(1.2, 3); d.add(V(Math.cos(a) * r, rr(0, 60), Math.sin(a) * r), [1, .8, .65], rr(.015, .05)); }
    const m = d.mesh(dotMat({ uPx: px, uRise: { value: 60 }, uSway: { value: .1 } })); m.rotation.x = Math.PI / 2; m.position.z = -58; B.add(m); }

  // ===== C: the climb =====
  const P = {};
  const H = 260, D = 9, UNITS = 2 * Math.tan(T.MathUtils.degToRad(25)) * D, turn = y => y * .05;
  { const tb = new Tubes(), pts = []; for (let i = 0; i <= 520; i++) { const y = -20 + i * H / 520; pts.push(V(Math.sin(y * .31) * .13, y, Math.cos(y * .23) * .13)); }
    tb.add(pts, (t, a) => { const y = -20 + t * H; return .7 + .07 * Math.sin(a * 5 + y * .8) + .05 * Math.sin(a * 3 - y * 1.3) + .05 * Math.sin(y * .5); }, 40, 0, .3);
    C.add(P.trunk = new T.Mesh(tb.geo(), barkMat({ uN: { value: 22 } })));
    const f = new Tubes(); // light fibres winding up around the trunk
    for (let i = 0; i < 110; i++) { const y0 = rr(-20, H - 40), h = rr(9, 22), a0 = rr(0, 6.283), w = rr(.08, .22) * (rnd() < .8 ? 1 : -1), r = .86 + Math.pow(rnd(), 2.2) * 1.5, q = [];
      for (let k = 0; k <= 70; k++) { const t = k / 70, a = a0 + w * h * t, R = r + Math.pow(Math.abs(t - .5) * 2, 3) * rr(1.1, 1.14) * (i % 3 ? .5 : 3); q.push(V(Math.cos(a) * R, y0 + h * t, Math.sin(a) * R)); }
      const th = rr(.006, .02); f.add(q, t => th * Math.sin(Math.PI * clamp(t, .02, .98)), 4, 0, rnd()); }
    C.add(new T.Mesh(f.geo(), glow({ side: T.DoubleSide, uniforms: { uT, uAmb }, vertexShader: `attribute vec3 aD;varying vec3 vD;void main(){vD=aD;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 vD;uniform float uT;uniform vec3 uAmb;void main(){float s=vD.z,m=pow(.5+.5*sin(vD.x*.45-uT*(.7+s*1.6)+s*40.),3.);vec3 c=s<.45?uAmb:s<.65?vec3(1.,.16,.08):s<.85?vec3(.2,.5,1.):vec3(.25,.95,.9);gl_FragColor=vec4(mix(c,vec3(1.),m*.55)*(.1+m*1.9),1.);}` })));
    const d = new Dots(); for (let i = 0; i < 6500; i++) { const a = rr(0, 6.283), r = 1.2 + rnd() * rnd() * 16; d.add(V(Math.cos(a) * r, rr(-20, H - 20), Math.sin(a) * r), r < 4 ? [1, .75, .55] : [.5, .6, .95], rr(.02, .07)); }
    C.add(d.mesh(dotMat({ uPx: px, uSway: { value: .12 } }))); }
  // one branch per experience, built pointing along +x
  all.forEach((it, i) => {
    it.side = i % 2 ? -1 : 1; const g = it.g = new T.Group(), tb = new Tubes(), lf = new Dots(), c = it.yr.c.map(v => v / 255), S = it.v ? 1.35 : 1;
    const tip = it.tip = V(3.1, 0, 0), a = V(.45, -1.5 * S, 0), q = [];
    for (let k = 0; k <= 18; k++) { const t = k / 18; q.push(V(mix(a.x, tip.x, t), mix(a.y, 0, Math.pow(t, .62)) + Math.sin(t * 9 + i) * .05 * Math.sin(t * 3.14), Math.sin(t * 7 + i * 2) * .09 * Math.sin(t * 3.14))); }
    const L = tb.add(q, t => mix(.2 * S, .035 * S, Math.pow(t, .7)), 9, 0); it.len = L + 2.2;
    const col = () => { const z = rnd(); return z < .5 ? c : z < .8 ? [1, .93, .86] : z < .9 ? [1, .25, .15] : [.4, .75, 1]; };
    for (let k = 0; k < (it.v ? 11 : 7); k++) { const j = 8 + Math.floor(rnd() * 10), w = curve(q[j], V(rr(-.3, 1), rr(.25, 1.3), rr(-1, 1)), rr(.7, 1.6) * S, 6, .3, .7); tb.add(w.pts, t => mix(.035, .005, t), 5, L * j / 18);
      for (let n = 0; n < (it.v ? 150 : 100); n++) { const p = w.pts[2 + Math.floor(rnd() * 5)], s = .3 * S; lf.add(V(p.x + rr(-s, s) * rnd() * 1.6, p.y + rr(-s, s) * rnd() * 1.4, p.z + rr(-s, s) * rnd() * 1.6), col(), rnd() < .06 ? .2 : rr(.03, .09)); } }
    lf.add(tip, [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6], .8 * S); lf.add(tip, [1.5, 1.5, 1.5], .28);
    const col3 = new T.Color(...c); it.bark = barkMat({ uAmb: { value: col3 }, uGrow: { value: 0 }, uN: { value: 5 } }); it.leaf = dotMat({ uPx: px, uGrow: { value: 0 }, uGain: { value: 1.2 } });
    g.add(new T.Mesh(tb.geo(), it.bark), lf.mesh(it.leaf)); C.add(g);
    it.el = document.querySelector(`[data-id="${it.id}"]`); it.el.style.setProperty('--lx', it.side > 0 ? '0%' : '100%');
  });
  const halo = new T.RingGeometry(1, 7.5, 128, 1);
  years.forEach((y, i) => { const col = new T.Color(...y.c.map(v => v / 255)), R = 5.2 + i * .55; y.col = col; y.el = document.querySelector(`[data-yr="${y.y}"]`); y.h3 = new T.Group();
    for (let k = 0; k < 3; k++) { const m = new T.Mesh(halo, ringMat({ uR0: { value: 1 }, uR1: { value: 7.5 }, uC: { value: col }, uGain: { value: (i === 5 ? .62 : .95) - k * .25 } })); m.rotation.x = -Math.PI / 2 + (k - 1) * .06; m.rotation.y = (k - 1) * .05; m.position.y = (k - 1) * .28; m.scale.setScalar(R / 7.5 * (1 + k * .1)); y.h3.add(m); }
    C.add(y.h3); });

  // ---------- final image: bloom, transition light, lens ----------
  const comp = new EffectComposer(gl, new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 2 }));
  comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new T.Vector2(4, 4), .62, .55, .32); comp.addPass(bloom);
  const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT, uFlash: { value: 0 }, uVel: { value: 0 }, uAsp: { value: 1 }, uAmb },
    vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vU;uniform sampler2D tDiffuse;uniform float uT,uFlash,uVel,uAsp;uniform vec3 uAmb;${NOISE}
    void main(){vec2 d=vU-.5;float r2=dot(d,d);float k=(.0018+uVel*.016)*r2*4.;
      vec3 c=vec3(texture2D(tDiffuse,vU+d*k).r,texture2D(tDiffuse,vU).g,texture2D(tDiffuse,vU-d*k).b);
      vec2 q=d*vec2(uAsp,1.);float r=length(q),a=atan(q.y,q.x);
      float st=pow(vn(vec2(cos(a)*14.,sin(a)*14.)+3.),3.)*2.2;
      vec3 f=mix(vec3(1.,.8,.55),vec3(.8,.16,.06),smoothstep(0.,.8,r))*(exp(-r*2.4)+st*.5*smoothstep(.05,.5,r));
      c=mix(c,f,uFlash);
      c=1.-exp(-c*1.25);c*=1.-r2*.75;c+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*.028;
      float g=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(g),c,1.38),0.);c=pow(c,vec3(.92));gl_FragColor=vec4(c,1.);}` }); comp.addPass(fin);

  // ---------- layout: scroll positions and heights on the tree ----------
  let vw = 0, vh = 0, pr = Math.min(devicePixelRatio || 1, 1.5), reach = 1;
  function layout() {
    vw = root.clientWidth; vh = innerHeight; const u = UNITS / vh;
    const half = UNITS / 2 * vw / vh; reach = clamp(half * .43 / 3.1, .42, 1.2);
    const slim = half < 3 ? .62 : half < 4.5 ? .85 : 1; P.trunk.scale.set(slim, 1, slim);
    let y = 0; const one = vw < 760;
    years.forEach((Y, k) => { y += k ? 7.5 : 2; Y.at = y; Y.h3.position.y = y; y += 5.4;
      Y.items.forEach((it, i) => { it.hpx = it.el.offsetHeight; it.wpx = it.el.offsetWidth;
        if (i) { const p = Y.items[i - 1]; y += Math.max(it.v || p.v ? 4.6 : 3.2, one ? ((p.hpx + it.hpx) / 2 + 26) * u : 0); }
        it.at = y; const th = turn(y); it.g.position.y = y; it.g.scale.set(reach, 1, 1); it.g.rotation.y = it.side > 0 ? th - .3 : th + Math.PI + .3; }); });
    P.top = y + 8; P.y0 = -6;
    if (!still) $('#experience').style.height = (P.top - P.y0) / u + 'px';
    const T0 = e => $(e).getBoundingClientRect().top + scrollY; P.u = u;
    P.about = T0('#about') - vh * .5; P.climb = T0('#experience') - vh * .5; P.contact = T0('#contact') - vh * .5; P.end = root.scrollHeight - vh;
    cam.aspect = vw / vh; cam.updateProjectionMatrix(); gl.setPixelRatio(pr); gl.setSize(vw, vh, false); comp.setPixelRatio(pr); comp.setSize(vw, vh); bloom.resolution.set(vw / 2, vh / 2);
    px.value = vh * pr * 1.07; fin.uniforms.uAsp.value = vw / vh;
  }
  const scrollFor = y => P.climb + (y - P.y0) / P.u;
  const goY = (y, fast) => scrollTo({ top: scrollFor(y), behavior: fast ? 'instant' : 'smooth' });

  // ---------- input ----------
  const m = { x: 0, y: 0, sx: 0, sy: 0 }, ray = new T.Raycaster(), rip = ground.material.uniforms;
  addEventListener('pointermove', e => { m.x = e.clientX / vw - .5; m.y = e.clientY / vh - .5; }, { passive: true });
  const pulse = (x, z) => { rip.uRip.value.set(x, -z); rip.uRipT.value = 0; };
  addEventListener('pointerdown', e => { if (!A.visible) return; ray.setFromCamera(new T.Vector2(e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2), cam); const h = ray.intersectObject(ground)[0]; if (h) pulse(h.point.x, h.point.z); });
  if (!still) {
    document.addEventListener('click', e => { const a = e.target.closest('[data-i],[data-y]'); if (!a) return; e.preventDefault();
      goY(a.dataset.i ? all.find(i => i.id === a.dataset.i).at - .6 : years.find(y => y.y == a.dataset.y).at + 1.6); });
    $('#stage').addEventListener('focusin', e => { const c = e.target.closest('.card'); if (c) goY(all.find(i => i.el === c).at - .6); });
  }

  // ---------- frame ----------
  let s = scrollY, last = performance.now(), v3 = V(0, 0, 0), slow = 0, n = 0; const amb = new T.Color(), warm = new T.Color(1, .62, .36), look = V(0, 0, 0), hero = $('.pin'), rail = $('#rail'), railB = [...rail.children];
  const place = (el, x, y, o, k) => { if (o <= 0) { if (el._o) { el.style.opacity = 0; el._o = 0; } return; } el._o = o; el.style.opacity = o.toFixed(3); el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) scale(${k.toFixed(3)})`; };
  let curY = null;
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05), raw = now - last; last = now; uT.value += dt; rip.uRipT.value += dt;
    const target = clamp(scrollY, 0, P.end), ps = s; s += (target - s) * (1 - Math.exp(-dt * 9)); if (Math.abs(target - s) < .1) s = target;
    const vel = clamp(Math.abs(s - ps) / vh / Math.max(dt, .001) / 4); fin.uniforms.uVel.value += (vel - fin.uniforms.uVel.value) * .15;
    m.sx += (m.x - m.sx) * .04; m.sy += (m.y - m.sy) * .04;
    const st = s < P.about ? 0 : s < P.climb ? 1 : s < P.contact ? 2 : 3; A.visible = st === 0 || st === 3; B.visible = st === 1; C.visible = st === 2;
    const fl = [P.about, P.climb, P.contact].reduce((a, x) => Math.max(a, Math.exp(-(((s - x) / (vh * .2)) ** 2))), 0); fin.uniforms.uFlash.value = fl;
    bloom.strength = st === 1 ? .5 : .62; const wide = clamp(1.25 / cam.aspect, 1, 2.3); sky.position.set(0, 0, 0);
    if (st === 0) { const z = clamp(s / P.about), e = ss(0, 1, z), e2 = e * e;
      hero.style.setProperty('--z', clamp(z * 1.6).toFixed(4)); amb.copy(warm);
      const a = m.sx * .5 + Math.sin(uT.value * .07) * .1 + e * .7, d = mix(15.5 * mix(1, wide, .55), .75, Math.pow(e, .8));
      cam.position.set(Math.sin(a) * d, mix(3.1 - m.sy * 1.4, 1.5, e), Math.cos(a) * d); cam.lookAt(look.set(0, mix(wide > 1.4 ? 2.6 : 3.35, 1.5, e2), 0));
    } else if (st === 1) { const b = clamp((s - P.about) / (P.climb - P.about)); uB.value = b; uZ.value = -b * 150 - uT.value * .6;
      amb.setRGB(1, .6, .35).lerp(new T.Color(.4, .75, 1), ss(.12, .45, b)).lerp(new T.Color(.85, .6, 1), ss(.55, .9, b));
      cam.position.set(m.sx * .9, -m.sy * .7, 0); cam.up.set(0, 1, 0); cam.lookAt(m.sx * 2, m.sy * 1.2, -20); cam.rotateZ(b * 1.2);
    } else if (st === 2) { const y = P.y0 + (s - P.climb) * P.u, th = turn(y) + m.sx * .22; curY = y;
      cam.position.set(Math.sin(th) * D, y - m.sy * .8, Math.cos(th) * D); cam.lookAt(0, y + .5, 0); sky.position.y = y; cam.updateMatrixWorld();
      let j = 0; while (j < years.length - 1 && years[j + 1].at - 4.5 < y) j++; const nx = years[j + 1]; amb.copy(years[j].col); if (nx) amb.lerp(nx.col, ss(nx.at - 8.5, nx.at - 4.5, y));
      const act = years.reduce((a, Y, i) => y > Y.at - 3 ? i : a, 0); railB.forEach((b, i) => b.classList.toggle('on', years.length - 1 - i === act));
    } else { const e = ss(0, .8, clamp((s - P.contact) / (P.end - P.contact))); amb.copy(warm); const d = mix(.6, 20 * mix(1, wide, .5), e), a = uT.value * .04 + m.sx * .4;
      cam.position.set(Math.sin(a) * d, mix(27 * mix(1, wide, .4), 6.2, e), Math.cos(a) * d); cam.lookAt(0, mix(0, wide > 1.4 ? -2.5 : -.9, e), 0); }
    uAmb.value.copy(amb); root.style.setProperty('--amb', [amb.r, amb.g, amb.b].map(x => Math.round(Math.sqrt(x) * 235 + 20)).join());
    rail.classList.toggle('show', st === 2);
    if (!still) {
      const lim = vw > 800 ? 92 : 12, hide = 1 - fl;
      for (const it of all) { const dy = st === 2 ? it.at - curY : 99; it.g.visible = Math.abs(dy) < 9; if (!it.g.visible) { place(it.el, 0, 0, 0, 1); continue; }
        const g = ss(5.6, 1.6, dy); it.bark.uniforms.uGrow.value = g * it.len; it.leaf.uniforms.uGrow.value = ss(.45, 1, g) * 1.05;
        it.g.updateMatrixWorld(); v3.copy(it.tip).applyMatrix4(it.g.matrixWorld).project(cam); const X = (v3.x * .5 + .5) * vw, Y = (.5 - v3.y * .5) * vh;
        const o = ss(.0, .2, Y / vh) * ss(1.06, .86, Y / vh) * ss(.55, .9, g) * hide, w = it.wpx;
        place(it.el, clamp(it.side > 0 ? X + 14 : X - w - 14, 12, vw - w - lim), Y - it.hpx * .12, o, .94 + .06 * o); }
      for (const Y of years) { const dy = st === 2 ? Y.at - curY : 99; Y.h3.visible = Math.abs(dy) < 14; const o = ss(4.4, 2, dy) * ss(-3.9, -1.9, dy) * hide; const yy = vh * (.5 - (dy + 1.3) / UNITS * 1.05);
        place(Y.el, 0, yy - vw * .1 - 20, o, 1 + (dy > 0 ? dy * .03 : 0)); }
    }
    comp.render(dt);
    // hold the frame rate: drop resolution on slow machines
    if (!still && raw < 400 && ++n > 40) { slow += (raw - slow) * .05; if (n % 60 === 0 && slow > 26 && pr > .65) { pr = Math.max(.65, pr * .8); gl.setPixelRatio(pr); comp.setPixelRatio(pr); px.value = vh * pr * 1.07; slow = 16; n = 0; } }
    if (!still) requestAnimationFrame(frame);
  }
  layout();
  if (still) { uT.value = 4; frame(last); addEventListener('resize', () => { layout(); frame(performance.now()); }); return; }
  let rw = innerWidth, rh = innerHeight; // phones resize when the address bar hides: ignore small height changes
  addEventListener('resize', () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 120) return; rw = innerWidth; rh = innerHeight; const y = C.visible ? curY : null; layout(); if (y !== null) goY(y, 1); });
  const jump = () => { const h = location.hash.slice(1), it = all.find(i => i.id === h), y = years.find(y => 'y' + y.y === h); if (it || y) goY(it ? it.at - .6 : y.at + 1.6, 1); else if (h && document.getElementById(h)) document.getElementById(h).scrollIntoView({ behavior: 'instant' }); s = scrollY; };
  if (location.hash) jump(); document.fonts?.ready.then(() => layout());
  setTimeout(() => pulse(0, 0), 900); requestAnimationFrame(t => { last = t; frame(t); });
}
