/* The block world: one set of glossy blocks, one light (the sun), plain WebGL2.
   A shape is named by a string, e.g. "text:HELLO", "phone", "bars:42,6,4,3".
   makeShape() turns the name into block positions; World morphs between two of them. */
(() => {
'use strict';
const TAU = Math.PI * 2;
const seeded = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Shapes. Each block: [x, y, z, size, gold 0-1, pale 0-1] ---------- */
const line = (out, a, b, n, s, gold = 0, pale = 0) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; out.push([a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t, a[2] + (b[2]-a[2])*t, s, gold, pale]); } };
const ball = (out, c, r, step, gold = 0, pale = 0) => { for (let x = -r; x <= r + .001; x += step) for (let y = -r; y <= r + .001; y += step) for (let z = -r; z <= r + .001; z += step) { const d = Math.hypot(x, y, z); if (d <= r * 1.02 && d > r - step * 1.5) out.push([c[0]+x, c[1]+y, c[2]+z, step * .92, gold, pale]); } };

// Rasterise with a 2D canvas, then stack the filled cells a few layers deep.
function raster(budget, aspect, depth, draw) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  let best = null;
  for (let rows = 40; rows >= 9; rows--) {
    c.height = rows; c.width = Math.ceil(rows * aspect);
    g.clearRect(0, 0, c.width, c.height); g.fillStyle = '#000'; draw(g, c.width, c.height);
    const d = g.getImageData(0, 0, c.width, c.height).data, cells = [];
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (d[i+3] > 120) cells.push([x, y, d[i] > 128 ? 1 : 0]); }
    best = { cells, w: c.width, h: c.height };
    if (cells.length * depth <= budget) break;
  }
  const u = 4 / best.h, out = [];
  for (const [x, y, gold] of best.cells) for (let k = 0; k < depth; k++) out.push([(x - best.w/2 + .5) * u, (best.h/2 - y - .5) * u, ((depth-1)/2 - k) * u, u * .93, gold, 0]);
  return out;
}

const SHAPES = {
  text(n, word) {
    const font = px => `800 expanded ${px}px "Anek Devanagari", "Nirmala UI", sans-serif`;
    const m = document.createElement('canvas').getContext('2d'); m.font = font(100);
    const t = m.measureText(word), up = t.actualBoundingBoxAscent, h = up + t.actualBoundingBoxDescent, w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight;
    return raster(n, w / h, 2, (g, W, H) => { const k = H / h; g.font = font(100 * k); g.fillText(word, t.actualBoundingBoxLeft * k, up * k); });
  },
  phone(n) {
    return raster(n * .95, .52, 2, (g, W, H) => {
      const r = W * .2; g.beginPath(); g.roundRect(0, 0, W, H, r); g.fill();
      g.clearRect(W*.13, H*.09, W*.74, H*.8);
      g.fillStyle = '#fff';
      [.28,.46,.36,.62].forEach((v, i) => g.fillRect(Math.round(W*(.2 + i*.16)), Math.round(H*(.82 - v*.62)), Math.max(1, Math.round(W*.1)), Math.round(H*v*.62)));
      g.fillStyle = '#000'; g.fillRect(W*.2, H*.15, W*.6, H*.05); g.fillRect(W*.2, H*.24, W*.36, H*.04);
    });
  },
  net(n) {
    const out = [], layers = [3, 5, 5, 2], pos = layers.map((c, i) => Array.from({ length: c }, (_, j) => [(i - 1.5) * 2.1, (j - (c-1)/2) * 1.08, Math.sin(j * 2.4 + i) * .7]));
    const per = Math.max(6, Math.floor((n - 15 * 56) / 50));
    pos.forEach((L, i) => L.forEach((p, j) => { ball(out, p, .3, .15, (i + j) % 3 === 0 ? 1 : 0); if (pos[i+1]) pos[i+1].forEach(q => line(out, p, q, per, .055, 0, .6)); }));
    return out;
  },
  stack(n) {
    const out = [], u = n > 2000 ? .3 : .42, W = Math.round(4.2/u), D = Math.round(2.6/u), H = Math.max(2, Math.round(.75/u));
    for (let s = 0; s < 4; s++) for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) {
      if (x && x < W-1 && z && z < D-1 && y && y < H-1) continue;
      const lamp = z === D-1 && y === H-1 && x > 0 && x <= 1 + s;
      out.push([(x-(W-1)/2)*u, (s-1.5)*1.22 + (y-(H-1)/2)*u, (z-(D-1)/2)*u, u*.92, lamp ? 1 : 0, s % 2 ? .35 : 0]);
    }
    out.frame = [5.9, 6.6]; return out;
  },
  wheat(n) {
    const r = seeded(4), out = [], stalks = Math.floor(n / 25);
    for (let i = 0; i < stalks; i++) {
      const a = r() * TAU, d = Math.sqrt(r()), x = Math.cos(a)*d*3.6, z = Math.sin(a)*d*2.1, h = 2.1 + r()*1.3, bend = .25 + r()*.35;
      for (let k = 0; k < 15; k++) { const t = k/15; out.push([x + bend*t*t*.6, t*h - 1.8, z, .15, 0, .1]); }
      for (let k = 0; k < 10; k++) { const t = k/10, side = k % 2 ? .085 : -.085; out.push([x + bend*(.6 + t*.7) + side, h - 1.8 + t*.75, z + side*.5, .17*(1 - t*.35), 1, 0]); }
    }
    return out;
  },
  bars(n, spec) { // first value is income (gold), the rest are costs
    const v = spec.split(',').map(Number), max = 42, out = [], u = n > 2000 ? .24 : .3, side = 4;
    v.forEach((amt, i) => { const rows = Math.max(1, Math.round(Math.abs(amt)/max * 4.2/u)); for (let y = 0; y < rows; y++) for (let x = 0; x < side; x++) for (let z = 0; z < side; z++) if (!(x && x < side-1 && z && z < side-1 && y < rows-1)) out.push([(i-(v.length-1)/2)*1.45 + (x-(side-1)/2)*u, -2.1 + (y+.5)*u, (z-(side-1)/2)*u, amt ? u*.92 : u*.25, i ? 0 : 1, 0]); });
    out.frame = [5.6, 4.3]; return out;
  },
  orbit(n, active) {
    const out = [], on = active === undefined || active === '' ? -1 : +active, rings = SHAPES.rings;
    ball(out, [0,0,0], .72, .2, 1);
    const spare = Math.max(200, n - out.length - rings.flat().length * 30);
    out.planets = [];
    rings.forEach((items, g) => {
      const R = 1.45 + g * .62, dots = Math.floor(spare * R / 18.3);
      for (let i = 0; i < dots; i++) { const a = i/dots*TAU; out.push([Math.cos(a)*R, 0, Math.sin(a)*R, on === g ? .07 : .04, on === g ? 1 : 0, on === g ? 0 : .5]); }
      items.forEach(([name, level], i) => { const a = (i/items.length + g*.17)*TAU, c = [Math.cos(a)*R, 0, Math.sin(a)*R], r = [0,.13,.19,.26][level]; ball(out, c, r, r*.66, on === g ? 1 : 0); out.planets.push({ name, group: g, c }); });
    });
    out.frame = [9.4, 5.4]; out.float = 1; return out;
  },
  steps(n, count) {
    const out = [], k = +count, u = n > 2000 ? .27 : .36, W = Math.round(1.9/u), D = Math.round(2/u);
    for (let s = 0; s < k; s++) { const H = Math.round((s+1)*1.15/u); for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) for (let y = 0; y < H; y++) {
      const top = y === H-1; if (!top && z < D-1 && x && x < W-1) continue;
      out.push([(s-1)*W*u + (x-(W-1)/2)*u, -1.9 + (y+.5)*u, (z-(D-1)/2)*u, u*.92, top && s === k-1 ? 1 : 0, s % 2 ? .3 : 0]); } }
    out.frame = [5.8, 4.2]; return out;
  },
  bubble(n) { return raster(n * .9, 1.2, 3, (g, W, H) => { g.beginPath(); g.roundRect(0, 0, W, H*.78, H*.2); g.fill(); g.beginPath(); g.moveTo(W*.2, H*.7); g.lineTo(W*.2, H); g.lineTo(W*.48, H*.7); g.fill(); g.fillStyle = '#fff'; for (const x of [.27,.5,.73]) { g.beginPath(); g.arc(W*x, H*.39, H*.085, 0, TAU); g.fill(); } }); },
  moon(n) { return raster(n * .9, 1, 3, (g, W) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(W/2, W/2, W*.49, 0, TAU); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(W*.72, W*.38, W*.4, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }); },
  sun(n) { return raster(n * .9, 1, 3, (g, W) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(W/2, W/2, W*.27, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = W*.075; for (let i = 0; i < 8; i++) { const a = i/8*TAU; g.beginPath(); g.moveTo(W/2 + Math.cos(a)*W*.36, W/2 + Math.sin(a)*W*.36); g.lineTo(W/2 + Math.cos(a)*W*.49, W/2 + Math.sin(a)*W*.49); g.stroke(); } }); },
  mail(n) { return raster(n * .9, 1.45, 2, (g, W, H) => { g.fillRect(0, 0, W, H); g.strokeStyle = '#fff'; g.lineWidth = H*.1; g.beginPath(); g.moveTo(W*.04, H*.08); g.lineTo(W/2, H*.58); g.lineTo(W*.96, H*.08); g.stroke(); }); },
  scatter(n) { const r = seeded(9), out = []; for (let i = 0; i < n; i++) out.push([(r()-.5)*15, (r()-.5)*7, (r()-.5)*7 - 1, .07 + r()*r()*.3, r() > .93 ? 1 : 0, r() > .7 ? .4 : 0]); out.float = 1; out.frame = [9, 5]; return out; }
};
SHAPES.rings = [];

function makeShape(name, n) {
  const [kind, arg] = name.split(/:(.*)/s), pts = (SHAPES[kind] || SHAPES.scatter)(n, arg), r = seeded(7);
  let w = 0, d = 0, bottom = 0, top = 0;
  for (const p of pts) { w = Math.max(w, Math.abs(p[0]) + p[3]/2); d = Math.max(d, Math.abs(p[2]) + p[3]/2); bottom = Math.min(bottom, p[1] - p[3]/2); top = Math.max(top, p[1] + p[3]/2); }
  const info = { name, w: pts.frame ? pts.frame[0] : w*2, h: pts.frame ? pts.frame[1] : top - bottom, d, bottom, float: pts.float || 0, planets: pts.planets };
  while (pts.length > n) pts.splice(Math.floor(r() * pts.length), 1);
  const real = pts.length;
  for (let i = real; i < n; i++) { const p = pts[Math.floor(r() * real)]; pts.push([p[0], p[1], p[2], 0, p[4], p[5]]); }
  // Left-to-right order, so blocks flow across instead of crossing at random.
  const keyed = pts.map(p => [p[0] / (w || 1) + r() * .35, p]).sort((a, b) => a[0] - b[0]);
  info.data = new Float32Array(n * 6); keyed.forEach(([, p], i) => info.data.set(p, i * 6));
  return info;
}

/* ---------- Small matrix helpers (column-major) ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c*4+r] += a[k*4+r] * b[c*4+k]; return o; };
const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x/l); };
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const look = (e, c) => { const z = norm(e.map((v, i) => v - c[i])), x = norm(cross([0,1,0], z)), y = cross(z, x); return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,e),-dot(y,e),-dot(z,e),1]); };
const FOV = 35 * Math.PI/180, CAM = 17, VIS = 2 * CAM * Math.tan(FOV/2); // visible world height at z = 0
const persp = asp => { const f = 1/Math.tan(FOV/2), n = 1, r = 80; return new Float32Array([f/asp,0,0,0, 0,f,0,0, 0,0,(r+n)/(n-r),-1, 0,0,2*r*n/(n-r),0]); };
const ortho = (s, n, f) => new Float32Array([1/s,0,0,0, 0,1/s,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1]);

/* ---------- Shaders ---------- */
const PLACE = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 A; layout(location=3) in vec2 Ac;
layout(location=4) in vec4 B; layout(location=5) in vec2 Bc; layout(location=6) in vec4 R;
uniform vec4 xA, xB, ptr, burst; uniform vec2 rA, rB; uniform float p, time, wob, ground; uniform mat4 VP;
vec3 spin(vec3 v, vec2 r) { float c = cos(r.x), s = sin(r.x); v = vec3(c*v.x + s*v.z, v.y, -s*v.x + c*v.z); c = cos(r.y); s = sin(r.y); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z); }
vec3 turn(vec3 v, vec3 k, float a) { return v*cos(a) + cross(k, v)*sin(a) + k*dot(k, v)*(1. - cos(a)); }
void place(out vec3 w, out vec3 n, out vec2 col) {
  float t = clamp(p*1.6 - R.x*.6, 0., 1.); t = t*t*(3. - 2.*t);
  vec3 a = spin(A.xyz*xA.w, rA) + xA.xyz, b = spin(B.xyz*xB.w, rB) + xB.xyz;
  float fly = sin(t*3.14159), size = mix(A.w*xA.w, B.w*xB.w, t)*.5;
  vec3 k = normalize(R.yzw - .5 + 1e-4), c = mix(a, b, t);
  c += k*fly*vec3(3.2, 2.2, 3.2) + vec3(0., fly*.8, 0.);
  c += sin(time*(.5 + R.y) + R.x*40.)*k*wob;
  vec3 d = c - ptr.xyz; float near = exp(-dot(d, d)*.9)*ptr.w;
  c += normalize(d + k*.3)*near*vec3(.9, .9, 1.5);
  d = c - burst.xyz; c += normalize(d + k*.6)*burst.w*(1.5 + R.y*3.)*exp(-dot(d, d)*.03);
  c.y = max(c.y, ground + size);
  float ang = (R.x - .5)*9.*fly + near*3.*(R.z - .5)*2. + burst.w*(R.w - .5)*7.;
  vec2 r = mix(rA, rB, t);
  w = c + turn(spin(aP*size, r), k, ang); n = turn(spin(aN, r), k, ang); col = mix(Ac, Bc, t);
}`;
const V_MAIN = PLACE + `out vec3 vW, vN; out vec2 vC; void main() { place(vW, vN, vC); gl_Position = VP*vec4(vW, 1.); }`;
const V_SHADOW = PLACE + `void main() { vec3 w, n; vec2 c; place(w, n, c); gl_Position = VP*vec4(w, 1.); }`;
const LIT = `#version 300 es
precision highp float; precision highp sampler2DShadow;
uniform sampler2DShadow map; uniform mat4 LVP; uniform vec3 L, eye, sky, shade, sun, body; uniform float night, texel;
float lit(vec3 w, float bias) { vec4 q = LVP*vec4(w, 1.); vec3 s = q.xyz*.5 + .5; if (any(lessThan(s, vec3(0.))) || any(greaterThan(s, vec3(1.)))) return 1.; s.z -= bias; float o = 0.;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) o += texture(map, vec3(s.xy + vec2(x, y)*texel, s.z)); return o/9.; }`;
const F_MAIN = LIT + `in vec3 vW, vN; in vec2 vC; out vec4 o;
vec3 env(vec3 r) { vec3 hi = mix(sky, vec3(1.), mix(.75, .35, night)); return mix(shade*.55, mix(sky, hi, smoothstep(.0, .9, r.y)), smoothstep(-.35, .15, r.y)); }
void main() {
  vec3 N = normalize(vN), V = normalize(eye - vW), H = normalize(L + V), base = mix(mix(body, sky, vC.y*.7), sun, vC.x);
  float s = lit(vW + N*.03, .0015), nl = max(dot(N, L), 0.), f = pow(1. - max(dot(N, V), 0.), 4.);
  vec3 key = mix(vec3(1.), sun, .35)*mix(2.1, 1.25, night), fill = mix(shade, sky, N.y*.5 + .5)*mix(1.05, 2.3, night);
  vec3 c = base*(fill + key*nl*s);
  c += env(reflect(-V, N))*(.07 + .55*f)*(.55 + .45*s) + key*pow(max(dot(N, H), 0.), 90.)*s*.9;
  c += sun*vC.x*.42;
  c /= max(1., max(c.r, max(c.g, c.b)));
  c = mix(c, sky, smoothstep(24., 40., length(eye - vW)));
  o = vec4(c, 1.);
}`;
const V_QUAD = `#version 300 es
precision highp float; layout(location=0) in vec3 aP; uniform mat4 VP; uniform float ground; out vec3 vW; void main() { vW = vec3(aP.x*40., ground, aP.y*40. - 10.); gl_Position = VP*vec4(vW, 1.); }`;
const F_GROUND = LIT + `in vec3 vW; uniform vec3 mid; uniform float solid; out vec4 o; void main() { float d = length((vW - mid).xz*vec2(.8, 1.)); o = vec4(shade*mix(.93, .7, night), (1. - lit(vW, .001))*smoothstep(15., 4., d)*solid); }`;
const V_SKY = `#version 300 es
layout(location=0) in vec3 aP; void main() { gl_Position = vec4(aP.xy, .9999, 1.); }`;
const F_SKY = `#version 300 es
precision highp float; uniform vec3 sky, sun; uniform vec4 disc; uniform vec2 px; uniform float night, time; out vec4 o;
float h(vec2 p) { p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
void main() {
  vec2 q = vec2(gl_FragCoord.x, px.y - gl_FragCoord.y); float d = length(q - disc.xy);
  vec3 c = mix(sky, vec3(1.), .16*(1. - night)*smoothstep(.2, 1., gl_FragCoord.y/px.y*-1. + 1.));
  c = mix(c, mix(sun, vec3(1., .98, .92), .72), (.6 - .42*night)*exp(-max(d - disc.z, 0.)/(disc.z*1.6)));
  vec2 g = q/(disc.w*34.), id = floor(g), f = fract(g) - .5; float r = h(id);
  if (r > .82) c += night*smoothstep(.72, .3, q.y/px.y)*smoothstep(.07*r, 0., length(f - (vec2(h(id + 3.), h(id + 7.)) - .5)*.7))*(.55 + .45*sin(time*1.5 + r*90.));
  vec3 face = mix(sun, vec3(1.), .3*smoothstep(disc.z, 0., length(q - disc.xy + disc.z*vec2(.25, .3))));
  c += (h(q) - .5)/200.;
  o = vec4(mix(c, face, smoothstep(disc.z + 1., disc.z - 1., d)), 1.);
}`;

/* ---------- Geometry: a cube with rounded edges, and a plain one for shadows ---------- */
function cube(stops, round) {
  const v = [], idx = [], m = stops.length;
  for (let f = 0; f < 6; f++) { const ax = f >> 1, sg = f & 1 ? 1 : -1, base = v.length/6;
    for (const a of stops) for (const b of stops) { const p = [0,0,0]; p[ax] = sg; p[(ax+1)%3] = a; p[(ax+2)%3] = b;
      const inner = p.map(x => Math.max(-(1-round), Math.min(1-round, x))); let n = norm(p.map((x, i) => x - inner[i])); if (!round) { n = [0,0,0]; n[ax] = sg; }
      v.push(...inner.map((x, i) => x + n[i]*round), ...n); }
    for (let i = 0; i < m-1; i++) for (let j = 0; j < m-1; j++) { const q = base + i*m + j, t = [q, q+m, q+1, q+1, q+m, q+m+1]; idx.push(...(sg > 0 ? t : t.reverse())); } }
  return { v: new Float32Array(v), i: new Uint16Array(idx) };
}

class World {
  constructor(canvas, count) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.n = count; this.cache = new Map(); this.mapSize = count > 2000 ? 2048 : 1024;
    const prog = (vs, fs) => { const P = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(P, o); }
      gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(P)); const u = {}; for (let i = gl.getProgramParameter(P, gl.ACTIVE_UNIFORMS); i--;) { const a = gl.getActiveUniform(P, i); u[a.name] = [gl.getUniformLocation(P, a.name), a.type]; } return { P, u }; };
    this.main = prog(V_MAIN, F_MAIN); this.depth = prog(V_SHADOW, '#version 300 es\nprecision lowp float; void main() {}');
    this.floor = prog(V_QUAD, F_GROUND); this.skyP = prog(V_SKY, F_SKY);
    const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
    this.buf = buf;
    const r = .2, mesh = g => { const vao = gl.createVertexArray(); gl.bindVertexArray(vao); buf(g.v); for (const l of [0, 1]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, l*12); } buf(g.i, gl.ELEMENT_ARRAY_BUFFER); for (let l = 2; l < 7; l++) { gl.enableVertexAttribArray(l); gl.vertexAttribDivisor(l, 1); } return { vao, len: g.i.length }; };
    this.block = mesh(cube([-1, -1 + r*.4, -1 + r, 1 - r, 1 - r*.4, 1], r)); this.plain = mesh(cube([-1, 1], 0));
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); buf(new Float32Array([-1,-1,0, 1,-1,0, -1,1,0, 1,1,0])); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    const rnd = seeded(3); this.rand = buf(Float32Array.from({ length: count*4 }, rnd));
    this.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, this.mapSize, this.mapSize);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.tex, 0); gl.drawBuffers([gl.NONE]);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  }
  shape(name) { let s = this.cache.get(name); if (!s) { s = makeShape(name, this.n); s.buf = this.buf(s.data); this.cache.set(name, s); } return s; }
  forget() { this.cache.forEach(s => this.gl.deleteBuffer(s.buf)); this.cache.clear(); }
  resize(w, h, dpr) { this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w*dpr); this.canvas.height = Math.round(h*dpr); this.visH = VIS; this.visW = VIS*w/h; }
  // Where a shape sits: box = [centre x, centre y, width, height] as fractions of the view.
  fit(s, box) { const k = Math.min(box[2]*this.visW/s.w, box[3]*this.visH/s.h, 1.7); return [(box[0]-.5)*this.visW, (.5-box[1])*this.visH, 0, k]; }
  set(P, vals) { const gl = this.gl; gl.useProgram(P.P); for (const k in vals) { const u = P.u[k]; if (!u) continue; const v = vals[k];
    switch (u[1]) { case gl.FLOAT: gl.uniform1f(u[0], v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u[0], v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u[0], v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u[0], v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u[0], false, v); break; default: gl.uniform1i(u[0], v); } } }
  draw(mesh, A, B) { const gl = this.gl; gl.bindVertexArray(mesh.vao);
    const at = (l, b, size, stride, off) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride, off); };
    at(2, A.buf, 4, 24, 0); at(3, A.buf, 2, 24, 16); at(4, B.buf, 4, 24, 0); at(5, B.buf, 2, 24, 16); at(6, this.rand, 4, 16, 0);
    gl.drawElementsInstanced(gl.TRIANGLES, mesh.len, gl.UNSIGNED_SHORT, 0, this.n); }
  render(S) {
    const gl = this.gl, { A, B, boxA, boxB, p } = S, xA = this.fit(A, boxA), xB = this.fit(B, boxB), m = (a, b) => a + (b-a)*p;
    const mid = [m(xA[0], xB[0]), m(xA[1], xB[1]), 0], base = (s, x, r) => x[1] + x[3]*(s.bottom*Math.cos(r[1]) - Math.abs(Math.sin(r[1]))*(s.d*Math.abs(Math.cos(r[0])) + s.w/2*Math.abs(Math.sin(r[0])))) - (s.float ? 1.2 : 0), ground = m(base(A, xA, S.rotA), base(B, xB, S.rotB));
    const eye = [S.cam[0]*1.4, 4.2 - S.cam[1]*1.4, CAM], view = look(eye, [0, 0, 0]), VP = mul(persp(this.w/this.h), view);
    const L = norm([(S.sun[0]-.5)*this.visW*.8 - mid[0]*.35, 6.8 - S.sun[1]*4, -4.6]);
    const reach = Math.max(m(A.w*xA[3], B.w*xB[3])/2 + 2.5, 5.5), LVP = mul(ortho(reach, 1, 50), look(mid.map((v, i) => v + L[i]*25), mid));
    const place = { xA, xB, rA: S.rotA, rB: S.rotB, p, time: S.time, wob: S.wob, ground, ptr: S.ptr, burst: S.burst };
    this.VP = VP; this.at = p < .5 ? { x: xA, r: S.rotA } : { x: xB, r: S.rotB };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo); gl.viewport(0, 0, this.mapSize, this.mapSize); gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.CULL_FACE);
    this.set(this.depth, { ...place, VP: LVP }); this.draw(this.plain, A, B); gl.enable(gl.CULL_FACE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clear(gl.DEPTH_BUFFER_BIT);
    const c = S.colors, lit = { map: 0, LVP, L, eye, sky: c.sky, shade: c.shade, sun: c.sun, body: c.body, night: c.night, texel: 1.3/this.mapSize };
    this.set(this.main, { ...place, ...lit, VP }); this.draw(this.block, A, B);
    gl.bindVertexArray(this.quad); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE);
    const d = this.dpr; this.set(this.skyP, { sky: c.sky, sun: c.sun, night: c.night, time: S.time, px: [this.canvas.width, this.canvas.height], disc: [S.sun[0]*this.w*d, S.sun[1]*this.h*d, S.radius*d, d] }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.enable(gl.BLEND); gl.depthMask(false); this.set(this.floor, { ...lit, VP, ground, mid, solid: 1 }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND); gl.depthMask(true); gl.enable(gl.CULL_FACE);
  }
  // Screen position of a point in the current shape (for the skill labels).
  project([x, y, z]) { const at = this.at.x, k = at[3], [ry, rx] = this.at.r; x *= k; y *= k; z *= k; [x, z] = [Math.cos(ry)*x + Math.sin(ry)*z, -Math.sin(ry)*x + Math.cos(ry)*z]; [y, z] = [Math.cos(rx)*y - Math.sin(rx)*z, Math.sin(rx)*y + Math.cos(rx)*z];
    x += at[0]; y += at[1]; const M = this.VP, w = M[3]*x + M[7]*y + M[11]*z + M[15]; return [((M[0]*x + M[4]*y + M[8]*z + M[12])/w*.5 + .5)*this.w, (.5 - (M[1]*x + M[5]*y + M[9]*z + M[13])/w*.5)*this.h, z]; }
}
window.BlockWorld = { World, SHAPES };
})();
