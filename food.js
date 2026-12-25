// Ingredients for the tom yum lesson. Everything is generated in code. Every loose piece is an instance with its own state:
// iA = (bruise, wet, cooked, random)
import * as THREE from 'three';

/* ---------- random + noise ---------- */
let seed = 7;
export const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const sm = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k);
  const f = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(mix(mix(f(0, 0, 0), f(1, 0, 0), u), mix(f(0, 1, 0), f(1, 1, 0), u), v), mix(mix(f(0, 0, 1), f(1, 0, 1), u), mix(f(0, 1, 1), f(1, 1, 1), u), v), w);
}

/* ---------- canvas textures ---------- */
export function canvasTex(w, h, draw, srgb = true, repeat = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}


/* ---------- things under the surface of a soup take on its colour ---------- */
const v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
export const SUB = { uLq: { value: v4(3) }, uLb: { value: v4(3) }, uLs: { value: v4(3) }, uTime: { value: 0 } };
const SUBG = `
uniform vec4 uLq[3]; uniform vec4 uLb[3]; uniform vec4 uLs[3]; uniform float uTime; varying vec3 vWp;
vec3 soak(vec3 L, vec3 eye){ for(int i=0;i<3;i++){ vec2 q=vWp.xz-uLq[i].xy; if(uLq[i].z>0. && dot(q,q)<uLq[i].z*uLq[i].z && vWp.y<uLq[i].w && vWp.y>uLb[i].w){ vec3 V=normalize(eye-vWp); float d=(uLq[i].w-vWp.y)*(1.+.75/max(.45,V.y));
  vec2 cp=vWp.xz*62.; float ca=0.; for(int j=0;j<3;j++){ cp=mat2(.80,.60,-.60,.80)*cp*1.22; cp+=sin(cp.yx+uTime*vec2(1.3,1.1)+float(j)*2.)*.95; ca+=(1.-abs(sin(cp.x)))*(1.-abs(sin(cp.y))); } L*=1.+(ca*.33-.13)*1.1*exp(-uLs[i].w*.025)*smoothstep(.004,.04,uLq[i].w-vWp.y); vec3 T=exp(-uLb[i].xyz*d-uLs[i].w*d); L=L*T+uLs[i].xyz*(1.-exp(-uLs[i].w*d)); } } return L; }
`;
export function soak(m, extra) {
  const prev = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); Object.assign(s.uniforms, SUB); s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wp_=instanceMatrix*wp_;\n#endif\n vWp=(modelMatrix*wp_).xyz;'); s.fragmentShader = SUBG + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=soak(outgoingLight,cameraPosition);\n#include <opaque_fragment>'); };
  const k = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => (extra || '') + 'soak' + (k ? k() : ''); return m;
}

const GLSL = `
varying vec3 vO; varying vec3 vNo; varying float vR;
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){p+=40.;return vn(p)*.5+vn(p*2.03)*.25+vn(p*4.1)*.15+vn(p*8.3)*.1;}
vec3 S(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
float dots(vec3 p,float k){ float a=vn(p*k), b=vn(p*k*1.9+7.); return smoothstep(.60,.78,a)*.75+smoothstep(.66,.8,b)*.45; }
`;
/** body sets c (linear colour), rough, H (height, metres), thin (light passing through). vert may move `transformed` using iA */
export function foodMat(body, uniforms = {}, opts = {}, vert = '') {
  const m = new THREE.MeshPhysicalMaterial({ roughness: .5, ...opts }); m.userData.u = uniforms;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    const decl = Object.entries(uniforms).map(([k, u]) => { const v = u.value; return Array.isArray(v) ? `uniform ${v[0].isMatrix4 ? 'mat4' : v[0].isVector4 ? 'vec4' : 'float'} ${k}[${v.length}];` : v.isVector4 ? `uniform vec4 ${k};` : `uniform float ${k};`; }).join('\n');
    s.vertexShader = `attribute float aR;\n#ifdef USE_INSTANCING\nattribute vec4 iA;\n#endif\nvarying vec3 vO; varying vec3 vNo; varying float vR; varying vec4 vA;\n${vert ? decl : ''}\n${GLSL.replace(/varying[^\n]*/g, '')}\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec4 A_=vec4(0.);\n#ifdef USE_INSTANCING\n A_=iA;\n#endif\n vA=A_; vO=position; vNo=normal; vR=aR; vec3 tp=position;\n' + vert)
      .replace('#include <begin_vertex>', 'vec3 transformed=tp;');
    s.fragmentShader = GLSL + 'varying vec4 vA;\n' + decl + '\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\nvec3 c=vec3(1.); float rough=.5, H=0., thin=0.;\n${body}\nc*=1.-.16*vA.y; rough=mix(rough,.30,vA.y*.45); diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(rough,.05,1.);')
      .replace('#include <normal_fragment_maps>', `vec3 px=dFdx(-vViewPosition), py=dFdy(-vViewPosition); vec3 r1=cross(py,normal), r2=cross(normal,px); float dt=dot(px,r1); normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(H)*r1+dFdy(H)*r2)+1e-12*normal);`)
      .replace('#include <opaque_fragment>', `#if NUM_DIR_LIGHTS > 0\n outgoingLight+=c*c*thin*directionalLights[0].color*max(0.,dot(-normal,directionalLights[0].direction))*.22;\n#endif\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => body + vert; return soak(m);
}

/* ---------- soft organic solid: superellipse profile swept round an outline ---------- */
export function blob({ out = () => 1, rx, rz = rx, h, e = .35, seg = 64, ring = 30, amp = 0, freq = 30, flat = 1, sd = 0 }) {
  const P = [];
  for (let i = 0; i <= 400; i++) {
    const a = Math.PI / 2 - Math.PI * i / 400, s = Math.sin(a), k = Math.max(0, Math.cos(a));
    P.push([i === 0 || i === 400 ? 0 : k ** e, Math.sign(s) * Math.abs(s) ** e * h / 2]);
  }
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot((P[i][0] - P[i - 1][0]) * rx, P[i][1] - P[i - 1][1]));
  const pos = [], aR = [], idx = [];
  let q = 0;
  for (let j = 0; j <= ring; j++) {
    const want = L[400] * j / ring; while (q < 399 && L[q + 1] < want) q++;
    const f = (want - L[q]) / (L[q + 1] - L[q] || 1), r = mix(P[q][0], P[q + 1][0], f), y0 = mix(P[q][1], P[q + 1][1], f);
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, o = out(a);
      let x = Math.cos(a) * r * rx * o, z = Math.sin(a) * r * rz * o, y = y0 < 0 ? y0 * flat : y0;
      if (amp) {
        const n = noise(x * freq + 9 + sd, y * freq + 5, z * freq + 7) - .5;
        const e2 = r;
        x += Math.cos(a) * n * amp * e2; z += Math.sin(a) * n * amp * e2; y += Math.sign(y0) * n * amp * (1 - .5 * e2) * (y0 < 0 ? flat : 1);
      }
      pos.push(x, y, z); aR.push(r);
    }
  }
  for (let j = 0; j < ring; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg; idx.push(a, b, a + seg, b, b + seg, a + seg);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal, last = ring * seg;
  for (let i = 0; i < seg; i++) { n.setXYZ(i, 0, 1, 0); n.setXYZ(last + i, 0, -1, 0); }
  return g;
}
export const withR = (g, f = () => 0) => {
  const p = g.attributes.position, a = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) a[i] = f(p.getX(i), p.getY(i), p.getZ(i));
  g.setAttribute('aR', new THREE.BufferAttribute(a, 1)); return g;
};
export const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };



/* ---------- shape helpers ---------- */
export const sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function sheet(w, l, width, lift, n = 14) { const g = new THREE.PlaneGeometry(1, 1, n, n * 2), p = g.attributes.position, a = []; for (let i = 0; i < p.count; i++) { const u = p.getX(i) * 2, v = p.getY(i) + .5; p.setXYZ(i, u * width(v) * w / 2, lift(u, v) * l, (v - .5) * l); a.push(Math.abs(u)); } g.setAttribute('aR', new THREE.Float32BufferAttribute(a, 1)); g.computeVertexNormals(); return g; }
function sweep(L, arc, rad, n = 30, m = 12, sq = 1) { const pos = [], aR = [], idx = [], Rr = L / arc; for (let j = 0; j <= n; j++) { const s = j / n, f = arc * (s - .5), cx = Rr * Math.sin(f), cz = Rr * (1 - Math.cos(f)), nx = -Math.sin(f), nz = Math.cos(f), r = rad(s); for (let i = 0; i < m; i++) { const a = i / m * 6.28318, c = Math.cos(a) * r; pos.push(cx + nx * c, Math.sin(a) * r * sq, cz + nz * c); aR.push(s); } } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * m + i, b = j * m + (i + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1)); g.setIndex(idx); g.computeVertexNormals(); return g; }
/** closed curved plate: angles a0..a1 round x axis, radii r0..r1, length L; aR = id of the strip */
function plate(L, a0, a1, r0, r1, id, nx = 10, na = 7, taper = 0, skew = 0) {
  const P = [], I = [], R = [], add = (rr, fl) => { const b = P.length / 3; for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) { const u = i / nx, a = a0 + (a1 - a0) * j / na, r = rr * (1 - taper * u), z = Math.cos(a) * r; P.push((u - .5) * L + z * skew, Math.sin(a) * r, z); R.push(id); } for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = b + i * (na + 1) + j, c = a + na + 1; fl ? I.push(a, a + 1, c, a + 1, c + 1, c) : I.push(a, c, a + 1, a + 1, c, c + 1); } return b; };
  const o = add(r1, false), n = add(r0, true), q = (a, b, c, d) => I.push(a, b, c, a, c, d), W = na + 1; for (let j = 0; j < na; j++) { q(o + j, o + j + 1, n + j + 1, n + j); const e = nx * W; q(o + e + j + 1, o + e + j, n + e + j, n + e + j + 1); } for (let i = 0; i < nx; i++) { q(o + (i + 1) * W, o + i * W, n + i * W, n + (i + 1) * W); q(o + i * W + na, o + (i + 1) * W + na, n + (i + 1) * W + na, n + i * W + na); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); smooth(g, .75); return g;
}
/** average normals of faces that meet at less than a sharp angle, so edges stay crisp */
export function smooth(g, lim = .7) { const p = g.attributes.position, n = g.attributes.normal, m = new Map(), k = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 2e5)).join(); for (let i = 0; i < p.count; i++) (m.get(k(i)) || m.set(k(i), []).get(k(i))).push(i); const o = new Float32Array(p.count * 3); for (const l of m.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) { const d = n.getX(i) * n.getX(j) + n.getY(i) * n.getY(j) + n.getZ(i) * n.getZ(j); if (d > lim) { x += n.getX(j); y += n.getY(j); z += n.getZ(j); } } const q = Math.hypot(x, y, z) || 1; o[i * 3] = x / q; o[i * 3 + 1] = y / q; o[i * 3 + 2] = z / q; } g.setAttribute('normal', new THREE.BufferAttribute(o, 3)); return g; }
export function join(gs) { const P = [], N = [], R = []; for (let g of gs) { if (g.index) g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); R.push(...(g.attributes.aR?.array || new Float32Array(g.attributes.position.count))); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); return g; }
const setR = (g, v) => withR(g, () => v), row = (n, L, r) => Array.from({ length: n }, (_, i) => [(i / (n - 1) - .5) * (L - 2 * r), 0, 0, r]);
export const leafW = v => v < .40 ? .74 * Math.sin(Math.PI * (v / .40 * .90 + .07)) ** .62 + .05 : v < .44 ? .10 : Math.sin(Math.PI * ((v - .44) / .56 * .96 + .035)) ** .72 + .03;
export const LEAF = `float n=fbm(vO*70.), n2=fbm(vO*260.); float ax=abs(vO.x); float rib=smoothstep(.0012,.0004,ax)*rb; float sl=vO.z*330.-ax*300.; float vein=smoothstep(.16,.0,abs(sin(sl)))*smoothstep(.0,.003,ax);
  c=mix(S(.09,.25,.06),S(.17,.38,.09),n); c*=.86+.28*n2; c=mix(c,S(.40,.56,.22),clamp(rib*.9+vein*.28,0.,1.)*.75); c=gl_FrontFacing?c:mix(c,S(.36,.50,.24),.55); float cr=smoothstep(.52,.66,fbm(vO*120.+vA.w*9.))*vA.x; c=mix(c,S(.05,.15,.03),cr*.6); c=mix(c,S(.30,.36,.12),vA.z*.75); rough=.44+n*.16+cr*.1; H=.00012*rib-.00005*vein+.00022*cr; thin=.9;`;
const PRAWN = `vec3 raw=mix(mix(S(.68,.65,.57),S(.83,.77,.67),n),S(.66,.65,.60),wh); raw*=1.-.36*dots(vec3(s*.066,vO.yz),2900.); vec3 ck=mix(S(.98,.82,.72),S(.99,.91,.86),n);`;

/* ---------- the pieces: geometry, look, collision spheres, density relative to broth ---------- */
const lgStrips = () => { const g = [setR(new THREE.CylinderGeometry(.0024, .0026, .0465, 9, 4).rotateZ(Math.PI / 2), 0)]; [[.0025, .0037, 3, .4], [.0038, .0050, 3, 1.5], [.0051, .0062, 4, 2.3]].forEach(([a, b, n, o], k) => { for (let i = 0; i < n; i++) g.push(plate(.047, o + i * 6.2832 / n, o + (i + 1.04) * 6.2832 / n, a, b, k * 4 + i + 1, 6, 4, 0, .55)); }); return join(g); };
const prawnR = s => .0098 * (s < .12 ? .80 + s * 1.7 : 1.02 - .72 * (s - .12) ** 1.25) * Math.min(1, s * 30 + .55);
const tubeS = (r0, r1, k, m = 14, n = 20, ring) => { const P = [], R = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) { const s = r0 + (r1 - r0) * j / n, a = ring ? (-.72 + 1.44 * i / m) * Math.PI + Math.PI / 2 : i / m * 6.2832, r = prawnR(s) * k(s, a, j / n) * (!ring && (j === 0 || j === n) ? .04 : 1); P.push(s, Math.sin(a) * r, Math.cos(a) * r); R.push(s); } for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 1)); g.setIndex(I); g.computeVertexNormals(); return g; };
// bodies are built straight along s=0..1 and bent in the vertex shader, so cooking curls them smoothly (belly inwards, -y)
const BEND = `float ar=mix(1.35,4.4,smoothstep(.1,1.,A_.z)*bendK); float Ln=mix(.066,.058,A_.z); float Rr=Ln/ar; float th=ar*(position.x-.5); float yy=position.y; vec2 rd=vec2(sin(th),cos(th)); tp=vec3(rd.x*(Rr+yy),rd.y*(Rr+yy)-Rr*cos(ar*.5)*.55-Rr*.45,position.z); vec3 on=objectNormal; objectNormal=normalize(vec3(rd.x*on.y+rd.y*on.x*.02,rd.y*on.y-rd.x*on.x*.02,on.z));`;
const tailFan = () => join([-.62, -.3, 0, .3, .62].map(a => { const g = new THREE.SphereGeometry(1, 10, 8).scale(.22, .0011, .0034 + (a ? 0 : -.001)).translate(.2, 0, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setXYZ(i, .97 + x * Math.cos(a), p.getY(i) - Math.abs(a) * .001, z + x * Math.sin(a) * .055); } g.computeVertexNormals(); return setR(g, 1.05); }));
const shellJ = i => [.02 + i * .155, .02 + (i + 1.28) * .155];
const PZ = [.78, 1.18];
/** natural size of a piece from its own random number */
export const sizeOf = (k, w) => { const z = KIND[k]?.sc; return z ? z[0] + (z[1] - z[0]) * w : 1; };
const pleo = i => { const g = [], s = .02 + (i + .62) * .155, r = prawnR(s); for (const z of [-1, 1]) for (const o of [-.016, .02]) g.push(setR(new THREE.CylinderGeometry(.0012, .0004, .0088 - i * .0007, 6, 3).translate(0, -.0042, 0).scale(1, 1, .45).rotateX(z * -.30).rotateZ(-.35).scale(1 / .066, 1, 1).translate(s + o, -r * .90, z * r * .36), s + 2)); return g; };
export const KIND = {
  lg: { cap: 60, geo: lgStrips, dens: .97, mass: .004, sph: row(6, .054, .0070), vert: `float id=aR; float b=A_.x; if(id>.5){ float a=id*2.399+A_.w*6.28; float k=(id>8.5?1.:id>4.5?.65:.3); vec3 dir=vec3(0.,sin(atan(position.y,position.z)),cos(atan(position.y,position.z))); float e=position.x/.0235; float open=b*k*(.55+.45*h31(vec3(id,A_.w*7.,1.))); tp+=dir*open*(.0014+.0030*e*e*(.4+.6*h31(vec3(id,3.,A_.w)))); tp.z+=open*sin(e*3.+a)*.0011; tp.x+=open*.0022*(h31(vec3(id,5.,A_.w))-.5)*e*2.; } tp.y*=1.-.42*b; tp.z*=1.+.20*b;`,
    body: `float t=clamp(vA.w,0.,1.); float r=length(vO.yz), an=atan(vO.y,vO.z); float n=fbm(vec3(vO.x*16.+vA.w*30.,vO.yz*520.)), fib=vn(vec3(vO.x*30.,an*r*2600.,vR*7.+vA.w*20.)); vec3 lo=mix(S(.90,.87,.74),S(.84,.70,.68),smoothstep(.35,.0,t)*.7), hi=S(.62,.72,.40); c=mix(lo,hi,smoothstep(.25,1.,t)); c*=.80+.26*n+.12*fib; float en=smoothstep(.55,.9,abs(vNo.x)); float ring=.5+.5*sin(r*5200.+vA.w*8.); c=mix(c,mix(S(.93,.90,.74),S(.70,.48,.50),ring*.55),en); c=mix(c,S(.78,.76,.50),vA.x*.35*fib); c=mix(c,S(.70,.68,.44),vA.z*.6); rough=.42-.12*vA.x; H=.00022*fib+.0002*n; thin=.15;` },
  gal: { sc: [.86, 1.06], cap: 26, geo: () => withR(new THREE.CylinderGeometry(.0165, .0168, .0030, 40, 1), (x, y, z) => Math.hypot(x, z) / .0168), dens: 1.03, mass: .003, sph: [[0, 0, 0, .0026], ...[0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * 1.047) * .0135, 0, Math.sin(i * 1.047) * .0135, .0026])], vert: `float a=atan(position.z,position.x); tp.xz*=1.+.10*sin(a*2.+A_.w*20.)+.05*sin(a*5.+A_.w*40.); tp.y+=.0006*sin(position.x*180.+A_.w*9.);`,
    body: `float n=fbm(vO*170.+vA.w*20.); float e=vR+(n-.5)*.10; float dots=smoothstep(.62,.8,vn(vec3(vO.xz*900.,vA.w*9.))); c=mix(S(.95,.90,.72),S(.90,.79,.56),n); c=mix(c,S(.82,.66,.42),dots*.45); c=mix(c,S(.78,.62,.42),smoothstep(.045,.0,abs(e-.70))*.8); c=mix(c,S(.80,.50,.42),smoothstep(.93,.985,e)); c=mix(c,S(.72,.42,.36)*(.8+.4*n),step(.6,abs(1.-abs(vNo.y)))); c=mix(c,S(.80,.72,.48),vA.z*.6); rough=.56; H=.0004*fbm(vec3(vO.x*70.,vO.y,vO.z*700.))+.0002*dots;` },
  shal: { sc: [.70, 1.16], cap: 22, geo: () => { const g = blob({ rx: .0135, rz: .0124, h: .036, e: .86, seg: 40, ring: 30, amp: .0016, freq: 75 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = (1 - .70 * sst(.003, .0185, y) - .34 * sst(-.008, -.018, y)) * (1 + .022 * Math.sin(a * 9 + 1) * sst(-.018, 0, y) + .05 * Math.sin(a * 2 + 2)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); if (y > .006) p.setY(i, y + (y - .006) * .50); } g.computeVertexNormals(); const G = [setR(g, 0)]; for (let i = 0; i < 6; i++) { const a = i * 1.047, l = .0035 + (i * 7 % 5) * .0010; G.push(setR(new THREE.CylinderGeometry(.0004, .0009, l, 5, 2).translate(0, l / 2, 0).rotateX(Math.sin(a) * .42).rotateZ(-Math.cos(a) * .42).translate(Math.cos(a) * .0016, .0225, Math.sin(a) * .0016), 2)); } for (let i = 0; i < 7; i++) { const a = i * .9; G.push(setR(new THREE.CylinderGeometry(.0002, .0003, .0032, 4).translate(0, -.0014, 0).rotateX(-Math.sin(a) * .7).rotateZ(Math.cos(a) * .7).translate(Math.cos(a) * .0018, -.0178, Math.sin(a) * .0018), 3)); } return join(G); }, dens: .98, mass: .008, sph: [[0, -.004, 0, .0118], [0, .006, 0, .0096], [.001, .015, 0, .0050], [0, -.012, 0, .0066]],
    vert: `float w1=fract(A_.w*7.13), w2=fract(A_.w*13.7), w3=fract(A_.w*29.3); vec3 q_=vec3(.84+.38*w1,.84+.36*w3,.82+.34*w2); tp*=q_; objectNormal=normalize(objectNormal/q_); float g_=smoothstep(-.004,.024,position.y); tp.x+=(w2-.5)*.020*g_*g_; tp.z+=(w3-.5)*.018*g_*g_; tp.xz*=1.+.10*sin(atan(position.z,position.x)*2.+w1*6.)+.07*sin(position.y*170.+w3*6.); tp.x-=(w1-.5)*.0045*(1.-g_);`,
    body: `float a=atan(vO.z,vO.x); float n=fbm(vec3(cos(a)*2.4+vA.w*20.,vO.y*60.,sin(a)*2.4)), n3=fbm(vO*330.+vA.w*7.); float ln=smoothstep(.55,.0,abs(sin(a*11.+n*3.5+vO.y*30.))), l2=smoothstep(.5,.0,abs(sin(a*27.+n*4.))); float tone=clamp(fract(vA.w*3.7)*.75+(n-.5)*1.1,0.,1.); c=mix(S(.78,.62,.66),S(.56,.30,.40),tone); c=mix(c,S(.42,.20,.30),ln*.24); c=mix(c,S(.86,.76,.76),l2*.10); c*=.90+.2*n3; c=mix(c,S(.76,.60,.42),smoothstep(.60,.70,fbm(vO*70.+vA.w*40.))*.75); c=mix(c,S(.86,.77,.66),smoothstep(-.0105,-.0165,vO.y)); c=mix(c,S(.62,.46,.32)*(.7+.6*n3),smoothstep(.014,.021,vO.y+(n-.5)*.008)); if(vR>1.5) c=mix(S(.60,.46,.30),S(.38,.28,.17),n3); rough=.50+.16*n3; H=.00008*ln+.00002*l2+.00010*n3;` },
  shp: { cap: 34, geo: () => { const g = new THREE.SphereGeometry(1, 16, 12, 0, 2.1, .25, 2.5), h = g.clone(); g.scale(.0130, .0185, .0118); h.scale(.0114, .0172, .0102); const ix = h.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } h.computeVertexNormals(); const j = join([setR(g, 1), setR(h, 0)]); j.translate(.0030, 0, -.0085); return j; }, dens: .97, mass: .002, sph: [[0, 0, 0, .0028], [0, .009, -.001, .0026], [0, -.009, -.001, .0026], [.006, 0, -.004, .0026], [-.006, 0, -.004, .0026]], vert: `float w1=fract(A_.w*7.13), w2=fract(A_.w*13.7); tp*=vec3(.62+.5*w1,.62+.55*w2,.7+.4*A_.w); tp.z*=1.-.35*A_.x; tp.x+=.0022*sin(position.y*260.+w1*6.)*(.3+A_.x); tp.z+=.0014*sin(position.x*300.+w2*6.);`, body: `float a=atan(vO.x,vO.z+.008); float n=fbm(vec3(vO.xy*200.,vA.w*9.)); float ln=smoothstep(.3,.0,abs(sin(a*16.))); vec3 outc=mix(S(.62,.24,.38),S(.86,.58,.64),n); vec3 inn=mix(S(.95,.88,.90),S(.90,.72,.80),ln*.6); c=mix(inn,outc,vR); c=mix(c,S(.90,.78,.70),vA.z*.7); rough=.42+.1*n; H=.00006*ln+.0001*n; thin=.6;`, opts: { side: THREE.DoubleSide } },
  chi: { sc: [.72, 1.18], cap: 34, geo: () => { const g = sweep(.040, .75, s => .0042 * Math.sin(Math.PI * Math.min(1, .17 + s * .83)) ** .55, 26, 16); const st = setR(new THREE.CylinderGeometry(.0009, .0008, .018, 7).rotateZ(Math.PI / 2 + .35).translate(-.0265, .0015, .0045), 2), cap = setR(new THREE.SphereGeometry(.0034, 12, 8).scale(.6, 1, 1).translate(-.0188, 0, .0031), 2); return join([g, st, cap]); }, dens: .9, mass: .0014, sph: [[-.016, 0, .002, .0036], [-.008, 0, .0002, .0040], [0, 0, 0, .0040], [.009, 0, .0006, .0034], [.017, 0, .003, .0022]], vert: `if(aR<1.5){ tp.y*=1.-.55*A_.x; tp.z=tp.z+sign(position.z)*.0012*A_.x; } float w1=fract(A_.w*7.13), w2=fract(A_.w*13.7); tp.x*=.82+.40*w1; tp.yz*=.85+.3*w2; tp.z+=(w2-.45)*position.x*position.x*26.; tp.y+=(w1-.5)*position.x*abs(position.x)*18.+.0004*sin(position.x*700.+w1*6.);`,
    body: `float n=fbm(vO*70.+vA.w*9.); float gr=step(.72,vA.w); c=mix(mix(S(.70,.02,.015),S(.86,.09,.03),n),mix(S(.14,.36,.05),S(.32,.55,.10),n),gr); float cr=smoothstep(.12,.0,abs(vNo.y*.5+vn(vec3(vO.x*300.,1.,vA.w*9.))*.5-.25))*vA.x; c=mix(c,S(.95,.55,.34),cr); if(vR>1.5) c=mix(S(.24,.42,.10),S(.36,.52,.16),n); rough=vR>1.5?.6:.34+.12*n; H=-.0004*cr+.0002*n+.00012*sin(vO.x*900.+n*8.);`, opts: { clearcoat: .22, clearcoatRoughness: .28 } },
  chb: { cap: 60, geo: () => join([plate(.012, -.9, 1.3, .0026, .0036, 1, 6, 8, .15)]), dens: .95, mass: .0004, sph: [[-.004, .0005, .0022, .0018], [0, .0005, .0026, .0018], [.004, .0005, .0022, .0018]], vert: `tp.x*=.65+.7*A_.w; tp.y=mix(tp.y,tp.y*.55,A_.x);`, body: `float r=length(vO.yz); float n=fbm(vO*200.+vA.w*9.); float gr=step(.78,fract(vA.w*7.3)); vec3 sk=mix(mix(S(.72,.02,.015),S(.88,.10,.03),n),S(.24,.46,.08),gr); c=mix(mix(S(.95,.50,.30),S(.96,.70,.46),n),sk,smoothstep(.0030,.0033,r)); rough=.36; H=.0003*n;`, opts: { side: THREE.DoubleSide, clearcoat: .15, clearcoatRoughness: .3 } },
  seed: { cap: 90, geo: () => withR(new THREE.SphereGeometry(1, 10, 6).scale(.0014, .00045, .0011)), dens: 1.0, mass: .0002, sph: [[0, 0, 0, .0009]], body: `float n=fbm(vO*900.); c=mix(S(.94,.85,.58),S(.86,.72,.42),n); rough=.35;` },
  mk: { sc: [.72, 1.10], cap: 26, geo: () => sheet(.036, .098, leafW, (u, v) => u * u * .045 + Math.sin(v * 5) * .03 - .01, 14), dens: .8, mass: .001, sph: [[0, 0, -.038, .0022], [0, .001, -.026, .0022], [0, 0, -.006, .0022], [0, -.001, .012, .0022], [0, -.002, .028, .0022], [0, -.002, .042, .0022], [.011, .001, .018, .0022], [-.011, .001, .018, .0022], [.009, .001, -.026, .0022], [-.009, .001, -.026, .0022]], vert: `float cu=(A_.w-.5)*1.6; tp.y+=cu*position.x*position.x*26.+(fract(A_.w*7.)-.5)*position.z*position.z*7.; objectNormal=normalize(objectNormal+vec3(-cu*position.x*40.,0.,-(fract(A_.w*7.)-.5)*position.z*13.));`, body: `float rb=1.;` + LEAF, opts: { side: THREE.DoubleSide, clearcoat: .14, clearcoatRoughness: .35 } },
  mkh: { cap: 40, geo: () => { const g = sheet(.018, .046, v => (.55 + .45 * Math.sin(v * 3.1)) * Math.min(1, v * 9 + .4) * Math.min(1, (1 - v) * 7 + .25), () => 0, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + .0012 * (noise(p.getZ(i) * 420, 3, 1) - .5) * (p.getX(i) < -.003 ? 2 : 0)); return g; }, dens: .8, mass: .0005, sph: [[0, 0, -.017, .0024], [.004, .001, -.006, .0024], [-.004, 0, .004, .0024], [.002, .001, .013, .0024], [0, 0, .019, .0024]], vert: `float b=A_.x; float f1=sin(position.x*520.+A_.w*30.+position.z*140.), f2=sin(position.z*300.+A_.w*50.-position.x*180.); tp.y+=b*(.0018*f1+.0022*f2)+(A_.w-.5)*position.z*position.z*14.; tp.x*=1.-.18*b; objectNormal=normalize(objectNormal+b*vec3(-f1*.0-.55*cos(position.x*520.+A_.w*30.+position.z*140.),0.,-.45*cos(position.z*300.+A_.w*50.-position.x*180.)));`, body: `float rb=0.;` + LEAF, opts: { side: THREE.DoubleSide } },
  mus: { sc: [.68, 1.14], cap: 26, geo: () => { const g = blob({ rx: .0135, h: .034, e: .80, seg: 32, ring: 18, amp: .0016, freq: 70 }), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getZ(i) < 0) p.setZ(i, 0); const y = p.getY(i), k = 1 - .16 * sst(-.002, -.012, y) * sst(-.017, -.010, y); p.setX(i, p.getX(i) * k); } const h = g.toNonIndexed(); h.computeVertexNormals(); return smooth(h, .55); }, dens: .82, mass: .006, sph: [[0, .007, .005, .0072], [0, -.007, .005, .0068], [.006, 0, .004, .0058], [-.006, 0, .004, .0058]], vert: `float w1=fract(A_.w*7.13), w2=fract(A_.w*13.7); tp.x*=.84+.36*w1; tp.y*=.84+.34*w2; tp.x+=(w2-.5)*position.y*position.y*16.; tp.xy*=1.+.05*sin(atan(position.y,position.x)*3.+w1*6.);`,
    body: `float n=fbm(vO*120.+vA.w*9.); float cut=smoothstep(.75,.95,-vNo.z); float h=smoothstep(-.012,.012,vO.y+(n-.5)*.009); c=mix(S(.88,.80,.66),S(.36,.27,.21),h); c*=.82+.36*fbm(vec3(vO.xz*280.,vO.y*24.)); vec2 p=vO.xy; float ed=1.-length(p/vec2(.0128,.0168)); float cap=smoothstep(.0,.0012,p.y-.0005-.0055*cos(p.x*150.)*.0-.002+abs(p.x)*.25); float hol=smoothstep(.0014,.0,abs(length((p-vec2(0.,.0015))/vec2(.0092,.0088))-1.)*.009)*step(-.006,p.y); float gill=step(length((p-vec2(0.,.003))/vec2(.0085,.0062)),1.)*(.5+.5*sin(atan(p.y+.004,p.x)*60.)); vec3 cc=mix(S(.95,.92,.84),S(.88,.80,.68),n*.6); cc=mix(cc,S(.62,.46,.38),gill*.75*step(.0022,abs(p.x))); cc=mix(cc,S(.45,.32,.25),hol*.8); cc=mix(cc,S(.42,.30,.23),smoothstep(.10,.03,ed)); c=mix(c,cc,cut); c=mix(c,c*S(.90,.80,.66),vA.z*.8); rough=.58; H=.0006*n*(1.-cut)-.0003*hol*cut;` },
  lim: { sc: [.90, 1.08], cap: 12, geo: () => { const s = new THREE.SphereGeometry(.0215, 40, 20, 0, 6.2832, Math.PI / 2, Math.PI / 2), f = new THREE.RingGeometry(0, .0215, 48, 6).rotateX(-Math.PI / 2); return join([setR(s, 2), withR(f, (x, y, z) => Math.hypot(x, z) / .0215)]); }, dens: .95, mass: .02, sph: [[0, -.0085, 0, .0125], [.011, -.006, 0, .0065], [-.011, -.006, 0, .0065], [0, -.006, .011, .0065], [0, -.006, -.011, .0065]], vert: `float b=A_.x; tp.x*=1.-.52*b; tp.z*=1.+.12*b; tp.y-=b*.004*(aR<1.5?1.-aR*aR:0.);`,
    body: `if(vR>1.5){ float n=fbm(vO*70.+vA.w*9.); c=mix(S(.16,.34,.06),S(.44,.55,.15),n); c=mix(c,S(.62,.62,.24),smoothstep(.60,.72,fbm(vO*40.+vA.w*30.))*.6); rough=.44; H=-.00018*smoothstep(.40,.85,vn(vO*620.)); } else { float a=atan(vO.z,vO.x)+vA.w*6.; float f=a/6.28318*10.; float k=abs(fract(f)-.5)*2.; float id=floor(f); float cell=vn(vec3(vR*16.+id*7.,a*(18.+vR*20.),id)); float ce=smoothstep(.35,.65,cell); vec3 pulp=mix(S(.62,.75,.24),S(.86,.92,.52),ce); float pith=max(smoothstep(.885,.925,vR),max(smoothstep(.90,.97,k+.05*(1.-vR))*step(.10,vR),smoothstep(.13,.07,vR))); c=mix(pulp,S(.95,.96,.82),pith); c=mix(c,S(.30,.50,.09),smoothstep(.955,.98,vR)); rough=mix(.24,.5,pith); H=.0005*ce*(1.-pith)+.0002*pith; thin=.4; }`, opts: { clearcoat: .12, clearcoatRoughness: .25 } },
  cor: { sc: [.80, 1.15], cap: 16, geo: () => { const g = []; const st = sweep(.058, .45, s => .0011 * (1.2 - .5 * s), 14, 7); g.push(setR(st, 3)); for (const [x, z, a, x0] of [[.029, .001, 1.57, .02], [.021, .012, .75, .008], [.017, -.012, 2.45, .004], [.004, .010, .45, -.006]]) { const L = Math.hypot(x - x0, z); if (z) g.push(setR(new THREE.CylinderGeometry(.0004, .0006, L, 5).rotateX(Math.PI / 2).rotateY(Math.atan2(x - x0, z)).translate((x + x0) / 2, .0008, z / 2), 3)); for (let k = -1; k <= 1; k++) { const l = .0125 - Math.abs(k) * .0025, f = sheet(l * 1.05, l, v => Math.sin(Math.PI * Math.min(1, v * .80 + .07)) ** .75 * (.74 + .26 * Math.abs(Math.cos(v * 8.5))), (u, v) => u * u * .16 + Math.sin(v * 5 + u * 3 + k) * .05, 8); f.translate(0, 0, l / 2).rotateX(-.12 - rnd(.35)).rotateY(a + k * .95).translate(x, .0010 + rnd(.0015), z); g.push(f); } } return join(g); }, dens: .55, mass: .0009, sph: [[-.024, 0, .003, .0024], [-.010, 0, 0, .0024], [.004, .001, 0, .0030], [.016, .002, .001, .0030], [.030, .002, .003, .0028], [.012, .001, .011, .0028], [.012, .001, -.010, .0028]],
    body: `float n=fbm(vO*170.+vA.w*9.); if(vR>2.5){ c=mix(S(.42,.62,.22),S(.60,.74,.36),n); rough=.35; } else { c=mix(S(.20,.46,.08),S(.38,.63,.15),n); float ve=smoothstep(.06,.0,vR); c=mix(c,S(.52,.68,.28),ve*.6); c=mix(c,S(.16,.28,.06),vA.z*.7); rough=.42; H=-.0002*ve; thin=1.; }`, opts: { side: THREE.DoubleSide } },
  // prawn parts: all share the same bent frame, so together they make a whole prawn
  pm: { sc: PZ, cap: 26, geo: () => tubeS(0, 1, (s, a) => 1 - .10 * sst(.35, .0, Math.abs(a - Math.PI / 2)) * 1, 18, 28), dens: 1.02, mass: .012, sph: [[-.024, -.004, 0, .0080], [-.010, .003, 0, .0080], [.006, .003, 0, .0072], [.021, -.004, 0, .0058]], vert: `float bendK=1.;` + BEND, body: `float s=vR, an=atan(vO.y,vO.z), n=fbm(vec3(s*9.,vO.yz*420.)+vA.w*9.); float seg=smoothstep(.80,1.,abs(fract(s*6.4+.12)-.5)*2.); float wh=1.; `+PRAWN+` raw=mix(S(.62,.61,.56),S(.80,.73,.65),n); raw=mix(raw,S(.48,.47,.43),seg*.30); raw=mix(raw,S(.74,.48,.36),smoothstep(.55,.75,fbm(vO.yzx*vec3(300.,300.,9.)+vA.w*30.))*.22); float back=smoothstep(.35,.0,abs(an-1.57)); raw=mix(raw,S(.12,.11,.10),smoothstep(.11,.03,abs(an-1.57))*(1.-vA.x)*smoothstep(.98,.8,s)); float red=max(seg*.8,smoothstep(.46,.70,fbm(vec3(s*14.,vO.yz*300.)+4.))*.75*smoothstep(-.6,.4,vO.y*120.)); ck=mix(ck,S(.96,.62,.46),.55); ck=mix(ck,S(.93,.36,.16),red); ck=mix(ck,S(.97,.90,.84),back*vA.x); c=mix(raw,ck,smoothstep(.1,.85,vA.z)); rough=mix(.36,.52,vA.z)+n*.12; H=.0004*fbm(vec3(s*40.,vO.yz*600.))-.0006*seg-.0011*back*vA.x*smoothstep(.95,.7,s)+.0002*n; thin=.45*(1.-vA.z);`, opts: { clearcoat: .16, clearcoatRoughness: .32 } },
  pt: { sc: PZ, cap: 26, geo: tailFan, vert: `float bendK=1.;` + BEND, body: `float n=fbm(vO*60.); vec3 raw=mix(S(.52,.46,.38),S(.66,.32,.18),smoothstep(1.02,1.28,vO.x)); c=mix(raw,S(.90,.26,.12)*(.8+.4*n),smoothstep(.1,.8,vA.z)); c*=.75+.5*vn(vec3(vO.x*30.,vO.y,vO.z*2600.)); rough=.46; thin=.5;`, opts: { side: THREE.DoubleSide } },
  ...Object.fromEntries([0, 1, 2, 3, 4].map(i => ['ps' + i, { sc: PZ, cap: 40, shell: true, i, geo: () => { const [a, b] = shellJ(i); return join([tubeS(a, Math.min(.97, b), (s, an, j) => 1.075 + .045 * Math.sin(j * 3), 14, 7, true), ...pleo(i)]); }, dens: 1.02, mass: .0008, sph: [[0, .001, .006, .0028], [0, .001, -.006, .0028], [0, .007, 0, .0028]], vert: `float bendK=0.; vec4 A2=A_; A_.z=0.;` + BEND + ` A_=A2; tp-=detach_;`, body: `float lg_=step(1.5,vR), s=vR-2.*lg_, n=fbm(vec3(vO.x*30.,vO.yz*260.)); float ed=smoothstep(.75,1.,abs(fract((s-.02)/.155)-.5)*2.); float wh=0.; ` + PRAWN + ` raw=mix(raw,S(.62,.36,.22),ed*.55); raw=mix(raw,S(.70,.44,.30),smoothstep(-.002,-.0085,vO.y)*.6); raw=mix(raw,S(.74,.52,.38),lg_*.9); vec3 ho=mix(S(.93,.30,.08),S(.98,.52,.24),n); ho=mix(ho,S(.80,.14,.05),ed*.6); c=mix(raw,ho,smoothstep(.05,.7,vA.z)); c=mix(c,S(.30,.08,.03),smoothstep(1.,1.6,vA.z)); rough=.36+n*.16; H=-.0003*ed+.0002*n+.00005*dots(vec3(s*.066,vO.yz),2300.); thin=.6;`, opts: { side: THREE.DoubleSide, clearcoat: .20, clearcoatRoughness: .30 } }])),
  ph: { sc: PZ, cap: 40, geo: () => { const h = blob({ rx: .021, rz: .0098, h: .021, e: .82, seg: 26, ring: 16 }), p = h.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), k = 1 - .62 * sst(.0, -.021, x); p.setY(i, p.getY(i) * k); p.setZ(i, p.getZ(i) * k); } h.computeVertexNormals(); const g = [setR(h, 0)], eye = s => setR(new THREE.SphereGeometry(.0021, 12, 8).translate(-.0165, .0035, s * .0052), 2); g.push(eye(1), eye(-1)); g.push(setR(new THREE.ConeGeometry(.0016, .024, 7).rotateZ(Math.PI / 2 - .12).translate(-.028, .0060, 0), 1)); const hair = (pts, r) => { const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))); g.push(setR(new THREE.TubeGeometry(c, 14, r, 4), 3)); }; for (const s of [-1, 1]) { hair([[-.017, .001, s * .003], [-.030, .012, s * .010], [-.030, .020, s * .035], [-.005, .014, s * .066]], .00032); hair([[-.017, .001, s * .002], [-.035, .004, s * .006], [-.050, -.003, s * .013]], .0004); for (let k = 0; k < 4; k++) hair([[-.010 + k * .006, -.007, s * .004], [-.012 + k * .006, -.013, s * .009], [-.017 + k * .006, -.019, s * .008]], .0006); } const j = join(g); j.rotateZ(.55).translate(-.0455, -.0145, 0); return j; }, c: [-.0455, -.0145, 0], dens: 1.0, mass: .004, sph: [[-.009, -.005, 0, .0070], [.001, 0, 0, .0088], [.009, .004, 0, .0080]], vert: `tp-=detach_; if(aR>2.5){ float wl=length(tp),wq=clamp(A_.z*14.,0.,1.); tp*=mix(1.,wl>.022?(.022+(wl-.022)*.12)/wl:1.,wq); }`,
    body: `float n=fbm(vO*110.+vA.w*7.); c=mix(S(.64,.60,.52),S(.80,.71,.60),n); c*=1.-.34*dots(vO,2900.); c=mix(c,S(.90,.42,.16),smoothstep(.0085,.003,length(vO.xy-vec2(.001,.001)))*.62); c=mix(c,S(.62,.32,.18),smoothstep(-.006,-.016,vO.y+n*.004)*.6); vec3 ho=mix(S(.92,.26,.06),S(.98,.50,.18),n); c=mix(c,ho,smoothstep(.05,.7,vA.z)); c=mix(c,S(.28,.07,.03),smoothstep(1.,1.6,vA.z)); if(vR>2.5) c=mix(S(.42,.20,.14),S(.80,.24,.08),vA.z); else if(vR>1.5) c=vec3(.006); rough=vR>1.5&&vR<2.5?.12:.40+.18*n; H=.0004*n;`, opts: { clearcoat: .18, clearcoatRoughness: .30 } },
};
export const shellC = i => { const s = .02 + (i + .64) * .155, ar = 1.35, R = .066 / ar, t = ar * (s - .5); return [Math.sin(t) * R, Math.cos(t) * R - R * Math.cos(ar / 2) * .55 - R * .45, 0]; };
/* ---------- instanced store ---------- */
export class Pieces {
  constructor(scene) {
    this.k = {}; const M = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const [name, d] of Object.entries(KIND)) { const off = d.off || [0, 0, 0], vert = ((d.sc ? `float sz_=${d.sc[0].toFixed(3)}+${(d.sc[1] - d.sc[0]).toFixed(3)}*A_.w;` : '') + (d.vert || '') + (d.sc ? ' tp*=sz_;' : '')).replace(/detach_/g, `vec3(${off.map(v => v.toFixed(5)).join()})`), mt = foodMat(d.body, {}, d.opts, vert), m = new THREE.InstancedMesh(d.geo(), mt, d.cap), a = new THREE.InstancedBufferAttribute(new Float32Array(d.cap * 4), 4); m.geometry.setAttribute('iA', a); m.setMatrixAt(0, M); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
      m.customDepthMaterial = depthFor(vert); scene.add(m); this.k[name] = { m, a, d, live: new Set() }; m.count = 0; m.visible = false; }
  }
  get(kind, A = [0, 0, 0, rnd()]) { const k = this.k[kind]; if (k.live.size >= k.d.cap) return null; const p = { kind, A: [...A], loc: null, m: new THREE.Matrix4().makeScale(0, 0, 0) }; k.live.add(p); return p; }
  drop(p) { this.k[p.kind].live.delete(p); }
  setA() { }
  place(p, m) { p.m.copy(m); }
  /** upload only the pieces the camera can see */
  flush(cam) { FM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); FR.setFromProjectionMatrix(FM); for (const k of Object.values(this.k)) { let n = 0; const M = k.m.instanceMatrix.array, A = k.a.array; for (const p of k.live) { const e = p.m.elements; if (e[0] === 0 && e[1] === 0 && e[2] === 0) continue; SPH.center.set(e[12], e[13], e[14]); if (!FR.intersectsSphere(SPH)) continue; M.set(e, n * 16); A.set(p.A, n * 4); n++; } k.m.count = n; k.m.visible = n > 0; if (n) { k.m.instanceMatrix.clearUpdateRanges(); k.m.instanceMatrix.addUpdateRange(0, n * 16); k.m.instanceMatrix.needsUpdate = true; k.a.clearUpdateRanges(); k.a.addUpdateRange(0, n * 4); k.a.needsUpdate = true; } } }
}
const FM = new THREE.Matrix4(), FR = new THREE.Frustum(), SPH = new THREE.Sphere(new THREE.Vector3(), .09);
function depthFor(vert) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.vertexShader = `attribute float aR; attribute vec4 iA;\n${GLSL.replace(/varying[^\n]*/g, '')}\n` + s.vertexShader.replace('#include <begin_vertex>', `vec4 A_=iA; vec3 tp=position; vec3 objectNormal=normal;\n${vert}\nvec3 transformed=tp;`); }; m.customProgramCacheKey = () => 'd' + vert; return m; }
