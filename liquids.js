// What every bowl, dish, jug, bottle and the sink holds, how that looks, and the thin runs of liquid that creep down a side.
// Amounts are litres. A dish holds what its real shape holds; oil always lies on top of everything else.
import * as THREE from 'three';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, V = (...a) => new THREE.Vector3(...a), rnd = Math.random, sst = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/** the look of a falling stream: colour, how much it hides, how thick it is (0 water, 1 oil), width */
export const LQ = { water: { col: [.80, .88, .90], op: .20, visc: 0, r: .0085, glow: .16 }, oil: { col: [.70, .40, .040], op: .74, visc: 1, r: .0036, glow: .42 }, fish: { col: [.23, .062, .010], op: .86, visc: .12, r: .0027, glug: 1, glow: .7 }, cream: { col: [.90, .86, .78], op: 1, visc: .75, r: .0062 }, lime: { col: [.80, .84, .52], op: .55, visc: 0, r: .0016 }, tama: { col: [.30, .115, .035], op: 1, visc: .8, r: .0050, glow: .12 }, soap: { col: [.76, .78, .10], op: .86, visc: .9, r: .0034, glow: .3 }, kef: { col: [.90, .885, .82], op: 1, visc: .58, r: .0078 }, mil: { col: [.92, .915, .87], op: .98, visc: .10, r: .0055 }, vin: { col: [.66, .42, .12], op: .40, visc: 0, r: .0028, glug: 1, glow: .5 }, broth: { col: [.50, .37, .15], op: .6, visc: 0, r: .008 } };
/** the same liquids lying in a bowl: colour, and how fast they hide what is under them (per metre of depth) */
const LIE = { water: [[.52, .66, .68], 9], oil: [[.60, .33, .030], 210], fish: [[.20, .052, .008], 230], cream: [[.86, .82, .73], 3000], tama: [[.20, .070, .020], 1400], kef: [[.87, .855, .78], 3000], mil: [[.89, .88, .83], 2200], lime: [[.62, .66, .34], 80], soap: [[.52, .58, .05], 160], vin: [[.56, .38, .12], 60], broth: [[.50, .37, .15], 120] };
/** how fast it runs down a side (m/s), and how long a wet trail stays (s) */
const RUN = v => [lerp(.75, .10, Math.sqrt(v)), lerp(1.2, 6, v)];

/* ---------- shapes ---------- */
export const LR = .001 / Math.PI, JP = [[0, .004], [.050, .004], [.056, .02], [.050, .13], [.054, .165]], SINK = [[0, .0045], [.10, .0065], [.135, .0305], [.15, .085]];
/** how much a round bowl holds up to height m, as height times radius squared, and the other way round */
export const volTo = (p, m) => { let s = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; if (a[1] >= m || b[1] <= a[1]) continue; const t = Math.min(1, (m - a[1]) / (b[1] - a[1])), r = a[0] + (b[0] - a[0]) * t; s += (b[1] - a[1]) * t * (r * r + r * a[0] + a[0] ** 2) / 3; } return s; };
export const hgtOf = (p, q) => { let lo = p[0][1], hi = p.at(-1)[1]; for (let k = 0; k < 18; k++) { const m = (lo + hi) / 2; if (volTo(p, m) < q) lo = m; else hi = m; } return lo; };
export const radTo = (p, y) => { let r = p[0][0]; for (let i = 1; i < p.length; i++) if (y >= p[i - 1][1]) r = p[i][1] > p[i - 1][1] ? lerp(p[i - 1][0], p[i][0], clamp((y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]))) : p[i][0]; return r; };
/** height of the inner wall at distance r from the middle */
export const wallAt = (p, r) => { for (let i = 1; i < p.length; i++) if (r <= p[i][0]) return lerp(p[i - 1][1], p[i][1], clamp((r - p[i - 1][0]) / Math.max(1e-6, p[i][0] - p[i - 1][0]))); return p.at(-1)[1]; };
export const profOf = v => v.lp || v.prof || (v.name === 'jug' ? JP : [[0, .004], [v.r * .92, .004], [v.r, v.h]]);

/* ---------- what a dish holds ---------- */
export const total = v => (v.wat || 0) + (v.oilV || 0);
/** food, or the paste itself, takes up room too, but there are always gaps between the pieces */
const room = (v, f) => Math.min(v.solid || 0, .6 * f), full = v => v.full_ ??= volTo(profOf(v), profOf(v).at(-1)[1]) / LR * .95;
export const holds = v => v.name === 'jug' ? 1.5 : Math.max(.002, full(v) - room(v, full(v)));
const share = v => { let s = 0; for (const k in v.con) s += v.con[k]; return s; };
/** put l litres of k into v. c: what a broth tastes of. Returns what really went in */
export function fillDish(v, k, l, c, look) {
  l = Math.max(0, Math.min(l, holds(v) - total(v))); if (!l) return 0; if (k === 'oil') v.oilV = (v.oilV || 0) + l; else { const C = v.con ||= {}; if (k === 'broth') { const q = (C.broth || 0) / ((C.broth || 0) + l); if (c) { const o = v.bc; v.bc = {}; for (const n in c) v.bc[n] = typeof c[n] === 'number' ? lerp(c[n], o?.[n] ?? c[n], o ? q : 0) : c[n]; } if (look) v.bl = v.bl ? { col: v.bl.col.map((x, i) => lerp(look.col[i], x, q)), op: lerp(look.op, v.bl.op, q) } : { col: [...look.col], op: look.op }; } C[k] = (C[k] || 0) + l; v.wat = share(v); }
  sit(v); return l;
}
/** take l litres off the top: oil first, then whatever the rest is mixed from. Returns [{ k, l, c, look }] */
export function takeDish(v, l) {
  const o = Math.min(v.oilV || 0, l), out = []; if (o > 0) { v.oilV -= o; out.push({ k: 'oil', l: o }); } let w = Math.min(v.wat || 0, l - o); if (w > 0) { const q = w / v.wat; for (const k in v.con) { const d = v.con[k] * q; if (d > 1e-7) out.push(k === 'broth' ? { k, l: d, c: { ...v.bc }, look: v.bl } : { k, l: d }); v.con[k] -= d; if (v.con[k] < 1e-6) delete v.con[k]; } v.wat = share(v); if (v.wat < 1e-5) { v.wat = 0; v.con = {}; v.bc = v.bl = null; } } if (v.oilV < 1e-6) v.oilV = 0;
  sit(v); return out;
}
/** colour and cover of the mixed part */
export function mixLook(v) { let s = 0, h = 0; const c = [0, 0, 0]; for (const k in v.con || {}) { const [col, q] = k === 'broth' && v.bl ? [v.bl.col, 60 + 900 * v.bl.op ** 3] : LIE[k] || LIE.water, l = v.con[k]; s += l; h += l * q; for (let i = 0; i < 3; i++) c[i] += col[i] * l * q; } return s ? { col: c.map(x => x / h), hide: h / s } : { col: LIE.oil[0], hide: LIE.oil[1] }; }
/** the stream that leaves a dish */
export function streamLook(v) { if ((v.oilV || 0) > 1e-5) return LQ.oil; const n = Object.entries(v.con || {}).sort((a, b) => b[1] - a[1]); if (!n.length) return LQ.water; if (n[0][1] > .97 * v.wat && n[0][0] !== 'broth') return LQ[n[0][0]]; const m = mixLook(v), t = n.reduce((a, [k, l]) => a + (LQ[k] || LQ.water).visc * l, 0) / v.wat; return { col: m.col.map(x => Math.min(1, x * 1.15)), op: clamp(.2 + m.hide / 500), visc: t, r: .008, glow: .2 }; }

/* ---------- the surface ---------- */
const NR = 12, NA = 48, disc = (() => { const p = [], ix = []; for (let j = 0; j <= NR; j++) for (let i = 0; i < NA; i++) { const r = j / NR, a = i / NA * 6.28319; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); } for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; ix.push(a, b, a + NA, b, b + NA, a + NA); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(ix); return g; })();
const NOI = `float hL(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float nL(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hL(i),hL(i+vec2(1,0)),f.x),mix(hL(i+vec2(0,1)),hL(i+1.),f.x),f.y);}
/* oil on something wetter: round eyes that grow into each other as there is more of it. t is the layer in millimetres. x: cover, y: how close to an edge */
vec2 eyes(vec2 p,float t){float m=9.;for(int s=0;s<2;s++){float S=s==0?95.:210.;vec2 q=p*S+float(s)*7.3,c=floor(q);for(int i=-1;i<2;i++)for(int j=-1;j<2;j++){vec2 n=c+vec2(float(i),float(j));float h=hL(n+3.1);float R=(.10+.95*h*h)*min(1.25,.30+t*1.05);if(h<.30-t*.5)continue;vec2 o=n+.5+(vec2(hL(n),hL(n+9.7))-.5)*.62;m=min(m,(length(q-o)-R)/S*1000.);}}
 float f=t*1.0-.55-nL(p*60.)*.9;m=min(m,-f*3.);return vec2(1.-smoothstep(-.25,.10,m),1.-smoothstep(0.,.55,abs(m+.05)));}\n`;
function surface() {
  const U = { uQ: { value: new THREE.Vector4(.05, .01, .03, 0) }, uH: { value: new THREE.Vector2(9, 0) }, uE: { value: new THREE.Vector4(0, 0, 0, 0) }, uT: { value: 0 } }, m = new THREE.MeshPhysicalMaterial({ roughness: .05, clearcoat: .4, clearcoatRoughness: .02, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -1 });
  m.customProgramCacheKey = () => 'dish'; m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = 'varying vec2 vq;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vq=position.xz;');
    s.fragmentShader = 'varying vec2 vq;uniform vec4 uQ,uE;uniform vec2 uH;uniform float uT;float aL,oL;\n' + NOI + 'float wv(vec2 p){vec2 d=p-uE.xy;float l=length(d);return uE.z*(sin(l*620.-uT*38.)*exp(-l*34.)+.35*nL(p*170.+uT*5.));}\n' + s.fragmentShader
      .replace('#include <color_fragment>', `float rL=length(vq);vec2 pL=vq*uQ.x;float dL=uQ.y*clamp((1.-rL)*uQ.x/max(uQ.x-uQ.z,.0015),0.,1.);vec3 cL=diffuse;aL=1.-exp(-uH.x*(dL+.0005));vec2 ey=uQ.w>.004&&uH.y<.5?eyes(pL,uQ.w):vec2(0.);oL=ey.x;vec3 oc=mix(vec3(.70,.45,.062),vec3(.50,.25,.016),clamp(uQ.w*.055,0.,1.));cL=mix(cL,oc,oL*mix(.45,.9,clamp(uQ.w*.22,0.,1.)));aL=max(aL,oL*mix(.30,.78,clamp(uQ.w*.07,0.,1.)));cL*=1.-ey.y*.22;aL=max(aL,ey.y*.30);if(uH.y>.5){cL=mix(mix(vec3(.74,.47,.065),vec3(.50,.23,.014),clamp(dL*36.,0.,1.)),vec3(.40,.075,.006),uH.y-1.);aL*=.80;}aL=max(aL,smoothstep(.955,1.,rL)*.30);diffuseColor.rgb=cL;`)
      .replace('#include <normal_fragment_maps>', `{vec2 e=vec2(.0012,0.);vec2 g=vec2(wv(pL+e.xy)-wv(pL-e.xy),wv(pL+e.yx)-wv(pL-e.yx))/.0024*.0011;float ed=smoothstep(.90,1.,rL);vec2 rd=normalize(vq+1e-5);g-=rd*ed*.55;if(uQ.w>.004&&uH.y<.5){vec2 a=eyes(pL+e.xy*.5,uQ.w)-eyes(pL-e.xy*.5,uQ.w),b=eyes(pL+e.yx*.5,uQ.w)-eyes(pL-e.yx*.5,uQ.w);g+=vec2(a.x,b.x)*.10;}normal=normalize((viewMatrix*vec4(-g.x,1.,-g.y,0.)).xyz);}`)
      .replace('#include <opaque_fragment>', 'gl_FragColor=vec4(totalDiffuse*aL+(outgoingLight-totalDiffuse),aL);'); };
  m.U = U; return m;
}
/** the oil layer in millimetres */
export const oilMm = v => (v.oilV || 0) * LR * 1000 / Math.max(1e-5, v.wr ** 2);
/** set the level, the colour and the oil layer. Call after anything has changed */
export function sit(v) {
  const p = profOf(v), t = total(v), so = v.solid || 0, bot = p[0][1], q = v.name === 'jug' ? t / 1.5 * full(v) * .93 : so > 0 && t / .4 <= so / .6 ? t / .4 : t + so; /* pieces take up room below the surface */ v.wy = t > 1e-6 ? hgtOf(p, q * LR) : bot; v.wr = radTo(p, v.wy);
  const own = v.own, pure = own && !(v.oilV > 1e-5) && (v.con?.[own.k] || 0) > .97 * t; if (own) { own.m.visible = !!pure && t > 2e-4; own.m.position.y = v.wy; own.m.scale.setScalar(Math.max(.05, (v.wr - .001) / own.r)); }
  if (!v.wm) { if (t < 1e-5 || pure) return; v.wm = new THREE.Mesh(disc, surface()); v.wm.renderOrder = 3; v.wm.receiveShadow = true; v.g.add(v.wm); if (v.name === 'sink') v.wm.raycast = () => { }; }
  const m = v.wm, U = m.material.U; m.visible = t > 2e-4 && !pure; if (!m.visible) return; const only = !(v.wat > 1e-5), l = only ? { col: LIE.oil[0], hide: LIE.oil[1] } : v.look || mixLook(v); m.position.y = v.wy + .0006; m.scale.set(v.wr, 1, v.wr); m.material.color.setRGB(...l.col); U.uH.value.set(l.hide * (v.thin || 1), only ? 1 + (v.tint || 0) : 0); U.uQ.value.set(v.wr, v.wy - bot, Math.min(p[1][0] * .96, v.wr * .96), only ? 0 : oilMm(v));
}
/** something falls into it at world x,z: rings run out from there */
export function ring(v, x, z, k = 1) { const U = v.wm?.material.U; if (!U) return; const c = Math.cos(v.g.rotation.y || 0); U.uE.value.x = clamp((x - v.x) * c, -v.wr, v.wr); U.uE.value.y = clamp((z - v.z) * c, -v.wr, v.wr); U.uE.value.z = Math.min(1.2, Math.max(U.uE.value.z, k)); }

/* ---------- a clear bottle: the liquid inside stays level however the bottle is held ---------- */
export class Inside {
  /** prof: the inner wall from the bottom to the lip */
  constructor(g, prof, col, hide = 1) {
    this.p = prof; this.g = g; this.pts = []; const R = Math.max(...prof.map(q => q[0])), h = prof.at(-1)[1], y0 = prof[0][1]; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; while (this.pts.length < 420) { const y = y0 + (h - y0) * r(), q = radTo(prof, y); if (r() > (q / R) ** 2) continue; const a = r() * 6.2832, d = q * Math.sqrt(r()); this.pts.push(V(Math.cos(a) * d, y, Math.sin(a) * d)); } this.y = new Float32Array(420); this.top = 0; this.U = { uY: { value: 0 } };
    if (!col) return; const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color().setRGB(...col), roughness: .10, side: 2, transparent: hide < 1, opacity: hide, emissive: new THREE.Color().setRGB(...col), emissiveIntensity: .10 }); m.customProgramCacheKey = () => 'inside'; m.onBeforeCompile = q => { Object.assign(q.uniforms, this.U); q.vertexShader = 'varying float wY;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n wY=(modelMatrix*vec4(transformed,1.)).y;'); q.fragmentShader = 'varying float wY;uniform float uY;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if(wY>uY)discard; if(!gl_FrontFacing)diffuseColor.rgb*=1.25;').replace('#include <normal_fragment_maps>', 'if(!gl_FrontFacing)normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);'); };
    const o = this.m = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0, prof[0][1]), ...prof.map(q => new THREE.Vector2(q[0], q[1])), new THREE.Vector2(0, h)], 40), m); o.raycast = () => { }; o.renderOrder = 1; g.add(o);
  }
  /** f: how full, 0 to 1. Returns the height of the surface in the world */
  set(f) { const q = this.g.quaternion, o = this.g.position, t = V(); for (let i = 0; i < 420; i++) this.y[i] = t.copy(this.pts[i]).applyQuaternion(q).y; this.y.sort(); const k = clamp(f) * 419, i = Math.floor(k); this.top = f <= .002 ? -9 : o.y + lerp(this.y[i], this.y[Math.min(419, i + 1)], k - i); this.U.uY.value = this.top; return this.top; }
}

/* ---------- thin runs down a side: over a rim, down a bottle, along the sink to the drain ---------- */
const RN = 14, RP = 16, RC = 7, runs = [], rP = new Float32Array(RN * RP * RC * 3), rN = new Float32Array(RN * RP * RC * 3), rC = new Float32Array(RN * RP * RC * 4), rG = new THREE.BufferGeometry(); let rM = null;
export function initRuns(scene) {
  const ix = []; for (let n = 0; n < RN; n++) for (let j = 0; j < RP - 1; j++) for (let i = 0; i < RC - 1; i++) { const a = (n * RP + j) * RC + i, b = a + RC; ix.push(a, b, a + 1, a + 1, b, b + 1); } rG.setAttribute('position', new THREE.BufferAttribute(rP, 3)); rG.setAttribute('normal', new THREE.BufferAttribute(rN, 3)); rG.setAttribute('rc', new THREE.BufferAttribute(rC, 4)); rG.setIndex(ix);
  const m = new THREE.MeshPhysicalMaterial({ roughness: .08, clearcoat: .7, clearcoatRoughness: .03, side: 2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); m.onBeforeCompile = q => { q.vertexShader = 'attribute vec4 rc;varying vec4 vRc;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRc=rc;'); q.fragmentShader = 'varying vec4 vRc;\n' + q.fragmentShader.replace('#include <color_fragment>', 'diffuseColor=vRc;if(vRc.a<.01)discard;'); };
  rM = new THREE.Mesh(rG, m); rM.frustumCulled = false; rM.renderOrder = 4; rM.visible = false; rM.receiveShadow = true; scene.add(rM);
}
/** keep a run flowing along path = [[point, normal], ...]. key: the same run as last frame. w: its half width. The l litres in it come out at the end, through done(litres) */
export function runDown(key, path, lq, w, l = 0, done = null) {
  let r = runs.find(q => q.key === key); if (!r) { if (runs.length >= RN) { const o = runs.splice(runs.reduce((a, q, i) => q.w < runs[a].w ? i : a, 0), 1)[0]; if (o.pend) o.done?.(o.pend); } runs.push(r = { key, lq, w: w * .4, s: 0, e: 0, k: rnd() * 9 }); } r.lq = lq; r.path = path; r.want = w; r.on = 2; let L_ = 0; r.d = path.map(([p], i) => i ? L_ += p.distanceTo(path[i - 1][0]) : 0); r.L = L_; r.pend = (r.pend || 0) + l; r.done = done; return r.s >= L_;
}
const t1 = V(), t2 = V(), t3 = V(), t4 = V();
export function runStep(dt) {
  for (let n = runs.length - 1; n >= 0; n--) { const r = runs[n], [sp, tr] = RUN(r.lq.visc); if (r.on > 0) { r.on--; r.w += (r.want - r.w) * Math.min(1, dt * 5); r.s = Math.min(r.L, r.s + sp * dt); r.off = 0; } else { r.off = (r.off || 0) + dt; r.w *= Math.exp(-dt / tr * 1.6); r.s = Math.min(r.L, r.s + sp * .5 * dt); if (r.w < .0005) { runs.splice(n, 1); if (r.pend) r.done?.(r.pend); continue; } } if (r.pend && r.s >= r.L - .0005) { const l = r.pend; r.pend = 0; r.done?.(l); } }
  if (!rM) return; rM.visible = runs.length > 0; if (!rM.visible) return; rC.fill(0);
  runs.forEach((r, n) => { const c = r.lq.col, h = lerp(.0007, .0016, r.lq.visc); for (let j = 0; j < RP; j++) { const s = r.s * j / (RP - 1); let i = 1; while (i < r.d.length - 1 && r.d[i] < s) i++; const a = r.path[i - 1], b = r.path[i], u = clamp((s - r.d[i - 1]) / Math.max(1e-6, r.d[i] - r.d[i - 1])); t1.lerpVectors(a[0], b[0], u); t2.lerpVectors(a[1], b[1], u).normalize(); t3.subVectors(b[0], a[0]).normalize(); t4.crossVectors(t2, t3).normalize(); const hd = r.s < r.L - .001 ? sst(.75, .97, j / (RP - 1)) : 0, w = r.w * (.85 + .28 * Math.sin(s * 190 + r.k) + .12 * Math.sin(s * 470 + r.k * 3)) * (1 + .7 * hd) * (j === RP - 1 && r.s < r.L - .001 ? .35 : 1) * (j ? 1 : .8), sway = r.w * .5 * Math.sin(s * 95 + r.k * 2); for (let k = 0; k < RC; k++) { const x = k / (RC - 1) * 2 - 1, y = Math.sqrt(Math.max(0, 1 - x * x)), o = ((n * RP + j) * RC + k), q = h * (1 + hd) * Math.min(1, r.w / .002); rP[o * 3] = t1.x + t4.x * (x * w + sway) + t2.x * (y * q + .0002); rP[o * 3 + 1] = t1.y + t4.y * (x * w + sway) + t2.y * (y * q + .0002); rP[o * 3 + 2] = t1.z + t4.z * (x * w + sway) + t2.z * (y * q + .0002); for (let e = 0; e < 3; e++) rN[o * 3 + e] = t2.getComponent(e) * (.35 + y) + t4.getComponent(e) * x * .75; rC[o * 4] = c[0] * .62; rC[o * 4 + 1] = c[1] * .62; rC[o * 4 + 2] = c[2] * .62; rC[o * 4 + 3] = clamp((.24 + .72 * r.lq.op) * (.55 + .45 * y) * Math.min(1, r.w / .0012)); } } });
  for (const k of ['position', 'normal', 'rc']) rG.attributes[k].needsUpdate = true;
}
/** down the outside of something round: from the rim at angle a to its foot */
const OUT = { mortar: [[.080, .118], [.088, .116], [.0905, .109], [.0845, .084], [.0665, .046], [.0568, .022], [.0625, .006], [.0635, .001]], jug: [[.0555, .1655], [.0525, .130], [.0585, .02], [.0525, .004], [.0530, .001]] };
export function sidePath(v, a, r0) {
  const c = Math.cos(a), s = Math.sin(a), q = OUT[v.name] || v.out || (v.prof ? [[v.r - .001, v.h + .0024], [v.r + .0036, v.h - .001], ...[...v.prof].reverse().filter(p => p[1] < v.h * .96 && p[0] > .004).map(p => [p[0] + .0034, Math.max(.001, p[1] - .0022)]), [v.prof[1][0] + .003, .001]] : [[v.r * .4, v.h + .001], [v.r + .001, v.h - .004], [v.r + .001, .002]]); void r0;
  return q.map((p, i) => { const n = q[Math.min(i + 1, q.length - 1)], m = q[Math.max(0, i - 1)], dr = n[0] - m[0], dy = n[1] - m[1], l = Math.hypot(dr, dy) || 1, nr = -dy / l, ny = dr / l; return [V(v.x + p[0] * c, v.y + p[1], v.z + p[0] * s), V(nr * c, Math.max(ny, -.2), nr * s)]; });
}
/** along the bottom of the sink from where the stream lands to the drain */
export function sinkPath(v, x, z) { const dx = x - v.x, dz = z - v.z, r0 = Math.min(.146, Math.hypot(dx, dz)), a = Math.atan2(dz, dx), o = []; for (let i = 0; i <= 8; i++) { const r = lerp(r0, .012, i / 8), a_ = a + .35 * i / 8, e = .003, sl = (wallAt(SINK, r + e) - wallAt(SINK, r - e)) / (2 * e), l = Math.hypot(1, sl); o.push([V(v.x + Math.cos(a_) * r, v.y + wallAt(SINK, r) + .0008, v.z + Math.sin(a_) * r), V(-Math.cos(a_) * sl / l, 1 / l, -Math.sin(a_) * sl / l)]); } return o; }

/* ---------- every frame ---------- */
const DR = { water: .34, oil: .012, fish: .22, cream: .06, tama: .035, kef: .09, mil: .22, lime: .3, broth: .26, soap: .04, vin: .30 };
export function liquidStep(dt, all, sink) {
  runStep(dt); if (sink && total(sink) > 0) { /* the drain is at the bottom: what lies under the oil goes first, the oil creeps after it and leaves a film for a while */ const q = .10 + clamp((sink.wy - SINK[0][1]) / .004, 0, 1.5), o = sink.oilV || 0; let k = 0; for (const n in sink.con) k += sink.con[n] / Math.max(1e-6, sink.wat) * (DR[n] || .2); sink.oilV = 0; if (sink.wat > 0) takeDish(sink, Math.min(sink.wat, dt * k * q)); sink.oilV = Math.max(0, o - dt * DR.oil * (sink.wat > .02 ? .15 : q)); if (sink.oilV < 2e-4) sink.oilV = 0; sit(sink); }
  for (const v of all) { const U = v.wm?.material.U; if (!U) continue; U.uT.value += dt; if (U.uE.value.z > .001) U.uE.value.z *= Math.exp(-dt * 2.4); if (v.lift && v.vv && total(v)) U.uE.value.z = Math.max(U.uE.value.z, clamp(Math.hypot(...v.vv) * .5, 0, .35)); }
}
