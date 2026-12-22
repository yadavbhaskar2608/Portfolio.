/* Page behaviour: time of day, the draggable sun, scroll chapters, and the try-it pieces. */
(() => {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const root = document.documentElement;
const saved = (() => { try { return JSON.parse(sessionStorage.getItem('world')) || {}; } catch { return {}; } })();

const SKILLS = {
  'Programming': [['Python',3],['JavaScript',3],['Java',2],['C++',2],['TypeScript',2]],
  'Frontend': [['React',3],['Vite',3],['Tailwind CSS',3]],
  'DevOps': [['Git',3],['Docker',2],['Kubernetes',2],['Terraform',2],['GitHub Actions',2]],
  'Cloud': [['AWS',2],['Microsoft Azure',1]],
  'Databases': [['Firebase',3],['MySQL',2],['MongoDB',2]],
  'Systems': [['Linux',3],['Ubuntu',3],['Windows',3]]
};

/* ---------- Time of day: 0 is noon, 1 is night ---------- */
const TIMES = [ // [time, sky, shadow, sun, blocks]
  [.30, [203,228,244], [150,194,224], [255,203,5],   [26,62,122]],
  [.40, [240,232,196], [214,200,146], [255,176,20],  [38,62,108]],
  [.52, [250,215,130], [232,174,70],  [255,132,30],  [92,34,74]],
  [.68, [236,141,128], [204,98,102],  [255,226,160], [88,24,84]],
  [.76, [236,141,128], [204,98,102],  [255,226,160], [88,24,84]],
  [.81, [27,37,102],   [13,19,64],    [244,241,220], [84,104,214]]
];
const DARK = [14,30,56], LIGHT = [238,241,255], rgb = c => `rgb(${c.map(Math.round).join()})`;
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126*r + .7152*g + .0722*b; };
let colors, shownTime = -1;
function setTime(v) {
  if (Math.abs(v - shownTime) < .0005) return; shownTime = v;
  let i = TIMES.findIndex(t => v < t[0]); if (i < 0) i = TIMES.length;
  const a = TIMES[Math.max(0, i-1)], b = TIMES[Math.min(TIMES.length-1, i)], t = a === b ? 0 : (v - a[0]) / (b[0] - a[0]);
  const [sky, shade, sun, body] = [1,2,3,4].map(k => a[k].map((x, j) => mix(x, b[k][j], t)));
  const L = lum(sky) + .05, ink = L / (lum(DARK) + .05) > (lum(LIGHT) + .05) / L ? DARK : LIGHT;
  const css = { '--bg': rgb(sky), '--ink': rgb(ink), '--sun': rgb(sun) };
  for (const k in css) root.style.setProperty(k, css[k]);
  const f = c => c.map(x => x / 255);
  colors = { sky: f(sky), shade: f(shade), sun: f(sun), body: f(body), night: smooth(.76, .82, v), css };
  $('meta[name=theme-color]').content = css['--bg'];
}

/* ---------- Chapters: each one names a shape, a side and a sun position ---------- */
const chapters = $$('.ch').map(el => ({ el, shape: el.dataset.shape, side: el.dataset.side || 'center', tall: el.classList.contains('tall'), sun: (el.dataset.sun || '').split(',').map(Number) }));
const phoneMode = () => innerWidth <= 820;
const boxFor = ({ side, tall }) => phoneMode() ? (tall ? [.5, .235, .8, .24] : side === 'center' ? [.5, .36, .88, .4] : [.5, .29, .84, .36]) : { right: [.73, .5, .44, .66], left: [.27, .5, .44, .66], center: [.5, .39, .84, .45] }[side];
const POSE = { stack: [.65, .32], steps: [-.5, .22], bars: [.4, .2], orbit: [0, .5], wheat: [.3, .12], net: [.35, .08], phone: [-.4, .06], text: [0, 0] };
const kind = n => n.split(':')[0];

let world = null, W = innerWidth, H = innerHeight, tops = [], P = 0, active = -1, local = null, waiting = null, dirty = true;
const canvas = $('#world');
try { BlockWorld.SHAPES.rings.push(...Object.values(SKILLS)); world = new BlockWorld.World(canvas, phoneMode() ? 1400 : 2800); }
catch (e) { root.classList.add('no3d'); console.info('3D is not available here, showing the plain page.', e.message); }
if (chapters.length && world) local = { from: saved.shape || 'scatter', t: 0, time: 1.7 };
canvas.addEventListener('webglcontextlost', () => { world = null; root.classList.add('no3d'); });

function swap(name) { // rebuild the current shape in place
  const c = chapters[Math.max(0, active)]; if (!c || (waiting || c.shape) === name) return;
  if (local && local.t < 1 && !calm) { waiting = name; return; }
  waiting = null; local = { from: c.shape, t: calm ? 1 : 0, time: 1.05 }; c.shape = name; dirty = true;
}

/* ---------- Sun ---------- */
const handle = $('#sun'), first = chapters[0] ? chapters[0].sun : [.75,.18,.18];
const sun = Object.assign({ x: first[0], y: first[1], t: first[2] ?? first[1] }, saved.sun), goal = { x: first[0], y: first[1], t: first[2] ?? first[1] };
let dragging = null;
const radius = () => phoneMode() ? 34 : clamp(W * .045, 44, 72);
function setGoal(x, y, t) { goal.x = clamp(x, .04, .96); goal.y = clamp(y, .08, .93); goal.t = clamp(t, .05, .95); dirty = true;
  handle.setAttribute('aria-valuenow', Math.round((1 - goal.t) * 100)); handle.setAttribute('aria-valuetext', goal.t < .42 ? 'Day' : goal.t < .62 ? 'Golden hour' : goal.t < .79 ? 'Dusk' : 'Night'); }
setGoal(goal.x, goal.y, goal.t);
handle.addEventListener('pointerdown', e => { if (e.button) return; dragging = { x: e.clientX, y: e.clientY, sx: sun.x, sy: sun.y, st: sun.t }; handle.setPointerCapture(e.pointerId); });
handle.addEventListener('pointermove', e => { if (!dragging) return; const dx = (e.clientX - dragging.x)/W, dy = (e.clientY - dragging.y)/H; setGoal(dragging.sx + dx, dragging.sy + dy, dragging.st + dy); });
for (const n of ['pointerup', 'pointercancel']) handle.addEventListener(n, () => dragging = null);
handle.addEventListener('keydown', e => { const d = { ArrowUp: [0,-.06], ArrowDown: [0,.06], ArrowLeft: [-.06,0], ArrowRight: [.06,0] }[e.key]; if (!d) return; e.preventDefault(); setGoal(goal.x + d[0], goal.y + d[1], goal.t + d[1]); });

/* ---------- Pointer: blocks lean away, drag spins, a click scatters ---------- */
const ptr = { x: 0, y: 0, on: 0, want: 0 }, turn = { v: 0, a: 0, held: null }, burst = { x: 0, y: 0, a: 0 };
const busy = 'p, h1, h2, h3, a, button, input, label, ul, ol, dl, form, #sun';
addEventListener('pointermove', e => { ptr.x = e.clientX/W; ptr.y = e.clientY/H; ptr.want = e.pointerType === 'mouse' ? 1 : 0; if (turn.held) { const d = (e.clientX - turn.held.last)/W; turn.held.last = e.clientX; turn.held.moved += Math.abs(d)*W; turn.a += d*5; turn.v = d*5; } dirty = true; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.want = 0; });
addEventListener('pointerdown', e => { if (!e.button && !e.target.closest(busy)) turn.held = { last: e.clientX, moved: 0 }; });
addEventListener('pointercancel', () => turn.held = null);
addEventListener('pointerup', e => { const h = turn.held; turn.held = null; if (!h || h.moved > 6 || calm) return;
  burst.x = e.clientX/W; burst.y = e.clientY/H; burst.a = 1; dirty = true;
  const c = chapters[active]; if (c && c.el.dataset.cycle) { const l = c.el.dataset.cycle.split('|'); setTimeout(() => swap(l[(l.indexOf(c.shape) + 1) % l.length]), 380); } });

/* ---------- Letters turn dark where the sun or moon is behind them ---------- */
const texts = $$('.ch p, .ch h1, .ch h2, .brand, nav a'); texts.forEach(e => e.classList.add('over'));
function invert(x, y, r) { for (const e of texts) { const b = e.getBoundingClientRect(), hit = b.bottom > y - r && b.top < y + r && b.right > x - r && b.left < x + r && colors.night > .3;
  if (hit) { e.style.setProperty('--dx', x - b.left + 'px'); e.style.setProperty('--dy', y - b.top + 'px'); e.style.setProperty('--dr', r + 'px'); e._hit = 1; } else if (e._hit) { e.style.setProperty('--dr', '0px'); e._hit = 0; } } }

/* ---------- Skill labels that follow their planets ---------- */
let labels = [], group = -1; const labelBox = $('#labels');
function placeLabels(show) {
  if (!labelBox) return; const s = world && chapters[active] && world.shape(chapters[active].shape);
  if (!s || !s.planets) { labelBox.style.opacity = 0; return; }
  if (!labels.length) labels = s.planets.map(p => { const e = document.createElement('span'); e.textContent = p.name; labelBox.append(e); return e; });
  labelBox.style.opacity = show ? 1 : 0; if (!show) return;
  // Nearest planets label first; a name that would land on another one steps back.
  const used = [];
  s.planets.map((p, i) => ({ p, e: labels[i], at: world.project(p.c) })).sort((a, b) => b.at[2] - a.at[2]).forEach(({ p, e, at: [x, y, z] }) => {
    const w = (e._w ||= e.offsetWidth)/2 + 4, want = group < 0 ? !phoneMode() : group === p.group, clear = !used.some(u => Math.abs(u[0] - x) < u[2] + w && Math.abs(u[1] - y) < 20);
    if (want && clear) used.push([x, y, w]);
    e.style.transform = `translate(${x}px, ${y}px) translate(-50%, 14px)`; e.style.opacity = !want || !clear ? 0 : group < 0 && z < 0 ? .55 : 1; });
}

/* ---------- Frame ---------- */
let last = 0, time = 0, slow = 0, dpr = Math.min(devicePixelRatio || 1, phoneMode() ? 1.75 : 1.5);
function layout() { const wasPhone = W <= 820; W = root.clientWidth; H = innerHeight; tops = chapters.map(c => c.el.offsetTop);
  if (world) { if (wasPhone !== phoneMode()) world.forget(); world.resize(W, H, dpr); } dirty = true; }
function target() { let p = 0; for (let i = 1; i < tops.length; i++) p += clamp((scrollY - tops[i] + H*.95) / (H*.9)); return p; }
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(now - last, 100)/1000; last = now;
  if (!calm) time += dt; else if (!dirty) return;
  const ease = k => calm ? 1 : 1 - Math.exp(-dt/k), goalP = target();
  P += (goalP - P) * ease(.16); if (Math.abs(goalP - P) < .0005) P = goalP;
  const near = Math.round(P);
  if (near !== active && chapters.length) { const c = chapters[near]; if (active >= 0 && c.sun.length > 1 && !dragging) setGoal(c.sun[0], c.sun[1], c.sun[2] ?? c.sun[1]); active = near; waiting = null; if (local && local.t > .5) local.t = 1; }
  const k = ease(dragging ? .04 : .38); sun.x += (goal.x - sun.x)*k; sun.y += (goal.y - sun.y)*k; sun.t += (goal.t - sun.t)*k;
  setTime(sun.t);
  const r = radius(); handle.style.transform = `translate(${sun.x*W - 80}px, ${sun.y*H - 80}px) scale(${r/80})`; invert(sun.x*W, sun.y*H, r);
  ptr.on += (ptr.want - ptr.on)*ease(.2); burst.a *= calm ? 0 : Math.exp(-dt*2.6);
  if (!turn.held) { turn.a += turn.v; turn.v *= Math.exp(-dt*4); if (chapters[active] && kind(chapters[active].shape) !== 'orbit') turn.a *= Math.exp(-dt*1.6); }
  if (local) { local.t = Math.min(1, local.t + (calm ? 1 : dt/local.time)); if (local.t >= 1 && waiting) { const w = waiting; waiting = null; swap(w); } }
  if (world && chapters.length) {
    const i = Math.min(Math.floor(P), chapters.length-1), j = Math.min(i+1, chapters.length-1), here = chapters[near];
    let A = chapters[i], B = chapters[j], p = P - i;
    if (local && local.t < 1 && Math.abs(P - near) < .5) { A = { ...here, shape: local.from }; B = here; p = local.t; }
    const pose = c => { const b = POSE[kind(c.shape)] || [0, 0], orb = kind(c.shape) === 'orbit'; return [b[0] + turn.a + (orb ? time*.1 : Math.sin(time*.45)*.16 + (ptr.x-.5)*.3*ptr.on), b[1]]; };
    const vw = world.visW, vh = world.visH, a = world.shape(A.shape), b = world.shape(B.shape);
    world.render({ A: a, B: b, boxA: boxFor(A), boxB: boxFor(B), p, time, wob: calm ? 0 : mix(a.float, b.float, p)*.09, rotA: pose(A), rotB: pose(B), sun: [sun.x, sun.y], radius: r, colors,
      cam: [(ptr.x-.5)*ptr.on, (ptr.y-.5)*ptr.on], ptr: [(ptr.x-.5)*vw, (.5-ptr.y)*vh + .3, .6, calm ? 0 : ptr.on], burst: [(burst.x-.5)*vw, (.5-burst.y)*vh, .5, burst.a] });
    placeLabels((!local || local.t >= 1 || kind(local.from) === 'orbit') && kind(here.shape) === 'orbit' && Math.abs(P - near) < .08);
    // If this device can't keep up, draw fewer pixels.
    if (dt > .028 && document.visibilityState === 'visible') { if (++slow > 45 && dpr > .8) { dpr = Math.max(.8, dpr*.8); slow = 0; world.resize(W, H, dpr); } } else slow = Math.max(0, slow - 2);
  }
  dirty = calm && Math.abs(goalP - P) > 0;
}
addEventListener('scroll', () => dirty = true, { passive: true }); addEventListener('resize', layout);
addEventListener('pagehide', () => { try { const c = chapters[active]; sessionStorage.setItem('world', JSON.stringify({ shape: c && c.shape, sun, css: colors.css })); } catch {} });
addEventListener('pageshow', e => { if (e.persisted) { layout(); dirty = true; } });

/* ---------- Skills list ---------- */
const list = $('#skilllist');
if (list) Object.entries(SKILLS).forEach(([name, items], g) => {
  const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'), b = document.createElement('button');
  b.type = 'button'; b.textContent = name; b.setAttribute('aria-pressed', 'false');
  const pick = v => { group = v; $$('#skilllist button').forEach((x, i) => x.setAttribute('aria-pressed', i === v)); swap(v < 0 ? 'orbit' : 'orbit:' + v); dirty = true; };
  b.onclick = () => pick(group === g && b.dataset.held ? -1 : (b.dataset.held = 1, g));
  row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(g); }); row.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') pick(-1); });
  items.forEach(([s, level]) => { const e = document.createElement('span'); e.textContent = s; e.className = 'w' + level; e.title = ['', 'learning', 'comfortable', 'advanced'][level]; dd.append(e); });
  dt.append(b); row.append(dt, dd); list.append(row);
});

/* ---------- Intent classifier: naive Bayes over a few example phrases ---------- */
const q = $('#q');
if (q) {
  const go = u => () => { location.href = u; }, INTENTS = {
    'Make it night': { shape: 'moon', say: 'Good night.', run: () => setGoal(.8, .2, .9), eg: ['make it night','turn off the light','dark mode','go dark','bring the moon and stars','sunset please','night time','too bright'] },
    'Make it day': { shape: 'sun', say: 'Good morning.', run: () => setGoal(.8, .16, .16), eg: ['make it day','turn on the light','light mode','good morning','sunrise please','bring back the sun','day time','too dark'] },
    'Get in touch': { shape: 'mail', say: 'Opening the contact page.', run: go('contact.html'), eg: ['how can i hire you','contact you','send an email','give me your phone number','i have a job for you','talk to you','are you available for work','say hello','get in touch'] },
    'See skills': { shape: 'orbit', say: 'Opening skills.', run: go('skills.html'), eg: ['what are your skills','which languages do you know','do you know python or react','tech stack','what tools do you use','can you code in java','docker aws kubernetes'] },
    'See the path': { shape: 'steps:3', say: 'Opening the path.', run: go('path.html'), eg: ['where did you study','education and degree','work experience','internship','your college university','who are you','tell me about yourself','where do you live'] },
    'See Kisan Lekha': { shape: 'wheat', say: 'Opening Kisan Lekha.', run: go('kisan-lekha.html'), eg: ['show me the farm app','kisan lekha','farmer expense tracker','mobile app on google play','show another project','react native android app'] }
  };
  const words = s => s.toLowerCase().match(/[a-z]+/g) || [];
  const model = Object.entries(INTENTS).map(([name, d]) => { const count = new Map(); let n = 0; d.eg.flatMap(words).forEach(w => { count.set(w, (count.get(w) || 0) + 1); n++; }); return { name, count, n }; });
  const vocab = new Set(model.flatMap(m => [...m.count.keys()]));
  const classify = text => { const known = words(text).filter(w => vocab.has(w)); if (!known.length) return null;
    const s = model.map(m => ({ name: m.name, s: known.reduce((a, w) => a + Math.log(((m.count.get(w) || 0) + .3) / (m.n + .3*vocab.size)), 0) })), top = Math.max(...s.map(o => o.s)), sum = s.reduce((a, o) => a + Math.exp(o.s - top), 0);
    return s.map(o => ({ name: o.name, p: Math.exp(o.s - top)/sum })).sort((a, b) => b.p - a.p); };
  const bars = [0,1,2].map(() => { const li = document.createElement('li'); li.append(...['span','i','b'].map(t => document.createElement(t))); $('#guess').append(li); return li; });
  const think = () => { const r = classify(q.value || q.placeholder);
    bars.forEach((li, i) => { li.hidden = !r; if (!r) return; li.children[0].textContent = r[i].name; li.children[1].style.width = `max(10px, ${r[i].p*100}%)`; li.children[2].textContent = Math.round(r[i].p*100) + '%'; });
    $('#said').textContent = r ? '' : 'It doesn’t know those words. Try “how can I hire you”.';
    if (q.value && chapters[active] && chapters[active].el.contains(q)) swap(r ? INTENTS[r[0].name].shape : 'bubble'); return r; };
  q.addEventListener('input', think); think();
  $('#ask').addEventListener('submit', e => { e.preventDefault(); if (!q.value) q.value = q.placeholder; const r = think(); if (!r) return; const hit = INTENTS[r[0].name]; $('#said').textContent = hit.say; setTimeout(hit.run, calm ? 0 : 700); });
}

/* ---------- Ledger ---------- */
if ($('#ledger')) {
  const ENTRIES = [{ en: 'Sold wheat', hi: 'गेहूँ बेचा', amt: 42000, on: true }, { en: 'Bought seeds', hi: 'बीज खरीदे', amt: -6500, on: true }, { en: 'Fertiliser', hi: 'खाद', amt: -4200, on: true }, { en: 'Tractor diesel', hi: 'ट्रैक्टर का डीज़ल', amt: -3800, on: false }];
  const rupees = n => (n < 0 ? '−' : '') + '₹' + Math.abs(n).toLocaleString('en-IN'); let lang = 'en', shown = 0, tick = 0;
  ENTRIES.forEach(en => { const b = document.createElement('button'); b.type = 'button'; b.className = 'entry'; b.append(document.createElement('span'), rupees(en.amt)); b.onclick = () => { en.on = !en.on; ledger(); swap('bars:' + ENTRIES.map(x => x.on ? Math.abs(x.amt)/1000 : 0).join()); }; en.b = b; $('#ledger').append(b); });
  const ledger = () => { ENTRIES.forEach(en => { const s = en.b.firstChild; s.textContent = en[lang]; s.lang = lang; en.b.setAttribute('aria-pressed', en.on); }); const l = $('#ballabel'); l.textContent = lang === 'hi' ? 'शेष राशि' : 'Balance'; l.lang = lang;
    const from = shown, to = ENTRIES.reduce((a, en) => a + (en.on ? en.amt : 0), 0), t0 = performance.now(), id = ++tick, out = $('#balance'); if (calm || from === to) { shown = to; out.textContent = rupees(to); return; }
    (function step(now) { if (id !== tick) return; const t = clamp((now - t0)/600); shown = Math.round(mix(from, to, t)); out.textContent = rupees(shown); if (t < 1) requestAnimationFrame(step); })(t0); };
  ledger(); $$('[data-lang]').forEach(b => b.onclick = () => { lang = b.dataset.lang; $$('[data-lang]').forEach(o => o.setAttribute('aria-pressed', o === b)); ledger(); });
}

/* ---------- Small things ---------- */
const copy = $('#copy');
if (copy) copy.onclick = async () => { try { await navigator.clipboard.writeText('yadavbhaskar2608@gmail.com'); copy.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('.mail')); copy.textContent = 'Selected, now copy'; } setTimeout(() => copy.textContent = 'Copy email', 2000); };
const net = () => $('#net').hidden = navigator.onLine; addEventListener('online', net); addEventListener('offline', net); net();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

const begin = () => { layout(); P = target(); active = -1; requestAnimationFrame(t => { last = t; frame(t); }); };
setTime(sun.t); // letters are built from the font, so wait for it, but not for long
Promise.race([document.fonts.load('800 expanded 100px "Anek Devanagari"', 'Aनम'), new Promise(r => setTimeout(r, 1500))]).then(begin, begin);
document.fonts.ready.then(layout);
})();
