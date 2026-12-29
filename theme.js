// Day and night switch. A glass knob in a recessed track, a neon arc that runs round the knob, and a pixel moon that breaks up
// and lands as a sun. The page colours follow the knob, so dragging it slowly dims the page slowly.
(() => {
const root = document.documentElement, btn = document.querySelector('.switch'); if (!btn) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, smooth = x => (x = clamp(x), x*x*(3 - 2*x)), mix = (a, b, k) => a + (b - a)*k;

// ---------- Page colours: read from the stylesheet, blended while the knob moves ----------
const VARS = ['paper', 'page', 'ink', 'mute', 'label', 'glass1', 'glass2', 'rim1', 'rim2', 'line', 'drop'], pal = {}, meta = document.querySelector('meta[name=theme-color]');
const read = () => { const s = getComputedStyle(root), p = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); p.canvas.width = p.canvas.height = 1;
  return VARS.map(v => { const m = s.getPropertyValue('--' + v).trim(); if (m[0] === '#') { const h = m.length === 4 ? m.slice(1).replace(/./g, '$&$&') : m.slice(1); return [0, 2, 4].map(k => parseInt(h.slice(k, k + 2), 16)).concat(1); } return m.match(/[\d.]+/g).map(Number); }); };
let night = root.classList.contains('night'); root.classList.remove('night'); pal.day = read(); root.classList.add('night'); pal.night = read(); root.classList.toggle('night', night);
let shown = +night;
function paint(n) {                                          // n: 0 day, 1 night
  n = Math.round(n*200)/200; if (n === shown) return; shown = n; root.classList.toggle('night', n > .5); dispatchEvent(new CustomEvent('tone', { detail: n }));
  const c = VARS.map((v, i) => pal.day[i].map((d, k) => +mix(d, pal.night[i][k], n).toFixed(k < 3 ? 0 : 3)));
  VARS.forEach((v, i) => n === 0 || n === 1 ? root.style.removeProperty('--' + v) : root.style.setProperty('--' + v, `rgba(${c[i]})`)); if (meta) meta.content = `rgb(${c[0].slice(0, 3)})`;
}

// ---------- Pixel moon and sun ----------
// Two drawings of each: a fine one, and a coarser one for ordinary screens, where the fine one's gaps would close up.
function art(fine, tiny) {
  const seed = (s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0)/4294967296))(5), moon = [], sun = [], R = fine ? 6 : tiny ? 3 : 4, k = fine ? 1 : tiny ? .54 : .7;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { if (Math.hypot(x, y) > R + .55) continue; const cut = Math.hypot(x - 3.1*k, y + 3.2*k) < 5.3*k; if (!cut) moon.push([x, y, 1]); else if ((x + y) & 1) moon.push([x, y, .2]); }
  const c = fine ? 7 : 5; if (tiny) moon.push([4, -4, .9], [2, -5, .45], [5, -1, .45]); else moon.push([c, -c, 1], [c - 1, -c, .42], [c + 1, -c, .42], [c, -c - 1, .42], [c, -c + 1, .42]); if (fine) moon.push([3, -8, .5], [8, -3, .5]); else if (!tiny) moon.push([2, -6, .5], [6, -2, .5]);
  const S = fine ? 3 : tiny ? 1 : 2; for (let y = -S; y <= S; y++) for (let x = -S; x <= S; x++) if (Math.abs(x) + Math.abs(y) < S*2 || tiny) sun.push([x, y, 1]);
  for (const k of fine ? [6, 7, 8] : tiny ? [3, 4] : [4, 5]) sun.push([k, 0, .8], [-k, 0, .8], [0, k, .8], [0, -k, .8]); for (const k of fine ? [4, 5] : tiny ? [3] : [3, 4]) sun.push([k, k, .8], [-k, k, .8], [k, -k, .8], [-k, -k, .8]);
  const deck = moon.map((m, i) => sun[i % sun.length]); for (let i = deck.length; i > 1;) { const j = seed()*i-- | 0; [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const used = new Set(); return moon.map((m, i) => { const s = deck[i], first = !used.has(s); used.add(s); const a = seed()*6.283, r = (2 + seed()*5)*k; return { m, s, sa: first ? s[2] : 0, dx: Math.cos(a)*r, dy: Math.sin(a)*r, rot: (seed() - .5)*5, late: seed()*.22 }; });
}
const FINE = art(true), COARSE = art(false), TINY = art(false, true); let bits = FINE;

// ---------- Drawing ----------
const cv = btn.querySelector('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) btn.classList.add('plain');
const W = 186, H = 100, PAD = 74, K = 44.5, HOME = [-W/2 + 5.4 + K, W/2 - 5.4 - K], ARC = 26, HALF = .168; let U, bodyP, bitP, bitU, vao, bitVao, buf;
if (gl) {
  const prog = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, '#version 300 es\n' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); return p; };
  bodyP = prog(`uniform vec2 view; out vec2 p; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = (c - .5)*view; gl_Position = vec4(c.x*2. - 1., 1. - c.y*2., 0, 1); }`,
`precision highp float; in vec2 p; out vec4 o; uniform vec2 q[${ARC}]; uniform vec4 kn; uniform float n, px, heat;
float box(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float fill(float d){ return clamp(.5 - d/px, 0., 1.); }
void over(vec3 c, float a){ o = vec4(c*a, a) + o*(1. - a); }
void main(){
  float kr = min(kn.z, kn.w), track = box(p, vec2(${W/2}, ${H/2}.), 50.), k = box(p - kn.xy, kn.zw, kr), dl = 1e4, wide = 0., mid = 0., tight = 0.;
  for (int i = 0; i < ${ARC}; i++) { vec2 v = p - q[i]; float s = dot(v, v); wide += exp(-s/1500.); mid += exp(-s/330.); tight += exp(-s/60.);
    if (i > 0) { vec2 a = q[i - 1], b = q[i] - a, w = p - a; w -= b*clamp(dot(w, b)/dot(b, b), 0., 1.); dl = min(dl, length(w)); } }
  wide /= 13.; mid /= 7.5; tight /= 4.2;
  vec3 neon = mix(vec3(1., .66, .1), vec3(.42, .47, 1.), n), core = mix(vec3(1., .95, .5), vec3(.93, .95, 1.), n);
  o = vec4(0);
  over(vec3(.08, .08, .12), mix(.17, .5, n)*exp(-max(box(p - vec2(0, 7.), vec2(${W/2}, ${H/2}.) - 3., 47.), 0.)/mix(8., 6., n)));               // the track sits in the page
  over(vec3(0.), mix(.1, .3, n)*exp(-max(track, 0.)/2.6));
  float t = fill(track), lipT = exp(-max(-box(p - vec2(0, 5.), vec2(${W/2}, ${H/2}.), 50.), 0.)/7.);
  vec3 tc = mix(mix(vec3(.915, .915, .925), vec3(.965), smoothstep(-50., 50., p.y)), vec3(.018, .018, .026), n); tc = mix(tc, mix(vec3(.66, .66, .7), vec3(0.), n), lipT*mix(.5, .8, n)); over(tc, t);
  over(mix(vec3(1.), vec3(.5, .52, .62), n), t*smoothstep(1.7*px, 0., abs(track + px))*smoothstep(10., 50., p.y)*mix(.9, .28, n));               // light on the lower lip
  over(vec3(.07, .07, .11), t*mix(.34, .75, n)*exp(-max(box(p - kn.xy - vec2(2.5, 5.), kn.zw - 2., kr - 2.), 0.)/6.5));                              // the knob's own shadow
  float g = (wide*.42 + mid*.4 + tight*.55)*heat, ga = clamp(1. - exp(-g*mix(1.05, 1., n)), 0., 1.);
  vec3 gc = mix(neon, core, clamp(tight*mix(.25, .55, n), 0., 1.)); o = vec4(gc*ga, ga*mix(1., .55, n)) + o*(1. - ga*mix(1., .55, n));
  float b = fill(k), y = (p.y - kn.y)/kn.w;                                                                                                     // glass knob, lit by the arc from outside
  vec3 kc = mix(mix(vec3(1.), vec3(.945, .945, .95), y*.5 + .5), mix(vec3(.215, .22, .245), vec3(.135, .137, .175), y*.5 + .5), n);
  float lit = clamp(1. - exp(-(wide*.62 + mid*.75 + tight*.35)*heat*mix(.95, 1.05, n)), 0., 1.); kc = mix(kc, mix(neon, core, clamp(tight*.32, 0., 1.)), lit*mix(.86, .9, n));
  over(kc, b*mix(.985, .96, n));
  float rim = smoothstep(1.5 + px*.6, .2, abs(k + 1.1)), near = clamp(mid*1.5 + tight, 0., 1.); over(mix(mix(vec3(1.), vec3(.62, .63, .72), n), core, near), b*rim*mix(mix(.95, .42, n)*(.65 - .35*y), 1., near));
  over(core, smoothstep(1.35 + px*.55, 1.35 - px*.55, dl)*clamp(heat, 0., 1.));                                                                  // the neon line itself
  o += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233)))*43758.5453) - .5)/255.*step(.004, o.a); o = clamp(o, 0., 1.); o.rgb = min(o.rgb, vec3(1.));
}`);
  bitP = prog(`layout(location=0) in vec4 b; layout(location=1) in vec2 k; uniform vec2 view, at; uniform float cell, hair; out float al; out vec2 c; void main(){ c = (vec2(gl_VertexID & 1, gl_VertexID >> 1) - .5)*(1. + 2.*hair/b.w/cell); float s = sin(b.z), e = cos(b.z);
  vec2 p = (at + b.xy*cell + mat2(e, s, -s, e)*c*b.w*cell)/view*2.; gl_Position = vec4(p.x, -p.y, 0, 1); al = k.x; }`,
`precision highp float; in float al; in vec2 c; out vec4 o; uniform vec3 ink; void main(){ vec2 d = (.5 - abs(c))/max(fwidth(c), 1e-4) + .5; float a = al*clamp(d.x, 0., 1.)*clamp(d.y, 0., 1.); o = vec4(ink*a, a); }`);
  U = Object.fromEntries(['view', 'q', 'kn', 'n', 'px', 'heat'].map(k => [k, gl.getUniformLocation(bodyP, k)])); bitU = Object.fromEntries(['view', 'at', 'cell', 'hair', 'ink'].map(k => [k, gl.getUniformLocation(bitP, k)]));
  vao = gl.createVertexArray(); bitVao = gl.createVertexArray(); gl.bindVertexArray(bitVao); buf = new Float32Array(FINE.length*6); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  [[4, 0], [2, 16]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cv.addEventListener('webglcontextlost', () => btn.classList.add('plain'));
}
// A point on the knob's outline. u runs from the middle of the bottom edge, up the right side, over the top and down the left.
const arcPts = new Float32Array(ARC*2);
function outline(u, hx, hy, r) {
  const a = hx - r, b = hy - r, c = r*Math.PI/2, L = 4*(a + b + c); u = (u % 1 + 1) % 1*L; const cor = (x, y, s) => t => { const w = s - t/r; return [x + Math.cos(w)*r, y + Math.sin(w)*r]; }, P = Math.PI;
  for (const [l, f] of [[a, t => [t, hy]], [c, cor(a, b, P/2)], [2*b, t => [hx, b - t]], [c, cor(a, -b, 0)], [2*a, t => [a - t, -hy]], [c, cor(-a, -b, -P/2)], [2*b, t => [-hx, -b + t]], [c, cor(-a, b, P)], [a + 1, t => [-a + t, hy]]]) { if (u <= l) return f(u); u -= l; } return [0, hy];
}
let x = night ? 0 : 1, v = 0, goal = x, base = night ? 0 : .5, arc = base, av = 0, from = x, squash = 0, sv = 0, down = false, dragged = false, raf = 0, last = 0, unit = 1, dpr = 1;
const pageMix = x => 1 - smooth((x - .2)/.6);
function render() {
  const n = pageMix(x); paint(n); if (!gl) return; const kx = mix(HOME[0], HOME[1], x), st = Math.min(.17, Math.abs(v)*.026) + squash, hx = K*(1 + st), hy = K*(1 - st*.42), cx = Math.max(-W/2 + 4 + hx, Math.min(W/2 - 4 - hx, kx)), off = 4.2;
  for (let i = 0; i < ARC; i++) { const [a, b] = outline(arc + (i/(ARC - 1) - .5)*2*HALF, hx + off, hy + off, Math.min(hx, hy) + off); arcPts[i*2] = cx + a; arcPts[i*2 + 1] = b; }
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const vx = cv.width/dpr/unit, vy = cv.height/dpr/unit;
  gl.useProgram(bodyP); gl.bindVertexArray(vao); gl.uniform2f(U.view, vx, vy); gl.uniform2fv(U.q, arcPts); gl.uniform4f(U.kn, cx, 0, hx, hy); gl.uniform1f(U.n, n); gl.uniform1f(U.px, 1/dpr/unit); gl.uniform1f(U.heat, 1 + Math.min(.45, Math.abs(v)*.05)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // Pixels sit exactly on screen pixels, so they stay crisp at any size.
  const cp = Math.max(3, Math.round(2.72*unit*dpr)), dot = cp - Math.max(1, Math.round(cp*.22)), cell = cp/dpr/unit, snap = z => (Math.round(z*unit*dpr) + (dot % 2 ? .5 : 0))/unit/dpr, moving = x !== goal || down, q = clamp(x); let i = 0;
  for (const b of bits) { const w = smooth((q - b.late)/.78), burst = Math.sin(Math.PI*w)*(calm ? 0 : 1);
    buf[i++] = mix(b.m[0], b.s[0], w) + b.dx*burst; buf[i++] = mix(b.m[1], b.s[1], w) + b.dy*burst; buf[i++] = b.rot*burst; buf[i++] = dot/cp; buf[i++] = mix(b.m[2], b.sa, w); buf[i++] = 0; }
  const ink = clamp((n - .35)/.3); gl.useProgram(bitP); gl.bindVertexArray(bitVao); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, bits.length*6); gl.uniform2f(bitU.view, vx, vy); gl.uniform2f(bitU.at, moving ? cx : snap(cx + cv.width/dpr/unit/2) - cv.width/dpr/unit/2, moving ? 0 : snap(cv.height/dpr/unit/2) - cv.height/dpr/unit/2); gl.uniform1f(bitU.cell, cell); gl.uniform1f(bitU.hair, 1/dpr/unit); gl.uniform3f(bitU.ink, mix(.17, 1, ink), mix(.15, .975, ink), mix(.13, .94, ink)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bits.length);
}
function frame(now) {
  raf = 0; let dt = Math.min(last ? now - last : 16, 40)/1000; last = now; const want = base + Math.abs(clamp(x) - from)*.5;
  if (calm && !down) { x = goal; v = 0; }
  for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004);
    if (!down || !dragged) { v += ((goal - x)*225 - 24*v)*h; x += v*h; }
    av += ((want - arc)*70 - 16*av)*h; arc += av*h; sv += (((down ? .07 : 0) - squash)*420 - 26*sv)*h; squash += sv*h; }
  const still = !down && Math.abs(goal - x) < .0008 && Math.abs(v) < .01; if (still) { x = goal; v = 0; if (from !== x) { base += .5; from = x; } }
  render(); if (!still || Math.abs(base - arc) > .0006 || Math.abs(av) > .002 || Math.abs(squash) > .001 || down) raf = requestAnimationFrame(frame); else last = 0;
}
const wake = () => { raf ||= requestAnimationFrame(frame); };
function go(d) { goal = d; night = !d; btn.setAttribute('aria-checked', night); try { localStorage.theme = night ? 'night' : 'day'; } catch {} wake(); }

// ---------- Click, drag, keyboard ----------
let sx, s0, px, pt;
btn.addEventListener('pointerdown', e => { if (e.button) return; down = true; dragged = false; sx = px = e.clientX; pt = e.timeStamp; s0 = x; btn.setPointerCapture(e.pointerId); wake(); });
btn.addEventListener('pointermove', e => { if (!down) return; const d = e.clientX - sx; if (!dragged && Math.abs(d) < 4) return; dragged = true; const s = clamp(s0 + d/((HOME[1] - HOME[0])*unit)); v = mix(v, (e.clientX - px)/((HOME[1] - HOME[0])*unit)/Math.max(.004, (e.timeStamp - pt)/1000), .3); px = e.clientX; pt = e.timeStamp; x = s; });
const up = () => { if (!down) return; down = false; if (dragged) { go(x + Math.max(-.3, Math.min(.3, v*.08)) > .5 ? 1 : 0); setTimeout(() => { dragged = false; }); } wake(); };
btn.addEventListener('pointerup', up); btn.addEventListener('pointercancel', up); btn.addEventListener('click', () => { if (!dragged) go(goal ? 0 : 1); });

function size() { unit = btn.clientHeight/H; dpr = Math.min(devicePixelRatio || 1, 3); { const c = 2.72*unit*dpr; bits = c < 1.7 ? TINY : c < 2.3 ? COARSE : FINE; } const w = Math.round((W + PAD*2)*unit*dpr), h = Math.round((H + PAD*2)*unit*dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.width = w/dpr + 'px'; cv.style.height = h/dpr + 'px'; } render(); }
btn.setAttribute('aria-checked', night); addEventListener('resize', size); size();
})();
