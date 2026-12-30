// Washing up: a hot and a cold tap, dish soap, and what happens when they meet in a bowl.
import { sit } from './liquids.js';
import { THREE, V, clamp, lerp, rnd, sst, TOP, S, K, items, inside, pots, litres, steam, spray, SPOUT, T, tipOf, tTo, setTool, sfx, LQ, glide } from './engine.js';
const X = K.v;
export const COLD = 14, WARM = 38, HOT = 60;
/* ---------- the tap: a red knob, a blue knob, and a boiler that needs a moment ---------- */
S.tc = S.th = false; S.tapT = 22;
/** what the open knobs add up to */
export const tapAim = () => S.th ? S.tc ? WARM : HOT : COLD;
export const tapSet = (c, h) => { S.tc = !!c; S.th = !!h; S.tap = S.tc || S.th; };
export const degree = t => t > 50 ? 'hot' : t > 30 ? 'warm' : 'cold';
S.runIn = (v, q, t) => runIn(v, q, t);
/** how well water of this temperature with this much soap (0 to 1) takes grease off. Cold water leaves fat hard, soap needs warmth to lift it */
export const power = (t, s) => .08 + .92 * lerp(.20, 1, sst(16, 52, t)) * lerp(.24, 1, clamp(s));
/* ---------- soap in water. v is a bowl, or the pot itself ---------- */
export const wash_ = v => v.wash ||= { soap: 0, mix: 0, foam: 0, dirt: 0, T: 22, ag: 0 };
const lit = v => { const s = pots[v.name]; return s ? s.on && !s.dry ? litres(s) : 0 : v.wat || 0; }, surfY = v => { const s = pots[v.name]; return s ? s.on ? s.level - v.y : 0 : v.wy || 0; };
export const waterT = v => { const s = pots[v.name]; return s ? s.T : v.wash?.T ?? 22; };
/** grams per litre do not matter to a cook: 0 is plain water, 1 is properly soapy (about a teaspoon in a litre) */
export const conc = v => v.wash ? clamp(v.wash.soap * v.wash.mix / Math.max(.12, lit(v)) / 4.5) : 0;
export const soapy = v => conc(v) > .12;
/** q litres at temperature t run in and stir things up */
export function runIn(v, q, t) { const w = wash_(v), l = Math.max(1e-4, lit(v)); if (!pots[v.name]) w.T += (t - w.T) * clamp(q / l); w.ag = Math.max(w.ag, clamp(q * 9)); }
/** l litres have left v, into o if there is one: the soap in them goes along, the foam mostly stays behind until the end */
export function runOut(v, q, o) { const w = v.wash; if (!w || !w.soap) return; const l = lit(v), k = clamp(q / Math.max(1e-4, l + q)); const g = w.soap * k * Math.max(.15, w.mix); w.soap -= g; if (o) { const a = wash_(o), b = a.soap * a.mix + g * w.mix; a.soap += g; a.mix = a.soap ? b / a.soap : 0; } if (l < .02) { w.soap = w.mix = w.foam = w.dirt = 0; } else w.foam *= 1 - k * .5; }
export const squirt = (v, ml) => { const w = wash_(v), a = w.soap * w.mix; w.soap += ml; w.mix = a / w.soap; };
/* ---------- how it looks ---------- */
const bubbles = (() => {
  const n = 512, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; }, a = mk(), b = mk(), x = a.getContext('2d'), y = b.getContext('2d'); x.fillStyle = '#eef3f2'; x.fillRect(0, 0, n, n); y.fillStyle = '#777'; y.fillRect(0, 0, n, n);
  for (let i = 0; i < 2600; i++) { const r = 3 + 26 * Math.random() ** 5 + 4 * Math.random(), px = Math.random() * n, py = Math.random() * n; for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) { const X_ = px + dx, Y = py + dy; if (X_ < -30 || Y < -30 || X_ > n + 30 || Y > n + 30) continue; let g = x.createRadialGradient(X_ - r * .3, Y - r * .35, r * .05, X_, Y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, '#f1f6f5'); g.addColorStop(.86, '#dfe9e8'); g.addColorStop(1, '#b9c9c8'); x.fillStyle = g; x.beginPath(); x.arc(X_, Y, r, 0, 7); x.fill(); g = y.createRadialGradient(X_, Y, 0, X_, Y, r); g.addColorStop(0, '#fff'); g.addColorStop(.7, '#c4c4c4'); g.addColorStop(1, '#3a3a3a'); y.fillStyle = g; y.beginPath(); y.arc(X_, Y, r, 0, 7); y.fill(); } }
  const t = new THREE.CanvasTexture(a), u = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; for (const q of [t, u]) { q.wrapS = q.wrapT = THREE.RepeatWrapping; q.anisotropy = 4; } return { map: t, bumpMap: u };
})();
const FM = new THREE.MeshPhysicalMaterial({ ...bubbles, bumpScale: 1.6, roughness: .32, clearcoat: .5, clearcoatRoughness: .2, color: 0xf6faf9 }); FM.onBeforeCompile = q => { q.vertexShader = 'varying float vH_;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vH_=position.y;'); q.fragmentShader = 'varying float vH_;\n' + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if(vH_<-.0012) discard;'); };
const NR = 13, NA = 44, h2 = (a, b) => { const q = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return q - Math.floor(q); }, vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), w); };
const SM = new THREE.MeshPhysicalMaterial({ color: 0xc9d23a, roughness: .12, clearcoat: 1, transparent: true, opacity: .78 });
function look(v) {
  const w = v.wash; if (w.m) return w; const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(new Float32Array((NR + 1) * NA * 3), 3), U = new Float32Array((NR + 1) * NA * 2), ix = []; for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * NA + i, b = j * NA + (i + 1) % NA; ix.push(a, b, a + NA, b, b + NA, a + NA); } P.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', P); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(ix); w.m = new THREE.Mesh(g, FM); w.m.receiveShadow = true; w.m.frustumCulled = false; w.m.renderOrder = 5; v.g.add(w.m); w.P = P; w.U = U; w.o = [rnd(9), rnd(9)];
  const s = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), k = .75 + .5 * vn(x * 2 + w.o[0], z * 2); p.setX(i, x * k); p.setZ(i, z * k); } w.blob = new THREE.Mesh(s, SM); w.blob.renderOrder = 2; v.g.add(w.blob); return w;
}
const radAt = (v, y) => { const p = v.prof; if (!p) return v.r * .95; let r = p[0][0]; for (let i = 1; i < p.length; i++) if (y >= p[i - 1][1] && p[i][1] > p[i - 1][1]) r = lerp(p[i - 1][0], p[i][0], clamp((y - p[i - 1][1]) / (p[i][1] - p[i - 1][1]))); return r; };
function shape(v, w) {
  const y0 = surfY(v), h = w.foam * .034, cov = sst(0, .45, w.foam), A = w.P.array; for (let j = 0; j <= NR; j++) { const u = Math.min(1, j / (NR - 1)); for (let i = 0; i < NA; i++) { const a = i / NA * 6.2832, x = Math.cos(a) * u, z = Math.sin(a) * u, n = .62 * vn(x * 2.3 + w.o[0], z * 2.3 + w.o[1]) + .28 * vn(x * 6 + 3, z * 6 + w.o[0]) + .10 * vn(x * 15, z * 15), k = clamp((n - lerp(.86, .10, cov)) * 2.2 + .15 * u * cov), up = k > 0 ? h * (.25 + .95 * Math.min(1, k)) : 0, y = j === NR ? -.0015 : up + (k > 0 ? 0 : -.002), r = radAt(v, Math.min(y0 + Math.max(0, up) * .6, v.h)) - .001, o = (j * NA + i) * 3; A[o] = x * r; A[o + 1] = y; A[o + 2] = z * r; w.U[(j * NA + i) * 2] = x * r * 9 + w.o[0]; w.U[(j * NA + i) * 2 + 1] = z * r * 9; } }
  w.P.needsUpdate = w.m.geometry.attributes.uv.needsUpdate = true; w.m.geometry.computeVertexNormals(); w.at = [w.foam, y0];
}
const C0 = new THREE.Color(0xbfd4d6), C1 = new THREE.Color(0xc8d3ae), C2 = new THREE.Color(0x7d735c);
export const watLook = v => { const w = v.wash; if (!w || !w.soap && !w.dirt) return null; const c = conc(v), col = C0.clone().lerp(C1, c * .8).lerp(C2, clamp(w.dirt) * .75); return { col, op: lerp(.38, .80, clamp(c * .7 + w.dirt * .6)) }; };
/** every frame: soap sinks and waits, moving water spreads it, warmth and movement make suds, grease and time take them away */
export function sudsStep(dt) {
  S.tapT += ((S.tap ? tapAim() : 22) - S.tapT) * (1 - Math.exp(-dt / (S.tap ? 0.9 : 60))); if (S.tap && !S.tc && !S.th) S.tc = true; if (!S.tap) S.tc = S.th = false;
  if (S.tap && S.tapT > 44 && rnd() < dt * 5 * sst(44, 58, S.tapT)) steam(SPOUT.x + rnd(-.03, .03), TOP + rnd(.06, .18), SPOUT.z + rnd(-.03, .03), .65);
  for (const v of Object.values(X)) {
    const w = v.wash; if (!w) continue; const l = lit(v), s = pots[v.name]; if (l > .01) w.wet = true; else if (w.wet && l < .004) { w.wet = false; w.soap = w.mix = w.foam = w.dirt = 0; } const T_ = waterT(v), heat = sst(14, 50, T_); if (!s) w.T += (23 - w.T) * (1 - Math.exp(-dt / 150));
    if (v.vv && v.lift) w.ag = Math.max(w.ag, clamp(Math.hypot(...v.vv) * .25, 0, .25)); if (s) w.ag = Math.max(w.ag, clamp(Math.abs(s.stir || 0) * .6 + (s.boil || 0) * .5));
    if (l > .03 && w.soap > 0) { w.mix += (1 - w.mix) * (1 - Math.exp(-dt * (w.ag * (.7 + .8 * heat) + .012))); const c = conc(v), cap = sst(0, .75, c) * (.45 + .55 * heat) * (1 - .8 * clamp(w.dirt)) * 1.15; if (w.foam < cap) w.foam += (cap - w.foam) * (1 - Math.exp(-dt * w.ag * 1.5)); w.foam *= Math.exp(-dt * (.006 + .05 * clamp(w.dirt) + (c < .06 ? .25 : 0))); }
    else if (w.foam) w.foam *= Math.exp(-dt * .6); w.ag *= Math.exp(-dt * 3.5);
    if (l > .03 && (!s || T_ < 72) && T_ > 44 && rnd() < dt * 1.6 * sst(44, 58, T_) * (1 - .6 * Math.min(1, w.foam)) && v.y < 2) steam(v.x + rnd(-.5, .5) * v.r, v.y + surfY(v) + .01, v.z + rnd(-.5, .5) * v.r, .7);
    if (w.soap > .05 || w.foam > .02 || w.m?.visible) { look(v); const y = surfY(v), vis = w.foam > .03 && l > .02; w.m.visible = vis; if (vis) { if (!w.at || Math.abs(w.at[0] - w.foam) > .012 || Math.abs(w.at[1] - y) > .0012) shape(v, w); w.m.position.y = y + .0012; w.m.rotation.z = v.wm?.rotation.z || 0; }
      const raw = w.soap * (1 - w.mix); w.blob.visible = raw > .15; if (w.blob.visible) { const r = Math.min(radAt(v, .006) * .95, .010 * Math.sqrt(raw)); w.blob.scale.set(r, 1, r); w.blob.position.y = (v.prof ? v.prof[0][1] : .004) + .0016; } }
    if (v.wm && v !== X.tin && !pots[v.name] && v.name !== 'sink') { const k = watLook(v), q = k ? w.soap * w.mix + w.dirt * 9 : 0; if (Math.abs(q - (w.lk || 0)) > .05 || !k !== !v.look) { w.lk = q; v.look = k && (v.con?.water || 0) > .6 * (v.wat || 0) ? { col: k.col.toArray().map(x => x * .8), hide: lerp(12, 90, clamp((k.op - .38) / .42)) } : null; sit(v); } }
  }
  for (const t of [T.scour, T.sponge]) if (t.wT) { t.wT += (22 - t.wT) * (1 - Math.exp(-dt / 22)); }
}
/** food in soapy water, or soap in a pot with food: there is no way back. Returns the pot to empty, if any */
let ruT = 0; export function ruined(dt, say) { if ((ruT -= dt) > 0) return; ruT = .4; for (const v of Object.values(X)) { if (!v.c || !v.wash || !soapy(v) || v.y > 2) continue; for (const b of inside(v)) if (b.kind !== 'tsp' && !b.held && !b.bad) { b.bad = b.soapy = true; say(v); } } }
export const spoilt = () => Object.values(pots).find(s => s.on && !s.dry && s.v.wash?.soap > .4 && s.v.y < 2 && (inside(s.v, b => b.kind !== 'tsp').length || s.shell > .05 || s.herb > .05 || s.kef > .05 || s.tam > .05));
/** words for what is in there */
export const words = v => { const w = v.wash, l = lit(v); if (l < .03) return ''; const c = conc(v), d = degree(waterT(v)); return w?.soap > .3 && w.mix < .35 ? `${d} water, the soap is still at the bottom` : c > .12 ? `${d} and soapy` : `${d} water`; };
/** dip a scourer or the sponge, press it out once under water and lift it */
export function* dip(t, v) {
  const y = v.y + surfY(v), r = Math.max(0, v.r - .055), c0 = tipOf(t), p = V(v.x + clamp(c0.x - v.x, -r, r), y, v.z + clamp(c0.z - v.z, -r, r)), w = wash_(v), deep = Math.max(v.y + .014, y - .030); t.tilt = null; yield* tTo(t, V(p.x, v.y + v.h + .05, p.z), [0, .3, 0], .32, .02); yield* tTo(t, V(p.x, deep, p.z), [0, .3, 0], .20); if (y - deep > .008) { sfx.plop(.5); spray(p.x, y, p.z, 5, .14, LQ.water.col); }
  yield* glide(.55, (e, u) => { w.ag = 1; setTool(t, V(p.x + Math.sin(u * 12.6) * Math.min(.018, r), deep + Math.sin(u * 12.6) ** 2 * .006, p.z + (Math.cos(u * 12.6) - 1) * Math.min(.010, r)), [0, .3 + Math.sin(u * 12.6) * .2, 0]); if (rnd() < .2) sfx.leaf(); });
  const s = conc(v) * (1 - .5 * clamp(w.dirt)); t.soap = Math.max(s, (t.soap || 0) * .5); t.wT = waterT(v); w.dirt = clamp(w.dirt + (t.grease || 0) * .16); t.grease = 0; yield* tTo(t, V(p.x, v.y + v.h + .055, p.z), [0, .3, 0], .28); for (let i = 0; i < 4; i++) spray(p.x + rnd(-.02, .02), v.y + v.h + .04, p.z + rnd(-.02, .02), 1, .04, LQ.water.col); return s;
}
