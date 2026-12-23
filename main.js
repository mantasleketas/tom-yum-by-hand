import { $, G, S, V, K, R, L, W, items, drop, pots, spots, project, pick, view, body, shot, kill, killAll, go, tick, draw, quality, fillBowls, onFrame, T, setTool, touch, clamp, drawBody, spill } from './engine.js';
import { lesson, UI, LOG, lessonFrame } from './lesson.js';
import { audioOn, mute, snd, level } from './sound.js';
onFrame.push(lessonFrame);
await Promise.race([document.fonts?.load?.('600 40px Sarabun', 'น้ำปลา') ?? 0, new Promise(r => setTimeout(r, 2500))]).catch(() => { });
/* ---------- set the table ---------- */
 fillBowls(); G.size(); tick(1 / 60); items.forEach(drawBody); { const off = []; G.scene.traverse(o => { if (!o.visible) { off.push([o, o.count]); o.visible = true; if (o.isInstancedMesh && !o.count) o.count = 1; } }); await G.warm(); G.R.shadowMap.needsUpdate = true; G.draw(0); for (const [o] of off) { o.visible = false; } }
const hide = [R.h.m, L.h.m]; G.focus(V(.3, .9, -.55), 1.1); G.cam.position.set(.3, 1.45, .2); G.bake(V(.15, 1.12, -.35), hide); draw();
$('ld').hidden = true; document.querySelectorAll('#pick button').forEach(b => { b.disabled = false; }); window.__ready = performance.now();
const store = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem('tomyum2') || '{}'); localStorage.setItem('tomyum2', JSON.stringify(v)); } catch { } return {}; };
const setMute = m => { mute(m); $('mute').textContent = `Sound: ${m ? 'off' : 'on'}`; store({ m }); }; if (store()?.m) setMute(true); $('mute').onclick = () => { audioOn(); setMute(snd.on); };
if (touch) { $('pad').hidden = false; $('keys').innerHTML = '<dt>Drag</dt><dd>Look around</dd><dt>Tap</dt><dd>Pick up and use</dd><dt>Hold and drag</dt><dd>Peel, tear, pound, stir and pour</dd><dt>Arrows</dt><dd>Walk along the table, lean in and back</dd>'; }
/* ---------- state ---------- */
let run = null, used = false;
function start(style) { audioOn(); mute(!snd.on); if (used) { try { sessionStorage.setItem('go', style); } catch { } location.reload(); return; } used = true; S.mode = 'play'; $('menu').hidden = true; $('hud').hidden = false; body.x = .75; run = go(lesson(style)); }
const pause = p => { if (p && S.mode !== 'play' || !p && S.mode !== 'pause') return; S.mode = p ? 'pause' : 'play'; $('menu').hidden = !p; $('hud').hidden = p; $('pick').hidden = $('mP').hidden = p; $('pm').hidden = !p; $('mH').textContent = 'Paused'; S.press = false; if (p) for (const k of ['fry', 'boil', 'pour', 'tap']) level(k, 0); };
document.querySelectorAll('#pick button').forEach(b => { b.onclick = () => start(b.dataset.s); }); $('pz').onclick = () => pause(true); $('res_').onclick = () => pause(false); $('again').onclick = $('eA').onclick = () => location.reload(); $('eL').onclick = () => { $('end').hidden = true; };
/* ---------- input ---------- */
const cv = $('c'); let last = null;
const aim = e => { view.mx = e.clientX / innerWidth * 2 - 1; view.my = 1 - e.clientY / innerHeight * 2; };
cv.addEventListener('pointerdown', e => { if (S.mode !== 'play') return; aim(e); last = [e.clientX, e.clientY]; if (e.button === 0) { S.press = true; S.click = true; } try { cv.setPointerCapture(e.pointerId); } catch { } });
cv.addEventListener('pointermove', e => { aim(e); if (S.press && last) { S.move += Math.hypot(e.clientX - last[0], e.clientY - last[1]); last = [e.clientX, e.clientY]; } }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { S.press = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (k === 'escape') { pause(S.mode === 'play'); return; } if (S.mode !== 'play') return; view.keys[k] = 1; if (k === ' ' && !e.repeat) { S.press = S.click = true; e.preventDefault(); } if (k.startsWith('arrow')) e.preventDefault(); }); addEventListener('keyup', e => { view.keys[e.key.toLowerCase()] = 0; if (e.key === ' ') S.press = false; }); addEventListener('blur', () => { view.keys = {}; S.press = false; });
document.querySelectorAll('#pad button').forEach(b => { b.addEventListener('pointerdown', e => { e.preventDefault(); view.keys[b.dataset.k] = 1; }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => { view.keys[b.dataset.k] = 0; }); });
$('ff').onclick = () => { UI.fast = !UI.fast; }; $('tag').onclick = () => { const n = UI.targets[0], s = spots[n]; if (!s) return; if (Math.abs(s.x - body.x) > .7 && !view.shot) view.walk = clamp(s.x, -1.5, 1.35); else S.force = n; };
$('card').onclick = () => $('card').classList.toggle('open');
/* ---------- interface ---------- */
const txt = (e, t) => { if (e.textContent !== t) e.textContent = t; }, mm = s => `${s / 60 | 0}:${String(s % 60 | 0).padStart(2, '0')}`;
function hud() {
  if (UI.dirty) { UI.dirty = false; const c = UI.card; txt($('cN'), `Step ${c.n} of ${c.total}`); txt($('cT'), c.th); txt($('cH'), c.title); txt($('cW'), c.what); $('why').innerHTML = ''; const b = document.createElement('b'); b.textContent = 'Why: '; $('why').append(b, c.why); if (UI.end) finish(); }
  const h = UI.meas ? `${UI.hint || ''}  ${UI.meas}` : UI.hint || ''; txt($('hint').firstElementChild, UI.meter ? UI.meter() + (h ? '. ' + h : '') : h); $('bar').hidden = UI.prog < 0; if (UI.prog >= 0) $('bar').firstElementChild.style.transform = `scaleX(${clamp(UI.prog)})`;
  const c = UI.clockS; $('clk').hidden = !c; if (c) txt($('clk'), `${c.n} ${mm(c.s.chem)}, ${c.s.boil > .6 ? 'boiling' : c.s.boil > .05 ? 'simmering' : c.s.knob ? 'heating' : 'off'}`); $('ff').hidden = !UI.ff; $('ff').className = UI.fast ? 'on' : ''; txt($('ff'), UI.fast ? 'Normal speed' : 'Fast forward'); if (UI.ff && !S.auto) S.ff = UI.fast ? 30 : 1;
  const n = UI.note; $('note').hidden = !(n && S.T - n.at < 4.5); if (n) { txt($('note'), n.t); $('note').className = n.bad ? 'bad' : ''; }
  const tg = $('tag'), s = spots[UI.targets[0]]; tg.hidden = !s; if (s) { const p = project(s), w = tg.offsetWidth / 2 + 14, x = clamp(p.x, w, innerWidth - w), y = clamp(p.y - 44, 70, innerHeight - 120), e = p.out || Math.abs(x - p.x) > w; tg.className = e ? 'edge' : ''; txt(tg.firstElementChild, (e && s.x < body.x ? '← ' : '') + UI.label + (e && s.x >= body.x ? ' →' : '')); tg.style.transform = `translate(${x}px,${y + Math.sin(S.T * 3.2) * 3}px) translateX(-50%)`; }
}
function finish() { const e = UI.end, bad = e.l.filter(q => !q[2]).length; UI.end = null; $('eH').textContent = bad === 0 ? 'Aroi mak. That is a proper tom yum.' : bad === 1 ? 'Very good, with one thing to fix' : 'Good start, a few things to fix'; $('res').replaceChildren(...e.l.map(([a, b, ok]) => { const li = document.createElement('li'); if (!ok) li.className = 'no'; const t = document.createElement('b'); t.textContent = a + ': '; li.append(t, b); return li; }));
  const g = ['12 whole prawns', '1.2 litres water', '2 tbsp oil', '2 lemongrass stalks', '8 slices galangal', '4 small shallots', '6 makrut leaves', '4 to 6 bird’s eye chillies', '200 g straw or oyster mushrooms', '2 to 3 tbsp fish sauce', ...(e.creamy ? ['2 tbsp roasted chilli paste', '120 ml coconut cream'] : []), '2 to 3 tbsp lime juice', 'A handful of coriander']; $('ing').replaceChildren(...g.map(t => { const li = document.createElement('li'); li.textContent = t; return li; })); $('end').hidden = false; }
/* ---------- loop ---------- */
let t0 = performance.now(), idle = 0; function frame(t) { requestAnimationFrame(frame); const d = t - t0; t0 = t; if (document.hidden || window.__stop) return; if (S.mode === 'pause') return; if (S.mode === 'menu') { idle += d / 1000; view.mx = Math.sin(idle * .25) * .3; view.my = 0; body.x = .10; } tick(Math.min(d, 60) / 1000); if (S.mode === 'play') hud(); draw(); if (d < 1000) window.__ms = quality(d); } requestAnimationFrame(frame);
try { const s = sessionStorage.getItem('go'); if (s) sessionStorage.removeItem('go'); } catch { }
if (location.hostname === 'localhost') window.dbg = { project, view, S, UI, LOG, pots, items, view, body, R, L, T, tick, draw, hud, G, spots, start, K, W };
