// Hero: small images travel along a C on the right: in from the right edge at the top, round, and out again at the bottom.
// Put the cursor on the C and the images there swell into a large loose stack, then shrink away as they travel on.
(() => {
const home = document.querySelector('.home'), root = document.documentElement;
if (!home) return;
const COUNT = 40, TW = 512, TH = 640, q = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none)').matches;
const CALM = .55, FAST = .34, OPEN = 3, SHUT = 1.5, LAG = .42;   // travel in image-heights per second, idle and under the cursor; seconds for the whole stack to open and to close; how much the cards overlap in time
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a)*k, smooth = x => (x = clamp(x), x*x*x*(x*(6*x - 15) + 10));
const rnd = (i, s) => { const v = Math.sin(i*127.1 + s*311.7)*43758.5453; return v - Math.floor(v); };

const cv = document.createElement('canvas'); cv.className = 'stream'; cv.setAttribute('aria-hidden', 'true');
const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' }); if (!gl) return;
let vw, vh, dpr, big, R, small, gap, n, span, data, t = 0, last = null, flow = 0, path = [], L = 0, room = 0, running = false;
// The focus is a distance along the C. It follows the cursor on a spring, so it glides instead of jumping.
const P = { s: 0, v: 0 }, S = { v: 0, d: 0 }; let mx = 0, my = 0, inside = false, over = false;

const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec4 b; layout(location=1) in vec2 k; uniform vec2 view; out vec3 uv; out vec2 q; flat out vec2 hs; flat out float al;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); c = (c - .5)*(1. + 2.*(2. + b.z*.12)/b.zw) + .5; q = (c - .5)*b.zw; hs = b.zw*.5; vec2 p = (b.xy + (c - .5)*b.zw)/view*2. - 1.; gl_Position = vec4(p.x, -p.y, 0, 1); uv = vec3(c, k.x); al = k.y; }`));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; precision highp sampler2DArray; uniform sampler2DArray tex; uniform float px, n; in vec3 uv; in vec2 q; flat in vec2 hs; flat in float al; out vec4 o;
// Each picture is a rounded tile of glass: the edge bends the picture, splits its colours a little and catches the light.
float box(vec2 p, float r){ vec2 d = abs(p) - hs + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
void main(){
  float r = hs.x*.42, d = box(q, r), in1 = clamp(.5 - d/px, 0., 1.), big = smoothstep(18., 70., hs.x), sh = box(q - vec2(0., hs.x*.07), r); float shade = (1. - in1)*exp(-max(sh, 0.)/(hs.x*.06 + 1.))*mix(.12, .24, big)*mix(1., 1.7, n);
  float band = hs.x*mix(.42, .26, big), rim = clamp(1. + d/band, 0., 1.); vec2 e = vec2(.5, 0.), g = vec2(box(q + e, r) - box(q - e, r), box(q + e.yx, r) - box(q - e.yx, r)); g /= max(length(g), 1e-4);
  float bend = rim*rim*rim*band*.95; vec3 c; if (big > .02) for (int i = 0; i < 3; i++) c[i] = texture(tex, vec3((q - g*bend*(1. + (float(i) - 1.)*.14))/hs*.5 + .5, uv.z), -.5)[i]; else c = texture(tex, vec3((q - g*bend)/hs*.5 + .5, uv.z), -.5).rgb;
  float hl = dot(g, normalize(vec2(-.55, -1.))), a = pow(abs(hl), 2.)*(hl > 0. ? 1. : .6), line = max(px*1.3, hs.x*.018);
  c = mix(c, vec3(1.), rim*rim*(.10 + .26*a)*mix(1., .7, n)); c *= 1. - .22*pow(rim, 4.)*(1. - a);                                     // thickness of the glass
  c += .10*smoothstep(.25, -1., q.y/hs.y + .35*q.x/hs.x)*(1. - rim);                                                                 // soft reflection across the top
  c = mix(c, vec3(1.), smoothstep(line*1.4, line*.3, abs(d + line))*(.28 + .66*a));                                                  // bright line on the border
  o = vec4(clamp(c, 0., 1.)*in1, in1) + vec4(vec3(.04, .04, .1)*shade, shade); o *= al; }`));
gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr); const uView = gl.getUniformLocation(pr, 'view'), uPx = gl.getUniformLocation(pr, 'px'), uN = gl.getUniformLocation(pr, 'n'); let tone = root.classList.contains('night') ? 1 : 0; addEventListener('tone', e => { tone = e.detail; if (still && ready) draw(); });
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
[[4, 0], [2, 16]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 24, o); gl.vertexAttribDivisor(i, 1); });

function layout() {
  const r = home.getBoundingClientRect(), w = r.width, h = r.height; if (w === vw && h === vh) return;
  const was = L ? P.s/L : .5;
  vw = w; vh = h; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uView, w, h); gl.uniform1f(uPx, 1/dpr);
  // Proportions measured from the reference: small images are about 1/14 of the large ones, 14 or so are large at once.
  const narrow = w <= 700 || h > w; big = narrow ? Math.min(h*.24, w*.48) : Math.min(h*.4, w*.24, 460); R = big*.92; small = Math.max(19, big*.088); gap = big*.112;
  // The C, stored as evenly spaced points with their directions.
  // It is one true circle; the right edge of the screen makes the opening of the C.
  const r0 = narrow ? Math.min(h*.19, w*.42) : Math.min(h*.345, w*.2), open = narrow ? .5 : .32, cx = w - r0*open, cy = h*(narrow ? .72 : .5), a0 = Math.acos(Math.min(.95, open + small/r0)), raw = [];
  for (let i = 0; i <= 720; i++) { const a = -a0 - (Math.PI*2 - 2*a0)*i/720; raw.push([cx + Math.cos(a)*r0, cy + Math.sin(a)*r0]); }
  room = narrow ? 0 : w*.61 + big*.7;
  path = []; L = 0; let left = 0; for (let i = 1; i < raw.length; i++) { const [ax, ay] = raw[i - 1], [bx, by] = raw[i], d = Math.hypot(bx - ax, by - ay); while (left <= d) { path.push([mix(ax, bx, left/d), mix(ay, by, left/d), (bx - ax)/d, (by - ay)/d]); left += 2; } left -= d; }
  L = (path.length - 1)*2; P.s = was*L;
  const need = Math.ceil(L/gap); n = Math.ceil(need/COUNT)*COUNT; span = n*gap; data = new Float32Array(n*6); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
}
const at = s => { const f = clamp(s/L)*(path.length - 1), i = Math.min(f | 0, path.length - 2), a = path[i], b = path[i + 1], k = f - i; return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k), mix(a[3], b[3], k)]; };
let goal = 0;
// Is the cursor on the C? Easy to enter, and a little wider to leave, so the zoom never flickers at the border.
function aim() {
  if (touch) { over = true; goal = L/2; return; }
  if (!inside) { over = false; return; }
  let best = 1e9, bi = 0; for (let i = 0; i < path.length; i += 3) { const d = (path[i][0] - mx)**2 + (path[i][1] - my)**2; if (d < best) { best = d; bi = i; } }
  const was = over; over = Math.sqrt(best) < big*(was ? .62 : .3); if (!over) return;
  goal = Math.min(Math.max(bi*2, L*.27), L*.73); if (!was && S.v < .05) { P.s = goal; P.v = 0; }
}
function step(dt) {
  const w = 3.8; P.v += ((goal - P.s)*w*w - 2*w*P.v)*dt; P.s += P.v*dt;
  S.v = clamp(S.v + (over ? dt/OPEN : -dt/SHUT));
  flow += mix(CALM, FAST, clamp(S.v))*big*dt; t += dt;
}
const slots = [];
function draw() {
  const [fx, fy] = at(P.s);
  // Near the ends of the C the stack moves inward so the screen edge does not cut it off.
  const inX = Math.min(0, vw - big*.6 - fx) + Math.max(0, room - fx), inY = Math.max(0, big*.86 - fy) + Math.min(0, vh - big*.86 - fy);
  for (let i = 0; i < n; i++) { (slots[i] ??= {}).i = i; slots[i].s = (i*gap + flow) % span; } slots.length = n;
  slots.sort((a, b) => b.s - a.s);                                                       // the newest arrivals sit on top
  let m = 0; for (const { i, s } of slots) {
    if (s > L) continue; const x = s - P.s;
    // The furthest card opens first and each next one lands on top of it.
    const turn = smooth((S.v*(1 + LAG) - clamp(.5 - x/(R*2.08)))/LAG), swell = (1 - smooth((Math.abs(x)/R - .42)/.62))*turn, k = Math.pow(swell, .85), j = rnd(i, 1)*2 - 1, l = rnd(i, 2)*2 - 1;
    const wander = Math.sin(t*.9 + i*2.4)*small*.3*k, h = mix(small, big*(.62 + .38*rnd(i, 4)), k);
    const across = j*big*.36*k + wander, along = l*big*.2*k, [px, py, dx, dy] = at(s);
    const X = px + along*dx - across*dy + inX*k, Y = py + along*dy + across*dx + inY*k, W = h*.8; if (X < -W || X > vw + W || Y < -h || Y > vh + h) continue;
    const enter = smooth((t - s/L*1.1 - rnd(i, 5)*.2)/.6); if (enter <= 0) continue;
    data[m++] = X; data[m++] = Y; data[m++] = W*enter; data[m++] = h*enter; data[m++] = i % COUNT; data[m++] = 1;
  }
  gl.uniform1f(uN, tone); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, m); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m/6);
}
let seen = true, covered = false; addEventListener('herocover', e => { covered = e.detail; });   // rests while page two hides it
function frame(now) {
  if (!running) return; let dt = last === null ? 0 : Math.min(now - last, 50)/1000; last = now;
  aim(); for (; dt > 0; dt -= .004) step(Math.min(dt, .004)); draw(); if (seen) requestAnimationFrame(frame); else running = false;
}
const go = () => { if (running || !ready) return; running = true; last = null; requestAnimationFrame(frame); };

let ready = false;
async function load() {
  const im = []; let next = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (next < COUNT) { const i = next++; const r = await fetch(`stream/${i}.webp`); im[i] = await createImageBitmap(await r.blob()); } }));
  return im;
}
let files; const begin = () => files ??= load().catch(() => null);
async function start() {
  const im = await begin(); if (!im) return; home.append(cv); layout();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, gl.createTexture()); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 6, gl.RGBA8, TW, TH, COUNT);
  for (let i = 0; i < COUNT; i++) { gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, TW, TH, 1, gl.RGBA, gl.UNSIGNED_BYTE, im[i]); im[i].close(); if (i % 2) await new Promise(requestAnimationFrame); }
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  ready = true; new ResizeObserver(() => { layout(); if (still) draw(); }).observe(home);
  if (still) { t = 9; draw(); return; }                                                   // motion turned off: one quiet, still C
  const look = () => { seen = !document.hidden && !covered; if (seen) go(); }; addEventListener('herocover', look); document.addEventListener('visibilitychange', look); look();
}
const move = e => { const r = home.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; inside = !e.target.closest?.('.work') && mx >= 0 && mx <= r.width && my >= 0 && my <= r.height; };
if (!touch && !still) { addEventListener('pointermove', move, { passive: true }); root.addEventListener('pointerleave', () => { inside = false; }); addEventListener('blur', () => { inside = false; }); }
cv.addEventListener('webglcontextlost', () => { running = false; cv.remove(); });
// Images download while the name is forming; the line begins once the name is finished.
addEventListener('siteopen', e => { if (e.detail && !still) begin(); else if (q.get('name') === null) start(); }, { once: true });
addEventListener('namedone', () => start(), { once: true });
})();
