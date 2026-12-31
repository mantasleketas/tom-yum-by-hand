// A pair of posable hands: bones and flesh are blended as one smooth volume, meshed once, then skinned to 17 bones: 15 in the fingers, the palm, and a forearm that hinges at the wrist.
import * as THREE from 'three';
import { foodMat } from './food.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), sst = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// right hand, palm down, fingers towards -z, thumb towards -x. Each digit: root, direction, bend direction, bone lengths, radii
const DIG = [
  { p: [-.021, -.010, -.020], u: [-.60, -.10, -.79], m: [.62, -.62, -.40], l: [.040, .033, .027], r: [.0142, .0118, .0108, .0088] },
  { p: [-.0300, .0015, -.086], u: [-.13, 0, -1], m: [0, -1, 0], l: [.042, .026, .021], r: [.0104, .0092, .0082, .0072] },
  { p: [-.0092, .0035, -.091], u: [-.03, 0, -1], m: [0, -1, 0], l: [.047, .030, .022], r: [.0108, .0096, .0086, .0072] },
  { p: [.0118, .0020, -.086], u: [.08, 0, -1], m: [0, -1, 0], l: [.043, .028, .022], r: [.0102, .0090, .0080, .0068] },
  { p: [.0305, -.0020, -.075], u: [.20, 0, -1], m: [0, -1, 0], l: [.033, .020, .019], r: [.0090, .0079, .0071, .0061] },
].map(d => { const u = V(...d.u).normalize(), m = V(...d.m); m.addScaledVector(u, -m.dot(u)).normalize(); const J = [V(...d.p)]; for (const l of d.l) J.push(J.at(-1).clone().addScaledVector(u, l)); return { ...d, u, m, J, ax: u.clone().cross(m).normalize() }; });
const PALM = [[-.016, 0, -.004, -.029, .000, -.084, .0135, .0118], [-.006, .002, -.004, -.009, .0025, -.089, .0140, .0122], [.006, .001, -.004, .0118, .001, -.084, .0138, .0115], [.016, -.002, -.004, .0295, -.003, -.073, .0130, .0104], [-.015, -.010, -.014, -.028, -.011, -.050, .0160, .0125], [.018, -.009, -.012, .0285, -.009, -.056, .0135, .0110], [-.010, -.006, -.060, .018, -.006, -.058, .0120, .0110]];

function cone(x, y, z, ax, ay, az, bx, by, bz, ra, rb) { const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const palmD = (x, y, z) => { let d = cone(x, y / .74, z, 0, 0, .004, .004, -.004, .30, .0275, .043) * .8; for (const p of PALM) d = smin(d, cone(x, y, z, ...p), .011); return d; };
const digD = (f, x, y, z) => { let d = 1; for (let i = 0; i < 3; i++) { const a = f.J[i], b = f.J[i + 1]; d = smin(d, cone(x, y, z, a.x, a.y, a.z, b.x, b.y, b.z, f.r[i], f.r[i + 1]), .003); } for (let i = 1; i < 3; i++) { const a = f.J[i]; d = smin(d, Math.hypot(x - a.x + f.m.x * .001, y - a.y + f.m.y * .001, z - a.z + f.m.z * .001) - f.r[i] * .91, .007); } return d; };
const sdf = (x, y, z) => { const p = palmD(x, y, z); let d = p; for (const f of DIG) d = Math.min(d, smin(p, digD(f, x, y, z), f === DIG[0] ? .012 : .0075)); return d; };

function build() {                                     // surface nets over the distance field
  const h = .0034, x0 = -.1022, y0 = -.046, z0 = -.211, nx = 49, ny = 25, nz = 134, F = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * h, y = y0 + j * h, z = z0 + k * h; F[at(i, j, k)] = z > .02 ? cone(x, y / .74, z, 0, 0, .004, .004, -.004, .30, .0275, .043) * .8 : sdf(x, y, z); }
  const id = new Int32Array(F.length).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0; const c = []; for (let q = 0; q < 8; q++) c.push(F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]);
    if (c.every(v => v > 0) || c.every(v => v <= 0)) continue;
    for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const va = c[a], vb = c[a | b]; if (va > 0 !== vb > 0) { const t = va / (va - vb); sx += (a & 1) + (b === 1 ? t : 0); sy += (a >> 1 & 1) + (b === 2 ? t : 0); sz += (a >> 2) + (b === 4 ? t : 0); n++; } }
    id[at(i, j, k)] = pos.length / 3; pos.push(x0 + (i + sx / n) * h, y0 + (j + sy / n) * h, z0 + (k + sz / n) * h);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] <= 0;
    if (s !== F[at(i + 1, j, k)] <= 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
    if (s !== F[at(i, j + 1, k)] <= 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
    if (s !== F[at(i, j, k + 1)] <= 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
  }
  const nor = [], si = [], sw = [], e = .0012;
  for (let v = 0; v < pos.length; v += 3) {
    const x = pos[v], y = pos[v + 1], z = pos[v + 2], n = V(sdf(x + e, y, z) - sdf(x - e, y, z), sdf(x, y + e, z) - sdf(x, y - e, z), sdf(x, y, z + e) - sdf(x, y, z - e)).normalize(); nor.push(n.x, n.y, n.z);
    let bf = 0, bd = 9; DIG.forEach((f, i) => { const d = digD(f, x, y, z); if (d < bd) { bd = d; bf = i; } });
    const f = DIG[bf], th = bf === 0, s = (x - f.J[0].x) * f.u.x + (y - f.J[0].y) * f.u.y + (z - f.J[0].z) * f.u.z, near = 1 - sst(.001, th ? .016 : .009, bd), b = th ? .012 : .008;
    const w0 = near * sst(-b, b, s), w1 = sst(f.l[0] - .006, f.l[0] + .006, s), w2 = sst(f.l[0] + f.l[1] - .005, f.l[0] + f.l[1] + .005, s), B = 1 + bf * 3;
    const wf = sst(-.022, .048, z); if (wf > 0) { si.push(0, B, B + 1, 16); sw.push((1 - w0) * (1 - wf), w0 * (1 - w1) * (1 - wf), w0 * w1 * (1 - wf), wf); } else { si.push(0, B, B + 1, B + 2); sw.push(1 - w0, w0 * (1 - w1), w0 * w1 * (1 - w2), w0 * w1 * w2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3), 1));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); return g;
}
const nails = DIG.map((f, i) => { const n = f.m.clone().negate(), s = f.u.clone().cross(n), o = f.J[3].clone().addScaledVector(f.u, i ? .0002 : .0004); return new THREE.Matrix4().set(s.x, s.y, s.z, -s.dot(o), n.x, n.y, n.z, -n.dot(o), f.u.x, f.u.y, f.u.z, -f.u.dot(o), 0, 0, 0, 1); });
const joints = DIG.flatMap((f, i) => (i ? [0, 1, 2] : [1, 2, 2]).map(k => new THREE.Vector4(f.J[k].x, f.J[k].y, f.J[k].z, f.r[k])));
const SKIN = `
 float n=fbm(vO*48.), n2=fbm(vO*260.), fine=vn(vO*1300.);
 float dors=smoothstep(-.25,.45,vNo.y);
 c=mix(S(.78,.60,.52),S(.64,.475,.385),dors); c*=.84+.30*n; { float m1=fbm(vO*85.+3.), m2=fbm(vO*22.+9.); c=mix(c,S(.70,.38,.31),.30*m1); c=mix(c,S(.56,.45,.38),.35*smoothstep(.45,.70,m2)*dors); c*=1.-.10*smoothstep(.60,.72,vn(vO*vec3(520.,520.,230.)))*dors; for(int i=0;i<3;i++){ vec3 mq=i==0?vec3(.012,.0,.022):i==1?vec3(-.017,.0,.075):vec3(.008,.0,.128); c=mix(c,S(.30,.19,.14),smoothstep(.0013,.0007,length((vO-mq).xz)+.0004*n2)*.75*dors); } }
 { vec2 cr=vec2(vO.x*900.+n*9.,vO.z*620.+n2*4.); H=.00007*n2+.00004*fine+.000045*abs(sin(cr.x+cr.y))*abs(sin(cr.x-cr.y))*dors; }
 for(int i=0;i<15;i++){ vec3 q=vO-uJ[i].xyz; float k=exp(-dot(q,q)/(uJ[i].w*uJ[i].w*1.5)); if(k<.02) continue; float lines=pow(abs(sin(q.z*1050.+n*14.+q.x*160.)),4.);
  c=mix(c,S(.58,.33,.24),k*mix(.22,.42,dors)); H-=k*lines*.00008*dors; c*=1.-k*lines*.05; }
 float pl=max(smoothstep(.0011,.0002,abs(vO.z+.066+vO.x*.45+sin(vO.x*70.)*.003)),max(smoothstep(.0011,.0002,abs(vO.z+.052-vO.x*.25-vO.x*vO.x*14.)),smoothstep(.0012,.0002,abs(vO.x+.006+pow(abs(vO.z+.02),1.5)*1.3)))); pl*=(1.-dors)*smoothstep(-.009,-.016,vO.z)*smoothstep(-.084,-.079,vO.z);
 c=mix(c,S(.52,.29,.22),pl*.35); H-=pl*.0002;
 float vein=smoothstep(.10,.0,abs(fbm(vec3(vO.x*42.,2.,vO.z*13.))-.5))*dors*smoothstep(-.078,-.058,vO.z); c=mix(c,S(.50,.42,.36),vein*.13); H+=vein*.0005;
 rough=.50+n2*.20-.10*n;
 for(int i=0;i<5;i++){ vec3 q=(uN[i]*vec4(vO,1.)).xyz; float W=i==0?.0066:(i==4?.0047:.0056), Lb=i==0?.0135:.0110; float ex=abs(q.x)/W; float back=-Lb+ex*ex*.0026, fr=uJ[0].w*0.+.0052-ex*ex*.0022;
  float ins=smoothstep(1.02,.94,ex)*smoothstep(back-.0004,back+.0004,q.z)*smoothstep(fr+.0004,fr-.0004,q.z)*step(.001,q.y); float ed=(smoothstep(1.16,1.0,ex)*smoothstep(back-.0013,back,q.z)*smoothstep(fr+.0008,fr,q.z)*step(.001,q.y))-ins;
  c=mix(c,S(.50,.29,.21),clamp(ed,0.,1.)*.55); vec3 nc=mix(S(.82,.55,.46),S(.87,.64,.55),smoothstep(back,fr,q.z)); nc=mix(nc,S(.93,.83,.74),smoothstep(fr-.0010,fr-.0005,q.z)*.5); nc=mix(nc,S(.94,.83,.77),smoothstep(.0030,.0010,length(vec2(q.x,q.z-back))) *.6);
  c=mix(c,nc,ins); rough=mix(rough,.40,ins); H+=ins*.00030; }
 if(uRed>.01){ /* beetroot juice: on the fingertips first, then the inside of the hand, and it stays in the creases */ float tp_=0.; for(int i=0;i<5;i++){ vec3 q=(uN[i]*vec4(vO,1.)).xyz; tp_=max(tp_,exp(-dot(q,q)/(i==0?.00090:.00062))); } float p_=fbm(vO*52.+5.), p2=fbm(vO*150.+2.), f_=max(tp_,max(smoothstep(-.070,-.120,vO.z)*(1.-.55*dors),smoothstep(.02,-.05,vO.z)*(1.-dors)*.55)); float k_=clamp(f_*(.40+1.1*p_)*uRed*1.25,0.,1.); float l_=dot(c,vec3(.35,.5,.15)); vec3 rd=mix(S(.72,.13,.26),S(.50,.03,.13),p2); c=mix(c,rd*(.45+1.9*l_),k_*.80); c=mix(c,c*vec3(.62,.30,.42),pl*k_*.6); }
 if(uDirt>.02){ float g1=smoothstep(.62-.35*uDirt,.72-.35*uDirt,fbm(vO*75.+11.)+.10*step(vO.z,-.05))*step(.02,uDirt); c=mix(c,mix(S(.40,.33,.29),S(.62,.25,.12),smoothstep(.56,.66,fbm(vO*190.))),g1*.10); rough=mix(rough,.24,uWet*.7); } else rough=mix(rough,.24,uWet*.7);
 if(uFoam>.02){ float mk=smoothstep(.055,.015,vO.z+.018*fbm(vO*60.)), f1=fbm(vO*70.+3.), bu=vn(vO*900.); float fo=smoothstep(.52-.06*uFoam,.80-.06*uFoam,f1)*uFoam*mk; c=mix(c,c*.72+.24,.40*uFoam*mk); c=mix(c,vec3(.86,.86,.85)*(.90+.12*bu),fo*.74); rough=mix(rough,.42,fo); H+=fo*(.0007+.00022*bu); }
 if(uGlv>.5){ /* thin nitrile gloves, a little wrinkled, with a rolled cuff */ float e_=.052+.004*sin(vO.x*90.)+.003*sin(vO.y*120.), gl=step(vO.z,e_), cu=smoothstep(.0050,.0015,abs(vO.z-e_+.003)); if(gl>.5){ float w1=fbm(vec3(vO.x*70.,vO.y*70.,vO.z*32.)), w2=abs(fbm(vO*vec3(120.,120.,46.)+7.)-.5); c=mix(S(.075,.135,.225),S(.12,.20,.31),w1); c*=1.+.35*cu; rough=.66-.10*w1; H=.0005*w1*smoothstep(-.10,.03,vO.z)+.0004*smoothstep(.10,.0,w2)*smoothstep(-.14,.02,vO.z)+.0010*cu; if(uFoam>.02) c=mix(c,vec3(.80),.35*uFoam*smoothstep(.40,.62,fbm(vO*70.+3.))); rough=mix(rough,.18,uWet*.7); } }`;

const POSES = {                                        // bend per joint for thumb, index, middle, ring, little
  idle: [[.08, .18, .22, 0, .30], [.26, .38, .20, .03], [.38, .50, .27, 0], [.47, .58, .31, -.03], [.52, .60, .33, -.08]],
  open: [[-.05, .02, .05], [.05, .10, .06], [.04, .08, .05], [.06, .10, .05], [.10, .12, .06]],
  reach: [[.05, .28, .25, .20, .55], [.28, .42, .22, .05], [.32, .48, .25, .01], [.36, .50, .26, -.04], [.42, .48, .26, -.10]],
  cup: [[.10, .22, .25], [.42, .42, .25], [.46, .46, .26], [.50, .46, .28], [.55, .46, .28]],
  grip: [[.62, .55, .50], [1.15, 1.30, .60], [1.22, 1.35, .62], [1.25, 1.35, .62], [1.25, 1.30, .60]],
  claw: [[.05, .20, .25], [.45, .62, .35], [.45, .65, .38], [.48, .65, .38], [.50, .62, .36]],
  fist: [[.31, .60, .62, .18, .30], [1.30, 1.45, .75], [1.35, 1.50, .75], [1.35, 1.50, .75], [1.35, 1.45, .75]],
  flat: [[-.02, .0, .0], [.02, .03, .02], [.0, .02, .02], [.02, .03, .02], [.05, .04, .02]],
  pinch: [[-0.029, 0.904, -0.152, 0.775, 0.978], [1.451, 0.451, -0.003, 0.173], [1.443, 0.596, 0.143, -0.187], [1.16, 0.909, 0.372, -0.166], [0.778, 0.821, 0.455, 0.165]],
  // the fifth number swings the thumb across the palm. These three were solved from where a cook's fingers touch, not posed by eye
  pinchW: [[-0.25, 0.901, 0.606, 0.754, 0.953], [1.312, 0.701, 0.256, 0.137], [1.344, 0.842, 0.271, -0.08], [1.161, 0.943, 0.449, -0.163], [0.776, 0.842, 0.471, 0.165]],
  knife: [[0.174, -0.106, -0.047, -0.17, 0.41], [0.546, 1.195, 0.232, -0.173], [0.863, 1.418, 0.827, 0.034], [1.198, 1.381, 0.23, 0.151], [1.369, 0.999, 0.318, -0.071]],
  pestle: [[0.309, 0.578, 0.542, 0.184, -0.311], [1.382, 0.674, 0.732, 0.006], [1.456, 0.808, 0.934, -0.057], [1.296, 1.04, 0.772, -0.118], [0.765, 1.102, 0.638, 0.167]],
  flat_: [[-0.047, 0.82, -0.108, 0.52, 0.817], [1.45, 1.246, 0.403, 0.163], [1.339, 1.746, 0.509, 0.017], [1.308, 1.748, 0.732, -0.028], [1.462, 1.452, 0.947, -0.162]],
  // spread is the fourth number: sideways, away from the middle finger
  glide: [[.12, .10, .12, 0], [.10, .10, .08, .05], [.08, .10, .08, .01], [.10, .10, .08, -.05], [.14, .12, .08, -.12]],
  wrap: [[.55, .30, .25, 0], [.55, .60, .40, .10], [.60, .62, .42, .02], [.62, .62, .42, -.08], [.62, .60, .40, -.18]],
  tips: [[.35, .30, .20, 0], [.62, .62, .28, .06], [.62, .66, .30, .01], [.64, .66, .30, -.05], [.66, .62, .30, -.12]],
  wet: [[.05, .08, .10, 0], [.16, .18, .12, .09], [.14, .18, .12, .02], [.17, .18, .12, -.07], [.22, .20, .12, -.16]],
  hold: [[.02, .20, .20], [.42, .52, .30], [.46, .55, .32], [.50, .55, .32], [.52, .55, .32]],
};
/** the point between thumb and fingers of a fine and a wide pinch */
export const PINCH = { pinch: [-0.0203, -0.0782, -0.0671], pinchW: [-0.0204, -0.0668, -0.0597] };
/** where a hand sits on a tool, in the tool's own space */
export const GRIP = { knife: { p: [0.0337, 0.023, 0.0624], q: [0.083, 0.362, 0.016, 0.928] }, pestle: { p: [0.0748, 0.0274, -0.0225], q: [-0.507, 0.371, -0.581, 0.517], spin: true }, flat: { p: [0.0604, 0.0437, -0.0184], q: [0.466, -0.187, 0.437, -0.746] } };
/** the guiding claw: finger tips tucked back, knuckles against the blade (the plane z = 0), food running along +z, for four thicknesses of food */
const CLAW = [[0.007, [0.0384, 0.0365, 0.1448], [0.083, 0.031, -0.156, 0.984], [[-0.062, 0.838, 0.687, 0.182, 0.219], [0.176, 1.156, 0.771, -0.195], [0.136, 1.581, 0.643, -0.087], [0.16, 1.354, 0.788, 0.058], [0.232, 0.643, 0.733, 0.199]]], [0.011, [0.0493, 0.0367, 0.1425], [0.106, 0.061, -0.159, 0.98], [[-0.02, 0.438, 0.271, -0.22, 0.382], [0.111, 1.203, 0.723, -0.194], [0.195, 1.586, 0.656, -0.077], [0.345, 1.283, 0.775, 0.073], [0.394, 0.607, 0.686, 0.199]]], [0.017, [0.0533, 0.0503, 0.1404], [0.052, 0.111, -0.178, 0.976], [[0.327, 0.093, 0.712, 0.123, 0.133], [0, 1.167, 0.807, -0.196], [-0.153, 1.751, 0.836, -0.064], [0.235, 1.62, 0.396, 0.097], [0.428, 0.713, 0.611, 0.201]]], [0.024, [0.0173, 0.0833, 0.1438], [0.022, 0.072, -0.012, 0.997], [[0.103, 0.805, 0.368, 0.332, 0.318], [0.198, 1.017, 0.656, -0.217], [-0.158, 1.739, 0.721, -0.07], [0.055, 1.744, 0.933, 0.078], [0.388, 0.651, 0.455, 0.218]]]];
const poseOf = q => typeof q === 'string' ? POSES[q] : q, mix = (a, b, k) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], k)) : a + (b - a) * k;
/** half way from one finger pose to another */
export const mixPose = (a, b, k) => mix(poseOf(a), poseOf(b), k);
export function claw(r) { let i = 0; while (i < CLAW.length - 2 && r > CLAW[i + 1][0]) i++; const a = CLAW[i], b = CLAW[i + 1], k = Math.min(1, Math.max(0, (r - a[0]) / (b[0] - a[0]))); return { p: mix(a[1], b[1], k), q: new THREE.Quaternion(...a[2]).slerp(new THREE.Quaternion(...b[2]), k), pose: mix(a[3], b[3], k) }; }
/* ---------- touch: hands, fingers and handles as capsules ---------- */
const Y = V(0, 1, 0), Z = V(0, 0, 1), qz = new THREE.Quaternion(), WR = V(0, -.001, .012), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = V(0, 0, 0), vb = V(0, 0, 0), vo = V(0, 0, 0), cl = (x, a, b) => Math.min(b, Math.max(a, x));
/** gap between two capsules [ax,ay,az,bx,by,bz,ra,rb]; negative means they overlap */
export function capGap(p, q) {
  const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = q[3] - q[0], vy = q[4] - q[1], vz = q[5] - q[2], wx = p[0] - q[0], wy = p[1] - q[1], wz = p[2] - q[2];
  const a = ux * ux + uy * uy + uz * uz + 1e-12, e = vx * vx + vy * vy + vz * vz + 1e-12, b = ux * vx + uy * vy + uz * vz, c = ux * wx + uy * wy + uz * wz, f = vx * wx + vy * wy + vz * wz, D = a * e - b * b;
  let s = D > 1e-14 ? cl((b * f - c * e) / D, 0, 1) : .5, t = (b * s + f) / e; if (t < 0) { t = 0; s = cl(-c / a, 0, 1); } else if (t > 1) { t = 1; s = cl((b - c) / a, 0, 1); }
  return Math.hypot(wx + ux * s - vx * t, wy + uy * s - vy * t, wz + uz * s - vz * t) - p[6] - (p[7] - p[6]) * s - q[6] - (q[7] - q[6]) * t;
}
export const minGap = (A, B) => { let g = 9; for (const a of A) for (const b of B) { const d = capGap(a, b); if (d < g) g = d; } return g; };
const LAG = [1, 0, 1.5, 3, 4.5];                       // fingers do not close all at once: the index leads, the little finger trails
export function makeHands(scene) {
  const u = { uN: { value: nails }, uJ: { value: joints }, uDirt: { value: 0 }, uFoam: { value: 0 }, uWet: { value: 0 }, uRed: { value: 0 }, uGlv: { value: 0 } };
  const geo = build(); { /* inside the sleeve the arm gets thinner, so no skin comes through the cloth when the elbow folds */ const P = geo.attributes.position; let cx = 0, cy = 0, n = 0; for (let i = 0; i < P.count; i++) if (P.getZ(i) > .19) { cx += P.getX(i); cy += P.getY(i); n++; } cx /= n || 1; cy /= n || 1; for (let i = 0; i < P.count; i++) { const k = cl((P.getZ(i) - .178) / .034, 0, 1), q = 1 - .38 * k * k * (3 - 2 * k); if (k) P.setXY(i, cx + (P.getX(i) - cx) * q, cy + (P.getY(i) - cy) * q); } }
  const mat = foodMat(SKIN, u, { sheen: .25, sheenColor: new THREE.Color(.8, .3, .2), sheenRoughness: .5 });
  const one = side => {
    const root = new THREE.Bone(), bones = [root], dig = DIG.map(f => { let par = root, base = V(0, 0, 0); return [0, 1, 2].map(i => { const b = new THREE.Bone(); b.position.copy(f.J[i]).sub(base); base = f.J[i]; par.add(b); par = b; bones.push(b); return b; }); });
    const fa = new THREE.Bone(); fa.position.copy(WR); root.add(fa); bones.push(fa);
    const m = new THREE.SkinnedMesh(geo, mat); m.add(root); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.scale.x = side; scene.add(m);
    const cur = POSES.idle.map(a => [a[0], a[1], a[2], 0, 0]);
    const put = (v, p, q) => { v.x *= side; return v.applyQuaternion(q).add(p); };
    const o = { m, side, sc: null, pose: 'idle', p: V(.2 * side, -.5, -.3), q: new THREE.Quaternion(),
      tip: d => { m.updateMatrixWorld(true); const v = DIG[d].J[3].clone().sub(DIG[d].J[2]).applyMatrix4(dig[d][2].matrixWorld); return m.worldToLocal(v); },
      /** three capsules of one finger, bent by k times pose c */
      finger(d, c, k, p, q, out = []) { const f = DIG[d]; qa.setFromAxisAngle(Y, c[3] || 0); if (c[4]) qa.premultiply(qz.setFromAxisAngle(Z, c[4])); vo.copy(f.J[0]); put(va.copy(vo), p, q); for (let i = 0; i < 3; i++) { qa.multiply(qb.setFromAxisAngle(f.ax, c[i] * k)); vo.add(vb.copy(f.J[i + 1]).sub(f.J[i]).applyQuaternion(qa)); put(vb.copy(vo), p, q); out.push([va.x, va.y, va.z, vb.x, vb.y, vb.z, f.r[i], f.r[i + 1]]); va.copy(vb); } return out; },
      caps(p, q) { const out = []; for (let d = 0; d < 5; d++) this.finger(d, cur[d], 1, p, q, out); for (const c of PALM) { put(va.set(c[0], c[1], c[2]), p, q); put(vb.set(c[3], c[4], c[5]), p, q); out.push([va.x, va.y, va.z, vb.x, vb.y, vb.z, c[6], c[7]]); } put(va.set(0, 0, .004), p, q); put(vb.set(0, 0, .16).applyQuaternion(fa.quaternion).add(WR), p, q); out.push([va.x, va.y, va.z, vb.x, vb.y, vb.z, .021, .029]); return out; },
      /** close every finger until it meets something in B */
      fit(B, p, q, hi = 1.15, press = .0012) { const P = poseOf(this.pose); this.sc = P.map((c, d) => { let k = 0; for (let t = 0; t <= hi + .001; t += hi / 9) { if (minGap(this.finger(d, c, t, p, q), B) < -press) break; k = t; } return k; }); },
      /** the forearm leaves the wrist towards v, given in hand space */
      arm(v, dt) { const a = Math.acos(cl(v.z / (v.length() || 1), -1, 1)), L = 1.5; qb.setFromUnitVectors(va.set(0, 0, 1), vb.copy(v).normalize()); if (a > L) qb.slerp(qa.identity(), 1 - L / a); fa.quaternion.copy(qb); },
      update(dt) { const P = poseOf(this.pose); DIG.forEach((f, d) => { const s = this.sc ? this.sc[d] : 1, k = Math.min(1, dt * (15 - LAG[d])); cur[d][4] += ((P[d][4] || 0) - cur[d][4]) * k; for (let i = 0; i < 3; i++) cur[d][i] += (P[d][i] * s - cur[d][i]) * k; cur[d][3] += ((P[d][3] || 0) - cur[d][3]) * k; for (let i = 0; i < 3; i++) { dig[d][i].quaternion.setFromAxisAngle(f.ax, cur[d][i]); if (!i) dig[d][0].quaternion.premultiply(qb.setFromAxisAngle(Y, cur[d][3])); } if (!d) dig[0][0].quaternion.premultiply(qz.setFromAxisAngle(Z, cur[0][4])); }); } };
    return o;
  };
  return { right: one(1), left: one(-1), u, verts: geo.attributes.position.count };
}
