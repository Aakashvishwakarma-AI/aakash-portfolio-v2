// Page two. A glass dock holds one folder per kind of work, and the chosen folder's work pours out
// of it into a grid, bending like a window opening from the Mac dock. Scrolling lets more out; changing folder pulls it back in.
(() => {
const D = window.WORK, root = document.documentElement, work = document.querySelector('.work'), dock = document.querySelector('.dock'); if (!D || !work) return;
const head = work.querySelector('.work-head'), title = head.querySelector('h2'), count = head.querySelector('p'), grid = work.querySelector('.grid');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, smooth = x => (x = clamp(x), x*x*(3 - 2*x));
const N = D.length, mod = (a, n) => (a % n + n) % n, el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
let vw, vh, cur = -1, tiles = [], fly = [], opened = false, lastGo = 0, openAt = 0, raf = 0;

// ---------- Dock: an endless row, the chosen folder in the middle and big ----------
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="fb" x2="0" y2="1"><stop stop-color="#62bdf7"/><stop offset="1" stop-color="#2b8ade"/></linearGradient></defs></svg>`);
const folders = D.map((w, i) => {
  const b = el('button', 'folder'); b.type = 'button';
  b.innerHTML = `<span class="ic"><svg viewBox="0 0 100 82" preserveAspectRatio="none"><path fill="url(#fb)" d="M0 16Q0 6 10 6H31Q36 6 39 9.500L42 13Q44 15.500 48 15.500H90Q100 15.500 100 25.500V72Q100 82 90 82H10Q0 82 0 72Z"/><path fill="none" stroke="#fff" stroke-opacity=".5" d="M1 17Q1 6.600 10 6.600H31Q36 6.600 38.500 10L41.500 13.500Q44 16.100 48 16.100H90Q98 16.100 99.300 22"/></svg>${[0, 1, 2].map(k => `<i class="pic" style="background-image:url(work/f${i}-${k}.webp)"></i>`).join('')}<span class="flap"></span></span><span class="lb"></span>`;
  b.lastChild.textContent = w.n; b.addEventListener('click', e => { if (!moved || e.detail === 0) to(goal + near(i - goal)); }); dock.append(b); return { b, ic: b.firstChild, lb: b.lastChild };
});
// The tray is a soft body: it swells under a press, leans the way the folders travel and wobbles until it settles.
const tray = el('span', 'tray'); dock.prepend(tray); const J = { s: 0, v: 0, x: 0, w: 0 };
const kick = (a, dir = 0) => { if (calm) return; J.v += a; J.w += dir*330; };
const jelly = h => { J.v += (((held ? .03 : 0) - J.s)*250 - 9.5*J.v)*h; J.s += J.v*h; J.w += (-J.x*210 - 10*J.w)*h; J.x += J.w*h; };
const still = () => Math.abs(J.s - (held ? .03 : 0)) < .0003 && Math.abs(J.v) < .004 && Math.abs(J.x) < .05 && Math.abs(J.w) < .5;
dock.addEventListener('pointermove', e => { const r = dock.getBoundingClientRect(); tray.style.setProperty('--gx', (e.clientX - r.left).toFixed(0) + 'px'); tray.style.setProperty('--gy', (e.clientY - r.top).toFixed(0) + 'px'); }, { passive: true });
const near = d => mod(d + N/2, N) - N/2;
let placed = null, clean = true, pos = Math.max(0, D.findIndex(w => w.n === 'Influencer')), vel = 0, goal = pos, held = false, moved = false, gap, extra, edge;
function place() {
  const w = dock.clientWidth; tray.style.transform = `translate3d(${J.x.toFixed(2)}px,0,0) scale(${(1 + J.s).toFixed(4)},${(1 - J.s*2.3).toFixed(4)})`;
  folders.forEach((f, i) => {
    const d = near(i - pos), a = Math.abs(d), big = Math.exp(-d*d*2.2), x = d*gap + extra*Math.tanh(d*1.7), s = .43 + .57*big, o = clamp((w/2 - Math.abs(x) - gap*edge)/(gap*.4));
    f.b.style.transform = `translate3d(${(x*(1 + J.s) + J.x*.6).toFixed(2)}px,0,0)`; f.ic.style.transform = `scale(${(s*(1 - J.s*1.6)).toFixed(4)},${(s*(1 + J.s*2.6)).toFixed(4)})`; f.b.style.opacity = o; f.b.style.visibility = o ? 'visible' : 'hidden'; f.b.style.zIndex = 20 - Math.round(a*2);
  });
}
function to(g) { if (g !== goal) kick(.62, Math.sign(g - goal)); goal = g; const i = mod(g, N); if (i !== cur && opened) pick(i); wake(); }
let sx, sp, px, pt, pv, wheelT;
dock.addEventListener('pointerdown', e => { if (e.button) return; held = true; moved = false; wake(); sx = px = e.clientX; sp = pos; pt = e.timeStamp; pv = 0; });
addEventListener('pointermove', e => {
  if (!held) return; const dx = e.clientX - sx; if (!moved && Math.abs(dx) < 6) return;
  if (!moved) { moved = true; dock.classList.add('drag'); dock.setPointerCapture(e.pointerId); }
  const dt = Math.max(1, e.timeStamp - pt); pv = pv*.6 - (e.clientX - px)/gap/dt*1000*.4; px = e.clientX; pt = e.timeStamp; pos = sp - dx/gap; vel = 0; wake();
});
const drop = () => { if (!held) return; held = false; kick(-.25); wake(); dock.classList.remove('drag'); if (moved) { vel = pv; to(Math.round(pos + Math.max(-2, Math.min(2, pv*.12)))); setTimeout(() => { moved = false; }); } };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
dock.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); wheeling = true; pos += e.deltaX/gap*.8; vel = 0; clearTimeout(wheelT); wheelT = setTimeout(() => { wheeling = false; to(Math.round(pos)); }, 130); wake(); }, { passive: false });
let wheeling = false;
dock.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; e.preventDefault(); to(goal + k); folders[mod(goal, N)].b.style.visibility = 'visible'; folders[mod(goal, N)].b.focus({ preventScroll: true }); });

// ---------- Drawing pictures that bend out of the folder ----------
const cv = el('canvas', 'genie'), gl = calm ? null : cv.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); let U, count2;
if (gl) {
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, `#version 300 es
layout(location=0) in vec2 a; uniform vec2 view; uniform vec4 r; uniform vec3 m; uniform float neck, slide; out vec2 uv;
void main(){ float H = max(m.y - r.y, 1.), y = mix(r.y + a.y*r.w, r.y + a.y*H, neck);
 y = neck > 0. || slide > 0. ? mix(y, min(y + slide*H, m.y), step(.0001, neck)) : y;
 float f = clamp((y - r.y)/H, 0., 1.), e = f*f*(3. - 2.*f)*neck;
 float L = mix(r.x, m.x - m.z*.5, e), R = mix(r.x + r.z, m.x + m.z*.5, e);
 vec2 p = vec2(mix(L, R, a.x), y)/view*2. - 1.; gl_Position = vec4(p.x, -p.y, 0, 1); uv = a; }`));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `#version 300 es
precision highp float; uniform sampler2D t; uniform vec4 r; uniform float rad; in vec2 uv; out vec4 o;
void main(){ vec2 q = abs(uv - .5)*r.zw - r.zw*.5 + rad; float d = length(max(q, 0.)) - rad; float a = clamp(.5 - d/max(fwidth(d), 1e-4), 0., 1.); o = vec4(texture(t, uv).rgb*a, a); }`));
  gl.linkProgram(pr); gl.useProgram(pr); U = Object.fromEntries(['view', 'r', 'm', 'neck', 'slide', 'rad'].map(k => [k, gl.getUniformLocation(pr, k)]));
  const C = 10, R = 36, v = []; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) v.push((x + i)/C, (y + j)/R); count2 = v.length/2;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); cv.setAttribute('aria-hidden', 'true'); work.append(cv);
  cv.addEventListener('webglcontextlost', () => { fly = []; tiles.forEach(show); });
}
const upload = (src, tex) => { gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return tex; };

// ---------- Grid ----------
const WAIT = 0, LOADING = 1, FLYING = 2, SHOWN = 3;
// Clips only play while they are on screen, and wait until the pictures have landed: browsers lower the frame rate while a video plays.
const seen = new Set(), playing = new IntersectionObserver(es => { es.forEach(e => { const v = e.target.querySelector('video'); if (!v) return; if (e.isIntersecting) seen.add(v); else { seen.delete(v); v.pause(); } }); play(); }, { threshold: .25 });
const play = () => { if (!window.LANDED || fly.length || performance.now() < openAt) return; for (const v of seen) if (v.paused) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}); } };
function fill(i) {
  const w = D[i], v = w.i.filter(x => x.v).length, p = w.i.length - v, s = (n, t) => n ? `${n} ${t}${n > 1 ? 's' : ''}` : '';
  title.textContent = w.n; count.textContent = [s(p, 'photo'), s(v, 'video')].filter(Boolean).join(', '); grid.replaceChildren();
  tiles = w.i.map(x => { const f = el('figure', 'tile'), im = el('img'); im.alt = x.t || `${w.n} photo`; im.decoding = 'async'; f.append(im);
    if (x.v) { const m = el('video'); m.muted = m.loop = m.playsInline = true; m.preload = 'none'; m.dataset.src = `work/${x.s}.mp4`; const c = el('figcaption'); c.textContent = x.t; f.append(m, c); }
    grid.append(f); return { x, f, im, state: WAIT, tex: null }; });
  arrange();
}
function arrange() {
  const W = grid.clientWidth, n = tiles.length; if (!n) return; const g = W < 700 ? 10 : 16, wide = tiles.reduce((a, t) => a + t.x.w/t.x.h, 0)/n > 1.2;
  const cols = W < 700 ? (wide ? 1 : 2) : Math.min(wide ? (n < 5 ? 2 : 3) : W > 1900 ? 5 : W < 1000 ? 3 : 4, Math.max(2, n)), w = (W - g*(cols - 1))/cols, h = Array(cols).fill(0);
  for (const t of tiles) { const c = h.indexOf(Math.min(...h)); t.w = w; t.h = w*t.x.h/t.x.w; t.l = c*(w + g); t.y = h[c]; h[c] += t.h + g; Object.assign(t.f.style, { width: w + 'px', height: t.h + 'px', transform: `translate(${t.l}px,${t.y}px)` }); }
  grid.style.height = Math.max(...h) + 'px';
}
function show(t) { t.state = SHOWN; t.f.classList.add('in'); if (!t.im.src) t.im.src = `work/${t.x.s}.webp`; if (t.x.v && !calm) playing.observe(t.f); }
async function ready(t) {                                    // get the picture and, off the main thread, a copy sized for the graphics card
  if (t.job) return t.job; return t.job = (async () => { const u = `work/${t.x.s}.webp`; t.im.src = u; if (!gl) { await t.im.decode(); return true; } const k = Math.min(1, t.w*Math.min(devicePixelRatio, 2)/t.x.w);
    const [bmp] = await Promise.all([fetch(u).then(r => r.blob()).then(b => createImageBitmap(b, { resizeWidth: Math.max(1, Math.round(t.x.w*k)), resizeHeight: Math.max(1, Math.round(t.x.h*k)), resizeQuality: 'high' })), t.im.decode()]); t.bmp = bmp; return true; })().catch(() => false);
}
function release(now) {
  if (!opened || !window.LANDED || now < openAt) return; const b = grid.getBoundingClientRect(); let near = false;
  for (const t of tiles) { if (t.state !== WAIT) continue; const top = b.top + t.y;
    if (top < vh*1.9) ready(t); if (top + t.h < 0) { show(t); continue; }
    if (top < vh*.74) { t.state = LOADING; const mine = cur; ready(t).then(ok => { if (mine !== cur || !tiles.includes(t)) return; if (!ok || !gl) return show(t); lastGo = Math.max(performance.now(), lastGo + 62); fly.push({ t, a: lastGo, dir: 1, p: 0, i: mine }); t.state = FLYING; wake(); }); }
  }
}
// The chosen folder's work goes back in while the next folder comes to the middle.
function pick(i) {
  const old = cur, now = performance.now(), b = grid.getBoundingClientRect(); cur = i; folders.forEach((f, k) => { f.b.classList.toggle('on', k === i); k === i ? f.b.setAttribute('aria-current', 'true') : f.b.removeAttribute('aria-current'); });
  if (gl && old >= 0) {
    fly = fly.filter(f => f.dir < 0 || f.p > 0); for (const f of fly) if (f.dir > 0) { f.dir = -1; f.a = now; f.r = rect(f.t, b); }
    const out = tiles.filter(t => t.state === SHOWN && t.tex && b.top + t.y < vh && b.top + t.y + t.h > 0).sort((p, q) => q.y - p.y);
    out.forEach((t, k) => { const v = t.f.querySelector('video.on'); if (v && v.readyState > 1) try { upload(v, t.tex); } catch {} fly.push({ t, a: now + k*18, dir: -1, p: 1, i: old, r: rect(t, b) }); });
    for (const t of tiles) if (t.tex && !fly.some(f => f.t === t)) { gl.deleteTexture(t.tex); t.tex = null; }
  }
  tiles.forEach(t => { playing.unobserve(t.f); t.f.querySelector('video')?.pause(); }); seen.clear();
  if (primed !== i) head.classList.add('swap'); setTimeout(() => { head.classList.remove('swap'); }, old < 0 ? 30 : 230);
  if (primed !== i) fill(i); primed = -1; if (scrollY > WORK_TOP()) scrollTo({ top: WORK_TOP(), behavior: 'instant' }); openAt = now + (old < 0 ? 60 : 380); lastGo = 0; wake();
}
const rect = (t, b) => [b.left + t.l, b.top + t.y, t.w, t.h];
function draw(now) {
  if (!gl) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(vw*dpr), H = Math.round(vh*dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (!fly.length) return;
  gl.uniform2f(U.view, vw, vh); gl.uniform1f(U.rad, vw < 700 ? 10 : 14); const b = grid.getBoundingClientRect(), mouth = {}; let up = 0;
  for (const f of fly) {
    const t = f.t; if (now < f.a && f.dir > 0) continue;
    if (!t.tex) { if (!t.bmp || up++ > 1) { f.a = now; continue; } t.tex = upload(t.bmp, gl.createTexture()); t.bmp.close(); t.bmp = null; t.job = null; }
    const T = f.dir > 0 ? 780 : 460; if (now >= f.a) f.p += f.dir*Math.min(dtMs, 34)/T; const q = 1 - clamp(f.p), r = f.r || rect(t, b);
    const m = mouth[f.i] ??= (() => { const e = folders[f.i].ic.getBoundingClientRect(), d = dock.getBoundingClientRect(); return [Math.max(d.left + 30, Math.min(d.right - 30, e.left + e.width/2)), e.top + e.height*.5, e.width*.6]; })();
    gl.uniform4f(U.r, ...r); gl.uniform3f(U.m, ...m); gl.uniform1f(U.neck, smooth(q/.58)); gl.uniform1f(U.slide, smooth((q - .26)/.74)); gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (q < 1) gl.drawArrays(gl.TRIANGLES, 0, count2);
    if (f.dir > 0 && f.p >= 1) { if (f.done) f.gone = true; f.done = true; show(t); }             // the real picture takes over in the same place, one frame before this one leaves
    if (f.dir < 0 && f.p <= 0) { f.gone = true; gl.deleteTexture(t.tex); t.tex = null; }
  }
  fly = fly.filter(f => !f.gone); if (!fly.length) play();
}

// ---------- One loop, asleep when nothing moves ----------
let dtMs = 16, last = 0;
function scrolled() {
  if (!opened && window.LANDED && !root.classList.contains('loading')) { opened = true; kick(.8); pick(mod(goal, N)); }
}
function frame(now) {
  raf = 0; dtMs = last ? now - last : 16; last = now; scrolled();
  if (!held && !wheeling || !moved && held) { let dt = Math.min(dtMs, 50)/1000; for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004), w = 11.5; vel += ((goal - pos)*w*w - 1.2*w*vel)*h; pos += vel*h; } if (Math.abs(goal - pos) < .0005 && Math.abs(vel) < .003) { pos = goal; vel = 0; } }
  const calmed = still(); if (!calmed) for (let dt = Math.min(dtMs, 50)/1000; dt > 0; dt -= .004) jelly(Math.min(dt, .004)); else if (J.s || J.x) { J.s = held ? .03 : 0; J.v = J.x = J.w = 0; }
  if (placed !== pos || !calmed) { place(); placed = pos; } release(now); if (fly.length || !clean) { clean = !fly.length; draw(now); }
  if (fly.length || !clean || !calmed || held || wheeling || pos !== goal || now < openAt) wake(); else last = 0;
}
// Get the first folder and the graphics card ready while the visitor is still looking at the hero.
let primed = -1;
function prime() {
  if (opened) return; primed = mod(goal, N); fill(primed); head.classList.remove('swap'); tiles.slice(0, 10).forEach(ready); if (!gl) return;
  const t = upload(new ImageData(2, 2), gl.createTexture()); gl.uniform2f(U.view, 100, 100); gl.uniform4f(U.r, -50, -50, 9, 9); gl.uniform3f(U.m, -50, -10, 5); gl.uniform1f(U.neck, .5); gl.uniform1f(U.slide, .5); gl.uniform1f(U.rad, 2); gl.drawArrays(gl.TRIANGLES, 0, count2); gl.deleteTexture(t);
}
addEventListener('siteopen', e => { if (e.detail) addEventListener('namedone', () => setTimeout(prime, 700), { once: true }); else setTimeout(prime, 700); }, { once: true });
const wake = () => { raf ||= requestAnimationFrame(frame); };
function size() { vw = root.clientWidth; vh = innerHeight; const s = matchMedia('(max-width:700px),(orientation:portrait) and (max-width:900px)').matches; gap = s ? 62 : 86; extra = s ? 17 : 34; edge = s ? .12 : .42; arrange(); placed = null; wake(); }
// Back on the laptop's screen nothing may be in mid-air, so whatever was flying lands at once.
addEventListener('landed', e => { if (e.detail) setTimeout(play, 500); else for (const v of seen) v.pause(); if (!e.detail && fly.length) { for (const f of fly) { if (f.dir > 0) show(f.t); else if (f.t.tex) { gl.deleteTexture(f.t.tex); f.t.tex = null; } } fly = []; clean = false; } wake(); });
history.scrollRestoration = 'manual'; addEventListener('scroll', wake, { passive: true }); addEventListener('resize', size); size();
})();
