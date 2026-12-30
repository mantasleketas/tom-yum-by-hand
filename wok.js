// What heat, oil and sauce do in the wok, and what boiling water does to dry noodles. Only used for pad thai.
import { S, items, item, drop, pots, litres, toLv, oilHgt, reshape, steam, spray, sfx, rnd, clamp, lerp, inside } from './engine.js';
import { NEST } from './padfood.js';
/** litres of sauce that fill one bundle of noodles completely */
export const DRINK = .018;
/* seconds over a high flame until a piece is done */
const FRY = { pm: 26, prawn: 46, tofu: 34, egr: 17, egc: 16, egg: 200, esh: 400, chv: 20, spr: 24, nut: 70, crm: 60, dch: 22, cor: 9, lim: 120, chi: 40, chb: 26, shal: 60, shp: 26, pul: 30 };
const wk = pots.wok, hyp = Math.hypot;
/** what a bundle of noodles has soaked up, in tablespoons */
export const sm = b => b.sm ||= { tam: 0, sug: 0, fish: 0, lime: 0, oil: 0, ml: 0, n: 0 };
/** tablespoons of sauce on one bundle, and what a well coated one carries */
const sol = q => q.tam + q.sug + q.fish, FULL = .62;
/** noodles that are turned over rub their sauce onto the ones next to them */
export function rub(b, l) { const q = sm(b); for (const o of l) { if (o === b || o.kind !== 'nood' || hyp(o.p[0] - b.p[0], o.p[2] - b.p[2]) > .10) continue; const w = sm(o); for (const k of ['tam', 'sug', 'fish', 'lime', 'oil', 'ml']) { const d = (q[k] - w[k]) * .030; q[k] -= d; w[k] += d; } look(o); } look(b); }
const look = b => { const p = b.parts, q = sm(b); for (const c of p) { const o = c.o ||= [0, 0, 0]; if (c.o.length < 3 || c.kind !== 'nood') continue; o[0] = clamp(sol(q) / FULL, 0, 1.3); o[1] = clamp(q.oil * 2.2 + (q.hot || 0)); o[2] = b.sco || 0; } };
export const soften = b => { if (b.kind !== 'nood' || b.soft || b.cutUp || b.cook < .32) return; b.soft = true; reshape(b, NEST); b.mu = .95; b.wake(); };
/** the raw egg breaks up into curds */
export function curdle(b, vx = 0, vz = 0) {
  const n = 8, c = b.cook, a = b.parts[0].A, R_ = lerp(.010, .030, a[1]), out = []; const p = [...b.p], bad = b.bad; drop(b); for (let i = 0; i < n; i++) { const k = i * 2.4, r = R_ * Math.sqrt((i + .4) / n), e = item('egc', p[0] + Math.cos(k) * r, p[1] + .004 + rnd(.004), p[2] + Math.sin(k) * r, [0, 1, c, rnd()]); if (e.gone) continue; e.cook = Math.max(.35, c); e.v = [vx * .4 + rnd(-.12, .12), rnd(.05, .30), vz * .4 + rnd(-.12, .12)]; e.w = [rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)]; e.bad = bad; e.amt = 1 / n; out.push(e); } return out;
}
/** the edge of the spatula, or a splash of boiling water, goes through an egg */
export const cutEgg = (b, k, vx, vz) => { const A = b.parts[0].A; A[0] = clamp(A[0] + k); b.dirty = true; if (A[0] > .55 && !b.yolk) { b.yolk = true; sfx.squeeze(); } return b.cook > .30 && A[0] > .30 ? curdle(b, vx, vz) : null; };
S.cook = {
  item(s, b, dt, fd) {
    const k = b.kind, dry = s.dry, w = s === wk;
    if (k === 'sug' || k === 'pul' && b.mx.sug > .02) {
      if (dry) { if (s.T > 110) { b.cook = Math.min(1.7, b.cook + dt * .03); if (b.cook > 1.2) s.burn = Math.min(1, (s.burn || 0) + dt * .02); } return true; } if (s.T < 42) return true;
      const f = Math.min(1 - b.cook, fd * (.5 + Math.min(1.5, Math.max(Math.abs(s.stir), S.T - (s.agT ?? -9) < .5 ? s.ag : 0))) * clamp((s.T - 40) / 50) / (k === 'sug' ? 26 : 7)), am = k === 'sug' ? b.amt ?? 1 : b.mx.sug; s.sweet += f * am / Math.max(.02, litres(s)); s.shell = 0; b.cook += f; if (rnd() < f * 6) s.splat(b.p[0], b.p[2], .02, null, 0, .1); if (b.cook > .985) { if (k === 'pul') { b.mx.sug = 0; if (!Object.values(b.mx).some(v => v > .02)) drop(b); else b.cook = .5; } else drop(b); } return true;
    }
    if (k === 'nood') { if (dry) { const v = s.v, r = hyp(b.p[0] - v.x, b.p[2] - v.z), low = b.p[1] - v.y < .026 + r * r * 2.2; if (s.T > 125 && s.still > 5 && low && s.knob) { b.sco = Math.min(1, (b.sco || 0) + dt * .014 * s.knob * (s.oilT < .3 ? 2 : 1)); if (rnd() < dt * .8) steam(b.p[0], b.p[1], b.p[2], .8, true); } if (b.cook < 1) b.cook = Math.min(1, b.cook + dt * .004); } else b.cook = Math.min(1.7, b.cook + fd * (s.T > 88 ? 1 / 300 : s.T > 60 ? 1 / 700 : 1 / 1800) * (w ? .5 : 1)); soften(b); look(b); return true; }
    if (k === 'egr') { const q = b.parts[0].A, r = dry ? s.T > 105 ? .55 + .55 * s.knob : 0 : s.T > 78 ? 1.6 : 0; b.cook = Math.min(1.7, b.cook + dt * r / FRY.egr * (b.cook > .9 ? .24 : 1)); if (!dry && s.T > 78) { q[0] = clamp(q[0] + dt * (.12 + s.boil * .4)); if (b.cook > .32) { curdle(b, rnd(-.1, .1), rnd(-.1, .1)); return true; } } if (b.cook > 1.35) s.burn = Math.min(1, (s.burn || 0) + dt * .02); if (dry && s.T > 120 && b.cook < 1 && rnd() < dt * 7) spray(b.p[0] + rnd(-.03, .03), b.p[1] + .003, b.p[2] + rnd(-.03, .03), 1, .10, [.95, .93, .82], .0008); return true; }
    if (!dry) return false; if (s.T > 105) { const h = .45 + .55 * s.knob; if (s.knob) b.cook = Math.min(1.7, b.cook + dt / (FRY[k] || 45) * h * (.75 + .4 * s.hot) * (s.oilT < .2 ? 1.3 : 1) * (b.cook > .92 ? .17 : 1) * rnd(.7, 1.3)); if (b.cook > 1.35) { s.burn = Math.min(1, (s.burn || 0) + dt * .02); if (rnd() < dt * .5) steam(b.p[0], b.p[1], b.p[2], 1.4, true); } if ((k === 'pm' || k === 'tofu') && b.cook < 1 && rnd() < dt * 1.6) spray(b.p[0] + rnd(-.01, .01), b.p[1], b.p[2] + rnd(-.01, .01), 1, .18, [.86, .68, .30], .0007); } if (k === 'pm') b.sec = (b.sec || 0) + dt; return true;
  },
  pot(s, dt, fd) {
    if (s === pots.stock && s.on && !s.dry) { let n = 0, c = 0; for (const b of items) if (b.kind === 'nood' && !b.held && hyp(b.p[0] - s.x, b.p[2] - s.z) < s.rad && b.p[1] < s.level + .02 && b.p[1] > s.v.y - .02) { n++; c += b.cook; } s.cloud = Math.min(.55, s.cloud + fd * n * .00006); s.nood = n ? c / n : 0; }
    /* sauces thicken while they bubble */
    const l = litres(s); if (!s.dry && s !== pots.stock && s.boil > .08 && l > (s === wk ? .002 : .045)) { const e = Math.min(l * .5, (s === wk ? dt * .0011 : fd * .00035) * s.boil), k = l / (l - e); s.lv += toLv(s, -e); for (const n of ['sweet', 'tam', 'salt']) s[n] *= k; }
    if (s !== wk) return; s.still += dt;
    if (s.dry) { if (s.oilT > 0) s.lv = oilHgt(s, Math.max(.35, s.oilT)); if (s.T > 176 && rnd() < dt * 5) steam(s.x + rnd(-.05, .05), s.level + .01, s.z + rnd(-.05, .05), .9, true); return; }
    /* noodles drink the sauce, those that lie in it most */
    const N = []; let W_ = 0; for (const b of items) if (!b.held && b.kind === 'nood' && b.cook > .3 && hyp(b.p[0] - s.v.x, b.p[2] - s.v.z) < s.v.r && b.p[1] < s.v.y + s.v.h + .03) { const f = sm(b).ml / DRINK, w = Math.max(0, 1.3 - f) * (b.p[1] - .012 < s.level ? 1 : .05) + .01; N.push([b, w]); W_ += w; }
    if (N.length && l > 0) { const d = Math.min(l, dt * .00085 * W_ * (s.T > 75 ? 1 : .4) * (.7 + .9 * s.hot)); for (const [b, w] of N) { const q = sm(b), x = d * w / W_; q.tam += s.tam * x; q.sug += s.sweet * x; q.fish += s.salt / 1.2 * x; q.lime += (s.limeT || 0) * x; q.ml += x; q.n = 1; b.oilA = 1; } s.lv += toLv(s, -d); }
    for (const b of items) if ((b.kind === 'egc' || b.kind === 'spr' || b.kind === 'crm' || b.kind === 'tofu') && !b.held && b.liq?.S === s && b.parts[0].A[1] < 1.6 && b.parts[0].A[1] >= 1) { b.parts[0].A[1] += dt * .06; b.dirty = true; }
    if (litres(s) < .0045 && s.T > 60) { const o = s.oilT > 2.5 ? s.oilT : Math.min(.8, Math.max(.3, s.oilT * .4)); s.dry = true; s.boil = 0; s.oilT = o; s.pool = { x: 0, y: 0, r: 1, v: o }; s.lv = oilHgt(s, o); s.sweet = s.tam = s.salt = s.limF = s.limeT = 0; s.drops = []; s.T = Math.max(104, s.T); s.still = 0; if (N.length) sfx.fry(); }
  },
  /** eggs spread out wherever they land */
  frame(dt) { const st = pots.stock; for (const b of items) if (b.kind === 'nood' && !b.held) { const x = b.p[0] - st.x, z = b.p[2] - st.z, r = Math.hypot(x, z), m = r - (st.rad - .058); if (m > 0 && r < st.rad + .02 && b.p[1] < st.v.y + st.v.h && b.p[1] > st.v.y) { const k = Math.min(m, dt * .25) / r; b.p[0] -= x * k; b.p[2] -= z * k; b.dirty = true; } }
    for (const b of items) if (b.kind === 'egr' && !b.held) { const A = b.parts[0].A; if (A[1] < 1 && b.p[1] < 1.3 && Math.abs(b.v[1]) < .5) { b.age = (b.age || 0) + dt; if (b.age > .1) { A[1] = Math.min(1, A[1] + dt * 1.5 * (1 - A[1] * .7)); b.dirty = true; } } } }
};
/** pour something from a bottle or bowl straight over food that lies in a bowl or on the plate. Returns the tablespoons the noodles could not hold */
export function dress(v, nm, tb, p) { const l = inside(v, b => b.kind === 'nood' && b.cook > .3).sort((a, b) => hyp(a.p[0] - p.x, a.p[2] - p.z) - hyp(b.p[0] - p.x, b.p[2] - p.z)); for (const b of l) { if (tb < 1e-6) break; const q = sm(b), t = Math.min(tb, l.length > 5 ? tb / 3 + 1e-6 : tb, Math.max(0, nm === 'oil' ? .8 - q.oil : (DRINK * 1.3 - q.ml) / .015)); if (!(t > 0)) continue; tb -= t; if (nm === 'oil') q.oil += t; else { q[nm === 'fish' ? 'fish' : 'tam'] += t; q.ml += t * .015; } look(b); b.dirty = true; } return Math.max(0, tb); }
/** everything the noodles in l carry, per bundle */
export function carries(l) { const o = { tam: 0, sug: 0, fish: 0, lime: 0, oil: 0, ml: 0, sco: 0, cook: 0, n: 0, sol: 0, uneven: 0 }; for (const b of l) if (b.kind === 'nood') { const q = sm(b), a = b.amt ?? 1; for (const k of ['tam', 'sug', 'fish', 'lime', 'oil', 'ml']) o[k] += q[k]; o.sco += (b.sco || 0) * a; o.cook += b.cook * a; o.n += a; } if (o.n) { o.sco /= o.n; o.cook /= o.n; const m = o.ml / o.n; o.sol = sol(o); const e = o.sol / o.n; o.uneven = Math.sqrt(l.filter(b => b.kind === 'nood').reduce((a, b) => a + (sol(sm(b)) - e) ** 2, 0) / o.n) / (e || 1); void m; } return o; }

