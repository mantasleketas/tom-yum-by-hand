// Engine: puts the kitchen, physics, soup, hands and camera together. The lesson itself is in lesson.js
import * as THREE from 'three';
import { makeRenderer, clamp, lerp, V } from './render.js';
import { Pieces, KIND, shellC, sizeOf, rnd, soak, foodMat, withR, blob, sst, noise } from './food.js';
import { World, Body } from './physics.js';
import { Soup } from './soup.js';
import { buildKitchen, TOP } from './kitchen.js';
import { makeHands, minGap } from './hands.js';
import { sfx, level } from './sound.js';
export { THREE, V, clamp, lerp, rnd, KIND, shellC, sizeOf, TOP, sfx, foodMat, withR, blob, sst, noise };
export const $ = id => document.getElementById(id), touch = matchMedia('(pointer:coarse)').matches;
export const G = makeRenderer($('c')), { scene, cam } = G;
export const W = new World(), K = buildKitchen(scene, W, G.R), P = new Pieces(scene), H = makeHands(scene), BY = K.B.y;
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1), t1 = V(), t2 = V(), t3 = V();
export const S = { raw: false, dirt: 0, foam: 0, wetH: 0, mode: 'menu', ff: 1, T: 0, shake: 0, press: false, move: 0, auto: false };

/* ---------- food as bodies ---------- */
export const items = [];
const rq = () => { const q = [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)], l = Math.hypot(...q) || 1; return q.map(a => a / l); };
const offOf = k => k === 'ph' ? KIND.ph.c : /^ps\d/.test(k) ? shellC(+k[2]) : null;
export function item(kind, x, y, z, A, q, piece) { const d = KIND[kind], p = piece || P.get(kind, A), k = p ? sizeOf(kind, p.A[3]) : 1, b = new Body(k === 1 ? d.sph : d.sph.map(s => s.map(v => v * k)), d.mass * k ** 3, x, y, z, q || rq()); b.kind = kind; b.dens = d.dens; b.parts = p ? [p] : []; b.off = offOf(kind)?.map(v => v * k); if (!p) { b.gone = true; return b; } W.add(b); b.cook = b.parts[0]?.A[2] || 0; items.push(b); return b; }
export function combo(kind, sph, mass, parts, x, y, z, q, dens = 1) { const b = W.add(new Body(sph, mass, x, y, z, q || rq())); Object.assign(b, { kind, dens, parts, off: null, cook: 0 }); items.push(b); return b; }
export const wholePrawn = (x, y, z) => { const r = rnd(); return prawnBody( ['pm', 'pt', 'ps0', 'ps1', 'ps2', 'ps3', 'ps4', 'ph'].map(k => P.get(k, [0, .6, 0, r])).filter(Boolean), x, y, z); };
/** a prawn with whatever parts it still has */
export function prawnBody(parts, x, y, z, q) { const k = sizeOf('pm', parts[0].A[3]), has = n => parts.some(p => p.kind === n); if (parts.every(p => p.kind === 'pm' || p.kind === 'pt') && has('pm')) { const b = item('pm', x, y, z, null, q, parts.find(p => p.kind === 'pm')); b.parts = parts; return b; } return combo('prawn', [...KIND.pm.sph, ...(has('ph') ? [[-.045, -.014, 0, .009]] : [])].map(s => s.map(v => v * k)), .014, parts, x, y, z, q, 1.02); }
const LG = .0468;
/** any run of lemongrass segments, from a whole stalk down to one piece. Centre of the run is the body centre */
export function stalkOf(ps, x, y, z, q) { const n = ps.length; if (n === 1) { ps[0].loc = null; return item('lg', x, y, z, null, q, ps[0]); } ps.forEach((p, i) => { p.loc = new THREE.Matrix4().makeRotationX(p.A[3] * 9).setPosition((i - (n - 1) / 2) * LG, 0, 0); }); const m = Math.round(n * 3.2), sp = Array.from({ length: m }, (_, i) => [(i / (m - 1) - .5) * (n * LG - .010), 0, 0, .0056]); return combo('stalk', sp, .004 * n, ps, x, y, z, q, .97); }
export function stalk(x, y, z, q) { const ps = [], r = rnd(.0, .03); for (let i = 0; i < 5; i++) { const p = P.get('lg', [0, 0, 0, i / 5 + r]); if (p) ps.push(p); } return stalkOf(ps, x, y, z, q); }
export function drop(b) { if (b.mesh) b.mesh.visible = false; W.remove(b); const i = items.indexOf(b); if (i >= 0) items.splice(i, 1); for (const p of b.parts) P.drop(p); b.gone = true; }
export function detach(b) { W.remove(b); const i = items.indexOf(b); if (i >= 0) items.splice(i, 1); b.gone = true; return b.parts; }
export function drawBody(b) { if (b.mesh) { b.mesh.position.fromArray(b.p); b.mesh.quaternion.fromArray(b.q); return; } M.compose(t1.fromArray(b.p), Q.fromArray(b.q), ONE); for (const p of b.parts) { let m = M; if (p.loc) m = L2.multiplyMatrices(M, p.loc); else if (b.off) m = L2.makeTranslation(-b.off[0], -b.off[1], -b.off[2]).premultiply(M); P.place(p, m); } } const L2 = new THREE.Matrix4();
/** nothing may poke out through the wall of a pot */
function keepIn(b, s) { let o = 0, ox = 0, oz = 0; for (const q of b.s) { t1.set(q[0], q[1], q[2]).applyQuaternion(Q.fromArray(b.q)); const x = b.p[0] + t1.x - s.x, z = b.p[2] + t1.z - s.z, r = Math.hypot(x, z), e = r + q[3] + .003 - s.rad; if (e > o) { o = e; ox = x / r; oz = z / r; } } if (o > 0) { b.p[0] -= ox * o; b.p[2] -= oz * o; b.dirty = true; } }
export const inside = (v, f) => items.filter(b => !b.held && Math.hypot(b.p[0] - v.x, b.p[2] - v.z) < v.r + .012 && b.p[1] > v.y - .01 && b.p[1] < v.y + v.h + .05 && (!f || f(b)));
const X = K.v;
export function fillBowls() {
  const pour = (v, n, k, f = 1, A) => { for (let i = 0; i < n; i++) item(k, X[v].x + rnd(-1, 1) * X[v].r * .45, TOP + .05 + i * .012 * f, X[v].z + rnd(-1, 1) * X[v].r * .45, A && [...A, rnd()]); };
  for (let i = 0; i < 6; i++) wholePrawn(X.prawns.x + rnd(-.04, .04), TOP + .06 + i * .032, X.prawns.z + rnd(-.04, .04));
  for (let i = 0; i < 6; i++) item('ph', X.shells.x + rnd(-.05, .05), TOP + .06 + i * .022, X.shells.z + rnd(-.05, .05), [0, .6, 0, rnd()]); for (let i = 0; i < 13; i++) item('ps' + i % 5, X.shells.x + rnd(-.05, .05), TOP + .08 + i * .012, X.shells.z + rnd(-.05, .05), [0, .6, 0, rnd()]);
  pour('shal', 13, 'shal'); pour('chi', 22, 'chi'); pour('mk', 16, 'mk'); pour('mus', 15, 'mus', 1.3); pour('lim', 6, 'lim', 2); pour('cor', 11, 'cor');
  for (let i = 0; i < 3; i++) { const b = stalk(.44, TOP + .012, -.345 + i * .0145, [0, 0, 0, 1]); b.sleep = true; }
  for (let i = 0; i < 130; i++) W.step(1 / 60);
}

/* ---------- three liquids ---------- */
const radAt = (v, y) => { const p = v.prof; for (let i = 1; i < p.length; i++) if (y <= p[i][1] + 1e-6 && p[i][1] > p[i - 1][1]) return lerp(p[i - 1][0], p[i][0], clamp((y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]))); return p.at(-1)[0]; };
export const pots = {}; ['stock', 'soup', 'serve'].forEach((n, i) => { const v = X[n], y0 = v.y + (n === 'serve' ? .012 : .006), s = new Soup(G.R, scene, i, n === 'serve' ? K.B.x : v.x, n === 'serve' ? K.B.z : v.z, .1, y0); Object.assign(s, { name: n, v, lv: 0, T: 30, knob: 0, chem: 0, hot: 0, tS: 0, tH: 0, fm: 0, split: 0, salt: 0, sour: 0, bitter: 0, oilT: 0, ar: { lg: 0, gal: 0, shal: 0, mk: 0 }, cap: { stock: .104, soup: .080, serve: .056 }[n] }); s.level = y0; pots[n] = s; const L = { S: s, x: s.x, z: s.z, get R() { return s.rad; }, y0, get y() { return s.on ? s.level : -9; }, get calm() { return s.boil < .02 && Math.abs(s.stir) < .06 && !s.knob && !kin.on; }, flow: (...a) => s.flow(...a) }; W.liqs.push(L); });
W.onSplash = (L, b) => { if (!b.flat && (b.kind === 'pm' || b.kind === 'mus' && rnd() < .6)) { b.flat = true; b.s = b.s.map(([x, y, , r]) => [x, y, b.kind === 'pm' ? .0042 : -.0035, r]); } const k = clamp(b.m * 90 + .25, .3, 1.2); L.S.splash(b.p[0], b.p[2], k); sfx.plop(k); spray(b.p[0], L.y, b.p[2], 3 + k * 5 | 0, .30 + .2 * k, L.S.dropC); if (L.S.T > 60) for (let i = 0; i < 3; i++) steam(b.p[0], L.y, b.p[2], 1.2); };
export const vol = s => Math.max(.0004, s.lv) * s.rad * s.rad * 1e4, VREF = .064 * .108 ** 2 * 1e4, isShell = k => k === 'ph' || k[0] === 'p' && k[1] === 's';
const MIX = ['shell', 'herb', 'chil', 'red', 'milk', 'redT', 'milkT', 'cloud', 'salt', 'sour', 'bitter', 'split'];
export const strength = s => ({ ...Object.fromEntries(MIX.map(k => [k, s[k] || 0])), ar: { ...s.ar }, T: s.T });
/** pour dl metres of liquid (measured in pot s) with strength c into s */
export function addLiquid(s, dl, c = {}) { const wasDry = s.dry || !s.on; if (wasDry) { const sh = s.dry ? .10 * Math.min(1, s.n / 12) : 0; s.on = true; s.dry = false; s.level = Math.max(s.level, s.y0); s.dead = s.y0 - s.v.y; if (s.lv < .002) s.lv = s.dead; for (const k of MIX) s[k] = 0; s.shell = sh; s.chem = 0; if (s.T > 100) { sfx.sizzle(); for (let i = 0; i < 24; i++) steam(s.x + rnd(-.07, .07), s.level, s.z + rnd(-.07, .07), 2.4); s.T = 82; } else s.T = c.T ?? 30; } const f = wasDry && c.shell !== undefined ? 1 : dl / (Math.max(0, s.lv - (s === pots.serve ? s.dead || 0 : 0)) + dl), lime = s.sour + (c.sour || 0) * dl / .044; for (const k of MIX) s[k] = lerp(s[k], c[k] || 0, f); if (s === pots.serve && !wasDry) s.sour = lime; for (const k in s.ar) s.ar[k] = lerp(s.ar[k], c.ar?.[k] || 0, f); s.T = lerp(s.T, c.T ?? 60, wasDry ? 0 : f); s.lv = Math.min(s.cap, s.lv + dl); }
export const RATE = { pm: 1 / 48, prawn: 1 / 75, stalk: 1 / 420, shal: 1 / 500, ph: 1 / 110, mus: 1 / 230, mk: 1 / 300, mkh: 1 / 300, lg: 1 / 420, gal: 1 / 480, shp: 1 / 260, chb: 1 / 300, chi: 1 / 400, cor: 1 / 60 };
let rr_ = 0, F_ = 0;
function chem(dt) {
  const fd = dt * S.ff; rr_ = (rr_ + 1) % 5;
  for (const s of Object.values(pots)) {
    if (!s.on) continue; const dry = s.dry, h = s.knob; const max = dry ? 190 : 100; if (h) s.T = Math.min(max, s.T + dt * (dry ? 26 : 9.5) * (.35 + h) * (S.ff > 1 ? 2 : 1)); else s.T -= dt * (s.T - 30) * (s === pots.serve ? .002 : .006);
    if (h && !dry && h < .7) s.T = Math.min(s.T, Math.max(94, s.T - dt * 3)); const want = dry ? 0 : clamp((s.T - 88) / 11) * (h > .7 ? 1 : h ? .34 : 0); s.boil += (want - s.boil) * Math.min(1, dt * 1.3); s.level += (s.v.y + s.lv - s.level) * Math.min(1, dt * 2.6); s.rad = radAt(s.v, s.level - s.v.y) + .0005; s.U.uP.value.z = s.rad;
    if (s.T > 80 && !dry) s.chem += fd; let n = 0, sh = 0, he = 0, ch = 0; const V0 = VREF / vol(s), ar = s.ar;
    for (const b of items) { if (b.held || b.liq?.S !== s) { if (!(dry && Math.hypot(b.p[0] - s.x, b.p[2] - s.z) < s.rad && b.p[1] < s.v.y + s.v.h)) continue; }
      n++; const k = b.kind, sl = isShell(k), whole = k === 'prawn'; if (!dry) keepIn(b, s); if (dry) { if (s.T > 110) { b.cook = Math.min(1.7, b.cook + dt * (.030 + .085 * s.hot) * h * rnd(.6, 1.5)); if (sl) sh += b.cook; } } else if (s.T > 70) { b.cook = Math.min(1.02, b.cook + fd * (RATE[k] || 1 / 110)); if (k === 'pm' || whole) { b.dens = lerp(1.03, .46, clamp(b.cook * 1.3)); b.sec = (b.sec || 0) + fd * clamp((s.T - 70) / 25); } if (sl) sh += 1; else if (whole) sh += .8; const br = .30 + .70 * (b.parts[0]?.A[0] || 0), am = b.parts.length;
          if (k === 'lg' || k === 'stalk') { ar.lg += fd * br * am / 2700 * V0; he += br * am; } else if (k === 'gal' || k === 'galk') { ar.gal += fd * (k === 'galk' ? 1.5 : b.thin ?? 1) / 2300 * V0; he += .8; } else if (k === 'shp' || k === 'shal') { ar.shal += fd * (k === 'shal' ? .6 : br) / 2300 * V0; he += br; } else if (k === 'mkh' || k === 'mk') { ar.mk += fd * br * (k === 'mk' ? 2 : 1) / 2400 * V0; he += br; if (k === 'mk' && b.rib !== false) s.bitter += fd * .0006 * V0; } else if (k === 'chb') ch += 1; else if (k === 'chi') ch += .15 + br * .8; else if (k === 'lim') s.bitter += fd * .004 * V0; }
      if ((b.id + rr_) % 5 === 0) for (const p of b.parts) { const c = p.kind === 'pt' || p.kind === 'pm' ? Math.min(1, b.cook) : b.cook; if (Math.abs(p.A[2] - c) > .008 || p.A[1] < .95) { p.A[2] = c; p.A[1] = Math.min(1, p.A[1] + .25); } } }
    if (sh && !dry && s.T > 80) s.tS += fd; if (he && s.T > 80) s.tH += fd; if (s.milk > .05 && s.boil > .75) { s.split = Math.min(1, s.split + fd / 40); if (rnd() < fd * .5) s.addOil(1, .5); }
    if (s.scum && !s.skimmed && s.fm < 1) s.fm = Math.min(1, s.fm + fd / 90); if (s.fm > .2 && s.boil > .8 && s.chem > 200) s.cloud = Math.min(.8, s.cloud + fd * s.fm * .0016);
    if (!dry && s.T > 70) { s.shell = clamp(s.shell + fd * sh * .00016 * (1 - s.shell) * V0 * (s === pots.stock ? 2.1 : 1)); s.herb = clamp(s.herb + fd * he * .00038 * (1 - s.herb) * V0); s.chil = clamp(s.chil + fd * ch * .00030 * V0); if (rnd() < fd * ch * .006 && s.drops.length < 120) s.addOil(1, .8); }
    s.n = n; s.scum = !dry && s.T > 86 && sh && s.tS < 260 && !s.skimmed ? .22 : !dry && s.boil > .1 ? .010 + .02 * s.shell : 0; s.U.uF.value = 1; { s.lag = (s.lag || 0) + dt; const near = Math.abs(s.x - vt.x) < .32; if (near || (F_ + s.i) % 4 === 0) { s.step(Math.min(s.lag, .05)); s.lag = 0; } } if (s.T > 62 && rnd() < dt * (dry ? 5 : 3 + s.boil * 12)) { const a = rnd(6.28), r = Math.sqrt(rnd()) * s.rad * .8; steam(s.x + Math.cos(a) * r, s.level, s.z + Math.sin(a) * r, .7 + s.boil * .8); }
  }
  for (const v of K.flames) { const s = pots[v.name]; v.heat += (s.knob - v.heat) * Math.min(1, dt * 9); v.flame.visible = v.heat > .02; if (v.flame.visible) { for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, h = (.35 + .75 * v.heat) * rnd(.8, 1.15); E.set(Math.sin(a) * .75, 0, -Math.cos(a) * .75); M.compose(t1.set(Math.cos(a) * .043, 0, Math.sin(a) * .043), Q.setFromEuler(E), t2.set(1, h, 1)); v.flame.setMatrixAt(i, M); } v.flame.instanceMatrix.needsUpdate = true; } v.knob.rotation.z += (-s.knob * 1.9 - v.knob.rotation.z) * Math.min(1, dt * 12); }
  const st = pots.stock, so = pots.soup; level('fry', st.dry && st.on && st.T > 100 && st.n ? .05 + .07 * st.hot : 0); level('boil', .5 * Math.max(st.boil, so.boil)); st.hot *= Math.exp(-dt * 2);
}
/* ---------- steam, droplets, streams ---------- */
const sN = 90, sp = Array.from({ length: sN }, () => ({ l: 0 })), sg = new THREE.BufferGeometry(), sP = new Float32Array(sN * 3), sA = new Float32Array(sN * 2); sg.setAttribute('position', new THREE.BufferAttribute(sP, 3)); sg.setAttribute('k', new THREE.BufferAttribute(sA, 2)); let sI = 0;
const sm = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 900 } }, vertexShader: 'attribute vec2 k;varying float a;uniform float h;void main(){a=k.x;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(h*k.y/-p.z,h*.6);a*=smoothstep(.10,.35,-p.z);}', fragmentShader: 'varying float a;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;gl_FragColor=vec4(vec3(.95),a*(1.-r)*(1.-r));}' })); sm.frustumCulled = false; sm.renderOrder = 9; scene.add(sm);
export function steam(x, y, z, k = 1) { Object.assign(sp[sI = (sI + 1) % sN], { l: 1, d: rnd(1.4, 2.6), x, y: y + .01, z, vx: rnd(-.02, .02), vy: rnd(.10, .20), vz: rnd(-.01, .03), s: rnd(.05, .09), k: k * .085 }); }
const dN = 90, dr = Array.from({ length: dN }, () => ({ l: 0 })); const dm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshPhysicalMaterial({ roughness: .08, clearcoat: 1 }), dN); dm.frustumCulled = false; for (let i = 0; i < dN; i++) { dm.setMatrixAt(i, M.makeScale(0, 0, 0)); dm.setColorAt(i, new THREE.Color(1, 1, 1)); } scene.add(dm); let dI = 0; const dC = new THREE.Color();
export function spray(x, y, z, n, v = .3, c = [.55, .42, .22], r = .0013) { for (let i = 0; i < n; i++) { dI = (dI + 1) % dN; const a = rnd(6.28), q = rnd(.2, 1) * v; Object.assign(dr[dI], { l: 1, x, y: y + .002, z, vx: Math.cos(a) * q * .5, vy: v * rnd(1.2, 3), vz: Math.sin(a) * q * .5, r: rnd(.5, 1.2) * r, y0: y - .02 }); dm.setColorAt(dI, dC.setRGB(...c)); } dm.instanceColor.needsUpdate = true; }
const stG = new THREE.CylinderGeometry(1, 1, 1, 10, 22, true), stB = stG.attributes.position.array.slice(), stM = new THREE.MeshPhysicalMaterial({ roughness: .05, transparent: true, opacity: .8, clearcoat: 1, side: 2 }), stm = new THREE.Mesh(stG, stM); stm.visible = false; stm.frustumCulled = false; stm.castShadow = true; scene.add(stm); const stS = { a: 0, r: .004, f: V(), t: V() };
/** liquid falling from f to t; call every frame while pouring */
export function stream(f, t, r, col, op = .8) { stS.on = 2; stS.f.copy(f); stS.t.copy(t); stS.r = r; stM.color.setRGB(...col); stM.opacity = op; }
function fx(dt) {
  sp.forEach((q, i) => { if (q.l > 0) { q.l -= dt / q.d; q.x += (q.vx + Math.sin(q.y * 14 + i) * .012) * dt; q.y += q.vy * dt; q.z += q.vz * dt; } sP[i * 3] = q.x || 0; sP[i * 3 + 1] = q.y || -5; sP[i * 3 + 2] = q.z || 0; const l = Math.max(0, q.l || 0); sA[i * 2] = l * Math.min(1, (1 - l) * 6) * (q.k || 0); sA[i * 2 + 1] = (q.s || 0) * (1 + (1 - l) * 1.8); }); sg.attributes.position.needsUpdate = sg.attributes.k.needsUpdate = true; sm.material.uniforms.h.value = G.st.H / (2 * Math.tan(cam.fov * Math.PI / 360));
  dr.forEach((q, i) => { if (q.l <= 0) return; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < q.y0 || q.y < .3) q.l = 0; M.makeScale(q.l && q.r, q.l && q.r * 1.3, q.l && q.r).setPosition(q.x, q.y, q.z); dm.setMatrixAt(i, M); dm.instanceMatrix.needsUpdate = true; });
  stm.visible = stS.on > 0; if (stS.on > 0) { stS.on--; const A = stG.attributes.position, T = S.T; for (let i = 0; i < A.count; i++) { const u = .5 - stB[i * 3 + 1], y = lerp(stS.f.y, stS.t.y, u), k = Math.sqrt(u), r = stS.r * (1.15 - .55 * k) * (1 + .13 * Math.sin(u * 26 - T * 34) * u); A.setXYZ(i, lerp(stS.f.x, stS.t.x, k) + stB[i * 3] * r + Math.sin(u * 9 - T * 22) * .0011 * u, y, lerp(stS.f.z, stS.t.z, k) + stB[i * 3 + 2] * r); } A.needsUpdate = true; stG.computeVertexNormals(); level('pour', .16); } else level('pour', 0);
}

/* ---------- hands ---------- */
export const body = { x: .3, z: .16, eye: 1.47 };
export const mkHand = (h, side) => ({ h, side, free: false, fq: new THREE.Quaternion(), p: V(.2 * side, .9, .1), roll: 0, pitch: 0, yaw: 0, tool: null, held: [], idle: true, q: new THREE.Quaternion(), v: V(), lp: V(), arm: null, az: V(0, 0, 1) });
export const R = mkHand(H.right, 1), L = mkHand(H.left, -1); R.o = L; L.o = R;
const bx = V(), by = V(), bz = V(), shd = V();
function basis(h, thumb) { shd.set(body.x + .20 * h.side, h.p.y + .16, body.z + .16); bz.copy(shd).sub(h.p); bz.y = clamp(bz.y, 0, .22); bz.normalize(); if (h.arm || h.az.w) bz.copy(h.az); if (thumb) { bx.copy(thumb).multiplyScalar(-h.side); bz.addScaledVector(bx, -bz.dot(bx)).normalize(); by.crossVectors(bz, bx); } else { by.set(0, 1, 0); bx.crossVectors(by, bz).normalize(); by.crossVectors(bz, bx); } M.makeBasis(bx, by, bz); return h.q.setFromRotationMatrix(M); }
export const PALM_UP = -2.75;
function poseHand(h, dt) {
  if (h.idle || h.tool || h.carry) h.arm = null; { t1.set(body.x + .20 * h.side, h.p.y + .16, body.z + .16).sub(h.p); t1.y = clamp(t1.y, 0, .22); t1.normalize(); h.az.lerp(h.arm || t1, Math.min(1, dt * 9)).normalize(); h.az.w = !h.tool && h.az.distanceTo(t1) > .02; }
  const t = h.tool; if (h.free) h.q.copy(h.fq); else if (t) { const g = t.grip, a = t1.set(...(g.ax || [0, 1, 0])).applyQuaternion(t.q); basis(h, a); const w = t2.set(...g.at).applyQuaternion(t.q).add(t.p); const o = t3.set(0, -.028 - Math.max(0, (g.r || .012) - .012), -.070).applyQuaternion(h.q); h.p.copy(w).sub(o); h.h.pose = g.pose || 'grip'; const r = g.r || .006, n = g.len || .07; h.h.fit([[w.x - a.x * n, w.y - a.y * n, w.z - a.z * n, w.x + a.x * n, w.y + a.y * n, w.z + a.z * n, r, r]], h.p, h.q, 1.2); }
  else { if (h.idle) { const k = Math.min(1, dt * 7); t1.set(.19 * h.side, -.33, -.30).applyQuaternion(cam.quaternion).add(cam.position); h.p.lerp(t1, k); h.roll += (0 - h.roll) * k; h.pitch += (.2 - h.pitch) * k; h.yaw += -h.yaw * k; h.h.pose = 'idle'; } else if (h.carry) { const k = Math.min(1, dt * 9); t1.set(.115 * h.side, -.17, -.37).applyQuaternion(cam.quaternion).add(cam.position); h.p.lerp(t1, k); } basis(h); E.set(h.pitch, h.yaw * h.side, h.roll * h.side, 'YXZ'); h.q.multiply(Q.setFromEuler(E)); }
  h.v.copy(h.p).sub(h.lp).multiplyScalar(1 / Math.max(dt, .001)); h.lp.copy(h.p); h.h.m.position.copy(h.p); h.h.m.quaternion.copy(h.q); if (!t && !h.free) h.h.sc = null; t1.set(body.x + .24 * h.side, h.p.y + .12, body.z + .18).sub(h.p); t1.y = clamp(t1.y, 0, .16); t1.applyQuaternion(Q.copy(h.q).invert()); t1.x *= h.side; h.h.arm(t1, dt); h.h.update(dt);
  for (const b of h.held) { b.k = Math.min(1, (b.k || 0) + dt * 6); t1.set(b.slot[0] * h.side, b.slot[1], b.slot[2]).applyQuaternion(h.q).add(h.p); Q.copy(h.q).multiply(b.sq); if (b.k < 1) { t2.fromArray(b.p); t2.lerp(t1, b.k * .5 + .1); t2.toArray(b.p); t3.set(0, 0, 0); q2.fromArray(b.q).slerp(Q, b.k * .4).toArray(b.q); } else { t1.toArray(b.p); Q.toArray(b.q); } b.dirty = true; }
} const q2 = new THREE.Quaternion();
/** bring both hands together along N (from left to right hand) until they just touch, then close the fingers round each other */
export function meet(N, press = .0015, fr = 1.1, fl = 1.1) { for (let i = 0; i < 4; i++) { const g = minGap(R.h.caps(R.p, R.fq), L.h.caps(L.p, L.fq)), d = clamp((g + press) * (g < 0 ? .8 : .7), -.03, .03); R.p.addScaledVector(N, -d / 2); L.p.addScaledVector(N, d / 2); } const a = R.h.caps(R.p, R.fq), b = L.h.caps(L.p, L.fq); if (fr) R.h.fit(b, R.p, R.fq, fr); else R.h.sc = null; if (fl) L.h.fit(a, L.p, L.fq, fl); else L.h.sc = null; }
/** where the finger tips of a pinch are, relative to the hand, for placing a hand so that it pinches point p */
for (const h of [R, L]) { const o = h.h.pose; h.h.pose = 'pinch'; h.h.update(1); h.off = h.h.tip(0).lerp(h.h.tip(1), .5).toArray(); h.h.pose = o; h.h.update(1); }
export function pinchAt(h, p, off = R.off) { basis(h); E.set(h.pitch, h.yaw * h.side, h.roll * h.side, 'YXZ'); h.q.multiply(Q.setFromEuler(E)); t1.set(off[0] * h.side, off[1], off[2]).applyQuaternion(h.q); h.p.copy(p).sub(t1); }

/* ---------- tools and things you pick up ---------- */
const tool = (o, grip, an, extra) => { const r = o.userData.rest || [o.position.clone(), o.quaternion.clone()]; const t = { o, grip, an: V(...an), rest: r, p: o.position.clone(), q: o.quaternion.clone(), ...extra }; return t; };
export const T = { pestle: tool(K.tools.pestle, { at: [0, .02, 0], r: .015 }, [0, -.105, 0]), knife: tool(K.tools.knife, { at: [0, 0, 0], ax: [-1, 0, 0], r: .012 }, [-.145, -.052, 0]), ladle: tool(K.tools.ladle, { at: [0, .02, 0] }, [0, -.182, -.17], { yaw: 1.05 }), spider: tool(K.tools.spider, { at: [0, .02, 0] }, [0, -.16, -.17], { yaw: -1.15 }), spoon: tool(K.tools.spoon, { at: [0, .015, .003], r: .004, pose: 'grip' }, [0, -.083, -.095], { yaw: 1.0 }), oil: tool(X.oil.g, { at: [0, .075, 0], r: .030, pose: 'hold' }, [0, .205, 0]), fish: tool(X.fish.g, { at: [0, .075, 0], r: .030, pose: 'hold' }, [0, .205, 0]), jug: tool(X.jug.g, { at: [.093, .088, 0], r: .010 }, [-.052, .163, 0]), cream: tool(X.cream.g, { at: [.052, .024, 0], r: .012, pose: 'hold' }, [-.054, .036, 0]) };
for (const [n, t] of Object.entries(T)) t.name = n;
const poseTool = t => { t.o.position.copy(t.p); t.o.quaternion.copy(t.q); }; Object.values(T).forEach(poseTool);
export const toQ = (t, e, q = new THREE.Quaternion()) => q.setFromEuler(t.yaw ? E.set(e[0], e[1] + t.yaw, e[2], 'ZXY') : E.set(...e, 'YXZ'));
/** move a tool so that its working point is at c with rotation e */
export const setTool = (t, c, e) => { if (e) toQ(t, e, t.q); t.p.copy(c).sub(t1.copy(t.an).applyQuaternion(t.q)); poseTool(t); };
export const tipOf = t => t.an.clone().applyQuaternion(t.q).add(t.p);
// a little liquid that shows in the ladle or spoon
const sip = (t, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ roughness: .05, clearcoat: 1 })); m.position.copy(t.an); m.visible = false; m.receiveShadow = true; t.o.add(m); t.liq = m; return m; }; sip(T.ladle, .033).position.y += .014; sip(T.spoon, .0145).position.y += .0045;
{ const m = new THREE.Mesh(withR(blob({ rx: .013, h: .016, e: .7, seg: 30, ring: 16, amp: .003, freq: 120 })), K.pasteM); m.position.copy(T.spoon.an); m.position.y += .008; m.visible = false; T.spoon.o.add(m); T.spoon.paste = m; }
export const liqCol = s => s.col ? s.col.map(v => clamp(v, .01, 1)) : [.5, .4, .25];

/* ---------- small coroutine toolkit ---------- */
const tasks = new Set(); export const go = g => { g.next(); tasks.add(g); return g; }; export const kill = g => { tasks.delete(g); g?.return?.(); }; export const killAll = () => { for (const g of [...tasks]) kill(g); };
const ease = u => u * u * (3 - 2 * u);
export function* glide(d, f) { let t = 0; while (t < d) { t += yield; f(ease(clamp(t / d)), clamp(t / d)); } }
export function* rest(d) { while (d > 0) d -= yield; }
export function* both(...gs) { gs.forEach(g => g.next()); let on = gs.map(() => true); while (on.some(Boolean)) { const dt = yield; gs.forEach((g, i) => { if (on[i] && g.next(dt).done) on[i] = false; }); } }
/** hand to a place: o = {p, roll, pitch, yaw, pose} */
export function* hTo(h, o, d = .4, arc = 0) { h.idle = h.carry = false; const a = { p: h.p.clone(), roll: h.roll, pitch: h.pitch, yaw: h.yaw }; if (o.pose) h.h.pose = o.pose; yield* glide(d, e => { if (o.p) { h.p.lerpVectors(a.p, o.p, e); h.p.y += Math.sin(e * Math.PI) * arc; } for (const k of ['roll', 'pitch', 'yaw']) if (o[k] !== undefined) h[k] = lerp(a[k], o[k], e); }); }
export function* tTo(t, c, e, d = .35, arc = 0) { const p0 = t.p.clone(), q0 = t.q.clone(), q1 = e ? toQ(t, e) : q0.clone(), c0 = tipOf(t), c1 = c.clone(), c_ = V(); void p0; yield* glide(d, k => { t.q.slerpQuaternions(q0, q1, k); c_.lerpVectors(c0, c1, k); c_.y += Math.sin(k * Math.PI) * arc; t.p.copy(c_).sub(t1.copy(t.an).applyQuaternion(t.q)); poseTool(t); }); }
const gripPoint = (h, t) => { basis(h, t1.set(...(t.grip.ax || [0, 1, 0])).applyQuaternion(t.q)); return t2.set(...t.grip.at).applyQuaternion(t.q).add(t.p).sub(t3.set(0, -.028 - Math.max(0, (t.grip.r || .012) - .012), -.07).applyQuaternion(h.q)).clone(); };
export function* take(h, t, d = .38) { h.idle = h.carry = false; const g = gripPoint(h, t), a = h.p.clone(), ax = t.grip.ax ? 0 : -1.5, r0 = h.roll; h.h.pose = 'open'; yield* glide(d, e => { h.p.lerpVectors(a, g, e); h.roll = lerp(r0, ax, e); }); h.tool = t; sfx.pick(); }
export function* put(h, d = .45) { const t = h.tool; if (!t) return; const p0 = t.p.clone(), q0 = t.q.clone(); yield* glide(d, k => { t.p.lerpVectors(p0, t.rest[0], k); t.p.y += Math.sin(k * Math.PI) * .07; t.q.slerpQuaternions(q0, t.rest[1], k); poseTool(t); }); sfx.set(); h.tool = null; h.idle = true; }
const slots = n => Array.from({ length: n }, (_, i) => { const l = i / 6 | 0, a = i * 2.4 + l, r = i % 6 ? .017 : .003; return [Math.cos(a) * r - .002, -.034 - l * .012, -.072 + Math.sin(a) * r * 1.35]; });
export function* grab(h, v, n, f, pt) {
  const key = b => pt ? 1.3 * b.p[1] - Math.hypot(b.p[0] - pt.x, b.p[2] - pt.z) : b.p[1], l = (Array.isArray(v) ? v : inside(v, f)).sort((a, b) => key(b) - key(a)).slice(0, n); if (!l.length) return 0; const c = V(); l.slice(0, 5).forEach(b => c.add(t1.fromArray(b.p))); c.multiplyScalar(1 / Math.min(5, l.length)); const at = (dy, r = 0) => { h.roll = r; h.pitch = .55; h.yaw = 0; const p = c.clone(); basis(h); h.q.multiply(Q.setFromEuler(E.set(.55, 0, 0))); return p.sub(t1.set(0, -.045, -.090).applyQuaternion(h.q)).add(t2.set(0, dy, 0)); };
  const r0 = h.roll, p0 = h.pitch, hi = at(.10), lo = at(.004); h.roll = r0; h.pitch = p0; yield* hTo(h, { p: hi, roll: 0, pitch: .55, yaw: 0, pose: 'open' }, .38); yield* hTo(h, { p: lo, pose: 'cup' }, .24); W.wakeNear(c.x, c.y, c.z, .07); h.h.pose = 'hold'; sfx.pick();
  const sl = slots(l.length + h.held.length).slice(h.held.length); l.forEach((b, i) => { b.held = b.ghost = true; b.k = 0; b.slot = sl[i]; b.sq = new THREE.Quaternion(...rq()); if (b.kind === 'cor' || b.kind[0] === 'm' && b.kind !== 'mus') b.sq = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.4, .4), rnd(6), rnd(-.4, .4))); if (b.kind === 'stalk' || b.kind === 'galk') { b.sq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .25, .05)); b.slot = [0, -.036, -.062 - i * .015]; } h.held.push(b); }); yield* rest(.12); yield* hTo(h, { p: hi.clone().add(V(0, .03, 0)), roll: PALM_UP, pitch: .1 }, .45); h.carry = true; return l.length;
}
/** tip the hand over point c and let the food fall, piece by piece */
export function* spill(h, c, gap = .055, wide = .02) {
  h.roll = clamp(h.roll, -3, 0); h.arm = V(.86 * h.side, .24, .46).normalize(); const p = V(c.x + .068 * h.side, c.y + .025, c.z + .037); yield* hTo(h, { p, roll: PALM_UP, pitch: .05 }, .42, .02); h.h.pose = 'cup'; let k = 0, w = 0; const l = h.held, n0 = l.length; let sh = 0;
  while (l.length) { const dt = yield; k = Math.min(1, k + dt * 2.2); h.roll = lerp(PALM_UP, -.75, ease(k)); h.pitch = lerp(.05, -.15, k); sh += dt; h.p.x = p.x + Math.sin(sh * 17) * .005 * k; h.p.y = p.y + Math.sin(sh * 23) * .003 * k; w -= dt; if (k > .38 && w <= 0) { w = gap * rnd(.4, 1.6) * Math.min(1, 9 / n0); const b = l.splice(l.length - 1 - (rnd() * Math.min(3, l.length) | 0), 1)[0]; { const t = Math.sqrt(2 * Math.max(.02, b.p[1] - c.y + .06) / 9.8); release(b, [clamp((c.x + rnd(-wide, wide) - b.p[0]) / t, -.7, .7), -.05, clamp((c.z + rnd(-wide, wide) - b.p[2]) / t, -.7, .7)]); } } } h.h.pose = 'open'; yield* rest(.22); h.idle = true;
}
/** put a loose body straight into a hand */
export function holdIn(h, b, i = 0) { b.held = b.ghost = true; b.k = 0; b.slot = slots(i + 1)[i]; b.sq = new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.4, .4), rnd(6), rnd(-.4, .4))); h.held.push(b); h.roll = PALM_UP; h.pitch = .1; h.yaw = 0; h.h.pose = 'hold'; h.idle = false; h.carry = true; }
export function release(b, v = [0, 0, 0], wide = 0) { b.held = b.ghost = false; b.k = 0; b.wake(); b.v = [...v]; b.w = [rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)]; b.p[0] += rnd(-wide, wide) * .5; b.p[2] += rnd(-wide, wide) * .5; }

/* ---------- camera ---------- */
export const view = { mx: 0, my: 0, sx: 0, sy: 0, lean: 0, F: V(.3, TOP + .04, -.55), shot: null, k: 0, from: null, keys: {}, walk: null };
const cp = V(), ct = V(), lp = V(), lt = V(), vp = V(), vt = V(), fp = V(), ft = V(); let fov = 58, dof = .15, fd = 1, foc = .7; vp.set(.3, 1.5, .2); vt.set(.3, .95, -.55);
export const shot = (p, t, f = 46, d = .3) => { view.shot = p ? { p, t, f, d } : null; };
function camera(dt) {
  const k = view.keys, v = view; v.sx += (v.mx - v.sx) * Math.min(1, dt * 5); v.sy += (v.my - v.sy) * Math.min(1, dt * 5); const x = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), z = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0);
  if (!v.shot) { if (x || z) v.walk = null; if (v.walk !== null) { const d = v.walk - body.x; if (Math.abs(d) < .015) v.walk = null; else body.x += clamp(d * 3.2, -.85, .85) * dt; } body.x = clamp(body.x + x * dt * lerp(.95, .45, v.lean), -1.62, 1.45); if (z > 0) { if (body.z > .12) body.z = Math.max(.12, body.z - dt * .9); else v.lean = Math.min(1, v.lean + dt * 1.25); } else if (z < 0) { if (v.lean > 0) v.lean = Math.max(0, v.lean - dt * 1.6); else body.z = Math.min(1.0, body.z + dt * .9); } }
  const L_ = ease(v.lean); fp.set(body.x, body.eye, body.z); ft.set(body.x + v.sx * .42, .90 - v.sy * .30, -.52 - v.sy * .10); lp.set(clamp(body.x + v.sx * .10, -1.62, 1.55), 1.36, -.32); lt.set(body.x + v.sx * .20, .94, -.565 - v.sy * .15); fp.lerp(lp, L_); ft.lerp(lt, L_);
  let f = lerp(58, 50, L_), d = lerp(.10, .35, L_); if (v.shot) { const s = v.shot; fp.copy(s.p); ft.copy(s.t); fp.x += v.sx * .035; fp.y -= v.sy * .025; f = s.f; d = s.d; } const asp = innerWidth / innerHeight; if (asp < 1) f = Math.min(80, f * lerp(1.45, 1, clamp((asp - .45) / .55)));
  const e = 1 - Math.exp(-dt * 5.2); vp.lerp(fp, e); vt.lerp(ft, e); fov += (f - fov) * e; dof += (d - dof) * e; cam.position.copy(vp); cp.copy(vt); if (S.shake > .001) { cam.position.y -= S.shake * .012 * Math.cos(S.T * 70); cam.position.x += S.shake * .003 * Math.sin(S.T * 53); S.shake *= Math.exp(-dt * 11); } cam.lookAt(cp); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  fd += (cam.position.distanceTo(ct.copy(vt)) - fd) * e; G.st.fd = fd; G.st.dof = dof; const w = v.shot ? .30 : lerp(.85, .42, L_); foc += (w - foc) * Math.min(1, dt * 4); G.focus(ct.set(vt.x, TOP, clamp(vt.z, -.75, -.35)), Math.round(foc * 40) / 40);
}

/* ---------- pointing ---------- */
export const spots = { knobStock: { x: X.stock.x, y: TOP + .015, z: -.345, r: .035 }, knobSoup: { x: X.soup.x, y: TOP + .015, z: -.345, r: .035 }, board: { x: K.B.x, y: BY, z: K.B.z, r: .15 }, mortar: { x: K.mortar.x, y: TOP + .08, z: K.mortar.z, r: .085 }, tray: { x: .52, y: TOP + .01, z: -.31, r: .13 }, spoon: { x: T.spoon.rest[0].x, y: TOP + .09, z: -.86, r: .045 }, ladle: { x: T.ladle.rest[0].x + 0, y: TOP + .20, z: -.92, r: .08 }, serve: { x: K.B.x, y: BY + .04, z: K.B.z, r: .09 } };
for (const [n, v] of Object.entries(X)) if (!spots[n]) spots[n] = { x: v.x, y: v.y + v.h * .55, z: v.z, r: Math.max(v.r, .045), h: v.h }; Object.assign(spots, { knife: { x: .15, y: TOP + .01, z: -.30, r: .075 }, pestle: { x: T.pestle.rest[0].x, y: T.pestle.rest[0].y + .03, z: T.pestle.rest[0].z, r: .05 }, spider: { x: T.spider.rest[0].x - .02, y: TOP + .20, z: -.92, r: .065 } }); spots.ladle.r = .065; spots.serve = { x: 1.5, y: TOP + .04, z: -.5, r: .09, h: .07 }; Object.assign(spots.oil, { r: .06 }); Object.assign(spots.fish, { r: .06 }); Object.assign(spots.jug, { r: .085 });
const ray = new THREE.Raycaster(), m2 = new THREE.Vector2();
export function pick(names) { ray.setFromCamera(m2.set(view.mx, view.my), cam); let best = null, bd = 1.12; for (const n of names) { const s = spots[n], d = ray.ray.distanceToPoint(t1.set(s.x, s.y, s.z)) / s.r; if (d < bd) { bd = d; best = n; } } return best; }
/** the loose piece under the pointer */
export function nearItem(f = () => true, pad = .007) { ray.setFromCamera(m2.set(view.mx, view.my), cam); const o = ray.ray.origin, d = ray.ray.direction; let best = null, bt = 9; for (const b of items) { if (b.held || !f(b)) continue; const x = b.p[0] - o.x, y = b.p[1] - o.y, z = b.p[2] - o.z, t = x * d.x + y * d.y + z * d.z; if (Math.hypot(x - d.x * t, y - d.y * t, z - d.z * t) < Math.min(b.R, .03) + pad && t < bt) { bt = t; best = b; } } return best; }
/** where the pointer meets a plane through c, facing the camera unless a normal is given */
export const facing = (c, n = cam.getWorldDirection(V())) => { ray.setFromCamera(m2.set(view.mx, view.my), cam); const t = c.clone().sub(ray.ray.origin).dot(n) / ray.ray.direction.dot(n); return ray.ray.at(t, V()); };
export const onTable = y => { ray.setFromCamera(m2.set(view.mx, view.my), cam); const d = ray.ray.direction, o = ray.ray.origin, t = (y - o.y) / d.y; return V(o.x + d.x * t, y, o.z + d.z * t); };
export const project = s => { t1.set(s.x, s.y + (s.h || .05) * .5 + .045, s.z).project(cam); return { x: (t1.x * .5 + .5) * innerWidth, y: (-t1.y * .5 + .5) * innerHeight, out: t1.z > 1 }; };

/* ---------- frame ---------- */
export const kin = { on: false, a: [0, 0, 0], b: [0, 0, 0], r: .02, v: [0, 0, 0] }; W.kin.push(kin); const kp = V();
export const setKin = (a, b, r, dt) => { kin.v = [(a.x - kp.x) / dt, (a.y - kp.y) / dt, (a.z - kp.z) / dt].map(v => clamp(v, -1.5, 1.5)); if (!kin.on) kin.v = [0, 0, 0]; kin.on = true; kp.copy(a); kin.a = a.toArray(); kin.b = b.toArray(); kin.r = r; };
export const onFrame = [];
export function tick(dt) {
  S.T += dt; F_++; for (const g of [...tasks]) if (tasks.has(g) && g.next(dt).done) tasks.delete(g); W.step(Math.min(dt, .045), clamp(Math.ceil(dt / .0062), 3, 7));
  camera(dt); poseHand(R, dt); poseHand(L, dt); chem(dt); for (let i = items.length - 1; i >= 0; i--) { const b = items[i]; if (b.p[1] < .25) { drop(b); continue; } if (b.dirty) { drawBody(b); b.dirty = false; } } for (const f of onFrame) f(dt);
  const u = H.u; u.uDirt.value += ((S.raw ? .8 : 0) - u.uDirt.value) * Math.min(1, dt * 1.5); u.uFoam.value = S.foam; u.uWet.value = Math.max(S.raw ? .5 : 0, S.wetH); S.wetH = Math.max(0, S.wetH - dt * .03); fx(dt); S.move *= .0;
}
let ms = 30, chk = 0; export function quality(d) { ms += (Math.min(d, 200) - ms) * .06; if (++chk > 70) { chk = 0; const p = G.st.px; if (ms > 39 && p > .34e6) G.st.px = Math.max(.34e6, p * .84); else if (ms < 26 && p < 1.4e6) G.st.px = Math.min(1.4e6, p * 1.12); if (p !== G.st.px) G.size(); } return ms; }
G.R.shadowMap.autoUpdate = false; let sT = 0; export const draw = () => { if (sT++ % 2 === 0 || S.shake > .1) G.R.shadowMap.needsUpdate = true; cam.updateMatrixWorld(); P.flush(cam); G.draw(S.T); };
