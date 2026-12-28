// Years of use: knife cuts and rings in the table, uneven glazed tiles, and grease on metal that can be scrubbed off.
import * as THREE from 'three';
const N2 = `
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float h3_(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3_(i),h3_(i+vec3(1,0,0)),f.x),mix(h3_(i+vec3(0,1,0)),h3_(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3_(i+vec3(0,0,1)),h3_(i+vec3(1,0,1)),f.x),mix(h3_(i+vec3(0,1,1)),h3_(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
/** add world position and code to a material: col runs after the base colour, nor after the normal (it may read the height H_) */
function hook(m, key, { head = '', col = '', rough = '', nor = '' }) {
  const prev = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); s.vertexShader = 'varying vec3 vWq,vWm;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWq=(modelMatrix*vec4(transformed,1.)).xyz; vWm=normalize(mat3(modelMatrix)*objectNormal);');
    s.fragmentShader = 'varying vec3 vWq,vWm;\n' + N2 + head + '\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float H_=0., rA_=0.;\n' + col).replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+rA_,.04,1.);\n' + rough).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + nor);
  };
  m.customProgramCacheKey = () => key + (k ? k() : ''); return m;
}
const BUMP = 'normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(H_),dFdy(H_)),faceDirection);\n';
/** an old teak table: every plank a little different, dirt in the joints, cuts beside the block, rings and scorches */
export const oldWood = (m, z0, pw) => hook(m, 'oldwood', {
  head: `float cut(vec2 p,float s,float sd,float dens,float aa){ vec2 g=p/s,i=floor(g),f=fract(g)-.5; if(h2(i+sd)>dens) return 0.; float a=(h2(i+sd+3.1)-.5)*1.5; vec2 d=vec2(sin(a),cos(a)),q=f-(vec2(h2(i+sd+5.),h2(i+sd+9.))-.5)*.36; float l=.14+.22*h2(i+sd+1.7),u=dot(q,d); if(abs(u)>l) return 0.; float v=abs(q.x*d.y-q.y*d.x)*s,w=(.00016+.00034*h2(i+sd+2.3))*(1.-u*u/(l*l)); return smoothstep(w+aa,w*.4,v)*min(1.,w*2.2/aa); }
   float ring(vec2 p,vec2 c,float r,float w){ float d=abs(length(p-c)-r); return smoothstep(w,w*.35,d)*(.35+.65*n2(p*46.+c*9.)); }`,
  col: `{ vec2 p=vWq.xz; float up=smoothstep(.6,.9,vWm.y)*step(.80,vWq.y)*step(vWq.y,.88), aa=length(fwidth(p))*.75;
   float pl=(p.y-(${z0.toFixed(4)}))/${pw.toFixed(4)}, id=floor(pl), e=abs(fract(pl)-.5)*2.; float tone=h2(vec2(id,3.));
   float g1=n2(vec2(p.x*22.+id*7.,p.y*760.)), g2_=n2(vec2(p.x*90.,p.y*2100.)), big=n2(p*vec2(4.5,9.)+id), mid=n2(p*vec2(17.,30.));
   float near=1./(1.+aa*2600.); diffuseColor.rgb*=mix(1.,.72+.56*g1,.45*near+.12); diffuseColor.rgb*=1.-.20*g2_*near;
   if(up>0.){ diffuseColor.rgb*=mix(vec3(.80,.78,.76),vec3(1.16,1.12,1.05),tone); diffuseColor.rgb*=.80+.40*big;
    float work=exp(-dot((p-vec2(.06,-.40))*vec2(1.7,2.6),(p-vec2(.06,-.40))*vec2(1.7,2.6)))+.22, stove=smoothstep(.55,.0,abs(p.x+.68)-.36);
    float c=cut(p,.052,1.,.50*work,aa)+cut(p.yx*vec2(1,-1)+.7,.071,17.,.34*work,aa)*.8+cut(mat2(.8,.6,-.6,.8)*p,.034,41.,.36*work,aa)*.7; c=min(c,1.); diffuseColor.rgb*=1.-.62*c; H_-=.00022*c;
    float wearT=smoothstep(.42,.75,work*.62+.42*mid+.16*big); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.35,.5,.15)))*vec3(1.30,1.16,.98),wearT*.38); rA_+=wearT*.16;
    float gr=smoothstep(.40,.95,stove*(.55+.75*mid)); diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.55,.46),gr*.62); rA_-=gr*.12;
    float sp=smoothstep(.86,.93,n2(p*260.))*smoothstep(.10,.8,stove)*step(.45,n2(p*21.)); diffuseColor.rgb*=1.-.34*sp; rA_-=.14*sp;
    float rg=ring(p,vec2(.335,-.345),.041,.0032)*.8+ring(p,vec2(.306,-.362),.041,.0026)*.5+ring(p,vec2(-.985,-.285),.056,.0040)+ring(p,vec2(1.02,-.265),.047,.0034)*.7+ring(p,vec2(-1.36,-.30),.050,.0036)*.8; diffuseColor.rgb*=1.-.36*min(rg,1.); rA_+=.10*rg;
    float bn=smoothstep(.030,.012,length((p-vec2(-.235,-.268))*vec2(1.,1.7))+.010*n2(p*140.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.016,.009,.006),bn*.72); rA_+=.2*bn;
    float gap=smoothstep(1.-.016-aa*7.,1.,e); diffuseColor.rgb*=1.-.72*gap; H_-=.0009*smoothstep(.965,1.,e);
    rA_+=(.5-big)*.16+(.5-g1)*.10*near; } H_+=.000045*g1*near; }`, nor: BUMP });
/** hand-pressed tiles: each one sits at its own angle under a wavy glaze, with crazing and brown grout */
export const oldTiles = (m, s, y0) => hook(m, 'oldtiles', {
  col: `vec2 tq=vec2(vWq.x,vWq.y-${y0.toFixed(4)})/${s.toFixed(4)}, ti=floor(tq), tf=fract(tq)-.5; float ta=length(fwidth(tq))*.7; float r1=h2(ti+1.3),r2=h2(ti+7.7),r3=h2(ti+13.1), wob=.006*(n2(tq*5.)-.5); float ed=max(abs(tf.x),abs(tf.y))+wob; float gt=smoothstep(.476-ta,.484+ta,ed);
   { vec3 a=mix(vec3(.45,.52,.44),vec3(.60,.64,.55),r1); if(r2>.90) a=mix(a,vec3(.40,.50,.46),.6); a*=.86+.24*n2(tq*3.+r3*9.); a*=1.-.13*smoothstep(.36,.476,ed); a=mix(a,a*vec3(1.05,.98,.84),n2(tq*1.3)*.8);
    vec2 cq=tq*vec2(9.,9.); float cz=abs(n2(cq+r1*7.)-.5)*1.; float cr=smoothstep(.022,.0,cz)*step(.45,r3)*smoothstep(.06,.0,ta); a*=1.-.16*cr;
    float low=smoothstep(.55,.0,tq.y), st=smoothstep(1.3,.2,abs(vWq.x+.68)); float gs=smoothstep(.50,.78,n2(tq*vec2(6.,2.4))*.65+n2(tq*19.)*.35+.16*st+.10*low)*(.25+.75*st); a=mix(a,a*vec3(.80,.68,.46),gs*.55); rA_+=.20*gs;
    vec3 g=mix(vec3(.34,.30,.24),vec3(.20,.16,.12),n2(vWq.xy*60.)*.6+.4*low); diffuseColor.rgb=mix(a,g,gt); rA_+=gt*.65; H_=-.0011*smoothstep(.440,.492,ed)+.00055*n2(tq*3.1+r2*5.)+.00016*n2(tq*11.); }`,
  nor: 'normal=normalize(normal+(1.-gt)*(mat3(viewMatrix)*vec3(r2-.5,r3-.5,0.))*.075);\n' + BUMP });
/** a floor of worn red clay tiles */
export const oldFloor = m => hook(m, 'oldfloor', { col: `{ vec2 q=vWq.xz/.20,i=floor(q),f=abs(fract(q)-.5); float a=length(fwidth(q)),e=max(f.x,f.y),r=h2(i); vec3 c=mix(vec3(.105,.060,.044),vec3(.150,.088,.062),r); c*=.72+.45*n2(vWq.xz*9.)+.14*n2(vWq.xz*60.); float g=smoothstep(.482-a,.492+a,e); c=mix(c,vec3(.07,.055,.045),g); diffuseColor.rgb=c; rA_+=.25*g+.18*(n2(vWq.xz*14.)-.5); }` });
/* ---------- grease. A small map per pot: r film, g burnt on, b suds, a wet ---------- */
export class Grime {
  constructor(n, mode, a, b, W = 128, H = 64) { this.n = n; this.mode = mode; this.a = a; this.b = b; this.W = W; this.H = H; this.d = new Uint8Array(W * H * 4); this.f = new Float32Array(W * H * 4); this.t = new THREE.DataTexture(this.d, W, H); this.t.magFilter = this.t.minFilter = THREE.LinearFilter; if (mode === 'lathe') this.t.wrapS = THREE.RepeatWrapping; this.t.needsUpdate = true; this.u = { gT: { value: this.t }, gA: { value: new THREE.Vector4(...a, mode === 'lathe' ? 0 : 1) } }; this.live = 0; }
  /** paint: fn(u, v) -> [film, burnt] */
  fill(fn) { for (let j = 0; j < this.H; j++) for (let i = 0; i < this.W; i++) { const [r, g] = fn((i + .5) / this.W, (j + .5) / this.H), k = (j * this.W + i) * 4; this.f[k] = Math.max(0, Math.min(1, r)); this.f[k + 1] = Math.max(0, Math.min(1, g)); } this.full = this.sum(); this.push(); return this; }
  sum() { let s = 0; for (let k = 0; k < this.f.length; k += 4) s += this.f[k] + this.f[k + 1]; return s; }
  get left() { return this.full ? this.sum() / this.full : 0; }
  push() { for (let k = 0; k < this.f.length; k++) this.d[k] = this.f[k] * 255; this.t.needsUpdate = true; }
  /** object space point and normal -> map coordinates */
  uv(p, n) { if (this.mode !== 'lathe') return [(p.x - this.a[0]) / this.a[2] + .5, (p.z - this.a[1]) / this.b + .5]; const R = Math.hypot(p.x, p.z) || 1e-4, io = (n.x * p.x + n.z * p.z) / R - n.y * .6, t = Math.max(0, Math.min(1, R / this.a[0] * .5 + p.y / this.a[1] * .5)); return [Math.atan2(p.z, p.x) / 6.28318 + .5, io > 0 ? .5 + t * .5 : t * .5]; }
  /** rub at a point. pw 0..1 how well it works. Returns how much came off */
  rub(p, n, r, pw, dt) {
    const [u, v] = this.uv(p, n), lathe = this.mode === 'lathe', ru = lathe ? r / (6.28318 * Math.max(.03, Math.hypot(p.x, p.z))) : r / this.a[2], rv = lathe ? r / (this.a[0] + this.a[1]) * .9 : r / this.b, W = this.W, H = this.H; let off = 0; const j0 = Math.floor((v - rv) * H), j1 = Math.ceil((v + rv) * H), i0 = Math.floor((u - ru) * W), i1 = Math.ceil((u + ru) * W);
    for (let j = Math.max(0, j0); j <= Math.min(H - 1, j1); j++) { if (lathe && (j + .5 > H / 2) !== (v > .5)) continue; for (let i = i0; i <= i1; i++) { if (!lathe && (i < 0 || i >= W)) continue; const a = ((i + .5) / W - u) / ru, b = ((j + .5) / H - v) / rv, q = a * a + b * b; if (q > 1) continue; const k = (j * W + (i % W + W) % W) * 4, w = (1 - q * q) * dt, f = this.f, r0 = f[k], g0 = f[k + 1]; f[k] = Math.max(0, r0 - w * 3.0 * pw); f[k + 1] = Math.max(0, g0 - w * 1.25 * pw); off += r0 - f[k] + g0 - f[k + 1]; if (pw > .5) { f[k + 2] = Math.min(1, f[k + 2] + w * 5); f[k + 3] = Math.min(1, f[k + 3] + w * 6); } } } this.live = 5; this.push(); return off;
  }
  /** suds die down and the metal dries */
  tick(dt) { if (this.live <= 0) return; this.live -= dt; const f = this.f, a = Math.exp(-dt * .75), b = Math.exp(-dt * .35); for (let k = 2; k < f.length; k += 4) { f[k] *= a; f[k + 1] *= b; if (this.live <= 0) f[k] = f[k + 1] = 0; } this.push(); }
}
/** metal that carries a Grime map. Without one it still gets scratches, dull spots and dried water marks */
export function used(m, g) {
  const lathe = !g || g.mode === 'lathe', key = g ? 'gr' + g.mode : 'used', prev = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m);
  m.onBeforeCompile = (s, r) => {
    prev?.call(m, s, r); if (g) { Object.assign(s.uniforms, g.u); s.uniforms.gB = { value: g.mode === 'lathe' ? 1 : g.b }; }
    s.vertexShader = 'varying vec3 vGp,vGn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGp=position; vGn=normal;');
    s.fragmentShader = 'varying vec3 vGp,vGn;\n' + (g ? 'uniform sampler2D gT; uniform vec4 gA; uniform float gB;\n' : '') + N2 + s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
     { float a_=n3(vGp*28.+3.), b_=n3(vGp*95.), f_=n3(vGp*410.); roughnessFactor=clamp(roughnessFactor+(a_-.5)*.22+(b_-.5)*.10,.10,1.); diffuseColor.rgb*=.86+.16*a_+.06*b_; float wm=smoothstep(.030,.0,abs(b_-.56))*smoothstep(.45,.7,a_); roughnessFactor+=.16*wm; diffuseColor.rgb*=1.+.05*wm;
     ${g ? `vec2 gu; ${lathe ? 'float R_=length(vGp.xz)+1e-5, io=dot(vGn.xz,vGp.xz)/R_-vGn.y*.6, t_=clamp(R_/gA.x*.5+vGp.y/gA.y*.5,0.,1.); gu=vec2(atan(vGp.z,vGp.x)/6.28318+.5, io>0.?.5+t_*.5:t_*.5);' : 'gu=vec2((vGp.x-gA.x)/gA.z+.5,(vGp.z-gA.y)/gB+.5);'}
     vec4 g4=texture2D(gT,gu); float nz=.45*b_+.30*f_+.25*a_; float gr=smoothstep(.10,.62,g4.r*(.35+1.25*nz)), n9=n3(vGp*900.), bu=smoothstep(.12,.52,g4.g*(.18+.95*nz+.42*n9)), bz=.5*n9+.5*f_, su=smoothstep(.22,.55,g4.b*(.25+1.2*f_)), we=smoothstep(.1,.6,g4.a);
     vec3 film=mix(vec3(.30,.20,.085),vec3(.13,.080,.035),nz); ${lathe ? 'diffuseColor.rgb=mix(diffuseColor.rgb,film,gr*.62); metalnessFactor*=1.-.62*gr;' : 'diffuseColor.rgb=mix(diffuseColor.rgb,film*.55,gr*.60); metalnessFactor*=1.-gr;'} roughnessFactor=mix(roughnessFactor,.30+.34*f_,gr);
     diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.070,.038,.017),vec3(.018,.011,.008),smoothstep(.35,.95,bu))*(.45+1.1*bz),bu*.90); metalnessFactor*=1.-bu; roughnessFactor=mix(roughnessFactor,.44+.35*bz,bu); roughnessFactor=mix(roughnessFactor,.12,we*(1.-su)*.8);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.71)*(.80+.25*f_),su*.88); metalnessFactor*=1.-su; roughnessFactor=mix(roughnessFactor,.5,su);` : ''} }`);
  };
  m.customProgramCacheKey = () => key + (k ? k() : ''); return m;
}
/** an enamel bowl after some years: hairline scratches, a tea-coloured shadow in the foot and black chips along the rim */
export const chipped = m => { const prev = m.onBeforeCompile, k = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = (s, r) => { prev?.call(m, s, r); s.vertexShader = 'varying vec3 vGp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGp=position;'); s.fragmentShader = 'varying vec3 vGp;\n' + N2 + s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n { float a_=n3(vGp*60.+1.), b_=n3(vGp*340.); diffuseColor.rgb*=.90+.13*a_; float ch=smoothstep(.905,.925,n3(vGp*vec3(120.,190.,120.)+7.)+.03*b_); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.026,.025),ch); roughnessFactor=mix(roughnessFactor+.10*a_,.7,ch); }'); }; m.customProgramCacheKey = () => 'chip' + (k ? k() : ''); return m; };
/** a box with worn, rounded edges */
export function softBox(w, h, d, r) {
  const g = new THREE.BoxGeometry(w, h, d, 3, 3, 3), p = g.attributes.position, n = g.attributes.normal, S = [w / 2, h / 2, d / 2], q = [0, 0, 0], c = [0, 0, 0];
  for (let i = 0; i < p.count; i++) { q[0] = p.getX(i); q[1] = p.getY(i); q[2] = p.getZ(i); for (let k = 0; k < 3; k++) { const t = Math.round((q[k] / (2 * S[k]) + .5) * 3); q[k] = [-S[k], -S[k] + r, S[k] - r, S[k]][t]; c[k] = Math.max(-S[k] + r, Math.min(S[k] - r, q[k])); } const l = Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) || 1, u = [0, 1, 2].map(k => (q[k] - c[k]) / l); p.setXYZ(i, c[0] + u[0] * r, c[1] + u[1] * r, c[2] + u[2] * r); n.setXYZ(i, ...u); } return g;
}
