// One set of rules for everything that is poured: where it lands, what it does there, how much a vessel takes, and what runs over.
import { W, THREE, V, clamp, lerp, rnd, TOP, BY, sfx, K, S, items, inside, pots, LV_, litres, oilL, toLv, roomIn, drawOff, oilHgt, addLiquid, spillAt, pud, pudVol, pudStep, stream, spray, steam, SPOUT } from './engine.js';
import { LQ, LR, total, holds, fillDish, takeDish, sit, ring, streamLook, runDown, sidePath, sinkPath, wallAt, volTo, profOf, Inside, liquidStep } from './liquids.js';
import { runIn, runOut, squirt, waterT } from './suds.js';
import { dress } from './wok.js';
import { PC, lev } from './beetplay.js';
import { under, landing, note, LOG, colAt } from './lesson.js';
const X = K.v, st = pots.stock, wk = pots.wok, mx = pots.mix, padT = () => S.dish === 'padthai', salT = () => S.dish === 'salti';

/* ---------- what each bottle and dish starts with, and how fast it runs (litres a second) ---------- */
const RATE = { oil: .0135, fish: .012, jug: .447, cream: .0405, tama: .01275, kef: .30, mil: .10, vin: .022, soap: .007 }, UNIT = { oil: .015, fish: .015, tama: .015, cream: .15, jug: 1, kef: 1, mil: 1, vin: 1, soap: .001 }, AGLASS = [[0, .002], [.0265, .003], [.0287, .008], [.0287, .168], [.0232, .193], [.0098, .221], [.0088, .249]], AMILK = k => [[0, .002], [.0262, .003], [.0290, .008], [.0290, .118], [.0255, .138], [.0160, .160], [.0140, .172], [.0140, .194]].map(p => p.map(q => q * k));
for (const [n, f, p, c, h] of [['oil', .5, AGLASS, [.72, .42, .040], .64], ['fish', .5, AGLASS, [.21, .055, .008], .94], ['soap', .5, AGLASS, [.60, .66, .06], .86], ['vin', .5, AGLASS, [.62, .36, .06], .55], ['kef', 1, AMILK(1.18)], ['mil', .5, AMILK(.92)]]) { const v = X[n]; v.full = v.left = f; v.ins = new Inside(v.g, p, c, h); v.out = [[p.at(-1)[0] + .001, p.at(-1)[1] + .001], ...[...p].reverse().map(q => [q[0] + .0016, q[1]]), [p[1][0] + .0016, .001]]; }
for (const [n, k, l, r, m] of [['cream', 'cream', .180, .048, K.creamM], ['tama', 'tama', .130, .048, K.tamaM]]) { const v = X[n]; v.stock = { [k]: l }; v.own = { k, r, m: v.g.children.find(o => o.material === m) }; v.con = { ...v.stock }; v.wat = l; sit(v); v.ins = new Inside(v.g, v.prof); }
X.jug.ins = new Inside(X.jug.g, profOf(X.jug)); K.stone.lp = [[0, .0305], [.022, .0325], [.044, .046], [.060, .072], [.068, .112]];
const mound = X.paste.g.children.find(o => o.material === K.pasteM), MS = mound.scale.clone(); X.paste.pst = 1; X.paste.thin = .24; X.paste.tint = .45;
const ofPaste = () => { const k = X.paste.pst; X.paste.solid = .072 * k; const q = Math.cbrt(Math.max(.02, k)); mound.scale.set(MS.x * lerp(1, q, .7), MS.y * q * q, MS.z * lerp(1, q, .7)); mound.position.y = .004 + .010 * q; mound.visible = k > .04; if (total(X.paste)) sit(X.paste); }; ofPaste();
/** a spoonful of paste leaves the bowl */
export const usePaste = () => { X.paste.pst = Math.max(0, X.paste.pst - .17); if (X.paste.pst < .10) X.paste.pst = 0; ofPaste(); };
export const isEmpty = v => v.full ? v.left <= 0 : v.own ? total(v) < .0015 : v === X.paste ? v.pst <= 0 : false;
export function refill(v) { if (v.full) { v.left = v.full; v.ins.set(1); } else if (v.own) { v.con = { ...v.stock }; v.wat = v.stock[v.own.k]; v.oilV = 0; sit(v); } else if (v === X.paste) { v.pst = 1; v.con = {}; v.wat = v.oilV = 0; ofPaste(); sit(v); } }
export const isFresh = v => v.full ? v.left >= v.full : v.own ? total(v) >= v.stock[v.own.k] * .98 : v.pst >= 1;
const frac = v => v.full ? v.left / v.full * .95 : v.name === 'jug' ? total(v) / 1.5 * .93 : total(v) / (volTo(v.prof, v.prof.at(-1)[1]) / LR);
export const topUp = () => { for (const n of ['oil', 'fish', 'soap', 'kef', 'mil', 'vin']) X[n].ins.set(frac(X[n])); };
/** how hard it runs with the lip at lip: nothing until the liquid stands higher than the lip, then more the higher it stands */
export function flowOf(v, lip) { const h = v.ins.set(frac(v)) - lip.y; return h <= 0 ? 0 : Math.min(1, Math.sqrt(h / (v.name === 'jug' ? .040 : v.full ? .050 : .012))); }
/** the tilt at which it starts to run. A full bottle runs early, an almost empty one has to go right over */
const zq = new THREE.Quaternion(), ZA = V(0, 0, 1);
export function startsAt(v, lx, lh) { const f = frac(v); if (v.sf !== undefined && Math.abs(v.sf - f) < .01) return v.sa; const q = v.g.quaternion.clone(), y = v.g.position.y; let a = 0, b = 2.35; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; v.g.quaternion.setFromAxisAngle(ZA, m); if (v.ins.set(f) > y + lx * Math.sin(m) + lh * Math.cos(m)) b = m; else a = m; } v.g.quaternion.copy(q); v.ins.set(f); v.sf = f; void zq; return v.sa = b; }

/* ---------- what is under the stream ---------- */
export const isDish = u => !!u && !u.sieve && (u === X.jug || u === K.stone || !!u.c && u !== K.board && u !== K.tray && u.name !== 'sink' && !pots[u.name] && !(u.tub && !u.open));
const ray = new THREE.Raycaster(), DN = V(0, -1, 0), onMound = (x, z) => { if (!mound.visible) return null; X.paste.g.updateWorldMatrix(true, true); ray.set(V(x, X.paste.y + .2, z), DN); const h = ray.intersectObject(mound)[0]; return h ? [h.point, h.face.normal.clone().transformDirection(mound.matrixWorld)] : null; };
/** the thing below p and the height at which the stream meets it */
export function where(p, from) {
  const l0 = landing(p), s0 = l0 && l0.v === from ? null : l0, shut = s0 === st && PC.on, s = shut ? null : s0, u0 = s ? null : under(p.x, p.z, from), u = u0?.name === 'sink' ? X.sink : u0 === X.col && u0 ? colAt() === 'sink' ? X.sink : null : u0, v = s ? s.v : u; let y; if (shut && u === st.v) return { u, y: st.v.y + st.v.h + .030, shut: true };
  if (s) y = s.on && !(s.dry && !s.oilT) ? s.level : s.v.y + wallAt(s.v.prof, Math.hypot(p.x - s.v.x, p.z - s.v.z)) + .001; else if (!u) y = p.z > -.2215 || Math.abs(p.x) > 1.85 ? .003 : p.x > -1.08 && p.x < -.30 && p.z > -.75 && p.z < -.35 ? TOP + .012 : TOP; else if (u === K.board) y = u.y + .042; else if (u === K.tray) y = u.y + .0056; else if (u.name === 'sink') { const r = Math.hypot(p.x - u.x, p.z - u.z); y = u.y + Math.max(total(u) ? u.wy : 0, wallAt(u.lp, r)); } else if (isDish(u)) { y = u.y + Math.max(total(u) > 2e-4 ? u.wy : 0, wallAt(profOf(u), Math.hypot(p.x - u.x, p.z - u.z))); if (u === X.paste) { const h = onMound(p.x, p.z); if (h) y = Math.max(y, h[0].y); } } else y = u.y + u.h;
  { /* it hits the colander first and runs on through the holes */ const c = X.col; if (c && !c.lift && c !== from && c.y < 3) { const r = Math.hypot(p.x - c.x, p.z - c.z); if (r < c.r) y = Math.max(y, c.y + wallAt(c.prof, r)); } }
  if (v || y > .5) for (const b of items) if (!b.held && b.p[1] > y - .01 && b.p[1] < y + .14 && Math.hypot(b.p[0] - p.x, b.p[2] - p.z) < b.R * .75 + .004) y = Math.max(y, b.p[1] + b.R * .55); return { s, u, y };
}
/** a wet or oily skin on the food the stream runs over */
function wetFood(p, y, k, l) { for (const b of items) if (!b.held && Math.hypot(b.p[0] - p.x, b.p[2] - p.z) < b.R + .016 && Math.abs(b.p[1] - y) < .06) { if (b.kind !== 'egr' && b.kind !== 'nood') for (const q of b.parts) if (q.A[1] < 1) { q.A[1] = 1; b.dirty = true; } if (k === 'fish' || k === 'oil' || k === 'tama') { const c = b.coat ||= {}; c[k] = Math.min(.0015, (c[k] || 0) + l * .15); } } }

/* ---------- pouring something somewhere ---------- */
const wide = l => clamp(.0032 + .034 * Math.sqrt(l / (S.dt || .016) * .1), .0035, .016), lookOf = q => q.k === 'broth' && q.look ? { ...LQ.broth, col: q.look.col, op: q.look.op, visc: 0 } : LQ[q.k] || LQ.water;
const bySide = v => v.oa !== undefined && S.T - (v.oaT || 0) < 6 ? v.oa : (() => { /* it leaves where nothing stands in the way, rather in front */ let best = .9, bd = -9; const f = v.prof?.[1][0] ?? v.r; for (let a = -.3; a < 3.4; a += .35) { const o = under(v.x + Math.cos(a) * (f + .03), v.z + Math.sin(a) * (f + .03), v), d = (o ? -2 : 0) + Math.sin(a) * .4 + Math.cos(a) * .3 + rnd(.1); if (d > bd) { bd = d; best = a; } } return best; })();
/** what the rim cannot hold runs down the outside and collects at the foot */
export function runOver(v, parts) {
  const a = v.oa = bySide(v); v.oaT = S.T; for (const q of parts) { if (!(q.l > 0)) continue; const lq = lookOf(q), w = wide(q.l), n = q.l / (S.dt || .016) > .15 ? 3 : 1; for (let i = 0; i < n; i++) { const b = a + (i ? i === 1 ? .55 : -.50 : 0), f = (v.prof?.[1][0] ?? v.r) + .012; runDown('over' + v.name + i + q.k, sidePath(v, b), lq, w, q.l / n, l => give(q.k, l, V(v.x + Math.cos(b) * f, 0, v.z + Math.sin(b) * f), { ...q, l: undefined, from: v, foot: true })); } }
  if (parts.length && S.T - (LOG.overT ?? -99) > 12) { LOG.overT = S.T; note('It is full and runs over the edge.', true); }
}
let hissT = 0; function onFire(x, z, k, l) { const f = K.flames.find(f => f.heat > .05 && Math.hypot(f.x - x, f.z - z) < .115); if (!f) return; if (k === 'oil') { f.heat = Math.min(2.4, f.heat + l * 60); if (!LOG.flare) { LOG.flare = 1; note('Oil on an open flame. Turn the gas off and wipe it up.', true); } } if (S.T - hissT > .5) { hissT = S.T; sfx.sizzle(); } if (rnd() < .5) steam(x + rnd(-.03, .03), TOP + .02, z + rnd(-.03, .03), k === 'oil' ? .8 : 1.2, k === 'oil'); }
/** l litres of k land at p. o: { w: where() of this frame, from: the vessel they come out of, T, c, look } */
export function give(k, l, p, o = {}) {
  if (!(l > 0)) return; const w = o.w || where(p, o.from), u = w.u, lq = lookOf({ k, look: o.look }); if (!o.foot) wetFood(p, w.y, k, l); if (w.s) return toPot(w.s, k, l, p, o);
  if (u?.name === 'sink') { fillDish(u, k, l, o.c, o.look); ring(u, p.x, p.z, .8 * (1 - .82 * lq.visc)); runDown('sink' + k, sinkPath(u, p.x, p.z), lq, wide(l) * 1.15); return; }
  if (isDish(u) && !w.shut) return toDish(u, k, l, p, o, lq);
  if (u && u !== K.board && u !== K.tray) { /* a closed top: it runs off and down */ const a = Math.atan2(p.z - u.z + .001, p.x - u.x + .004), f = (u.prof?.[1][0] ?? u.r) + .012; runDown('top' + u.name + k, sidePath(u, a), lq, wide(l), l, q => give(k, q, V(u.x + Math.cos(a) * f, 0, u.z + Math.sin(a) * f), { ...o, w: null, from: u, foot: true })); return; }
  spillAt(p.x, p.z, l, lq, undefined, k); if (!u) onFire(p.x, p.z, k, l); if (!LOG.spillN && !o.foot && p.z < -.2215) { LOG.spillN = 1; note('That is the table. The sponge by the sink wipes it up.'); }
}
function toDish(u, k, l, p, o, lq) {
  if (k === 'oil' || k === 'fish' || k === 'tama') { /* noodles soak it up until they are full */ const l0 = l; l = dress(u, k, l / .015, p) * .015; if (k === 'oil') u.oil = (u.oil || 0) + (l0 - l) / .015; }
  if ((k === 'kef' || k === 'mil') && inside(u, b => b.kind === 'tat' || b.kind === 'msh').length) { const M = lev(u); if (M.mil < .32) { M.mil += l; if (k === 'kef') LOG.kefMash = 1; return; } }
  if (!(l > 1e-7)) return; if (u === X.paste) { const h = onMound(p.x, p.z); if (h) { /* down the heap of paste into the bowl */ const a = Math.atan2(p.z - u.z + .002, p.x - u.x - .003), r0 = Math.hypot(p.x - u.x, p.z - u.z), P_ = []; for (let i = 0; i < 9; i++) { const r = lerp(r0, .040, i / 8), g = onMound(u.x + Math.cos(a) * r, u.z + Math.sin(a) * r); if (!g || g[0].y < u.y + (total(u) ? u.wy : 0) - .001) break; P_.push(g); } if (P_.length > 2) { runDown('paste' + k, P_, lq, wide(l)); runDown('pasteb' + k, P_.map(([q, n], i) => { const b = .55 * Math.min(1, i / 4), c = Math.cos(b), s = Math.sin(b), x = q.x - u.x, z = q.z - u.z; return onMound(u.x + x * c - z * s, u.z + x * s + z * c) || [q, n]; }), lq, wide(l) * .8); } } }
  const over = l - (holds(u) - total(u)); if (over > 0) runOver(u, takeDish(u, Math.min(over, total(u)))); fillDish(u, k, l, o.c, o.look); if (k === 'water' || k === 'broth') runIn(u, l, o.T ?? o.c?.T ?? 22); if (k === 'soap') squirt(u, l * 1000); ring(u, p.x, p.z, .9 * (1 - .82 * lq.visc));
}
/** into a pot. Everything counts with the room it takes, and the oil swims on top */
export function toPot(s, k, l, p, o = {}) {
  const rm = roomIn(s), tb = l / .015, was = s.on && !s.dry; if (l > rm) { runOver(s.v, drawOff(s, l - rm, 1)); } if (k === 'soap') { squirt(s.v, l * 1000); if (was && (inside(s.v).length || s.herb > .05 || s.shell > .05 || s.kef > .05) && !LOG.soapN) { LOG.soapN = 1; note('That is dish soap in the food. Nothing saves that one.', true); } return; }
  if (k === 'oil') { s.oilT += tb; if (!s.on) { s.on = s.dry = true; s.level = s.y0; s.shell = s.herb = 0; s.pool = null; } if (s.dry) { s.lv = Math.max(.0055, oilHgt(s, Math.max(.35, s.oilT))); s.addPool(p.x, p.z, tb); if (s.oilT > 4) s.splat(p.x, p.z, .010, null, 0, .10); } else { s.lv += toLv(s, l); if (rnd() < .6) s.addOil(2, -.1, p.x, p.z); } return; }
  if (was) s.un = Math.min(1, (s.un || 0) + (k === 'water' ? l * 1.2 : k === 'broth' ? 0 : k === 'cream' ? l / .15 * .5 : k === 'kef' || k === 'mil' ? l * 1.4 : tb * .45)); s.splat(p.x, p.z, .012, null, 0, k === 'water' || k === 'broth' ? .30 : .08);
  if (k === 'water') { addLiquid(s, toLv(s, l), { T: o.T ?? 22 }); runIn(s.v, l, o.T ?? 22); s.stir = Math.max(s.stir, Math.min(1, l / (S.dt || .016) * 4)); if (rnd() < .4) s.splat(p.x + rnd(-.02, .02), p.z + rnd(-.02, .02), .03, null, 0, .45); return; }
  if (k === 'broth') { const c = o.c || {}; addLiquid(s, toLv(s, l), { ...c, T: o.T ?? c.T ?? 40 }); if (!was) { s.red = c.red || 0; s.milk = c.milk || 0; } s.stir = clamp(s.stir + .02, -2, 1.4); if (rnd() < .4) s.splat(p.x, p.z, .03, null, 0, .4); return; }
  if (k === 'kef' || k === 'mil') { addLiquid(s, toLv(s, l), k === 'kef' ? { T: 6, kef: 1, milkT: 1 } : { T: 8, milkT: .7 }); if (k === 'mil' && s === mx) LOG.milkSoup = (LOG.milkSoup || 0) + l; if (rnd() < .7) s.splat(p.x + rnd(-.008, .008), p.z + rnd(-.008, .008), .026, [.34, 0, 0], 1, .10); s.stir = Math.max(s.stir, .40); return; }
  if (k === 'vin') { addLiquid(s, toLv(s, l), { T: Math.min(s.T, 60) }); s.sour += tb * .9 / Math.max(.03, litres(s)); s.stir = Math.max(s.stir, .3); if (rnd() < .5) s.splat(p.x + rnd(-.006, .006), p.z + rnd(-.006, .006), .014, null, 0, .10); return; }
  if (padT() || salT()) { s.fishy = true; addLiquid(s, toLv(s, l), { T: Math.min(s.T, 60) }); const q = Math.max(.012, litres(s)); s[k === 'fish' ? 'salt' : 'tam'] += tb * (k === 'fish' ? 1.2 : 1) / q; if (rnd() < .5) s.splat(p.x + rnd(-.006, .006), p.z + rnd(-.006, .006), .014, null, 0, .10); s.stir = Math.max(s.stir, .3); return; }
  if (!was) addLiquid(s, .001, {}); s.lv = Math.min(s.cap, s.lv + toLv(s, l)); const V0 = .064 * .108 ** 2 / (s.lv * s.rad ** 2); if (k === 'cream') { s.splat(p.x + rnd(-.006, .006), p.z + rnd(-.006, .006), .017, [.42, 0, 0], 1, .10); s.milkT = Math.min(.85, s.milkT + l / .15 * .63 * V0); s.stir = Math.max(s.stir, .5); } else { s.salt += tb * V0; if (rnd() < .4) s.splat(p.x, p.z, .014, [0, .05, 0], .6, .12); s.stir = Math.max(s.stir, .3); }
}
/** a bottle, the jug, the cream or the tamarind. d: seconds of full flow. Returns the amount in the unit its recipe uses */
export function pourOut(nm, d, fl, lip) {
  const v = X[nm], dish = !v.full, p = V(lip.x - .012, 0, lip.z), have = dish ? total(v) : v.left, l = Math.min(have, d * RATE[nm]); if (!(l > 0)) return 0; const w = where(p, v), lq = dish ? streamLook(v) : LQ[nm], T_ = nm === 'jug' ? waterT(v) : 22, parts = dish ? takeDish(v, l) : [{ k: nm, l }];
  stream(lip, V(p.x, w.y, p.z), LQ[nm === 'jug' ? 'water' : nm].r * Math.sqrt(fl), lq); if (!dish) { v.left = have - l; if (v.left < Math.max(.0012, v.full * .0024)) { v.left = 0; sfx.plop(.4); note(nm === 'kef' ? 'That was the whole litre. If you want more, take the empty bottle to the fridge and swap it.' : nm === 'mil' ? 'That was all the milk. The fridge has another bottle.' : `The bottle is empty. There is a full one under the table.`); } }
  else if (nm === 'jug') { runOut(v, l, w.s ? w.s.v : isDish(w.u) ? w.u : null); if (T_ > 44 && rnd() < (S.dt || .016) * 5) steam(p.x + rnd(-.03, .03), w.y + .03, p.z, .7); } for (const q of parts) give(q.k, q.l, p, { w, from: v, T: q.k === 'water' ? w.s && !salT() ? Math.max(45, T_) : T_ : undefined, c: q.c, look: q.look });
  return l / UNIT[nm];
}
/** a bowl that is tipped lets go of what stands higher than its rim. ov: how much higher */
export function pourDish(v, lip, ov, dt, look) { const p = V(lip.x - .014, 0, lip.z), w = where(p, v), T_ = waterT(v), lq = look || streamLook(v), l = Math.min(total(v), (ov * 9 + .06) * dt), n = takeDish(v, l); stream(lip, V(p.x, w.y, p.z), (.004 + .004 * clamp(ov * 60)) * (lq.visc > .5 ? .7 : 1), lq); runOut(v, l, w.s ? w.s.v : isDish(w.u) ? w.u : null); if (T_ > 44 && rnd() < dt * 5) steam(p.x + rnd(-.03, .03), w.y + .05, p.z, .7); for (const q of n) give(q.k, q.l, p, { w, from: v, T: T_, c: q.c, look: q.look }); }
/** the same for a pot: l litres over the lip */
export function pourPot(a, l, lip, k) { const p = V(lip.x - .014, 0, lip.z), w = where(p, a.v), n = drawOff(a, l, 1); if (!n.length) return; if (a.T > 65 && rnd() < (S.dt || .016) * 16) steam(p.x + rnd(-.05, .05), w.y + .05, p.z + rnd(-.04, .04), 1.3); const q0 = n[0]; stream(lip, V(p.x, w.y, p.z), q0.k === 'oil' ? .0036 + .003 * k : .004 + .007 * k, lookOf(q0)); for (const q of n) give(q.k, q.l, p, { w, from: a.v, T: a.T, c: q.c, look: q.look }); }
/** a ladleful, or part of it */
export const spillParts = (parts, f, p, from) => { const w = where(p, from); for (const q of parts) give(q.k, q.l * f, p, { w, from, T: q.T, c: q.c, look: q.look }); return w; };
export { lookOf };

/* water into hot fat: it sinks, turns to steam at once and throws the oil about */
S.spat = s => { if (s.oilT < 3.5) return; const n = Math.min(40, 8 + s.oilT * 2 | 0); spray(s.x, s.level + .01, s.z, n, .55, LQ.oil.col, .0016); for (let i = 0; i < 6; i++) { const a = rnd(6.28), r = s.v.r + rnd(.02, .10); spillAt(s.v.x + Math.cos(a) * r, s.v.z + Math.sin(a) * r, .0004, LQ.oil, undefined, 'oil'); } if (!LOG.spat) { LOG.spat = 1; note('Water in hot oil spits. Let the oil cool down first, or add the water slowly from the side.', true); } };

/* ---------- every frame ---------- */
let sT = 0; const NOFLOAT = new Set(['nood', 'tat', 'msh', 'egr']), bath = v => v.bath_ ||= { v, get x() { return v.x; }, get z() { return v.z; }, get R() { return v.wr; }, get y() { return v.lift || total(v) < .004 ? -9 : v.y + v.wy; }, get y0() { return v.y; }, get drag() { return 14 + 50 * streamLook(v).visc; }, dens: 1 };
/** a new level: what lay still in the bowl lifts or settles */
const stirUp = v => { if (Math.abs((v.wy || 0) - (v.wy0 || 0)) < .0025) return; v.wy0 = v.wy; for (const b of inside(v)) if (!b.held && !NOFLOAT.has(b.kind)) b.wake?.(); };
export function pourStep(dt) {
  const all = [...Object.values(K.all), X.jug, X.sink]; liquidStep(dt, all, X.sink);
  if ((sT += dt) > .35) { sT = 0; W.dishes = all.filter(v => v.c && v !== X.sink && v !== X.tin && v !== X.paste && !pots[v.name] && total(v) > .004 && !v.lift && !inside(v, b => NOFLOAT.has(b.kind)).length).map(bath); for (const D of W.dishes) stirUp(D.v); for (const v of all) if (v !== X.paste && v !== X.tin && v !== X.sink && v.c && !pots[v.name] && total(v) > 1e-4) { let q = 0; for (const b of inside(v)) q += b.m / Math.max(.4, b.dens); if (Math.abs(q - (v.solid || 0)) > .0015) { v.solid = q; const o = total(v) - holds(v); if (o > 1e-4 && !v.lift) runOver(v, takeDish(v, o)); sit(v); } }
    /* what clings to the food washes off in the pot */ for (const b of items) if (b.coat && b.liq?.S) { const s = b.liq.S, c = b.coat; b.coat = null; for (const k in c) if (roomIn(s) > .01) toPot(s, k, c[k], V(...b.p)); } }
  /* a puddle on the board or the tray slides off when it is tipped */
  for (let i = pud.length - 1; i >= 0; i--) { const q = pud[i], o = q.on; if (!o?.lift) continue; const a = 2 * Math.asin(clamp(Math.abs(o.g.quaternion.z))); if (a < .25) continue; const l = pudVol(q), m = Math.min(l, (l * 2.5 + .012) * dt * a), lip = V(-(o === K.board ? .180 : .170), o === K.board ? .042 : .006, q.lz || 0).applyQuaternion(o.g.quaternion).add(o.g.position), p = V(lip.x - .010, 0, lip.z), w = where(p, o); q.r *= Math.sqrt(Math.max(0, 1 - m / l)); q.lx = Math.max(-.16, q.lx - dt * .25 * a); stream(lip, V(p.x, w.y, p.z), .0045 * Math.min(1, l * 60 + .3), q.lq); give(q.kd, m, p, { w, from: o }); if (q.r < .006) pud.splice(i, 1); }
  for (const n of ['oil', 'fish', 'soap']) { const v = X[n]; if (v.cap) v.cap.visible = S.carry !== n; } pudStep();
}
topUp();
