// Website loader: a wall of work builds from the centre, holds until the page is ready,
// then splits open onto the site and removes itself. Drawn with WebGL in one call per frame.
(() => {
const root = document.documentElement, L = window.LOADER;
let opened = false;
// Tells the page it is visible; detail is true when the loader actually played.
const finish = played => { if (opened) return; opened = true; root.classList.remove('loading'); root.classList.add('ready'); dispatchEvent(new CustomEvent('siteopen', { detail: played === true })); };
const nav = performance.getEntriesByType('navigation')[0], hold = new URLSearchParams(location.search).get('hold');
let seen = false; try { seen = sessionStorage.introSeen && nav && nav.type !== 'reload' && hold === null; } catch {}
// Plays on a first visit or a refresh, not when moving between pages. Never for reduced motion.
if (!L || seen || matchMedia('(prefers-reduced-motion:reduce)').matches) return finish();
const cv = document.createElement('canvas');
const gl = cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
if (!gl) return finish();

const PAIR = 1.0, ROW = .12, FILL = 1.35, SPAN = 1.0, GROW = 1.25, OPEN = 3.75, OPEN_DUR = 1.3, WAIT = 8000, SPEED = 1.5;   // SPEED: 1 = original pace
const count = document.createElement('div');
cv.className = 'ld-wall'; cv.setAttribute('aria-hidden', 'true');
count.className = 'ld-count'; count.textContent = '0'; count.setAttribute('role', 'status'); count.setAttribute('aria-label', 'Loading');
document.body.append(cv, count);

const T = L.tiles, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x;
const smooth = x => x*x*x*(x*(6*x - 15) + 10);                       // starts and ends at rest
const grow = x => { x = 1 - clamp(x); return smooth(1 - x*x); };     // same, with a longer settle
const part = x => { x = clamp(x); return smooth(Math.pow(x, .9)); };
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296);
let vw, vh, dpr, rows = [], t = 0, last = null, openAt = null, pageReady = false, started = false, gone = false;

// Order the tiles so neighbours come from different kinds of work.
const r0 = rng(7), by = {}; T.forEach(q => (by[q.c] ??= []).push(q));
const order = Object.values(by).flatMap(a => { for (let i = a.length; i > 1;) { const j = r0()*i-- | 0; [a[i], a[j]] = [a[j], a[i]]; }
  return a.map((q, i) => [(i + r0()*.8)/a.length, q]); }).sort((a, b) => a[0] - b[0]).map(x => x[1]);

const N = 14; let data = new Float32Array(N*1024), n = 0;
const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const pr = gl.createProgram();
gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec4 box; layout(location=1) in vec4 uvA; layout(location=2) in vec4 uvB; layout(location=3) in vec2 opt;
uniform vec2 view; out vec2 a; out vec2 b; flat out vec2 o;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); vec2 p = mix(box.xy, box.zw, c)/view*2. - 1.;
  gl_Position = vec4(p.x, -p.y, 0, 1); a = mix(uvA.xy, uvA.zw, c); b = mix(uvB.xy, uvB.zw, c); o = opt; }`));
gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform sampler2D p0, p1; uniform vec3 paper; in vec2 a; in vec2 b; flat in vec2 o; out vec4 c;
void main(){ vec3 A0 = texture(p0, a, -.4).rgb, A1 = texture(p1, a, -.4).rgb, B0 = texture(p0, b, -.4).rgb, B1 = texture(p1, b, -.4).rgb;
  float pa = mod(o.x, 2.), pb = floor(o.x/2.); c = o.x < 0. ? vec4(paper, 1) : vec4(mix(mix(A0, A1, pa), mix(B0, B1, pb), o.y), 1); }`));
gl.linkProgram(pr); gl.useProgram(pr);
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); count.remove(); return finish(); }
const uView = gl.getUniformLocation(pr, 'view'); gl.uniform3f(gl.getUniformLocation(pr, 'paper'), ...(document.documentElement.classList.contains('night') ? [12/255, 13/255, 17/255] : [1, 1, 1])); gl.uniform1i(gl.getUniformLocation(pr, 'p0'), 0); gl.uniform1i(gl.getUniformLocation(pr, 'p1'), 1);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
[[4, 0], [4, 16], [4, 32], [2, 48]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, N*4, o); gl.vertexAttribDivisor(i, 1); });

function build() {
  dpr = Math.min(devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight; cv.width = Math.round(vw*dpr); cv.height = Math.round(vh*dpr);
  gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(uView, vw, vh);
  const r = rng(11), base = Math.min(vh*.15, vw*.3), spec = [[0, vh/2 - base/2, base]]; rows = [];
  for (const s of [-1, 1]) for (let h = base, y = vh/2 + s*base/2, i = 0; s < 0 ? y > 0 : y < vh;) {
    h = Math.max(base*.4, h*.87); i += s; if (s < 0) y -= h; spec.push([i, y, h]); if (s > 0) y += h; }
  let k = 0;
  spec.sort((a, b) => Math.abs(a[0]) - Math.abs(b[0])).forEach(([i, y, h]) => {
    const all = []; let W = 0; while (W < vw*1.25 + h*2 || all.length % 2) { const q = order[k++ % T.length]; all.push(q); W += h*q.a; }
    const d = Math.abs(i), m = all.length;
    // The outermost two arrive first; everyone else is inserted between them.
    rows.push({ i, y, h, W, off: (r() - .5)*vw*.12, v: (i % 2 ? 1 : -1)*(9 + r()*13), tiles: all.map((q, j) => { const o = Math.min(j, m - 1 - j);
      return { q, w: h*q.a, cur: 0, ph: r()*4, dur: o ? GROW : PAIR, born: o ? FILL + d*.02 + (o - 1)/Math.max(1, m/2 - 1)*SPAN : d*ROW }; }) });
  });
}
function quad(x0, y0, x1, y1, e) {
  if (x1 <= 0 || x0 >= vw || y1 <= 0 || y0 >= vh || x1 - x0 < .02) return;
  let i = n++*N; if (i + N > data.length) { n--; return; }
  data[i++] = x0; data[i++] = y0; data[i++] = x1; data[i++] = y1;
  if (!e) { for (let k = 0; k < 8; k++) data[i++] = 0; data[i++] = -1; data[i] = 0; return; }
  const R = e.q.r, f = t*2 + e.ph, A = R[(f | 0) % R.length], B = R[((f | 0) + 1) % R.length], cut = (1 - Math.min(1, e.cur/e.w))/2;
  for (const u of [A, B]) { const w = (u[3] - u[1])*cut; data[i++] = u[1] + w; data[i++] = u[2]; data[i++] = u[3] - w; data[i++] = u[4]; }
  data[i++] = A[0] + 2*B[0]; data[i] = R.length > 1 ? smooth(clamp((f % 1 - .6)/.4)) : 0;
}
function frame(now) {
  if (gone) return;
  // A stall on the visitor's machine pauses the motion instead of making it jump.
  if (last !== null) t += Math.min(now - last, 40)/1000*SPEED; last = now; if (hold !== null) t = +hold;
  if (openAt === null && t >= OPEN && pageReady) openAt = hold === null ? t : OPEN;
  if (openAt !== null && !opened) finish(true);
  const p = openAt === null ? 0 : part((t - openAt)/OPEN_DUR), edge = vh/2 + rows[0].h/2, up = p*edge, down = p*(vh - edge);
  n = 0; quad(0, 0, vw, edge - up); quad(0, edge + down, vw, vh);
  const e = Math.max(0, t - FILL), drift = e < 3 ? e*e*e/27*(3 - e/2) : e - 1.5;   // eases up to a steady speed
  for (const r of rows) {
    const y = r.y + (r.i <= 0 ? -up : down); if (y > vh || y + r.h < 0) continue;
    let W = 0; for (const q of r.tiles) W += q.cur = q.w*grow((t - q.born)/q.dur);
    const full = W > r.W - .01; let x = vw/2 - W/2 + r.off*smooth(clamp(t/2.4)) + (full ? r.v*drift % r.W : r.v*drift);
    if (full) while (x > 0) x -= r.W;
    for (let k = full ? 3 : 1; k--;) for (const q of r.tiles) { const x1 = x + q.cur; quad(x, y, x1, y + r.h, q); x = x1; }
  }
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n*N); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  if (p >= 1) return end();
  requestAnimationFrame(frame);
}
function end() {
  if (gone) return; gone = true; finish(true); try { sessionStorage.introSeen = 1; } catch {}
  removeEventListener('resize', build); removeEventListener('keydown', key); cv.style.visibility = 'hidden'; count.remove();
  // Freeing the images takes a moment, so wait until the name animation is over.
  setTimeout(() => { cv.remove(); gl.getExtension('WEBGL_lose_context')?.loseContext(); }, 8000);
}
// Escape opens the site early, for keyboard users.
const key = e => { if (e.key !== 'Escape') return; if (!started) end(); else if (openAt === null) openAt = t; };
addEventListener('keydown', key); addEventListener('resize', build);
cv.addEventListener('webglcontextlost', end);

const got = Array(L.pages).fill(0), size = Array(L.pages).fill(0);
async function page(i) {
  const res = await fetch(`loader-${i}.webp`); if (!res.ok) throw 0; size[i] = +res.headers.get('content-length') || 0;
  const rd = res.body.getReader(), parts = [];
  for (let c; !(c = await rd.read()).done;) { parts.push(c.value); got[i] += c.value.length;
    if (size.every(Boolean)) count.textContent = Math.min(100, Math.round(got.reduce((a, b) => a + b)/size.reduce((a, b) => a + b)*100)); }
  const im = await createImageBitmap(new Blob(parts, { type: 'image/webp' })); if (gone) return;
  gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); im.close();
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAX_LOD, 3]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
build();
// Everything is on the graphics card before the first frame, so nothing loads mid-animation.
Promise.all([...got.map((_, i) => page(i)), window.NAME_PREP?.().catch(() => {})]).then(() => { if (gone) return; started = true; count.remove();
  // Draw once and wipe it, so the graphics card does its setup work before the motion starts.
  n = 0; T.forEach((q, i) => quad(i*4, 0, i*4 + 4, 4, { q, ph: 0, cur: 1, w: 1 }));
  gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n*N); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  requestAnimationFrame(() => requestAnimationFrame(frame)); }).catch(end);
setTimeout(() => { if (!started) end(); }, WAIT);
const ready = () => { pageReady = true; };
document.readyState === 'complete' ? ready() : addEventListener('load', ready); setTimeout(ready, WAIT);
})();
