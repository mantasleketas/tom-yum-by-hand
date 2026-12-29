// The full recipe of each dish: one sheet with every quantity and every step. You read it before you start, and it hangs over the table while you cook.
// steps: [title, time, what to do, how you know it is right, goals of the lesson that tick it off, cards of the lesson that belong to it]
const tomyum = cr => ({
  name: cr ? 'Creamy tom yum goong' : 'Clear tom yum goong', local: cr ? 'ต้มยำกุ้งน้ำข้น · tom yam kung nam khon' : 'ต้มยำกุ้งน้ำใส · tom yam kung nam sai', lang: 'th', for: 'Serves 2 to 3', time: 'About 50 minutes',
  intro: cr ? 'Hot and sour prawn soup, rounded with roasted chilli paste and coconut cream. The base is the same as for the clear one: a quick stock from the prawn heads and shells, and fresh herbs that are only simmered for five minutes.' : 'Hot and sour prawn soup. All of the taste comes from a quick stock of prawn heads and shells, a handful of fresh herbs that simmer for five minutes, and lime that never boils.',
  parts: [
    ['For the stock', [['12', 'whole prawns with heads and shells', 'about 400 g'], ['2 tbsp', 'vegetable oil'], ['1.2 litres', 'water']]],
    ['The herbs', [['2', 'lemongrass stalks'], ['8 thin slices', 'galangal', 'about 20 g'], ['4', 'small red shallots'], ['6', 'makrut lime leaves'], ['4 to 6', 'bird’s eye chillies', '3 is mild, 8 is very hot']]],
    ['For the soup', [['200 g', 'straw mushrooms', 'or oyster mushrooms'], ['2 to 3 tbsp', 'fish sauce'], ...(cr ? [['2 tbsp', 'roasted chilli paste', 'nam phrik phao'], ['120 ml', 'coconut cream']] : [])]],
    ['To finish', [['2 to 3 tbsp', 'lime juice', '1 to 2 limes'], ['1 handful', 'coriander']]]],
  steps: [
    ['Peel the prawns', '10 min', 'Twist off the heads and peel away the shells. Keep both, they are the stock. Pull out the dark vein along the back. Put the prawns in one bowl and the heads and shells in another. Then wash your hands, the board and the knife with soap, because raw prawn must not touch the herbs.', 'Twelve clean prawns, and a full bowl of heads and shells.', ['peel'], ['peel', 'wash']],
    ['Fry the heads and shells', '4 min', 'Heat 2 tablespoons of oil in the big pot. Fry the heads and shells on a medium to high flame and press the heads with the ladle. The orange fat inside melts into the oil and gives the soup its colour.', 'They are bright orange and smell like grilled prawns. Brown is too far.', ['stock'], ['stock']],
    ['Make the stock', '10 min', 'Pour in 1.2 litres of water. Bring it to the boil, then turn it down at once. Skim off the grey foam. Let it simmer for ten minutes, not longer.', 'Small lazy bubbles, and a clear orange stock.', ['stock'], ['water', 'skim', 'wait']],
    ['Cut and bruise the lemongrass', '3 min', 'Do this while the stock simmers. Cut off the dry tops and cut the stalks on a slant, as long as your thumb. Put the pieces in the mortar and give them a few light taps with the pestle until they split. Take them out again.', 'Split and frayed, and you can smell lemon.', ['lg'], ['lg']],
    ['Slice the galangal', '2 min', 'Wash it but do not peel it. Cut eight slices, as thin as you can. It is too woody to eat, so thin slices give more taste.', 'You can almost see light through a slice.', ['gal'], ['gal']],
    ['Crack the shallots', '1 min', 'Peel the four shallots and knock them open in the mortar, one or two taps each.', 'Cracked and in thick pieces, not a paste.', ['shal'], ['shal']],
    ['Tear the makrut leaves', '1 min', 'Fold each leaf in half and rip out the hard rib. It is bitter. Tear the leaves and rub them between your fingers.', 'Your fingers smell of lime.', ['mk'], ['mk']],
    ['Pound the chillies', '1 min', 'Put 4 to 6 chillies in the mortar and let the pestle fall on them a few times.', 'The skins have burst and a few seeds are out. Then stop.', ['chi'], ['chi']],
    ['Strain the stock', '2 min', 'Turn off the heat. Hold the strainer over the small pot and pour the stock through it. Throw the shells away.', 'A clear stock without any bits.', ['strain'], ['strain']],
    ['Simmer the herbs', '5 min', 'Bring the stock back to a simmer. Add the lemongrass, galangal, shallots and makrut leaves. After about three minutes add the mushrooms and half of the chillies.', 'The kitchen smells of lemongrass first, then galangal.', ['simmer'], ['herbs']],
    ['Season it', '1 min', 'Stir in 2 tablespoons of fish sauce and taste. Add more a little at a time.', 'It tastes slightly too salty. The lime will pull that back.', ['salt'], ['salt']],
    ...(cr ? [['Chilli paste and coconut cream', '2 min', 'Loosen 2 tablespoons of roasted chilli paste in a ladle of hot stock, then stir it into the pot. Turn the heat down and pour in 120 ml of coconut cream in a thin stream. Do not let it boil hard now, or the cream splits.', 'Red oil on top, and a broth the colour of milky tea.', ['paste', 'cream'], ['paste', 'cream']]] : []),
    ['Cook the prawns', '1 min', `Bring the pot to ${cr ? 'a strong simmer' : 'the boil'}. Drop in the prawns, spread them out once and leave them alone. Turn off the heat as soon as they are done.`, 'They curl into a loose C and are no longer grey. A tight O is overcooked.', ['prawn'], ['prawn']],
    ['Lime in the bowl, soup on top', '1 min', 'Squeeze 2 tablespoons of lime juice into the empty serving bowl. Ladle the hot soup over it, with plenty of prawns and mushrooms. Lime that boils turns flat and bitter, so it waits in the bowl.', 'Taste: sour first, then salty, then hot.', ['lime', 'bowl'], ['lime', 'serve']],
    ['Finish and eat', 'now', 'Scatter the torn coriander and the rest of the chillies on top. Eat it at once, with rice. The lemongrass, galangal and leaves stay behind in the bowl.', '', ['cor'], ['eat']]],
  fix: [['Too salty', 'more lime juice, or a splash of water'], ['Too sour', 'a little more fish sauce'], ['Too hot', cr ? 'more coconut cream, and fish out the chillies' : 'more stock, and fish out the chillies'], ['Tastes flat', 'fish sauce first, then lime, a little at a time']] });
const padthai = {
  name: 'Pad thai with prawns', local: 'ผัดไทยกุ้งสด · phat thai kung sot', lang: 'th', for: 'Serves 2', time: 'About 35 minutes',
  intro: 'Rice noodles in a very hot wok with a sour, sweet and salty sauce. The cooking itself takes about three minutes, so everything has to be cut, pounded and mixed before the wok gets hot.',
  parts: [
    ['For the sauce', [['3 tbsp', 'tamarind water', 'thick, without seeds'], ['3 tbsp', 'palm sugar', '3 lumps'], ['2 tbsp', 'fish sauce']]],
    ['For the wok', [['150 g', 'dried flat rice noodles', '3 to 5 mm wide'], ['8', 'raw prawns', 'peeled, vein removed'], ['1', 'egg'], ['45 g', 'firm yellow tofu'], ['1 handful', 'garlic chives', 'or spring onions'], ['3 tbsp', 'vegetable oil', '1 for the noodles, 2 for the wok']]],
    ['To finish', [['¼ cup', 'roasted peanuts', 'without salt, about 35 g'], ['1 large handful', 'bean sprouts'], ['2', 'lime wedges'], ['a pinch', 'dried chilli flakes', 'if you like']]]],
  steps: [
    ['Put the water on', '10 min', 'Bring about 1.2 litres of water to the boil in the big pot. Do everything below while it heats up.', '', ['water'], ['water']],
    ['Pound the peanuts', '1 min', 'Put the peanuts in the mortar and pound them with short, light blows.', 'Like coarse sand, with a few halves left. Not flour.', ['nut'], ['nut']],
    ['Cut the tofu', '1 min', 'Cut 45 g of firm yellow tofu into small sticks or cubes of about 1 cm.', '', ['tofu'], ['tofu']],
    ['Cut the chives', '1 min', 'Cut the garlic chives into pieces of about 3 cm.', '', ['chv'], ['chv']],
    ['Make the sauce', '4 min', 'Put 3 tablespoons of tamarind water, 3 tablespoons of palm sugar and 2 tablespoons of fish sauce in the small pot. Warm it on a low flame and stir until the sugar has melted. Then turn it off. Do not boil it down.', 'Sour, sweet and salty all at once, and too strong on the spoon. The noodles have no taste of their own.', ['sauce'], ['sauce']],
    ['Cook the noodles', '5 min', 'Put the noodles in the boiling water for five minutes. Lift them out, let them drip, and mix them with 1 tablespoon of oil so they do not stick together.', 'They bend without breaking, but the middle is still firm. The wok does the rest.', ['nood'], ['nood', 'toss', 'wait']],
    ['Fry the prawns', '1 min', 'Heat the wok on full flame, then add 2 tablespoons of oil. When the oil shimmers, lay in the prawns. Turn them once, after half a minute.', 'They hiss when they touch the wok, and turn from grey to pink.', ['fry'], ['fry']],
    ['Egg and tofu', '1 min', 'Push the prawns up the side. Crack the egg into the empty middle and put the tofu next to it. Leave the egg alone until its edge is white, then break it up and fold everything together.', 'Soft pieces of egg, not a dry crumble.', ['egg'], ['egg']],
    ['Noodles and sauce', '2 min', 'Add the noodles, pour the sauce all over them and add the chives and half of the peanuts. Scoop from the bottom and turn it over, again and again, on a high flame.', 'All noodles have the same colour, and the hissing sounds sharp and dry.', ['phat'], ['phat']],
    ['Off the heat', '30 sec', 'Turn off the gas. Fold in half of the bean sprouts and squeeze one lime wedge over it.', 'The sprouts are warm and still snap.', ['spr', 'lime'], ['end']],
    ['Plate it', 'now', 'Tip it onto a plate straight away. Put the rest of the raw sprouts, the peanuts, the second lime wedge and the chilli flakes on the side, so everyone can mix their own.', '', ['plate'], ['plate', 'garnish', 'eat']]],
  fix: [['Noodles too hard', 'a splash of water in the wok, and keep turning'], ['Noodles stick together', 'a little oil, and pull them apart off the heat'], ['Too sweet', 'more lime'], ['Too sour', 'a little more palm sugar'], ['Tastes flat', 'a little fish sauce']],
  src: 'The steps follow the phad thai recipe on blueelephant.com. They use their own ready-made sauce, so the tamarind sauce here is the traditional one.' };
const salti = {
  name: 'Šaltibarščiai', local: 'Cold beetroot soup from Lithuania, with hot mashed potato', lang: 'en', for: 'Serves 3 to 4', time: 'About 1 hour, plus 30 minutes in the fridge',
  intro: 'Bright pink, ice cold and sour, with crunchy cucumber and a lot of dill. It is eaten with hot potato from a separate plate: a spoon of cold soup, then a bite of hot potato.',
  parts: [
    ['For the soup', [['3', 'medium beetroots', 'about 400 g'], ['1 litre', 'plain kefir', 'at least 2.5 % fat, well chilled'], ['200 ml', 'cold water'], ['2', 'short cucumbers', 'about 250 g'], ['3', 'spring onions'], ['1 big handful', 'dill', 'about 30 g'], ['3 to 4', 'eggs'], ['1 tsp', 'salt'], ['a pinch', 'black pepper']]],
    ['For the mashed potato', [['5', 'floury potatoes', 'about 700 g'], ['40 g', 'butter'], ['100 ml', 'warm milk'], ['a pinch', 'salt']]],
    ['Water for cooking', [['½ litre', 'in the pressure cooker'], ['1 litre', 'for the potatoes and eggs']]]],
  steps: [
    ['Pressure-cook the beetroots', '25 min', 'Rinse the beetroots but leave the skin and the root on. Put them in the pressure cooker with half a litre of water. Lock the lid and heat it on high until it hisses and the pin comes up. Turn it down low and cook for 12 minutes. Turn off the heat and wait until the pin drops by itself. In a normal pot they take about an hour.', 'A knife slides into the beetroot.', ['cook'], ['beet', 'wait']],
    ['Boil the potatoes and eggs', '20 min', 'Put the potatoes in their skins in 1 litre of cold water and bring it to the boil. They need about 20 minutes. When the water boils, lower in the eggs and take them out after 9 to 10 minutes. Put the eggs straight into cold water.', 'A knife goes into the potato without a push.', ['boil', 'eggs'], ['tat', 'egg']],
    ['Cut the cucumbers', '4 min', 'Cut the cucumbers into small cubes, about the size of a fingernail. Scrape them into the big bowl.', '', ['cuc'], ['cuc']],
    ['Cut the spring onions', '2 min', 'Slice the white and the green part into thin rings. Raw onion in big pieces takes over.', '', ['spo'], ['spo']],
    ['Chop the dill', '2 min', 'Chop the whole bunch once, not into dust. Keep a little for the top.', 'It smells of summer from half a metre away.', ['dil'], ['dil']],
    ['Peel and grate the beetroots', '6 min', 'Cool them in cold water. Rub off the skin with your thumbs. Grate them on the coarse side straight into the big bowl. They have to be cool now, because heat makes kefir curdle.', 'Long wet shreds, and pink fingers.', ['grate'], ['peel', 'grate']],
    ['Kefir, water and salt', '3 min', 'Pour in 1 litre of cold kefir and about 200 ml of cold water. Add 1 teaspoon of salt and a pinch of pepper. Stir from the bottom, then taste. Cold food needs more salt than you expect.', 'It runs off the ladle like cream, not like yoghurt.', ['kef', 'season'], ['kef', 'season']],
    ['Chill it', '30 min', 'Put the bowl in the fridge for at least half an hour. The colour gets stronger, and the dill and salt go through all of it.', 'Loud pink, and really cold.', ['chill'], ['chill']],
    ['Mash the potatoes', '8 min', 'Slip off the skins while the potatoes are hot. Mash them with 40 g of butter first. Then add the warm milk a little at a time, and a pinch of salt. Stop as soon as it is smooth. If you keep going it turns to glue.', 'Soft, and it holds a peak.', ['mash'], ['mash']],
    ['Peel and halve the eggs', '3 min', 'Crack the shell all round and peel it off under water. Cut the eggs in half lengthwise.', 'The yolk is set, but still orange in the middle.', [], ['top']],
    ['Serve it', 'now', 'Stir the soup and ladle it into deep bowls. Lay two or three egg halves on top, yolk side up, and scatter the rest of the dill over it. Put the hot potato on its own plate next to it, so the soup stays cold.', '', ['serve', 'egg', 'plate'], ['serve', 'top', 'eat']]],
  fix: [['Too thick', 'a splash of cold water'], ['Too thin', 'more kefir'], ['Pale', 'wait longer, or one more beetroot'], ['Not sour enough', 'a squeeze of lemon'], ['Bland', 'more salt and dill']],
  src: 'Eat it the day you make it, or keep it in the fridge without the eggs.' };
export const RECIPE = { clear: tomyum(false), creamy: tomyum(true), padthai, salti };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };
/** the sheet itself. done(goal) ticks a step off, card is the suggestion on the screen */
export function sheet(style, goals = {}, card = '') {
  const r = RECIPE[style], w = el('div', 'rw'), h = el('header'), l = el('p', 'th', r.local); l.lang = r.lang; h.append(el('h1', '', r.name), l, el('p', 'mt', `${r.for} · ${r.time}`), el('p', 'in', r.intro));
  const a = el('section', 'ig'); a.append(el('h2', '', 'Ingredients')); for (const [t, l] of r.parts) { a.append(el('h3', '', t)); const u = el('ul'); for (const [q, n, x] of l) { const i = el('li'), d = el('span', '', n); if (x) d.append(el('small', '', x)); i.append(el('b', '', q), d); u.append(i); } a.append(u); }
  a.append(el('h3', '', 'If something is off')); const f = el('ul', 'fx'); for (const [t, x] of r.fix) { const i = el('li'); i.append(el('b', '', t + ': '), x); f.append(i); } a.append(f);
  const s = el('section', 'st'); s.append(el('h2', '', 'Method')); const o = el('ol'); let now = null; for (const [t, m, x, c, g, id] of r.steps) { const i = el('li'), b = el('h3', '', t), ok = g.length && g.every(k => goals[k]); if (ok) i.className = 'ok'; else if (!now && id.includes(card)) { i.className = 'now'; now = i; } b.append(el('span', '', ok ? 'done' : m)); i.append(b, el('p', '', x)); if (c) i.append(el('p', 'cu', c)); o.append(i); } s.append(o); if (r.src) s.append(el('p', 'src', r.src));
  w.append(h, a, s); w.now = now; return w;
}
/* ---------- the same recipe written by hand, on both sides of a few lined sheets. That is what hangs in the kitchen and what you hold while you read ---------- */
const PW = 1200, PH = 1600, LH = 52, X0 = 150, X1 = PW - 58, Y0 = 150, ROWS = 26, INK = '#14255c', RED = '#9c2413', GRN = '#17492b', HAND = 'Caveat, Itim, "Segoe Print", "Bradley Hand", cursive';
const rng = s => () => { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
const mc = document.createElement('canvas').getContext('2d'), F = (z, w = 600) => `${w} ${z}px ${HAND}`;
const wrap = (t, z, w, wt) => { mc.font = F(z, wt); const o = []; let l = ''; for (const q of t.split(' ')) { if (l && mc.measureText(l + ' ' + q).width > w) { o.push(l); l = q; } else l = l ? l + ' ' + q : q; } if (l) o.push(l); return o; };
/** everything on the sheets as rows of text. Steps are never split over two sides */
export function pages(style) {
  const r = RECIPE[style], B = []; const W_ = X1 - X0, add = (...b) => B.push(b);
  add({ t: r.name, z: 92, w: 700, h: 2, u: 1 }, { t: r.local, z: r.lang === 'th' ? 38 : 46, c: RED }, { t: `${r.for}. ${r.time}.`, z: 46 }); add(...wrap(r.intro, 46, W_).map(t => ({ t, z: 46 })));
  for (const [t, l] of r.parts) add({ t, z: 56, w: 700, c: RED, gap: 1 }, ...l.flatMap(([q, n, x]) => { const a = `${q} ${n}${x ? ' (' + x + ')' : ''}`; return wrap(a, 48, W_ - 34).map((s, i) => ({ t: s, z: 48, x: i ? 60 : 34, b: !i })); }));
  r.steps.forEach(([t, m, x, c], k) => add({ t, z: 58, w: 700, r: m === 'now' ? '' : m, n: k, gap: 1 }, ...wrap(x, 46, W_).map(t => ({ t, z: 46 })), ...(c ? wrap(c, 46, W_ - 40).map((t, i) => ({ t, z: 46, c: GRN, x: 40, a: !i })) : [])));
  add({ t: 'If something is off', z: 56, w: 700, c: RED, gap: 1 }, ...r.fix.flatMap(([t, x]) => wrap(`${t}: ${x}.`, 46, W_ - 34).map((s, i) => ({ t: s, z: 46, x: i ? 60 : 34, b: !i })))); if (r.src) add(...wrap(r.src, 40, W_).map((t, i) => ({ t, z: 40, gap: i ? 0 : 1 })));
  const P = [[]]; let y = 0; for (const b of B) { const n = b.reduce((a, l) => a + (l.h || 1), 0), g = b[0].gap && y ? .5 : 0; if (y + g + n > ROWS) { P.push([]); y = 0; } else y += g; for (const l of b) { l.y = y; y += l.h || 1; P.at(-1).push(l); } } return P;
}
/** a sheet that has lived in a kitchen for years */
let old = null; function sheetOf() {
  if (old) return old; const c = old = document.createElement('canvas'), R = rng(71); c.width = PW; c.height = PH; const x = c.getContext('2d'), blob = (a, b, r, col, n = 26, j = .16) => { x.beginPath(); for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, q = r * (1 - j + j * 2 * (i === n ? 0 : R())); x[i ? 'lineTo' : 'moveTo'](a + Math.cos(t) * q, b + Math.sin(t) * q); } x.closePath(); x.fillStyle = col; x.fill(); };
  x.fillStyle = '#f1e8d2'; x.fillRect(0, 0, PW, PH); for (let i = 0; i < 420; i++) { x.fillStyle = `rgba(${R() < .5 ? '150,112,64' : '255,250,232'},${R() * .040})`; x.beginPath(); x.arc(R() * PW, R() * PH, 6 + R() * 90, 0, 7); x.fill(); } for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(120,86,46,${R() * .10})`; x.fillRect(R() * PW, R() * PH, 1 + R() * 5, 1); }
  x.lineWidth = 2; for (let k = 0; k <= ROWS; k++) { x.strokeStyle = `rgba(84,122,160,${.24 + R() * .08})`; const y = Y0 + k * LH + 12; x.beginPath(); x.moveTo(0, y); x.lineTo(PW, y); x.stroke(); } x.strokeStyle = 'rgba(190,70,60,.34)'; x.beginPath(); x.moveTo(X0 - 26, 0); x.lineTo(X0 - 26, PH); x.stroke();
  /* folded twice, for years in a drawer */ for (const [a, b, d, e] of [[0, PH * .497, PW, PH * .503], [PW * .502, 0, PW * .498, PH]]) { for (const [w, col, o] of [[26, 'rgba(120,88,50,.07)', 0], [5, 'rgba(255,252,240,.55)', -3], [4, 'rgba(96,70,40,.22)', 2]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(a + (a === 0 ? 0 : o), b + (a === 0 ? o : 0)); x.lineTo(d + (a === 0 ? 0 : o), e + (a === 0 ? o : 0)); x.stroke(); } }
  /* a cup stood on it, oil and soup splashed on it */ x.strokeStyle = 'rgba(122,78,34,.20)'; for (const [w, r, a, b] of [[9, 118, .3, 5.2], [3, 126, 1.2, 6.6], [4, 110, 3.1, 7.4]]) { x.lineWidth = w; x.beginPath(); x.ellipse(PW * .84, PH * .135, r, r * .97, .2, a, b); x.stroke(); }
  for (const [a, b, r] of [[.17, .81, 64], [.62, .93, 40], [.93, .57, 52], [.42, .30, 26]]) { blob(PW * a, PH * b, r, 'rgba(178,138,66,.13)'); blob(PW * a, PH * b, r * .8, 'rgba(178,138,66,.09)'); } for (let i = 0; i < 34; i++) blob(PW * (.55 + R() * .42), PH * (.70 + R() * .28), 2 + R() * R() * 12, `rgba(${R() < .6 ? '176,72,26' : '110,76,36'},${.14 + R() * .20})`, 12, .1);
  const g = (x0, y0, x1, y1) => { const q = x.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(116,80,38,.26)'); q.addColorStop(1, 'rgba(116,80,38,0)'); x.fillStyle = q; x.fillRect(0, 0, PW, PH); }; g(0, 0, 46, 0); g(PW, 0, PW - 60, 0); g(0, 0, 0, 50); g(0, PH, 0, PH - 80);
  x.fillStyle = 'rgba(96,66,32,.26)'; x.beginPath(); x.moveTo(PW, PH - 104); x.lineTo(PW - 96, PH); x.lineTo(PW, PH); x.fill(); x.strokeStyle = 'rgba(255,250,236,.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(PW, PH - 106); x.lineTo(PW - 98, PH); x.stroke(); return c;
}
/** one side of the sheets. goals tick steps off, card points at the step you are on */
export function paper(c, style, P = pages(style), n = 0, goals = {}, card = '') {
  const x = c.getContext('2d'), r = RECIPE[style], R = rng(331 + n * 97 + style.length * 13), k = c.width / PW; x.setTransform(k, 0, 0, k, 0, 0); x.drawImage(sheetOf(), 0, 0); x.textBaseline = 'alphabetic'; x.lineCap = x.lineJoin = 'round'; let hit = false;
  /* a pen line is never quite straight */ const pen = (pts, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); pts.forEach(([a, b], i) => { a += (R() - .5) * 2.4; b += (R() - .5) * 2.4; if (!i) x.moveTo(a, b); else x.lineTo(a, b); }); x.stroke(); };
  const write = (t, a, y, z, w, col) => { x.font = F(z, w); const sp = x.measureText(' ').width; let up = (R() - .5) * 3; const sl = (R() - .5) * .006; const a0 = a; for (const q of t.split(' ')) { up += (R() - .5) * 2.4 - up * .25; x.save(); x.translate(a, y + up + (a - a0) * sl); x.rotate((R() - .5) * .022); const s = .975 + R() * .05; x.scale(s, s); x.globalAlpha = .90 + R() * .10; x.fillStyle = x.strokeStyle = col; x.lineWidth = 1.1; x.fillText(q, 0, 0); x.strokeText(q, 0, 0); x.restore(); a += x.measureText(q).width + sp * (.92 + R() * .28); } return a; };
  for (const l of P[n] || []) {
    const y = Y0 + (l.y + (l.h || 1) - 1) * LH + 4, a = X0 + (l.x || 0); let z = l.z; x.font = F(z, l.w || 600); while (z > 40 && x.measureText(l.t).width > X1 - a - (l.r ? 150 : 0)) x.font = F(z -= 2, l.w || 600); const e = write(l.t, a, y, z, l.w || 600, l.c || INK);
    if (l.u) { const N = 14, L = Math.min(X1, e) - a; pen([...Array(N + 1)].map((_, i) => [a - 6 + L * i / N, y + 20 + Math.sin(i * .8) * 3]), RED, 5); } if (l.b) pen([[a - 26, y - 15], [a - 12, y - 16]], INK, 4); if (l.a) { pen([[a - 40, y - 15], [a - 12, y - 15]], GRN, 4); pen([[a - 22, y - 25], [a - 11, y - 15], [a - 22, y - 5]], GRN, 4); }
    if (l.r) { x.font = F(42, 600); write(l.r, X1 - x.measureText(l.r).width, y, 42, 600, RED); }
    if (l.n >= 0) { const g = r.steps[l.n], ok = g[4].length && g[4].every(k => goals[k]), t = l.n + 1 + '.'; x.font = F(58, 700); const w = x.measureText(t).width, m = X0 - 38 - w; write(t, m, y, 58, 700, RED); pen([[a, y + 11], [a + (e - a) * .5, y + 13], [e - 14, y + 10]], INK, 3); if (ok) pen([[m - 8, y - 18], [m + 14, y + 6], [m + 56, y - 52]], GRN, 9); else if (!hit && card && g[5].includes(card)) { hit = true; pen([...Array(25)].map((_, i) => [m + w * .44 + Math.cos(i * .28 - 2) * (w * .74 + i * .3), y - 17 + Math.sin(i * .28 - 2) * (34 + i * .2)]), '#c9541f', 5); } }
  }
  if (P.length > 1) { const t = n < P.length - 1 ? `${n + 1}, turn over` : `${n + 1}`; x.font = F(40, 600); write(t, (PW - x.measureText(t).width) / 2, PH - 34, 40, 600, '#6b5746'); }
  x.setTransform(1, 0, 0, 1, 0, 0);
}
/** the side with the step you are on */
export const pageOf = (style, P, goals, card) => { const s = RECIPE[style].steps, ok = q => q[4].length && q[4].every(k => goals[k]); let i = s.findIndex(q => q[5].includes(card) && !ok(q)); if (i < 0) return 0; return Math.max(0, P.findIndex(p => p.some(l => l.n === i))); };
