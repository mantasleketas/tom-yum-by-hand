// What the hands can do for šaltibarščiai: the pressure cooker, slipping skins, grating, mashing, kefir and the fridge.
// lesson.js asks here first when this dish is on the table. Everything else (cutting, tipping, ladling) is the same as for the other dishes.
import { THREE, V, clamp, lerp, rnd, sst, TOP, sfx, KIND, K, S, T, R, L, W, P, BY, items, item, drop, inside, pots, litres, toLv, dlOf, addLiquid, spillAt, steam, spray, stream, hTo, tTo, setTool, take, put, glide, rest, both, holdIn, release, spill, hoverAt, pinchAt, hand, view, shot, body, onTable, facing, cutBody, place, reshape, fires, spots, SPOUT, RATE, relook, toQ } from './engine.js';
import './wok.js';
import { foodMat, noise } from './food.js';
import { level } from './sound.js';
import { tapSet } from './suds.js';
K.v.kef.left = K.v.kef.full = 1; K.v.mil.left = K.v.mil.full = .5;
import { note, LOG, UI, cur, lad, enter, exit, leave, near, push, stow, freeL, KN, NAME, potOf, vessel, isBottle, toPulp, said, rimAt, crouch, fLook, under, toSink, takeLadle } from './lesson.js';
const X = K.v, st = pots.stock, so = pots.soup, mx = pots.mix, se = pots.serve, LID = K.lid, hyp = Math.hypot, E = new THREE.Euler(), Q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), v1 = V();
const lin = c => ((c + .055) / 1.055) ** 2.4, L3 = (...a) => a.map(lin);
export const VEG = ['bsh', 'beet', 'cuc', 'spo', 'dil'];

/* ---------- the pressure cooker ---------- */
/** on: the lid sits on the pot. lock 0..1. P 0..1 is the pressure, t the seconds it has cooked under it */
export const PC = { on: false, lock: 0, P: 0, vent: 0, t: 0, held: false, ready: false, scorch: 0 };
const REST = [V(-.655, TOP + .1295, -.905), new THREE.Quaternion().setFromEuler(new THREE.Euler(1.33, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), .42))], turnOf = () => K.cooker.turn + (1 - PC.lock) * .60, seat = () => V(st.v.x, st.v.y + st.v.h + .0015, st.v.z);
/** the grip on the long handle, in the world */
const grip = (o = V(), f = .205) => o.set(f, .024, 0).applyQuaternion(LID.g.quaternion).add(LID.g.position);
const byHandle = (h, dy = .006) => hoverAt(h, grip(v1), dy);
function sitLid() { if (PC.held) return; if (PC.on) { LID.g.position.copy(seat()); LID.g.quaternion.setFromAxisAngle(V(0, 1, 0), turnOf()); } else { LID.g.position.copy(REST[0]); LID.g.quaternion.copy(REST[1]); } const p = LID.g.position; spots.pclid = Object.assign(spots.pclid, { x: p.x, y: p.y + (PC.on ? .02 : .05), z: p.z, r: PC.on ? .10 : .09, h: .05 }); st.lid = PC.on; }
/** the right hand carries the lid from where it is to p, q */
function* lidTo(p, q, d) { const g = LID.g, p0 = g.position.clone(), q0 = g.quaternion.clone(); PC.held = true; yield* hTo(R, { p: byHandle(R, .030), roll: 0, pitch: .50, yaw: 0, pose: 'reach' }, .45, .03); yield* hTo(R, { p: byHandle(R), pose: 'hold' }, .16); sfx.pick(); yield* glide(d, e => { g.position.lerpVectors(p0, p, e); g.position.y += Math.sin(e * 3.14) * .10; g.position.z += Math.sin(e * 3.14) * .10; g.quaternion.slerpQuaternions(q0, q, e); R.p.copy(byHandle(R)); }); }
function* lidOn() { PC.lock = 0; yield* lidTo(seat(), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turnOf()), .95); PC.on = true; PC.held = false; sitLid(); sfx.set(); sfx.tink(); }
function* lidOff() { PC.on = false; st.lid = false; if (st.T > 70) for (let i = 0; i < 9; i++) steam(st.x + rnd(-.07, .07), st.v.y + st.v.h, st.z + rnd(-.07, .07), 1.4); yield* lidTo(REST[0].clone(), REST[1], 1.0); PC.held = false; sitLid(); sfx.set(); R.idle = true; }
const freeR = function* () { if (R.tool || S.full) yield* stow(); };
/** close to the lid: hold the handle to turn it, click to lift it, hold the valve to let the steam out */
function* lidMode() {
  yield* freeR(); if (R.held.length) return note('Your right hand is full. Put that down first.'); near('stock'); body.x = st.x + .14; if (!PC.on) { yield* lidOn(); LOG.lidOn = true; }
  enter('pclid', 'Step back'); const y = st.v.y + st.v.h; shot(V(st.x + .10, y + .33, st.z + .33), V(st.x + .045, y - .015, st.z + .035), 46, .4); let dir = 0, dn = 0, done = false, wob = 0, off = false;
  for (;;) {
    const dt = yield, p = onTable(y + .02), vx = hyp(p.x - st.x, p.z - st.z), onV = vx < .055 && PC.lock >= 1 && PC.P > .02, onL = vx < .34; if (leave(() => onL)) break;
    const up = PC.P > .03; UI.prog = PC.P > .01 ? PC.P : -1; UI.hint = PC.lock < 1 ? dir > 0 ? 'Turning until it locks' : 'Hold to turn the lid until it locks. Click to lift it off' : up ? onV ? 'Hold the valve up to let the steam out' : 'The red pin is up: there is pressure inside. Hold the valve in the middle to let it out' : st.knob ? 'Locked. The red pin comes up when there is pressure' : 'Locked. Hold to turn it open';
    if (S.press) dn += dt; const tap = !S.press && dn > 0 && dn < .24 && !done; if (!S.press) { if (tap && !onV) { if (PC.lock < .5) { off = true; break; } if (up) { sfx.click(); wob = 1; note('It will not open while the red pin is up. That lock is there so the steam cannot reach your face. Turn the heat off and wait, or hold the valve.'); } else note('Hold the button to turn the lid.'); } dn = 0; dir = 0; done = false; }
    if (S.press && dn > .20 && !done) {
      if (onV) { PC.vent = 1; const c = V(st.x + .030, y + .070, st.z + .055); R.idle = R.carry = false; R.h.pose = 'pinchW'; R.roll = -.35; R.pitch = .35; R.yaw = .2; pinchAt(R, V(st.x + .006, y + .058, st.z + .010), undefined); void c; if (PC.P <= .02) { note('All the steam is out. The pin has dropped and the lid turns.'); done = true; } }
      else if (up) { wob = Math.max(wob, .6); if (!LOG.lidTry) { LOG.lidTry = 1; note('It will not turn while the red pin is up. Let the pressure drop first.'); sfx.click(); } }
      else { dir ||= PC.lock < .5 ? 1 : -1; const l0 = PC.lock; PC.lock = clamp(PC.lock + dir * dt / .75); if (l0 !== PC.lock && (PC.lock === 1 || PC.lock === 0)) { done = true; sfx.click(); sfx.set(); if (PC.lock === 1) { LOG.locked = true; note(st.on && litres(st) > .2 ? 'Locked. High heat until it hisses, then turn it low.' : 'Locked, but there is hardly any water in it. Without water it burns instead of building steam.', !(st.on && litres(st) > .2)); } else note('Unlocked. Click to lift the lid off.'); } }
    }
    wob = Math.max(0, wob - dt * 2.2); sitLid(); if (wob) LID.g.rotateY(Math.sin(S.T * 46) * .018 * wob); if (!(S.press && onV)) { if (R.idle || R.h.pose !== 'hold') { R.idle = R.carry = false; R.h.pose = 'hold'; } const k = 1 - Math.exp(-dt * 12); R.roll = lerp(R.roll, 0, k); R.pitch = lerp(R.pitch, .50, k); R.yaw = lerp(R.yaw, 0, k); R.p.lerp(byHandle(R), k); }
  }
  UI.prog = -1; exit(); if (off) { yield* lidOff(); } R.idle = true; shot(null);
}
/** pressure, water, scorching. fd is cooking time, dt real time */
function cooker(dt, fd) {
  const w = litres(st), h = st.knob, sealed = PC.on && PC.lock >= 1; if (sealed && h && st.on && !st.dry && st.T > 97 && w > .03) PC.P = Math.min(1, PC.P + fd / 95 * (.30 + .70 * h) * (h < .7 && PC.P > .9 ? 0 : 1)); else if (PC.P > 0 && !(sealed && h)) PC.P = Math.max(0, PC.P - fd / 540); if (PC.P > .9 && sealed) PC.t += fd; if (sealed && h && h < .7 && PC.P > .9) PC.P = Math.max(.92, PC.P - fd / 4000);
  if (PC.vent > 0) { PC.vent = Math.max(0, PC.vent - dt * 5); PC.P = Math.max(0, PC.P - dt / 3.4); for (let i = 0; i < 2; i++) if (rnd() < dt * 34 * PC.P + .1) steam(st.x + rnd(-.004, .004), st.v.y + st.v.h + .065 + rnd(.10), st.z + rnd(-.004, .004), 1.3, i > 0); }
  if (st.on && !st.dry && st.T > 97 && h) { const e = (sealed ? PC.P > .95 && h > .7 ? .42 : .10 : PC.on ? .16 : .30) / 900 * fd; if (w > .012) st.lv -= toLv(st, 0) - toLv(st, -Math.min(e, w)); if (w < .06) { PC.scorch = Math.min(1, PC.scorch + fd / 240); if (PC.scorch > .15 && !LOG.scorch) { LOG.scorch = 1; note('Smells burnt: the pot has boiled dry. Heat off. When the pin drops, open it, add 300 ml of water and carry on.', true); } } }
  const jet = sealed && PC.P > .95 && h; if (jet && rnd() < dt * (h > .7 ? 26 : 7)) steam(st.x + rnd(-.003, .003), st.v.y + st.v.h + .070, st.z + rnd(-.003, .003), h > .7 ? .9 : .45, true); else if (PC.on && PC.lock < 1 && st.T > 90 && rnd() < dt * 5 * st.boil) { const a = rnd(6.28); steam(st.x + Math.cos(a) * .125, st.v.y + st.v.h, st.z + Math.sin(a) * .125, .7); } level('hiss', PC.vent > 0 ? .16 * PC.P + .02 : jet ? h > .7 ? .055 : .014 : 0);
  LID.w.rotation.z = jet ? Math.sin(S.T * 31) * .05 * h : 0; LID.w.position.y = .029 + (PC.vent > 0 ? .006 : 0) + (jet ? .0015 * h : 0); LID.pin.position.y = .0225 + .0085 * sst(.02, .22, PC.P);
}

/* ---------- skins ---------- */
const SKIN = { beet: L3(.34, .11, .15), tat: L3(.66, .50, .31), egg: L3(.87, .67, .50) }, gone = b => b.parts[0]?.A[0] || 0;
export const isWhole = b => !b.cutUp, peeled = b => gone(b) > .85;
const upTo = (h, c, off) => { pinchAt(h, c, off); pinchAt(h, c, off); };
/** both hands: the left one holds it, the thumb of the right one rubs the skin off over the bowl of peelings */
function* peelMode(H) {
  let b = H.held[0]; const v = X.peeled, egg = b.kind === 'egg'; if (H === R) { if (L.held.length) return note('Peeling takes both hands. Put the other thing down first.'); yield* freeL(); yield* both(hTo(R, { p: V(v.x + .05, v.y + .20, v.z + .10) }, .4), hTo(L, { p: V(v.x - .05, v.y + .20, v.z + .10), roll: 0, pitch: .3, pose: 'reach' }, .4)); R.held.length = 0; R.pin = R.wrap = R.carry = false; holdIn(L, b); R.idle = true; } else { if (R.held.length) return note('Peeling takes both hands. Put the other thing down first.'); yield* freeR(); }
  enter('peeled', 'Stop peeling'); body.x = v.x + .03; const C = V(v.x, v.y + v.h + .085, v.z + .055); shot(V(C.x + .01, C.y + .19, C.z + .23), V(C.x, C.y - .015, C.z - .005), 38, .5); /* the left hand turns palm up and the food lies in it */ let sq = 0; const seat = () => { const s = b.slot || [0, -.05, -.066]; return v1.set(s[0] * L.side, s[1], s[2]).applyQuaternion(L.q).negate().add(C).addScaledVector(V(0, -.050, -.02), sq); }; { const p0 = L.p.clone(), r0 = L.roll, t0 = L.pitch, y0 = L.yaw; L.idle = L.carry = false; yield* glide(.55, e => { L.roll = lerp(r0, -2.55, e); L.pitch = lerp(t0, .10, e); L.yaw = lerp(y0, -.15, e); L.p.lerpVectors(p0, seat().clone(), e); }); }
  let sh = null; const raw = egg && b.cook < .45, cool = (b.hot || 0) < .4, ck = b.cook;
  if (egg) { for (let i = 0; i < 2; i++) { yield* glide(.13, e => { sq = e; L.p.copy(seat()); }); sfx.crack(); yield* glide(.16, e => { sq = 1 - e; L.p.copy(seat()); }); }
    if (raw) { L.held.length = 0; L.wrap = L.pin = L.carry = false; const p = [...b.p]; drop(b); item('egr', p[0], p[1] - .02, p[2], [0, 0, ck * .6, rnd()]); for (let i = 0; i < 2; i++) item('esh', p[0] + (i - .5) * .03, p[1], p[2], [0, .5, 0, rnd()]); note(`Still raw inside: that egg had ${Math.round(ck * 10)} minutes. The next one needs 9 to 10 in boiling water.`, true); exit(); L.idle = true; shot(null); return; }
    L.held.length = 0; const n = item('heg', ...b.p, [cool ? 0 : 1, 1, ck, b.parts[0].A[3]], [...b.q]); sh = item('egp', ...b.p, [.02, 0, ck, b.parts[0].A[3]], [...b.q]); n.cook = ck; n.hot = b.hot; drop(b); b = n; sh.held = sh.ghost = true; holdIn(L, b); }
  let pr = egg ? .02 : gone(b), ph = 0, acc = 0, ok = false; const A = () => sh ? sh.parts[0].A : b.parts[0].A, need = b.kind === 'beet' ? .72 : .70, R_ = b.kind === 'heg' ? .021 : b.R * .82;
  const base = () => V(b.p[0] + R_ * .74, b.p[1] + R_ * .58, b.p[2] + R_ * .30); R.roll = -.95; R.pitch = .30; R.yaw = .25; { const h0 = R.p.clone(); R.idle = false; R.h.pose = 'pinchW'; upTo(R, base()); const h1 = R.p.clone(); R.p.copy(h0); yield* hTo(R, { p: h1, roll: -.95, pitch: .30, yaw: .25, pose: 'pinchW' }, .4, .02); }
  for (;;) {
    const dt = yield, m = facing(C); L.p.copy(seat()); if (leave(() => hyp(m.x - C.x, m.y - C.y) < .14)) break; S.click = false; const soft = egg || ck >= need, secs = egg ? cool ? 2.6 : 6 : ck >= need ? b.kind === 'beet' ? 2.6 : 3.2 : ck > .45 ? 11 : 26;
    UI.hint = pr >= 1 ? 'Clean' : egg ? cool ? 'Hold and roll the shell off' : 'The shell sticks, because the egg never cooled in cold water' : soft ? 'Hold and rub. The skin slips off in your fingers' : 'The skin holds on. It is not cooked enough to slip'; UI.prog = pr;
    if (S.press && pr < 1) { const d = push(dt, secs); pr = Math.min(1, pr + d); acc += d; ph += dt * 11; if (rnd() < dt * 5) sfx.leaf(); while (acc > (egg ? .10 : .125)) { acc -= egg ? .10 : .125; const k = item('skn', b.p[0] + rnd(-.015, .015), b.p[1] + rnd(-.01, .012), b.p[2] + .012, [0, 1, 0, rnd()]); if (!k.gone) { k.parts[0].o = SKIN[egg ? 'egg' : b.kind].map(c => c * rnd(.8, 1.15)); k.v = [rnd(-.06, .06), -.05, rnd(-.02, .05)]; } } if (!soft && !LOG.tight) { LOG.tight = 1; note(b.kind === 'beet' ? 'It fights you: the beetroot is still hard. Lid back on, 4 more minutes under pressure, and the skin will slide off.' : 'The potato is not done. A few more minutes in the water and the skin comes off by itself.', true); } }
    const a = A(); a[0] = pr; b.dirty = true; if (sh) { sh.p = [...b.p]; sh.q = [...b.q]; sh.dirty = true; } const w = S.press && pr < 1 ? 1 : 0; upTo(R, base().add(V(Math.sin(ph) * .011 * w, -Math.abs(Math.cos(ph)) * .002 * w, Math.sin(ph * .5) * .008 * w)));
    if (pr >= 1 && !ok) { ok = true; sfx.good(); yield* rest(.25); break; }
  }
  if (sh) { if (pr < .85) { note('Bits of shell are still on it.'); } drop(sh); } if (pr > .85) b.parts[0].A[0] = egg ? cool ? 0 : 1 : 1; b.skin = pr; UI.prog = -1; exit(); R.idle = true; { const r0 = L.roll, p0 = L.pitch, y0 = L.yaw; L.held.length = 0; holdIn(L, b); const r1 = L.roll, p1 = L.pitch; L.roll = r0; L.pitch = p0; L.yaw = y0; yield* hTo(L, { roll: r1, pitch: p1, yaw: 0 }, .32); } L.carry = true; L.from = 'peeled'; L.takes = false; shot(null);
}

/* ---------- grater ---------- */
/** the left hand holds the grater over the bowl, the right one rubs the beetroot down along it */
function* grateMode(H) {
  let b = H.held[0]; const v = X.grb, g = T.grater; if (v.lift) return note('Put the green-rimmed bowl on the table first.'); if (H.held.length > 1) return note('One at a time.');
  if (H === L) { if (R.held.length) return note('Grating takes both hands. Put the other thing down first.'); yield* freeR(); yield* both(hTo(L, { p: V(v.x - .04, v.y + .22, v.z + .12) }, .4), hTo(R, { p: V(v.x + .06, v.y + .22, v.z + .12), roll: 0, pitch: .3, pose: 'reach' }, .4)); L.held.length = 0; L.pin = L.wrap = L.carry = false; holdIn(R, b); L.idle = true; } else yield* freeL();
  enter('grb', 'Stop grating'); body.x = v.x + .02; const sl = -.52, C = V(v.x + .012, v.y + v.h + .040, v.z + .004), al = V(Math.cos(sl), Math.sin(sl), 0), nr = V(-Math.sin(sl), Math.cos(sl), 0); shot(V(v.x + .05, v.y + v.h + .30, v.z + .30), V(v.x + .005, v.y + v.h + .030, v.z), 41, .5); yield* take(L, g, .35); yield* tTo(g, C, [0, 0, sl], .5, .05);
  let f = b.R * .97, ph = 0, u = -.8, up = 0, dug = 0, end = false; const at = (u_, lift) => C.clone().addScaledVector(al, u_ * .042).addScaledVector(nr, f + .003 + lift), move = (p, k) => { const o = v1.copy(R.p).sub(V(...b.p)); R.p.lerp(p.add(o), k); };
  yield* hTo(R, { roll: -.10, pitch: .42, yaw: 0, pose: 'hold' }, .25);
  for (;;) {
    const dt = yield, m = onTable(v.y + v.h + .03); if (leave(() => hyp(m.x - v.x, m.z - v.z) < .20)) break; S.click = false; const hard = b.cook < .6, on = S.press && !end; UI.hint = end ? '' : hard ? 'Hold to grate. Raw beetroot is hard work' : 'Hold to grate, in long strokes'; const amt = b.amt ?? 1; UI.prog = 1 - amt;
    if (on || Math.abs(Math.sin(ph)) > .1) ph += dt * (hard ? 6.5 : 8.5); const s0 = u; u = -Math.cos(ph) * .95; const dn = u > s0 && on; up += ((dn ? 0 : .006) - up) * Math.min(1, dt * 14); if (dn && s0 < -.6 && u >= -.6) sfx.scrub(); if (dn) dug += dt * (hard ? .010 : .021) * (1 + Math.min(1, S.move * .01)); move(at(u, up), 1 - Math.exp(-dt * 22)); const wob = dn ? Math.sin(ph * 5) * .0006 : 0; setTool(g, C.clone().add(V(0, wob, 0)), [0, 0, sl]);
    if (dug > .0050) { const n = nr.clone().multiplyScalar(-1), d = n.dot(V(...b.p)) + f - dug, a0 = amt, k = cutBody(b, n.toArray(), d); if (k) { dug = 0; const [keep, slab] = k, a1 = keep.amt; drop(slab); R.held.length = 0; b = keep; b.skin = b.skin ?? gone(b); f = d - n.dot(V(...b.p)); holdIn(R, b); R.h.pose = 'hold'; const da = a0 - a1, sk = b.parts[0].A[0] < .6; LOG.grated = (LOG.grated || 0) + da; if (sk) LOG.skinIn = (LOG.skinIn || 0) + da; owed += da * 9; } else if (dug > .012) end = true; }
    while (owed >= 1) { owed -= 1; const c = C.clone().addScaledVector(al, rnd(-.03, .04)).addScaledVector(nr, -.016), q = item('bsh', c.x, c.y, c.z + rnd(-.03, .03), [0, 1, 1, rnd()]); if (!q.gone) { q.amt = 1 / 9; q.cook = b.cook; q.raw = b.cook < .55; q.v = [.05, -.2, rnd(-.05, .05)]; } }
    if ((b.amt ?? 1) < .085) end = true; if (end && !S.press) { note('Stop there. The last bit is for the cook, not for your knuckles.'); break; } if (end && (b.amt ?? 1) < .085) break;
  }
  if ((b.amt ?? 1) < .12) { R.held.length = 0; R.pin = R.wrap = R.carry = false; drop(b); R.idle = true; LOG.nGrated = (LOG.nGrated || 0) + 1; } else { R.carry = true; R.from = 'grb'; R.takes = false; } UI.prog = -1; exit(); yield* put(L, .45); shot(null);
} let owed = 0;

/* ---------- masher ---------- */
const mashIn = v => inside(v, b => b.kind === 'msh'), lev = v => v.mash_ ||= { but: 0, mil: 0, salt: 0, over: 0 };
/** 0 whole, .4 crushed, 1 smooth */
export const mashed = v => { const l = inside(v, b => b.kind === 'msh' || b.kind === 'tat'); let q = 0, w = 0; for (const b of l) { const a = b.kind === 'tat' ? 6 * (b.amt ?? 1) : 1; w += a; q += a * (b.kind === 'tat' ? 0 : .35 + .65 * b.parts[0].A[0]); } return w ? q / w : 0; };
function squash(v, x, z) {
  let n = 0; const M = lev(v), wet = clamp(M.but * .16 + M.mil * 4.5); for (const b of [...inside(v)]) {
    const d = hyp(b.p[0] - x, b.p[2] - z) - Math.min(b.R, .028); if (d > .036) continue; n++; b.wake(); const k = b.kind;
    if (k === 'tat') { if (b.cook < .55) { b.v[0] += (b.p[0] - x) * 6; b.v[2] += (b.p[2] - z) * 6; b.v[1] += .25; if (!LOG.hardTat) { LOG.hardTat = 1; note('Still hard. Put them back in the water for 8 more minutes.', true); } continue; } const am = b.amt ?? 1; b.prs = (b.prs || 0) + 1; if (gone(b) < .5) { const c = item('skn', b.p[0], b.p[1] + .01, b.p[2], [0, .6, 0, rnd()]); if (!c.gone) c.parts[0].o = [...SKIN.tat]; LOG.skinMash = (LOG.skinMash || 0) + 1; } if (b.prs < (b.cook < .75 ? 5 : 2) && am > .2) { b.parts[0].A[0] = 1 + .45 * Math.min(1, b.prs / 2); b.dirty = true; continue; } const m = Math.max(1, Math.round(6 * am)), p = [...b.p], ck = b.cook, ht = b.hot || 0; drop(b); for (let i = 0; i < m; i++) { const a = i * 2.4, r = .012 * Math.sqrt(i), c = item('msh', p[0] + Math.cos(a) * r, p[1] + .004 * (i % 2), p[2] + Math.sin(a) * r, [0, 0, 1, rnd()]); if (c.gone) break; c.amt = am / m; c.hot = ht; c.cook = 1; c.lumpy = ck < .78; c.mu = 1.0; c.v = [Math.cos(a) * .12, .05, Math.sin(a) * .12]; } }
    else if (k === 'msh') { const A = b.parts[0].A, top = b.lumpy ? .45 : .50 + .50 * clamp(wet / .45); if (A[0] < top) A[0] = Math.min(top, A[0] + (.055 + .07 * wet) * rnd(.6, 1.3)); else if (top > .97) M.over += .06; b.v[0] += (b.p[0] - x) * 1.6 + rnd(-.03, .03); b.v[2] += (b.p[2] - z) * 1.6 + rnd(-.03, .03); b.v[1] += .03; b.dirty = true; }
    else if (k === 'but') { b.cook = Math.min(1, b.cook + .12); b.parts[0].A[2] = b.cook; b.dirty = true; } else if (k !== 'pul' && k !== 'slt' && k !== 'blp' && k !== 'egg' && k !== 'skn' && k !== 'crm') { b.prs = (b.prs || 0) + 1; if (b.prs > 2) toPulp(b); }
  } if (n) sfx.squeeze(); else { sfx.click(); S.shake = .1; } if (M.over > 14 && !LOG.glue) { LOG.glue = 1; note('Stop now. Potatoes that are worked too long turn to glue.', true); }
}
/** the spoonfuls close up into one soft heap: a sheet over the floor of the bowl that rises over all of them, with the marks of the masher in it */
const sheet = v => {
  const prof = v.prof?.length > 1 ? v.prof : [[0, .004], [v.r * .7, .005], [v.r, v.h]], flo = r => { for (let i = 1; i < prof.length; i++) if (r <= prof[i][0] && prof[i][0] > prof[i - 1][0]) return lerp(prof[i - 1][1], prof[i][1], clamp((r - prof[i - 1][0]) / (prof[i][0] - prof[i - 1][0]))); return prof.at(-1)[1]; };
  const NR = 46, NA = 96, N = NR * NA + 1, RM = v.r * .93, g = new THREE.BufferGeometry(), p = new Float32Array(N * 3), am = new Float32Array(N * 2), F = new Float32Array(N), n1 = new Float32Array(N), n2 = new Float32Array(N), I = []; for (let i = 0; i < NR; i++) for (let j = 0; j < NA; j++) { const k = i * NA + j + 1, r = RM * (i + 1) / NR, a = (j + i % 2 * .5) / NA * 6.28318; p[k * 3] = Math.cos(a) * r; p[k * 3 + 2] = Math.sin(a) * r; F[k] = flo(r); if (i < NR - 1) { const e = i * NA + (j + 1) % NA + 1, u = k + NA, w = e + NA; if (i % 2) I.push(k, w, u, k, e, w); else I.push(k, e, u, e, w, u); } } for (let j = 0; j < NA; j++) I.push(0, (j + 1) % NA + 1, j + 1); F[0] = flo(0);
  for (let i = 0; i < N; i++) { const x = p[i * 3], z = p[i * 3 + 2]; n1[i] = noise(x * 95 + 9, 3.1, z * 95 + 9) - .5; n2[i] = noise(x * 260 + 4, 7.7, z * 260 + 4) - .5; } g.setIndex(I); for (const [n, a, k] of [['position', p, 3], ['aM', am, 2], ['normal', new Float32Array(N * 3), 3]]) { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, b); }
  const m = new THREE.Mesh(g, foodMat(KIND.msh.body, {}, { ...KIND.msh.opts, side: THREE.DoubleSide }, 'vA=vec4(aM,1.,.31); vR=0.;', undefined, '', 'attribute vec2 aM;')); m.frustumCulled = false; m.receiveShadow = true; m.castShadow = true; m.visible = false; v.g.add(m); let was = -1; const mk = []; let on = [];
  const show = (b, s) => { const A = b.parts[0]?.A; if (A && A[2] !== s) { A[2] = s; b.dirty = true; } };
  return { hit: (x, z) => { mk.push([x - v.x, z - v.z, rnd(6.28)]); if (mk.length > 7) mk.shift(); }, step(l, tilted) {
    for (const b of on) if (b.held || b.gone || !l.includes(b)) show(b, 1); on = []; if (tilted || l.length < 3) { for (const b of l) show(b, 1); m.visible = false; was = -1; if (!l.length) mk.length = 0; return; } let sig = l.length * 7 + mk.length; for (const b of l) { sig += (b.p[0] - v.x) * 911 + (b.p[1] - v.y) * 577 + (b.p[2] - v.z) * 733 + b.parts[0].A[0] * 13 + b.parts[0].A[1] * 5; show(b, 0); on.push(b); } m.visible = true; if (Math.abs(sig - was) < .02) return; was = sig;
    const B = l.map(b => { const A = b.parts[0].A; return [b.p[0] - v.x, b.p[1] - v.y + .006, b.p[2] - v.z, .0225 + .004 * A[1], A[0], A[1]]; }), mx_ = B.reduce((a, q) => a + q[4], 0) / B.length, k = lerp(.0021, .0056, mx_), am1 = lerp(.0062, .0030, mx_), am2 = lerp(.0030, .0004, mx_);
    for (let i = 0; i < N; i++) { const x = p[i * 3], z = p[i * 3 + 2]; let w = 0, sx = 0, sy = 0; for (const q of B) { const dx = x - q[0], dz = z - q[2], d = (dx * dx + dz * dz) / (q[3] * q[3]); if (d > 2.8) continue; const e = Math.exp((q[1] + .011 * (.75 - d) - .02) / k); w += e; sx += e * q[4]; sy += e * q[5]; } let y = w > 1e-9 ? .02 + k * Math.log(w) + n1[i] * am1 + n2[i] * am2 : -1; for (const [hx, hz, a] of mk) { const dx = x - hx, dz = z - hz, d = (dx * dx + dz * dz) / .0011; if (d < 1.6) y -= .0032 * Math.exp(-d * d) * (.5 + .5 * Math.sin((dx * Math.cos(a) + dz * Math.sin(a)) * 640)); } p[i * 3 + 1] = Math.max(F[i] - .0016, Math.min(y, F[i] + .06)); am[i * 2] = w ? sx / w : mx_; am[i * 2 + 1] = w ? sy / w : 0; }
    g.attributes.position.needsUpdate = g.attributes.aM.needsUpdate = true; g.computeVertexNormals(); } };
};
const sheets = () => { for (const v of Object.values(K.all)) { if (!v.c || !v.g || v === K.board || v === K.stone || v === K.tray || v.name === 'bin') continue; const l = v.lift && v !== R.ves && v !== L.ves && S.carry !== v.name ? [] : inside(v, b => b.kind === 'msh' && !b.held); if (!l.length && !v.mashS) continue; if (l.length > 2) v.mashS ||= sheet(v); v.mashS?.step(l, v.g.quaternion.w < .9990); } };
function* mashMode(v) {
  if (R.tool !== T.masher) { yield* freeR(); if (R.held.length) return note('Your right hand is full.'); yield* take(R, T.masher, .35); } if (v.lift) return; enter(v.name, 'Put the masher down'); near(v.name); body.x = clamp(v.x - .04, -1.5, 1.4); shot(V(v.x + .02, v.y + v.h + .30, v.z + .235), V(v.x, v.y + .035, v.z), 41, .5); const ry = v.y + .012, hold = !L.tool && !L.held.length && !L.ves; if (hold) { yield* hTo(L, { p: V(v.x, v.y, v.z).add(rimAt(v, -1)), roll: -.9, pitch: .2, yaw: 0, pose: 'hold' }, .35); L.free = true; L.fq.copy(L.q); }
  let ph = 0, y = .07, hit = false; const c = V(v.x, ry + .10, v.z), g = c.clone(); yield* tTo(T.masher, c, [0, 0, -.10], .35, .02);
  for (;;) {
    const dt = yield, m = onTable(v.y + .03), dx = m.x - v.x, dz = m.z - v.z, d = hyp(dx, dz), lim = Math.max(.01, v.r * .82 - .040), k = d > lim ? lim / d : 1; if (leave(() => d < v.r + .06)) break; S.click = false; const q = mashed(v), l = inside(v, b => b.kind === 'tat' || b.kind === 'msh'), M = lev(v), any = inside(v).length;
    UI.hint = !any ? 'Nothing in here to mash' : !l.length ? 'Hold to press' : l.some(b => b.kind === 'tat') ? 'Hold to press down. Move over the pieces that are still whole' : q < .60 && M.mil < .04 ? 'Crushed. Now butter first, then hot milk, and mash again' : q < .9 ? 'Getting creamy. Go round the edge too' : 'Smooth and creamy. Stop here'; UI.prog = l.length ? q : -1;
    if (S.press && d < v.r + .04 || ph > 0) { ph += dt / .60; const u = ph % 1; y = u < .5 ? .075 * Math.sin(u * 3.14) : .075 * (1 - ((u - .5) / .2) ** 2); if (u > .7) { y = 0; if (!hit) { hit = true; squash(v, g.x, g.z); v.mashS?.hit(g.x, g.z); } } if (ph >= 1) { ph = 0; hit = false; } } else y += (.06 - y) * Math.min(1, dt * 6);
    g.x += (v.x + dx * k - g.x) * Math.min(1, dt * (y > .01 ? 10 : 2)); g.z += (v.z + dz * k - g.z) * Math.min(1, dt * (y > .01 ? 10 : 2)); let bed = 0; for (const b of l) if (hyp(b.p[0] - g.x, b.p[2] - g.z) < .036) bed = Math.max(bed, (b.p[1] - v.y) * (b.kind === 'tat' ? .9 : .55)); c.set(g.x, ry + y + Math.min(.05, bed), g.z); setTool(T.masher, c, [-(g.z - v.z) * 2.2, 0, -.10 + (g.x - v.x) * 2.2]);
  }
  if (hold) { L.free = false; L.idle = true; } UI.prog = -1; exit(); yield* tTo(T.masher, V(v.x, v.y + v.h + .16, v.z), [0, 0, -.1], .25); yield* put(R); shot(null);
}
/** butter melts into hot mash, milk loosens it, salt goes in. Every spoonful remembers what it got */
function mashStep(dt) {
  for (const v of Object.values(K.all)) { if (!v.c || v.lift || pots[v.name]?.on) continue; const l = mashIn(v), tt = inside(v, b => b.kind === 'tat'); if (!l.length && !tt.length) { if (v.mash_ && !inside(v).length) v.mash_ = null; continue; } if (!v.mash_ && l.some(b => b.but !== undefined)) { const a = k => l.reduce((q, b) => q + (b[k] || 0), 0) / l.length; v.mash_ = { but: a('but'), mil: a('mil'), salt: a('sl'), over: 0 }; } const M = lev(v), hot = Math.max(...[...l, ...tt].map(b => b.hot || 0));
    for (const b of inside(v)) { if (b.kind === 'but' && l.length) { b.cook = Math.min(1.02, b.cook + dt * (.02 + .10 * hot)); b.parts[0].A[2] = b.cook; b.dirty = true; if (b.cook > 1) { M.but += b.amt ?? 1; drop(b); } } else if ((b.kind === 'slt' || b.kind === 'blp') && b.p[1] < v.y + v.h + .03) { b.rest_ = (b.rest_ || 0) + dt; if (b.rest_ > .7) { if (b.kind === 'slt') M.salt += b.amt ?? 1; drop(b); } } }
    const y = clamp(M.but * .16 + M.mil * 4.5); for (const b of l) { const A = b.parts[0].A; if (Math.abs(A[1] - y) > .01) { A[1] += (y - A[1]) * Math.min(1, dt * .8); b.dirty = true; } b.but = M.but; b.mil = M.mil; b.sl = M.salt; } if (M.mil > .24 && !LOG.wetMash) { LOG.wetMash = 1; note('That is a lot of milk: the mash is getting runny. Mash in another boiled potato to thicken it.', true); }
  }
}

/* ---------- the fridge ---------- */
const FR = K.fridge, IN = () => V(FR.x + .02, .515, -.44);
/** carry the big bowl with both hands, with everything in it, along a path */
function rider(v) { const l = inside(v), o = l.map(b => [b.p[0] - v.x, b.p[1] - v.y, b.p[2] - v.z]); l.forEach(b => { b.held = b.ghost = true; }); return { l, to(x, y, z) { place(v, x, y, z, 0, true); l.forEach((b, i) => { b.p = [x + o[i][0], y + o[i][1], z + o[i][2]]; b.v.fill(0); b.w.fill(0); b.dirty = true; }); }, free() { l.forEach(b => { b.held = b.ghost = false; b.v.fill(0); b.w.fill(0); b.sleep = false; }); } }; }
const onRim = (v, x, y, z) => { L.p.copy(rimAt(v, -1)).add(v1.set(x, y, z)); R.p.copy(rimAt(v, 1)).add(v1); };
function* path(v, r, pts, d) { for (let i = 1; i < pts.length; i++) yield* glide(d[i - 1], e => { const p = v1.lerpVectors(pts[i - 1], pts[i], e).clone(); r.to(p.x, p.y, p.z); onRim(v, p.x, p.y, p.z); }); }
const door = (a, b, d) => glide(d, e => { FR.door.rotation.y = lerp(a, b, e); }), topRow = on => FR.tubs.forEach((t, i) => { if (i < 3 && !t.v) t.g.visible = on; });
function* grabRims(v) { const at = V(v.x, v.y, v.z); yield* both(hTo(R, { p: rimAt(v, 1).add(at), roll: -.9, pitch: .2, yaw: 0, pose: 'hold' }, .35), hTo(L, { p: rimAt(v, -1).add(at), roll: -.9, pitch: .2, yaw: 0, pose: 'hold' }, .35)); R.free = L.free = true; R.fq.copy(R.q); L.fq.copy(L.q); sfx.pick(); }
export function* chillIn(v = X.mix) {
  if (hand.n) return note('Put down what you are holding first.'); yield* freeR(); yield* freeL(); const s = pots[v.name]; if (!s?.on) return note('There is nothing in it to chill yet.'); near(v.name); yield* rest(.3); enter('fridge', ''); yield* grabRims(v); const a = V(v.x, v.y, v.z), r = rider(v); v.lift = true; const o = IN(); FR.inn.visible = true; topRow(false); go2(); yield* both(door(0, 1.95, .7), path(v, r, [a, a.clone().add(V(0, .14, .06)), V(FR.x - .10, TOP + .16, -.05)], [.35, .6])); fLook(); crouch(true); yield* path(v, r, [V(FR.x - .10, TOP + .16, -.05), V(FR.x - .04, .64, .02), o], [.55, .6]); sfx.set(); R.free = L.free = false; R.idle = L.idle = true; yield* door(1.95, 0, .5); sfx.set(); FR.inn.visible = false; topRow(true); crouch(false); exit(); shot(null);
  S.chill = { v, s, r, t: 0, home: a, T0: s.T }; note('In the fridge. Half an hour lets the colour come out and the dill and salt settle in. Good time for the potatoes.');
}
const go2 = () => { view.walk = null; shot(null); };
export function* chillOut() {
  const c = S.chill, v = c.v; if (hand.n) return note('Put down what you are holding first.'); yield* freeR(); yield* freeL(); body.x = FR.x - .06; enter('fridge', ''); fLook(); crouch(true); yield* rest(.25); FR.inn.visible = true; topRow(false); yield* door(0, 1.95, .55); const o = IN(); yield* grabRims(v); yield* path(v, c.r, [o, V(FR.x - .04, .64, .02), V(FR.x - .10, TOP + .16, -.05)], [.5, .5]); crouch(false); shot(null); yield* both(door(1.95, 0, .5), path(v, c.r, [V(FR.x - .10, TOP + .16, -.05), c.home.clone().add(V(0, .10, .05)), c.home], [.5, .4])); FR.inn.visible = false; topRow(true); sfx.set(); c.r.free(); v.lift = false; R.free = L.free = false; R.idle = L.idle = true; LOG.chilled = Math.max(LOG.chilled || 0, c.t); S.chill = null; exit(); shot(null); relook();
}

/* ---------- small things ---------- */
/** hold food under the running tap */
function* rinse(H) { const was = [S.tc, S.th], hot0 = Math.max(...H.held.map(b => b.hot || 0)); body.x = Math.min(body.x, -1.30); view.walk = null; tapSet(true, false); yield* hTo(H, { p: hoverAt(H, V(SPOUT.x, TOP + .10, SPOUT.z + .004), .012), roll: 0, pitch: .4 }, .55, .04); let t = 0; UI.hint = hot0 > .4 ? 'Cooling it under the tap' : 'Rinsing'; while (t < 1.2 || H.held.some(b => (b.hot || 0) > .15) && t < 5) { const dt = yield; t += dt; H.p.x += Math.sin(t * 9) * .0006; for (const b of H.held) { b.hot = Math.max(0, (b.hot || 0) - dt * .32); b.rinsed = true; for (const p of b.parts) if (p.A[1] < 1) p.A[1] = Math.min(1, p.A[1] + dt * 2); b.dirty = true; } if (rnd() < .5) spray(SPOUT.x + rnd(-.02, .02), TOP + .11, SPOUT.z, 1, .15, [.9, .95, 1]); if (hot0 > .4 && rnd() < dt * 9) steam(SPOUT.x, TOP + .12, SPOUT.z, .9); } tapSet(...was); UI.hint = ''; H.carry = true; }
/** kefir and milk from the bottle. v litres, p where it lands, s the pot there */
export function pourMilk(nm, v, fl, lip, p, s, lq) {
  const bo = K.v[nm]; v = Math.min(v, bo.left); bo.left = Math.max(0, bo.left - v); if (bo.left < .0005) { bo.left = 0; sfx.plop(.4); note(nm === 'kef' ? 'That was the whole litre. If you want more, take the empty bottle to the fridge and swap it.' : 'That was all the milk. The fridge has another bottle.'); }
  if (s === st && PC.on) s = null; const u = s ? null : under(p.x, p.z, X[nm]); stream(lip, V(p.x, s ? s.on ? s.level : s.y0 : u?.c && u !== K.board ? u.y + .02 : TOP, p.z), lq.r * Math.sqrt(fl), lq);
  if (s) { if (s.lv >= s.cap - .0005) { spillAt(s.v.x + s.v.r + .02, s.v.z + rnd(-.05, .06), v * .3, lq); if (rnd() < .1) note('It is running over the edge.', true); return v; } addLiquid(s, toLv(s, v), nm === 'kef' ? { T: 6, kef: 1, milkT: 1 } : { T: 8, milkT: .7 }); if (nm === 'mil' && s === mx) LOG.milkSoup = (LOG.milkSoup || 0) + v; if (rnd() < .7) s.splat(p.x + rnd(-.008, .008), p.z + rnd(-.008, .008), .026, [.34, 0, 0], 1, .10); s.stir = Math.max(s.stir, .40); s.un = Math.min(1, (s.un || 0) + v * 1.4); return v; }
  if (u?.c && u !== K.board && u !== K.tray && u !== K.stone && inside(u, b => b.kind === 'tat' || b.kind === 'msh').length) { const M = lev(u); M.mil += v; if (nm === 'kef') LOG.kefMash = 1; return v; } if (!toSink(p)) { spillAt(p.x, p.z, v, lq); if (!LOG.spillN) { LOG.spillN = 1; note('That is the table. The sponge by the sink wipes it up.'); } } return v;
}
const canGrate = b => b.kind === 'beet' && (b.amt ?? 1) > .25;
export function* held(n, H, k, s, v) {
  const b = H.held[0]; if (n === 'pclid' || n === 'stock' && PC.on) { note(PC.lock >= 1 ? 'The lid is locked. Put that down, then open it.' : 'The lid is on. Lift it off first.'); return true; }
  if (n === 'sink' && ['beet', 'tat', 'egg', 'cuc', 'spo', 'dil', 'heg', 'but'].includes(k)) { yield* rinse(H); return true; } if (n === 'grater') { if (canGrate(b)) yield* grateMode(H); else note(k === 'cuc' ? 'Cut the cucumber with the cleaver. Grated it only turns to water.' : `The grater is for the beetroot. The ${KN[k]} is better cut.`); return true; }
  if (n === 'peeled' && (k === 'egg' || (k === 'beet' || k === 'tat') && !b.cutUp && !peeled(b))) { if ((b.hot || 0) > .5) { note('Too hot to hold for long. Hold it under the cold tap first.'); return true; } yield* peelMode(H); return true; }
  if (k === 'egg') { if (n === 'board') { yield* spill(H, V(K.B.x, BY + .035, K.B.z), .03, .004); return true; } if (s) { near(n); body.x = s.x + .06; yield* hTo(H, { p: hoverAt(H, V(s.x + rnd(-.03, .03), Math.max(s.v.y + .05, s.level + .02), s.z), .02) }, .55, .05); const e = H.held.splice(0); H.pin = H.wrap = H.carry = false; H.h.sc = null; e.forEach(q => release(q, [0, -.05, 0])); if (s.on) s.splash(e[0].p[0], e[0].p[2], .3); H.h.pose = 'reach'; yield* hTo(H, { p: H.p.clone().add(V(0, .08, .05)) }, .3); H.idle = true; return true; } if (v) { yield* spill(H, V(v.x + rnd(-.015, .015), v.y + Math.max(v.h, (v.wy || 0)) + .035, v.z), .03, .004); return true; } }
  if ((k === 'heg' || k === 'dil') && n === 'serve' && se.on) { near(n); shot(V(se.x + .03, sv().y + .30, se.z + .21), V(se.x, sv().y + .05, se.z), 42, .45); const m = onTable(se.level + .01), d = hyp(m.x - se.x, m.z - se.z), q = Math.min(1, .042 / (d || 1)), c = S.byTag ? V(se.x + (k === 'heg' ? inside(sv(), e => e.kind === 'heg').length * .030 - .016 : 0), se.level + .035, se.z) : V(se.x + (m.x - se.x) * q, se.level + .035, se.z + (m.z - se.z) * q); yield* rest(.2); yield* spill(H, c, k === 'dil' ? .06 : .12, k === 'dil' ? .030 : .008); yield* rest(.7); shot(null); return true; }
  if (k === 'msh' && !s && v && n !== H.from) return false; return false;
}
const sv = () => X.serve;
export function* act(n) {
  if (n === 'pclid' || n === 'stock' && PC.on) { if (S.byTag && n === 'pclid' && hand.n && !R.held.length) { yield* freeR(); yield* lidMode(); return true; } if (R.held.length) { note('Your right hand is full. Put that down first.'); return true; } yield* lidMode(); return true; }
  if (R.tool === T.masher && vessel(n) && !isBottle(n) && n !== 'bin') { if (potOf(n)?.on && litres(potOf(n)) > .10) { note('Mashed in the water they turn to soup. Lift them out with the strainer first.', true); return true; } yield* mashMode(X[n]); return true; }
  if (n === 'masher') { if (R.held.length) { note('Your right hand is full.'); return true; } if (R.tool === T.masher) { yield* put(R); return true; } yield* freeR(); yield* take(R, T.masher); yield* tTo(T.masher, V(clamp(body.x + .10, -1.2, 1.2), TOP + .20, -.45), [0, 0, -.1], .35); note('Click a bowl with cooked potatoes.'); return true; }
  if (n === 'grater' && !hand.n) { note('Bring a peeled beetroot here and it goes over the green-rimmed bowl.'); return true; }
  if (n === 'fridge' && !hand.n) { if (S.chill) { yield* chillOut(); return true; } if (S.byTag && /chill|Soup in/i.test(said())) { yield* chillIn(); return true; } }
  if (n === 'mix' && S.byTag && /^Stir/.test(said()) && !lad() && !hand.n) { near('mix'); yield* takeLadle(); note('Hold the button in the bowl to stir.'); return true; } return false;
}
/** first say in what a click means */
export function* click(h) {
  const n = h.n; if (n === 'pclid' || n === 'stock' && PC.on || n === 'grater' || n === 'masher' && !hand.n) { near(n === 'pclid' ? PC.on ? 'stock' : 'soup' : n); if (hand.n) { yield* held(n, hand.h, KIND[hand.h.held[0].kind] ? hand.h.held[0].kind : '', null, null); return true; } return yield* act(n); }
  if (n === 'fridge' && S.chill && !hand.n) { yield* chillOut(); return true; } if (h.it && (h.it.hot || 0) > .5 && !h.it.liq && !R.tool && !L.tool && !hand.n) { note('Too hot to hold. Give it a minute, or drop it in cold water.'); return true; } return false;
}
export function tipName(k) {
  const n = k.n, h = hand.n && hand.h.held[0], t = h && h.kind; if (n === 'pclid' || n === 'stock' && PC.on) return h ? 'The lid is on' : !PC.on ? 'Put the lid on the cooker' : PC.lock < 1 ? 'Turn it to lock, or lift it off' : PC.P > .03 ? 'Under pressure' : 'Open the lid'; if (n === 'grater') return h ? canGrate(h) ? 'Grate it over the bowl' : '' : 'The grater'; if (R.tool === T.masher && n && vessel(n) && n !== 'bin') return `Mash in ${NAME[n]}`; if (n === 'fridge' && S.chill) return 'Take the soup out'; if (n === 'masher' && !h) return 'Take the masher';
  if (h) { if (n === 'sink') return (h.hot || 0) > .4 ? 'Cool it under the tap' : ['beet', 'tat', 'cuc', 'spo', 'dil', 'egg'].includes(t) ? 'Rinse it' : ''; if (n === 'peeled' && (t === 'egg' || (t === 'beet' || t === 'tat') && !h.cutUp && !peeled(h))) return t === 'egg' ? 'Crack it and peel it here' : 'Rub the skin off here'; if (t === 'egg' && potOf(n)) return `Lower the egg into ${NAME[n]}`; if (t === 'egg' && vessel(n)) return `Put the egg in ${NAME[n]}`; } else if (k.it && (k.it.hot || 0) > .5 && !k.it.liq && !R.tool) return 'Too hot to hold'; return undefined;
}

/* ---------- heat ---------- */
const C0 = S.cook, inS = (s, f) => items.filter(b => !b.held && (b.liq?.S === s || hyp(b.p[0] - s.x, b.p[2] - s.z) < s.v.r && b.p[1] > s.v.y - .01 && b.p[1] < s.v.y + s.v.h) && f(b)); export { inS };
const CAN = { egg: 1.7, heg: 1.7, beet: 1.6, tat: 1.6, bsh: 1.3 };
S.cook = {
  item(s, b, dt, fd) {
    if (S.dish !== 'salti') return C0.item(s, b, dt, fd); const k = b.kind; if (k === 'egr' || k === 'egc') return C0.item(s, b, dt, fd);
    if (k === 'slt' || k === 'blp') { if (s.dry) return true; b.melt = (b.melt || 0) + dt * (.7 + Math.abs(s.stir)); if (b.melt > .9) { const l = Math.max(.05, litres(s)); if (k === 'slt') s.salt += .55 * (b.amt ?? 1) / l; else s.pep = (s.pep || 0) + .34 / l; drop(b); } return true; }
    if (k === 'but' && s.T > 34) { b.cook += dt * .1; if (b.cook > 1) { s.addOil(6, .5); drop(b); } return true; }
    if (s.dry) { if (s.T > 110) { b.cook = Math.min(1.7, b.cook + dt * .012); s.burn = Math.min(1, (s.burn || 0) + dt * .02); b.hot = 1; } return true; }
    if (s.T > 70) { const a = b.amt ?? 1, z = a < .95 ? 1 / Math.max(.30, Math.sqrt(a)) : 1; b.cook = Math.min(CAN[k] || 1.02, b.cook + fd * (k === 'egg' ? 1 / 600 : RATE[k] || 1 / 300) * z * (s === st ? 1 + 3 * PC.P : 1) * sst(70, 96, s.T)); b.hot = 1; if (k === 'tat' && b.cook > 1.35 && !LOG.mushTat) { LOG.mushTat = 1; note('The potatoes are falling apart. Lift them out now and let them steam dry.', true); } } return true;
  },
  pot(s, dt, fd) {
    if (S.dish !== 'salti') return C0.pot(s, dt, fd); if (s === st) cooker(dt, fd); if (!s.on || s.dry) return; const l = Math.max(.03, litres(s)); let whole = 0, cut = 0, n = 0; for (const b of inS(s, b => b.kind === 'beet' || b.kind === 'bsh' || b.kind === 'pul' && b.mx?.beet)) { const a = b.amt ?? 1; n++; if (b.kind === 'beet' && !b.cutUp) whole += a * (peeled(b) ? 2 : 1); else cut += a * (b.kind === 'beet' ? .55 : 1); }
    if (s.T > 70) s.beet = Math.min(6, s.beet + fd * (whole * .00035 + cut * .0035) / l); else if (cut) { const goal = cut / l, k = 1 - Math.exp(-dt * (.012 + .16 * Math.min(1.5, Math.abs(s.stir)))); if (s.beet < goal) { s.beet += (goal - s.beet) * k; if (Math.abs(s.stir) > .15 && rnd() < dt * 5) { const q = inS(s, b => b.kind === 'bsh' || b.kind === 'beet' && b.cutUp), b = q[rnd(q.length) | 0]; if (b) s.splat(b.p[0], b.p[2], .030, [0, .16, 0], 1, 0); } } } s.redT = clamp(s.beet * .30, 0, 1.25); s.milkT = clamp(Math.max(s.kef * 1.3, s.milkT > .02 && !s.kef ? s.milkT : 0), 0, 1); void n;
    if (s.kef > .2 && s.T > 58) { s.split = Math.min(1, s.split + dt * .05); if (!LOG.curd) { LOG.curd = 1; note('The kefir is curdling. It must never get hot. Take it off the heat: this soup is eaten cold.', true); } }
  },
  frame(dt) { C0.frame(dt); }
};
/* things that happen once and end the fast forward, so nothing burns while you wait */
const seen = {}, once = (id, ok, t) => { if (!ok) { seen[id] = false; return; } if (seen[id]) return; seen[id] = true; if (UI.fast) UI.fast = false; note(t); };
export const canFF = () => !!(S.chill && S.chill.t < 1800 || PC.P > .02 || [st, so].some(s => s.knob && s.on && !s.dry));
let slow = 0;
export function frame(dt) {
  if (!PC.ready) { PC.ready = true; sitLid(); UI.clk = clock; relook(); } if (!PC.held && PC.on && !st.v.lift) sitLid(); if (!st.on && PC.on) cooker(dt, dt * S.ff);
  /* half eggs lie with the yolk up */ for (const b of items) if (b.kind === 'heg' && b.cutUp && !b.held && b.sh) { const s = pots[Object.keys(pots).find(n => b.liq?.S === pots[n])] || hyp(b.p[0] - se.x, b.p[2] - se.z) < sv().r && se.on; if (!s && hyp(b.v[0], b.v[1], b.v[2]) > .3) continue; v1.set(0, 0, 0); for (const p of b.sh.pl) v1.add(V(p[0], p[1], p[2])); if (v1.lengthSq() < .01) continue; v1.normalize().applyQuaternion(Q.fromArray(b.q)); if (v1.y > .985) continue; const w = V(0, 1, 0); q1.setFromUnitVectors(v1, w); Q.identity().slerp(q1, Math.min(1, dt * 5)).multiply(q1.fromArray(b.q)).normalize().toArray(b.q); b.w = b.w.map(x => x * .6); b.dirty = true; }
  sheets(); slow += dt; if (slow > .16) { const d = slow, fd = d * S.ff; slow = 0; mashStep(d); const bowls = Object.values(K.all).filter(v => v.wat > .04);
    for (const b of items) { if (!b.hot || b.liq?.S.T > 70) continue; const w = !b.held && bowls.find(v => hyp(b.p[0] - v.x, b.p[2] - v.z) < v.r && b.p[1] < v.y + (v.wy || 0) + .025), cold = b.liq && b.liq.S.T < 45; b.hot = Math.max(0, b.hot - (w || cold ? d / 7 : fd / 330 + d / 110) * (b.kind === 'beet' || b.kind === 'msh' ? .7 : 1)); if (w) b.chilled = true; if (b.hot > .5 && rnd() < d * .8) steam(b.p[0], b.p[1] + .01, b.p[2], .45); } }
  const c = S.chill; if (c) { c.t += Math.max(dt * 10, dt * S.ff); c.s.T = 4.5 + (c.T0 - 4.5) * Math.exp(-c.t / 900); } UI.ffx = c && ![st, so].some(s => s.knob) && PC.P < .02 ? 80 : 30;
  once('pp', PC.P >= .98, 'Full pressure: it hisses and the red pin is up. Turn the heat low and count from now.'); const B = inS(st, b => b.kind === 'beet'); once('bd', B.length > 0 && PC.on && Math.min(...B.map(b => b.cook)) > .98, 'The beetroot has had its time. Turn the heat off and let the pressure fall.'); once('p0', PC.on && PC.lock >= 1 && PC.t > 30 && PC.P <= .02, 'The pin has dropped. You can turn the lid now.');
  const G = inS(so, b => b.kind === 'egg'), T_ = inS(so, b => b.kind === 'tat'); once('eg', G.length > 0 && Math.max(...G.map(b => b.cook)) > .93, 'Nine and a half minutes. The eggs are done: lift them out with the strainer, into cold water.'); once('tt', T_.length > 0 && Math.min(...T_.map(b => b.cook)) > .97, 'The potatoes are soft right through. Lift them out.'); once('ch', !!c && c.t >= 1800, 'Half an hour. The soup is cold and properly pink. Take it out when you like.');
}
const mm = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`, clock = () => { const o = []; if (PC.on && PC.lock >= 1) o.push(`Pressure: ${PC.P > .9 ? 'full, ' + mm(PC.t) : PC.P > .02 ? st.knob ? 'building' : 'falling' : 'none'}`); const g = inS(so, b => b.kind === 'egg'); if (g.length && so.T > 70) o.push(`Eggs: ${mm(g[0].cook * 600)}`); if (S.chill) o.push(`Fridge: ${Math.min(99, S.chill.t / 60 | 0)} min`); return o; };
void P; void reshape; void fires; void dlOf; void E; void toQ; void W;
