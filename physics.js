// Small rigid-body solver: each ingredient is a cluster of spheres. Position-based, so piles settle and stay put.
const S = Math.sqrt, G = 9.8;
export class Body {
  constructor(sph, mass, x, y, z, q = [0, 0, 0, 1]) {
    this.s = sph; this.m = mass; this.im = 1 / mass; this.p = [x, y, z]; this.q = [...q]; this.o = [x, y, z]; this.oq = [...q]; this.v = [0, 0, 0]; this.w = [0, 0, 0];
    let a = 0, b = 0, c = 0; for (const [X, Y, Z, r] of sph) { const k = .4 * r * r + 4e-7; a += Y * Y + Z * Z + k; b += X * X + Z * Z + k; c += X * X + Y * Y + k; } const n = sph.length; this.ii = [n / a / mass, n / b / mass, n / c / mass];
    this.R = Math.max(...sph.map(q => Math.hypot(q[0], q[1], q[2]) + q[3])); this.still = 0; this.sleep = false; this.held = false; this.dens = 1; this.mu = .5; this.wet = 0; this.liq = null; this.dirty = true;
  }
  /** kept: a hand holds it in place on the board, so nothing sets it moving */
  wake() { if (this.kept && !this.held) return; this.kept = false; this.sleep = false; this.still = 0; }
}
const T = [0, 0, 0], U = [0, 0, 0], A = [0, 0, 0], B2 = [0, 0, 0], N = [0, 0, 0], LP = [0, 0, 0];
export const rot = (q, x, y, z, o) => { const a = 2 * (q[1] * z - q[2] * y), b = 2 * (q[2] * x - q[0] * z), c = 2 * (q[0] * y - q[1] * x); o[0] = x + q[3] * a + q[1] * c - q[2] * b; o[1] = y + q[3] * b + q[2] * a - q[0] * c; o[2] = z + q[3] * c + q[0] * b - q[1] * a; return o; };
export const irot = (q, x, y, z, o) => { q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; rot(q, x, y, z, o); q[0] = -q[0]; q[1] = -q[1]; q[2] = -q[2]; return o; };
function spin(b, x, y, z) { const q = b.q, a = q[0], c = q[1], d = q[2], w = q[3]; q[0] += .5 * (x * w + y * d - z * c); q[1] += .5 * (y * w + z * a - x * d); q[2] += .5 * (z * w + x * c - y * a); q[3] -= .5 * (x * a + y * c + z * d); const l = 1 / S(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]); q[0] *= l; q[1] *= l; q[2] *= l; q[3] *= l; }
const invI = (b, x, y, z, o) => { irot(b.q, x, y, z, o); return rot(b.q, o[0] * b.ii[0], o[1] * b.ii[1], o[2] * b.ii[2], o); };
const mob = b => b.im > 0 && !b.held && !b.sleep;
function gen(b, r, n) { if (!mob(b)) return 0; const x = r[1] * n[2] - r[2] * n[1], y = r[2] * n[0] - r[0] * n[2], z = r[0] * n[1] - r[1] * n[0]; invI(b, x, y, z, T); return b.im + x * T[0] + y * T[1] + z * T[2]; }
function push(b, r, n, l) { if (!mob(b)) return; b.p[0] += n[0] * l * b.im; b.p[1] += n[1] * l * b.im; b.p[2] += n[2] * l * b.im; invI(b, (r[1] * n[2] - r[2] * n[1]) * l, (r[2] * n[0] - r[0] * n[2]) * l, (r[0] * n[1] - r[1] * n[0]) * l, T); spin(b, T[0], T[1], T[2]); }
export function impulse(b, rx, ry, rz, x, y, z) { b.v[0] += x * b.im; b.v[1] += y * b.im; b.v[2] += z * b.im; invI(b, ry * z - rz * y, rz * x - rx * z, rx * y - ry * x, T); b.w[0] += T[0]; b.w[1] += T[1]; b.w[2] += T[2]; }
/** ease two overlapping shapes apart without giving them any speed: where the body came from moves along with it */
function part(b, r, n, l) { if (!mob(b)) return; for (let i = 0; i < 3; i++) { const d = n[i] * l * b.im; b.p[i] += d; b.o[i] += d; } invI(b, (r[1] * n[2] - r[2] * n[1]) * l, (r[2] * n[0] - r[0] * n[2]) * l, (r[0] * n[1] - r[1] * n[0]) * l, T); spin(b, T[0], T[1], T[2]); const q = b.q; b.q = b.oq; spin(b, T[0], T[1], T[2]); b.q = q; }
const G0 = [0, 0, 0], D = [0, 0, 0], O1 = [0, 0, 0], O2 = [0, 0, 0], F = [0, 0, 0];
/* Contacts are first collected, then solved together a few times, so a small piece resting on several points is held by all of them and does not rock. */
const MG = .0004, near_ = [], pool = []; let F4 = new Float64Array(2000); let nc = 0;
/** note one contact: normal n points towards a; overlap d (a little negative = nearly touching); b may be null (world), kv = world point motion this substep */
function contact(a, ra, sa, b, rb, sb, n, d, mu, kv) {
  if (!mob(a) && !(b && mob(b))) return; const c = pool[nc] || (pool[nc] = { ra: [0, 0, 0], rb: [0, 0, 0], n: [0, 0, 0], k: [0, 0, 0], f: [0, 0, 0] }); nc++; c.a = a; c.b = b; c.sa = sa; c.sb = sb; c.mu = mu; c.l = 0; let dn = 0; rot(a.oq, sa[0], sa[1], sa[2], O1); if (b) rot(b.oq, sb[0], sb[1], sb[2], O2);
  for (let i = 0; i < 3; i++) { c.ra[i] = ra[i]; c.n[i] = n[i]; c.f[i] = 0; let k = a.o[i] + O1[i], p = a.p[i] + ra[i]; if (b) { c.rb[i] = rb[i]; k -= b.o[i] + O2[i]; p -= b.p[i] + rb[i]; } if (kv) k += kv[i]; c.k[i] = k; dn += (p - k) * n[i]; }
  const m = Math.max(0, -dn); c.t = dn + Math.min(d, m); c.ex = Math.min(.0004, Math.max(0, d - m) * .25); c.w = gen(a, c.ra, c.n) + (b ? gen(b, c.rb, c.n) : 0);
}
function solveAll(it) {
  for (let q = 0; q < it; q++) for (let j = 0; j < nc; j++) {
    const c = pool[j], { a, b, n, ra, rb, k, f } = c; if (!c.w || q > 2 && !c.mu) continue; rot(a.q, c.sa[0], c.sa[1], c.sa[2], O1); if (b) rot(b.q, c.sb[0], c.sb[1], c.sb[2], O2); for (let i = 0; i < 3; i++) D[i] = a.p[i] + O1[i] - k[i] - (b ? b.p[i] + O2[i] : 0);
    const dn = D[0] * n[0] + D[1] * n[1] + D[2] * n[2], l = Math.max(-c.l, (c.t - dn) / c.w); c.l += l; if (l) { push(a, ra, n, l); if (b) push(b, rb, n, -l); } if (!c.mu) continue;
    /* friction: pull the slip back, up to what the grip allows */
    for (let i = 0; i < 3; i++) F[i] = -(D[i] - dn * n[i]); const t = S(F[0] * F[0] + F[1] * F[1] + F[2] * F[2]), g0 = f[0], g1 = f[1], g2 = f[2]; if (t > 1e-8) { G0[0] = F[0] / t; G0[1] = F[1] / t; G0[2] = F[2] / t; const w = gen(a, ra, G0) + (b ? gen(b, rb, G0) : 0); if (w) for (let i = 0; i < 3; i++) f[i] += F[i] / w; } const m = S(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]), M = c.mu * c.l; if (m > M) for (let i = 0; i < 3; i++) f[i] *= m ? M / m : 0;
    const x = f[0] - g0, y = f[1] - g1, z = f[2] - g2, e = S(x * x + y * y + z * z); if (e > 1e-14) { F[0] = x / e; F[1] = y / e; F[2] = z / e; push(a, ra, F, e); if (b) push(b, rb, F, -e); }
  }
  for (let j = 0; j < nc; j++) { const c = pool[j]; if (c.l > 0) { c.a.hit = true; if (c.b) c.b.hit = true; } if (c.ex > 0 && c.w) { part(c.a, c.ra, c.n, c.ex / c.w); if (c.b) part(c.b, c.rb, c.n, -c.ex / c.w); } } nc = 0;
}
export class World {
  constructor() { this.b = []; this.pots = []; this.boxes = []; this.kin = []; this.liqs = []; this.dishes = []; this.pairs = []; this.onSplash = null; }
  add(b) { this.b.push(b); return b; }
  remove(b) { const i = this.b.indexOf(b); if (i >= 0) this.b.splice(i, 1); }
  /** container of revolution: profile [[r,y],...] relative to (x,y,z), wall half thickness th */
  pot(x, y, z, prof, th = .002) { const c = { x, y, z, prof, th, R: Math.max(...prof.map(p => p[0])), h: Math.max(...prof.map(p => p[1])) }; this.pots.push(c); return c; }
  /** a flat tray or board: half sizes, rim height; same moving rules as a pot */
  slab(x, y, z, hx, hz, rim, th = .002) { const c = { x, y, z, slab: [hx, hz, rim], th, R: Math.hypot(hx, hz), h: rim }; this.pots.push(c); return c; }
  /** move a container to a new place and tilt during the next step; what is in it is carried by friction */
  move(c, x, y, z, q) { c.to = [x, y, z, ...q]; }
  near(x, y, z, r) { return this.b.filter(b => Math.hypot(b.p[0] - x, b.p[1] - y, b.p[2] - z) < r); }
  wakeNear(x, y, z, r) { for (const b of this.near(x, y, z, r)) b.wake(); }
  broad() {
    /* for a few hundred pieces, looking at every pair in flat arrays is quicker than any grid */
    const bs = this.b, n = bs.length, P = this.pairs; let np = 0; if (F4.length < n * 5) F4 = new Float64Array(n * 10); const f = F4;
    for (let i = 0; i < n; i++) { const b = bs[i], k = i * 5; b.id = i; f[k] = b.p[0]; f[k + 1] = b.p[1]; f[k + 2] = b.p[2]; f[k + 3] = b.R + .002; f[k + 4] = b.held ? b.ghost ? 2 : 1 : b.sleep ? 1 : 0; if (!b.sleep) b.pc = this.pots.filter(c => { const r = Math.max(c.R, c.q ? c.h : 0) + b.R + .03; return (b.p[0] - c.x) ** 2 + (b.p[2] - c.z) ** 2 < r * r; }); }
    for (let i = 1; i < n; i++) { const k = i * 5, x = f[k], y = f[k + 1], z = f[k + 2], r = f[k + 3], s = f[k + 4]; if (s === 2) continue; for (let j = 0, m = 0; j < i; j++, m += 5) { const dx = f[m] - x, R = r + f[m + 3]; if (dx > R || dx < -R) continue; const dz = f[m + 2] - z; if (dz > R || dz < -R) continue; const dy = f[m + 1] - y; if (dx * dx + dy * dy + dz * dz >= R * R || s && f[m + 4] || f[m + 4] === 2) continue; P[np++] = bs[j]; P[np++] = bs[i]; } } P.length = np;
  }
  step(dt, sub = 4) {
    let wn = 0; for (const b of this.b) if (b.liq && !b.sleep && !b.held) wn++; this.crowd = wn; if (wn > 90) sub = Math.max(2, Math.min(sub, Math.ceil(dt / .017))); /* a full pot being stirred: the soup carries the food, so longer steps do */
    this.broad(); const h = dt / sub, mv = this.pots.filter(c => c.to); for (const c of mv) { c.fr = [c.x, c.y, c.z, ...(c.q || [0, 0, 0, 1])]; c.q = c.q || [0, 0, 0, 1]; }
    for (let s = 0; s < sub; s++) { this.first = !s; for (const c of mv) { const k = (s + 1) / sub, a = c.fr, b = c.to, X = c.x, Y = c.y, Z = c.z, o = [...c.q]; c.x = a[0] + (b[0] - a[0]) * k; c.y = a[1] + (b[1] - a[1]) * k; c.z = a[2] + (b[2] - a[2]) * k; const g = a[3] * b[3] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] < 0 ? -1 : 1; let l = 0; for (let i = 0; i < 4; i++) { c.q[i] = a[3 + i] + (b[3 + i] * g - a[3 + i]) * k; l += c.q[i] ** 2; } l = 1 / S(l); for (let i = 0; i < 4; i++) c.q[i] *= l; c.dp = [c.x - X, c.y - Y, c.z - Z]; const q = c.q; c.dw = [2 * (-q[3] * o[0] + q[0] * o[3] - q[1] * o[2] + q[2] * o[1]), 2 * (-q[3] * o[1] + q[0] * o[2] + q[1] * o[3] - q[2] * o[0]), 2 * (-q[3] * o[2] - q[0] * o[1] + q[1] * o[0] + q[2] * o[3])]; } this.sub(h); }
    for (const c of mv) { c.dp = c.dw = c.to = null; if (Math.abs(c.q[3]) > .999999) c.q = null; }
    for (const b of this.b) { if (b.held) { b.still = 0; continue; } if (b.sleep) continue; b.dirty = true; const e = b.v[0] ** 2 + b.v[1] ** 2 + b.v[2] ** 2 + (b.w[0] ** 2 + b.w[1] ** 2 + b.w[2] ** 2) * 5e-5; if (e < (b.liq ? (b.liq.calm ? .0012 : 0) : .0020)) { b.still += dt; if (b.still > .35) { b.sleep = true; b.v.fill(0); b.w.fill(0); } } else b.still = Math.max(0, b.still - dt);
      /* wedged in a pile and only trembling: if it has not got anywhere for a moment, it rests */
      if (b.hit && !b.liq && !b.sleep) { const c = b.ap || (b.ap = [9, 9, 9, 0]); if (Math.hypot(b.p[0] - c[0], b.p[1] - c[1], b.p[2] - c[2]) > .0018) { c[0] = b.p[0]; c[1] = b.p[1]; c[2] = b.p[2]; c[3] = 0; } else if ((c[3] += dt) > .55) { c[3] = 0; b.sleep = true; b.v.fill(0); b.w.fill(0); } } }
  }
  /** which of these pots a piece can reach at all: a piece in the middle of a bowl has nothing to do with its wall */
  touch(b, l, h) {
    const o = near_; let n = 0; for (const c of l) {
      if (c.slab || c.q || c.dp) { o[n++] = c; continue; } const dx = b.p[0] - c.x, dz = b.p[2] - c.z, dy = b.p[1] - c.y, R = b.R + c.th + MG, rho = S(dx * dx + dz * dz); if (rho > c.R + R + .012 || dy - R > c.h + .001 || dy + R < -.032) continue; const f = c.prof, m = (R + .006 + h * S(b.v[0] * b.v[0] + b.v[1] * b.v[1] + b.v[2] * b.v[2])) ** 2; let hit = false;
      for (let i = 1; i < f.length; i++) { const ax = f[i - 1][0], ay = f[i - 1][1], ex = f[i][0] - ax, ey = f[i][1] - ay, t = Math.min(1, Math.max(0, ((rho - ax) * ex + (dy - ay) * ey) / (ex * ex + ey * ey))), px = rho - ax - ex * t, py = dy - ay - ey * t; if (px * px + py * py < m) { hit = true; break; } } if (hit) o[n++] = c;
    } o.length = n; return o;
  }
  sub(h) {
    const bs = this.b;
    for (const b of bs) {
      for (let i = 0; i < 3; i++) b.o[i] = b.p[i]; for (let i = 0; i < 4; i++) b.oq[i] = b.q[i]; b.hit = false; if (!mob(b)) continue; b.v[1] -= G * h; let was = b.liq; b.liq = null;
      for (const L of this.liqs) { const dx = b.p[0] - L.x, dz = b.p[2] - L.z; if (dx * dx + dz * dz > L.R * L.R || b.p[1] > L.y + b.R || b.p[1] < L.y0 - .02) continue; const n = b.s.length, sh = b.m / n, one = b.R < .021; let fx = 0, fy = 0, fz = 0, tx = 0, ty = 0, tz = 0; if (one) { /* a small piece feels one current, looked up once per frame */ const f = b.fl || (b.fl = [0, 0, 0]); if (this.first || b.flL !== L) { L.flow(b.p[0], b.p[1], b.p[2], f); b.flL = L; } U[0] = f[0]; U[1] = f[1]; U[2] = f[2]; }
        if (one && L.y > b.p[1] + b.R) { /* all of it is under: the sum over its balls, in one go */ if (!was && b.v[1] < -.25) this.onSplash?.(L, b); b.liq = L; const c = Math.min(.5, 11 * h); b.v[0] += (U[0] - b.v[0]) * c; b.v[1] += (U[1] - b.v[1]) * c + G * h / b.dens; b.v[2] += (U[2] - b.v[2]) * c; b.w[0] *= 1 - c; b.w[1] *= 1 - c; b.w[2] *= 1 - c; continue; }
        for (const q of b.s) { rot(b.q, q[0], q[1], q[2], A); const y = b.p[1] + A[1], k = Math.min(1, Math.max(0, (L.y - y + q[3]) / (2 * q[3]))); if (!k) continue; if (!was && !b.liq && b.v[1] < -.25) this.onSplash?.(L, b); b.liq = L; if (!one) L.flow(b.p[0] + A[0], y, b.p[2] + A[2], U); const vx = b.v[0] + b.w[1] * A[2] - b.w[2] * A[1], vy = b.v[1] + b.w[2] * A[0] - b.w[0] * A[2], vz = b.v[2] + b.w[0] * A[1] - b.w[1] * A[0], c = Math.min(.5, 11 * h) * k * sh, gx = (U[0] - vx) * c, gy = (U[1] - vy) * c + sh * G * h * k / b.dens, gz = (U[2] - vz) * c; if (!one) { impulse(b, A[0], A[1], A[2], gx, gy, gz); continue; } fx += gx; fy += gy; fz += gz; tx += A[1] * gz - A[2] * gy; ty += A[2] * gx - A[0] * gz; tz += A[0] * gy - A[1] * gx; }
        if (one && b.liq === L) { b.v[0] += fx * b.im; b.v[1] += fy * b.im; b.v[2] += fz * b.im; invI(b, tx, ty, tz, T); b.w[0] += T[0]; b.w[1] += T[1]; b.w[2] += T[2]; } }
      /* still liquid in a bowl on the table: light things float, the rest gets heavy and slow in it */
      b.bath = null; if (!b.liq) for (const D of this.dishes) { const dx = b.p[0] - D.x, dz = b.p[2] - D.z; if (dx * dx + dz * dz > D.R * D.R || b.p[1] > D.y + b.R || b.p[1] < D.y0 - .01) continue; const sh = b.m / b.s.length; for (const q of b.s) { rot(b.q, q[0], q[1], q[2], A); const k = Math.min(1, Math.max(0, (D.y - b.p[1] - A[1] + q[3]) / (2 * q[3]))); if (!k) continue; b.bath = D; const vx = b.v[0] + b.w[1] * A[2] - b.w[2] * A[1], vy = b.v[1] + b.w[2] * A[0] - b.w[0] * A[2], vz = b.v[2] + b.w[0] * A[1] - b.w[1] * A[0], c = Math.min(.5, D.drag * h) * k * sh; impulse(b, A[0], A[1], A[2], -vx * c, -vy * c + sh * G * h * k / Math.max(.45, b.dens) * D.dens, -vz * c); } if (b.bath) { const k = 1 - Math.min(.6, h * 9); b.w[0] *= k; b.w[1] *= k; b.w[2] *= k; } break; }
      if (b.liq) { const lg = b.R > .05, k = 1 - Math.min(.6, h * (lg ? 14 : 3)); b.w[0] *= k; b.w[1] *= k; b.w[2] *= k; const w = Math.hypot(b.w[0], b.w[1], b.w[2]), m = lg ? 1.6 : 9; if (w > m) for (let i = 0; i < 3; i++) b.w[i] *= m / w; }
      const sp = S(b.v[0] ** 2 + b.v[1] ** 2 + b.v[2] ** 2); if (sp > 2) for (let i = 0; i < 3; i++) b.v[i] *= 2 / sp;
      b.p[0] += b.v[0] * h; b.p[1] += b.v[1] * h; b.p[2] += b.v[2] * h; spin(b, b.w[0] * h, b.w[1] * h, b.w[2] * h);
    }
    /* where every ball of every piece is now: worked out once, used by all the checks below */
    for (const b of bs) { const n = b.s.length, o = b.wo && b.wo.length === n * 4 ? b.wo : b.wo = new Float64Array(n * 4); if (b.sleep && b.woS === b.q[0] + b.q[1] * 3 + b.q[2] * 7) continue; for (let i = 0; i < n; i++) { const q = b.s[i]; rot(b.q, q[0], q[1], q[2], A); o[i * 4] = A[0]; o[i * 4 + 1] = A[1]; o[i * 4 + 2] = A[2]; o[i * 4 + 3] = q[3]; } b.woS = b.sleep ? b.q[0] + b.q[1] * 3 + b.q[2] * 7 : NaN; }
    const P = this.pairs; for (let k = 0; k < P.length; k += 2) { const a = P[k], b = P[k + 1]; const X = a.p[0] - b.p[0], Y = a.p[1] - b.p[1], Z = a.p[2] - b.p[2], R = a.R + b.R; if (X * X + Y * Y + Z * Z > R * R) continue;
      const wa = a.wo, wb = b.wo, na = a.s.length, nb = b.s.length, wet = a.liq && b.liq && a.R < .021 && b.R < .021 && a.sleep === b.sleep; let wd = -MG, wi = -1, wj = 0; /* two small pieces in the soup: the deepest touch is enough, and wet food does not grip */ for (let ia = 0; ia < na; ia++) { const ka = ia * 4, ra = wa[ka + 3], X1 = X + wa[ka], Y1 = Y + wa[ka + 1], Z1 = Z + wa[ka + 2], rb = b.R + ra + MG; if (X1 * X1 + Y1 * Y1 + Z1 * Z1 > rb * rb) continue; A[0] = wa[ka]; A[1] = wa[ka + 1]; A[2] = wa[ka + 2]; for (let ib = 0; ib < nb; ib++) { const kb = ib * 4, x = X1 - wb[kb], y = Y1 - wb[kb + 1], z = Z1 - wb[kb + 2], r = ra + wb[kb + 3], d2 = x * x + y * y + z * z; if (d2 >= (r + MG) * (r + MG) || d2 < 1e-12) continue; if (wet) { const d = r - S(d2); if (d > wd) { wd = d; wi = ia; wj = ib; } continue; } B2[0] = wb[kb]; B2[1] = wb[kb + 1]; B2[2] = wb[kb + 2]; const d = S(d2); N[0] = x / d; N[1] = y / d; N[2] = z / d;
        if (a.sleep !== b.sleep) { const o = a.sleep ? b : a, z2 = a.sleep ? a : b; if (o.held || o.v[0] ** 2 + o.v[1] ** 2 + o.v[2] ** 2 > .02) z2.wake(); } contact(a, A, a.s[ia], b, B2, b.s[ib], N, r - d, .4, null); } }
      if (wi >= 0) { const i = wi * 4, j = wj * 4; A[0] = wa[i]; A[1] = wa[i + 1]; A[2] = wa[i + 2]; B2[0] = wb[j]; B2[1] = wb[j + 1]; B2[2] = wb[j + 2]; const x = X + A[0] - B2[0], y = Y + A[1] - B2[1], z = Z + A[2] - B2[2], d = S(x * x + y * y + z * z); N[0] = x / d; N[1] = y / d; N[2] = z / d; contact(a, A, a.s[wi], b, B2, b.s[wj], N, wd, 0, null); } }
    for (const b of bs) { if (!mob(b)) continue; const pc = this.touch(b, b.pc || this.pots, h); for (let iq = 0; iq < b.s.length; iq++) { const q = b.s[iq];
      A[0] = b.wo[iq * 4]; A[1] = b.wo[iq * 4 + 1]; A[2] = b.wo[iq * 4 + 2]; let x = b.p[0] + A[0], y = b.p[1] + A[1], z = b.p[2] + A[2];
      for (const c of pc) { let dx = x - c.x, dz = z - c.z, dy = y - c.y, kv = null; if (c.dp) { const w = c.dw; kv = [c.dp[0] + w[1] * dz - w[2] * dy, c.dp[1] + w[2] * dx - w[0] * dz, c.dp[2] + w[0] * dy - w[1] * dx]; } if (c.q) { irot(c.q, dx, dy, dz, LP); dx = LP[0]; dy = LP[1]; dz = LP[2]; }
        if (c.slab) { const [hx, hz, rim] = c.slab; if (Math.abs(dx) > hx + q[3] || Math.abs(dz) > hz + q[3] || dy < -.02 || dy > rim + q[3] + .03) continue; const inn = Math.abs(dx) < hx && Math.abs(dz) < hz; let o = inn ? q[3] + c.th - dy : 0; if (o > -MG && inn && o < q[3] + .02) { N[0] = 0; N[1] = 1; N[2] = 0; if (c.q) rot(c.q, 0, 1, 0, N); contact(b, A, q, null, null, null, N, o, c.mu ?? .45, kv); rot(b.q, q[0], q[1], q[2], A); } if (rim && dy < rim + q[3] * .5) for (const [ax, l, d] of [[0, hx, dx], [2, hz, dz]]) { const sd = d > 0 ? 1 : -1, e = q[3] - Math.abs(l - Math.abs(d)); if (e > 0 && e < q[3]) { const sg = Math.abs(d) < l ? -sd : sd; N[0] = ax ? 0 : sg; N[1] = 0; N[2] = ax ? sg : 0; if (c.q) rot(c.q, N[0], 0, N[2], N); contact(b, A, q, null, null, null, N, e, .3, kv); rot(b.q, q[0], q[1], q[2], A); } } x = b.p[0] + A[0]; y = b.p[1] + A[1]; z = b.p[2] + A[2]; continue; }
        const rr = c.R + q[3] + .01; if (dx * dx + dz * dz > rr * rr || dy > c.h + c.th + q[3] + MG || dy < -.03) continue; const rho = S(dx * dx + dz * dz) + 1e-9; let bd = 1e9, nx = 0, ny = 0, sg = 0; const f = c.prof; for (let i = 1; i < f.length; i++) { const ax = f[i - 1][0], ay = f[i - 1][1], ex = f[i][0] - ax, ey = f[i][1] - ay, t = Math.min(1, Math.max(0, ((rho - ax) * ex + (dy - ay) * ey) / (ex * ex + ey * ey))), px = rho - ax - ex * t, py = dy - ay - ey * t, d = px * px + py * py; if (d < bd) { bd = d; nx = px; ny = py; sg = t < 1 || i < f.length - 1 ? i : 0; } } bd = S(bd) || 1e-6;
        /* a fast thin piece can pass the wall in one step: if it was inside a moment ago, it still is */
        if (sg) { const ax = f[sg - 1][0], ay = f[sg - 1][1], ex = f[sg][0] - ax, ey = f[sg][1] - ay; if (ny * ex - nx * ey < 0) { let ox = b.o[0] + A[0] - c.x, oy = b.o[1] + A[1] - c.y, oz = b.o[2] + A[2] - c.z; if (kv) { ox += kv[0]; oy += kv[1]; oz += kv[2]; } if (c.q) { irot(c.q, ox, oy, oz, LP); ox = LP[0]; oy = LP[1]; oz = LP[2]; } if ((oy - ay) * ex - (S(ox * ox + oz * oz) - ax) * ey > 0) { bd = -bd; } } }
        const o = q[3] + c.th - bd; if (o > -MG) { N[0] = nx / bd * dx / rho; N[1] = ny / bd; N[2] = nx / bd * dz / rho; if (c.q) rot(c.q, N[0], N[1], N[2], N); contact(b, A, q, null, null, null, N, o, c.mu ?? .45, kv); rot(b.q, q[0], q[1], q[2], A); x = b.p[0] + A[0]; y = b.p[1] + A[1]; z = b.p[2] + A[2]; } }
      for (const c of this.boxes) { if (x < c[0] || x > c[1] || z < c[2] || z > c[3]) continue; const o = c[4] + q[3] - y; if (o > -MG && o < q[3] + .03) { N[0] = 0; N[1] = 1; N[2] = 0; contact(b, A, q, null, null, null, N, o, .5, null); rot(b.q, q[0], q[1], q[2], A); y = b.p[1] + A[1]; } }
      for (const k of this.kin) { if (!k.on) continue; const ex = k.b[0] - k.a[0], ey = k.b[1] - k.a[1], ez = k.b[2] - k.a[2], t = Math.min(1, Math.max(0, ((x - k.a[0]) * ex + (y - k.a[1]) * ey + (z - k.a[2]) * ez) / (ex * ex + ey * ey + ez * ez))), px = x - k.a[0] - ex * t, py = k.wall && y < k.a[1] + k.wall ? 0 : y - k.a[1] - ey * t, pz = z - k.a[2] - ez * t, d = Math.hypot(px, py, pz) || 1e-6, o = q[3] * (k.wall ? 1 : .5) + k.r - d; if (o > 0) { N[0] = px / d; N[1] = py / d; N[2] = pz / d; F[0] = k.v[0] * h; contact(b, A, q, null, null, null, N, Math.min(o, .004), .3, [k.v[0] * h, k.v[1] * h, k.v[2] * h]); } }
    } }
    solveAll(5); const far = Math.max(.007, 2.4 * h);
    for (const b of bs) { if (!mob(b)) continue; { const x = b.p[0] - b.o[0], y = b.p[1] - b.o[1], z = b.p[2] - b.o[2], d = S(x * x + y * y + z * z); /* however hard two things are squeezed together, nothing may shoot away */ if (d > far) { const k = far / d; b.p[0] = b.o[0] + x * k; b.p[1] = b.o[1] + y * k; b.p[2] = b.o[2] + z * k; } } const i = 1 / h; for (let k = 0; k < 3; k++) b.v[k] = (b.p[k] - b.o[k]) * i * .9985; const a = b.q, o = b.oq, s = 2 * i * (a[0] * o[0] + a[1] * o[1] + a[2] * o[2] + a[3] * o[3] < 0 ? -1 : 1) * .997; b.w[0] = s * (-a[3] * o[0] + a[0] * o[3] - a[1] * o[2] + a[2] * o[1]); b.w[1] = s * (-a[3] * o[1] + a[0] * o[2] + a[1] * o[3] - a[2] * o[0]); b.w[2] = s * (-a[3] * o[2] - a[0] * o[1] + a[1] * o[0] + a[2] * o[3]);
      /* food is soft and damp: it grips what it lies on, so it does not keep rolling */
      if (b.hit && !b.liq) { const w = Math.hypot(b.w[0], b.w[1], b.w[2]), k = Math.max(0, 1 - 5 * h - (w ? 14 * h / w : 0)); b.w[0] *= k; b.w[1] *= k; b.w[2] *= k; } }
  }
}
