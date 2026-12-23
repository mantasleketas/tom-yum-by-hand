// Renderer: one sun with a tight shadow, image-based fill light, and a lean post chain (contact shading, depth of field, glow, film curve).
import * as THREE from 'three';
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// 8-tap soft shadow in place of three's 17 taps
{ const c = THREE.ShaderChunk.shadowmap_pars_fragment, a = c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'); if (a > 0 && b > a) THREE.ShaderChunk.shadowmap_pars_fragment = c.slice(0, a) + `#if defined( SHADOWMAP_TYPE_PCF )
 vec2 tx=vec2(1.)/shadowMapSize*shadowRadius; shadow=0.; for(int i=0;i<8;i++){ float r_=sqrt((float(i)+.5)*.125),a_=float(i)*2.39996; shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(a_),sin(a_))*r_*tx,shadowCoord.z); } shadow*=.125;
` + c.slice(b); }
export function makeRenderer(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.info.autoReset = true;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .02, 12); scene.add(cam);
  const sun = new THREE.DirectionalLight(0xfff0d6, 3.6), dir = V(.62, 1.25, -.72).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0002; sun.shadow.normalBias = .0012; sun.shadow.radius = 3.2; const sc = sun.shadow.camera; sc.near = .1; sc.far = 4; scene.add(sun, sun.target);
  const focus = (p, s) => { const t = s / 1024; const x = Math.round(p.x / t) * t, z = Math.round(p.z / t) * t; sun.target.position.set(x, p.y, z); sun.position.set(x, p.y, z).addScaledVector(dir, 2); if (Math.abs(sc.right - s) > .02) { sc.left = -s; sc.right = s; sc.top = s; sc.bottom = -s; sc.updateProjectionMatrix(); } };
  const fill = new THREE.HemisphereLight(0xeaf2ff, 0xb09a80, .75); scene.add(fill);
  const HF = THREE.HalfFloatType, main = new THREE.WebGLRenderTarget(4, 4, { type: HF, samples: 2 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const rt = () => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false }), h1 = rt(), h2 = rt(), q1 = rt(), q2 = rt(), aoT = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
  const quad = new THREE.Mesh(tri), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const mk = (f, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
  const Z = 'uniform vec2 nf;uniform sampler2D dT;float zz(vec2 p){float d=texture2D(dT,p).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}\n';
  const down = mk('varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i==0||i==2?-1.:1.,i<2?-1.:1.);c+=min(texture2D(t,u+o*px).rgb,vec3(9.));}gl_FragColor=vec4(c*.25,1.);}', { t: null, px: new THREE.Vector2() });
  const blur = mk('varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*.18;float w=.18;for(int i=0;i<12;i++){float a=float(i)*2.39996,r=sqrt((float(i)+.7)/12.);vec2 o=vec2(cos(a),sin(a))*r*px;c+=texture2D(t,u+o).rgb*.1;w+=.1;}gl_FragColor=vec4(c/w,1.);}', { t: null, px: new THREE.Vector2() });
  const ao = mk(Z + `varying vec2 u;uniform vec2 px,pr;float r(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
   vec3 P(vec2 q){float z=zz(q);return vec3((q*2.-1.)*pr*z,-z);} void main(){ vec3 p=P(u); if(-p.z>5.){gl_FragColor=vec4(1.);return;} vec3 a=P(u+vec2(px.x,0.))-p,b=p-P(u-vec2(px.x,0.)),c=P(u+vec2(0.,px.y))-p,d=p-P(u-vec2(0.,px.y)); vec3 dx=abs(a.z)<abs(b.z)?a:b, dy=abs(c.z)<abs(d.z)?c:d; vec3 n=normalize(cross(dx,dy)); float o=0.,ph=r(gl_FragCoord.xy)*6.283; float R=.030; for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,an=ph+float(i)*2.399; vec2 s=vec2(cos(an),sin(an))*k*R/(-p.z)/pr*.5; vec3 v=P(u+s)-p; float l=dot(v,v); o+=max(0.,dot(v,n)-.0008)/(l+.00002)*.0065*smoothstep(R*R*4.,0.,l);} gl_FragColor=vec4(vec3(clamp(1.-o*.62,.12,1.)),1.);}`, { dT: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), pr: new THREE.Vector2() });
  const fin = mk(Z + `varying vec2 u;uniform sampler2D t,b1,b2,aT;uniform vec2 px,ap;uniform float fd,dof,tm,ex,aoOn;
   vec3 aces(vec3 x){const mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=A*x;vec3 a=x*(x+.0245786)-.000090537,b=x*(.983729*x+.4329510)+.238081;return clamp(B*(a/b),0.,1.);}
   void main(){float z=zz(u);vec3 c=texture2D(t,u).rgb;float o=0.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)o+=texture2D(aT,u+vec2(i,j)*ap).x;c*=mix(1.,o/9.,aoOn);
   float co=dof*abs(1./fd-1./z)*.42;co=clamp(co-.05,0.,1.);vec3 h=texture2D(b1,u).rgb,q=texture2D(b2,u).rgb;c=mix(c,h,smoothstep(0.,.45,co));c=mix(c,q,smoothstep(.35,1.,co));c+=max(q-.9,0.)*.10+q*.018;
   vec2 d=u-.5;c*=1.-dot(d,d)*.42;c=aces(c*ex);c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.06);c=pow(c,vec3(1./2.2));float g=fract(sin(dot(gl_FragCoord.xy+tm,vec2(12.9898,78.233)))*43758.5);gl_FragColor=vec4(c+(g-.5)*.012,1.);}`, { t: null, b1: null, b2: null, aT: null, dT: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), ap: new THREE.Vector2(), fd: 1, dof: 0, tm: 0, ex: 1.15, aoOn: 1 });
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };
  const st = { q: 1, scale: 1, W: 4, H: 4, fd: 1, dof: .0, ao: true };
  const size = () => { const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.updateProjectionMatrix(); const pr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(st.px / (w * h))); R.setPixelRatio(pr); R.setSize(w, h, false); const W = st.W = Math.max(8, Math.floor(w * pr)), H = st.H = Math.max(8, Math.floor(h * pr)); main.setSize(W, H); for (const t of [h1, h2, aoT]) t.setSize(W >> 1, H >> 1); for (const t of [q1, q2]) t.setSize(W >> 2, H >> 2); };
  st.px = .8e6; addEventListener('resize', size);
  const draw = t => {
    R.setRenderTarget(main); R.render(scene, cam); const nf = [cam.near, cam.far], ty = Math.tan(cam.fov * Math.PI / 360); const hw = st.W >> 1, hh = st.H >> 1;
    if (st.ao) { const u = ao.uniforms; u.dT.value = main.depthTexture; u.nf.value.set(...nf); u.px.value.set(1 / hw, 1 / hh); u.pr.value.set(ty * cam.aspect, ty); pass(ao, aoT); }
    down.uniforms.t.value = main.texture; down.uniforms.px.value.set(.5 / st.W, .5 / st.H); pass(down, h1); blur.uniforms.t.value = h1.texture; blur.uniforms.px.value.set(5 / hh * hh / hw, 5 / hh); pass(blur, h2); down.uniforms.t.value = h2.texture; down.uniforms.px.value.set(1 / hw, 1 / hh); pass(down, q1); blur.uniforms.t.value = q1.texture; blur.uniforms.px.value.set(9 / (hw >> 1), 9 / (hh >> 1)); pass(blur, q2);
    const u = fin.uniforms; u.t.value = main.texture; u.b1.value = h2.texture; u.b2.value = q2.texture; u.aT.value = aoT.texture; u.dT.value = main.depthTexture; u.nf.value.set(...nf); u.ap.value.set(1.3 / hw, 1.3 / hh); u.fd.value = st.fd; u.dof.value = st.dof; u.tm.value = (t || 0) % 7; u.aoOn.value = st.ao ? 1 : 0; pass(fin, null);
  };
  /** photograph the room once and use it as the light that fills shadows and shows in shiny things */
  const warm = async () => { const pm = new THREE.PMREMGenerator(R), s = new THREE.Scene(); s.background = new THREE.Color(.5, .5, .5); scene.environment = pm.fromScene(s).texture; R.setRenderTarget(main); try { await R.compileAsync(scene, cam); } catch { } };
  const bake = (p, hide) => { const rtc = new THREE.WebGLCubeRenderTarget(256, { type: HF, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.05, 12, rtc), pm = new THREE.PMREMGenerator(R); cc.position.copy(p); scene.add(cc); hide.forEach(o => o.visible = false); for (let i = 0; i < 2; i++) { cc.update(R, scene); scene.environment = pm.fromCubemap(rtc.texture).texture; } hide.forEach(o => o.visible = true); cc.removeFromParent(); rtc.dispose(); };
  return { R, scene, cam, sun, dir, focus, size, draw, bake, warm, st, main, fill };
}
