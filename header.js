// Header made of liquid glass. A pressed button swells and lights up until it touches its neighbour, a neck of glass joins them,
// and the pieces flow into the next set of buttons while the old labels blur away. About and Contact pour out as a panel.
(() => {
// Contact links. Fill these in and the rows appear by themselves.
const CONTACT = window.CONTACT = { email: '', instagram: '', youtube: '', linkedin: '', behance: '', whatsapp: '', phone: '' };

const root = document.documentElement, bar = document.querySelector('.bar'), work = document.querySelector('.work'); if (!bar) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, smooth = x => (x = clamp(x), x*x*(3 - 2*x)), el = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
const BACK = '<svg viewBox="0 0 20 20"><path d="M12.500 3.500 6 10l6.500 6.500"/></svg>', SHUT = '<svg viewBox="0 0 20 20"><path d="M4.500 4.500l11 11M15.500 4.500l-11 11"/></svg>';
const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');

// ---------- Pieces of glass ----------
const spring = v => ({ x: v, v: 0, g: v });
const piece = () => ({ x: spring(0), y: spring(0), w: spring(0), h: spring(0), r: spring(0), press: spring(0), fog: el('div', 'fog') });
const slots = [['work', 'Work', BACK, 'Back to top'], ['about', 'About', SHUT, 'Close About'], ['contact', 'Contact', SHUT, 'Close Contact']].map(([id, label, icon, alt]) => {
  const b = el('button', 'go'), s = piece(); b.type = 'button'; b.innerHTML = `<span class="on">${label}</span><span>${icon}</span>`; if (id !== 'work') { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'panel'); }
  return Object.assign(s, { id, label, alt, b, words: b.children[0], icon: b.children[1], flip: false, lift: 0, hover: false });
});
const drop = Object.assign(piece(), { box: el('div', 'panel') }), all = [...slots, drop]; drop.box.id = 'panel'; drop.fog.classList.add('deep');
bar.append(...all.map(s => s.fog), cv, drop.box, ...slots.map(s => s.b)); bar.querySelectorAll('.fog').forEach(f => f.setAttribute('aria-hidden', 'true'));
const pages = Object.fromEntries([...bar.querySelectorAll('article')].map(a => [a.dataset.for, a])); drop.box.append(...Object.values(pages));
const list = pages.contact.querySelector('ul'), link = { email: v => 'mailto:' + v, phone: v => 'tel:' + v.replace(/\s/g, '') };
for (const [k, v] of Object.entries(CONTACT)) if (v) { const li = el('li'), a = el('a'), s = el('span'); a.href = (link[k] || (x => x))(v); a.textContent = k[0].toUpperCase() + k.slice(1); s.textContent = link[k] ? v : 'Open'; a.append(s); if (!link[k]) { a.target = '_blank'; a.rel = 'noopener'; } li.append(a); list.append(li); }
pages.contact.querySelector('.soon').hidden = !!list.children.length;

// ---------- Glass drawing: rounded boxes that melt into each other when they come close ----------
const PAD = 44; let gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }), U;
const VERT = `uniform vec2 view; out vec2 p; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = c*view - ${PAD}.; gl_Position = vec4(c.x*2. - 1., 1. - c.y*2., 0, 1); }`, FRAG = `in vec2 p; out vec4 o; uniform vec4 box[4]; uniform vec3 opt[4]; uniform vec2 ptr; uniform float n, px;
float one(vec2 p, int i){ vec2 b = box[i].zw; float r = min(opt[i].x, min(b.x, b.y)); vec2 d = abs(p - box[i].xy) - b + r; return length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r; }
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a, b) - h*h*k*.25; }
float glass(vec2 p){ float d = 1e4; for (int i = 0; i < 4; i++) if (box[i].z > 0.) d = melt(d, one(p, i), max(opt[i].z, .01)); return d; }
void over(vec3 c, float a){ o = vec4(c*a, a) + o*(1. - a); }
void main(){
  float d = glass(p), e = .75*px; vec2 g = vec2(glass(p + vec2(e, 0)) - glass(p - vec2(e, 0)), glass(p + vec2(0, e)) - glass(p - vec2(0, e))); g /= max(length(g), 1e-4);
  float in1 = clamp(.5 - d/px, 0., 1.), lit = 0., mid = 0.; for (int i = 0; i < 4; i++) if (box[i].z > 0.) { float f = exp(-max(one(p, i), 0.)/5.); lit = max(lit, opt[i].y*f); mid = max(mid, f*(p.y - box[i].y)/box[i].w); }
  o = vec4(0); float sh = glass(p - vec2(0, 7.)); over(vec3(.06, .06, .14), (1. - in1)*(mix(.115, .34, n)*exp(-max(sh, 0.)/11.) + mix(.05, .2, n)*exp(-max(d, 0.)/3.)));
  over(mix(vec3(1.), vec3(.62, .65, .8), n), in1*mix(.6, .13, n));                                                             // the body of the glass
  if (box[3].z > 0.) over(mix(vec3(.975, .975, .985), vec3(.09, .095, .125), n), in1*clamp(.5 - one(p, 3)/px, 0., 1.)*mix(.42, .62, n)*clamp(box[3].w/60. - .4, 0., 1.)); // the panel is denser, so its text stays easy to read
  float spot = exp(-dot(p - ptr, p - ptr)/3400.); over(mix(vec3(1.), vec3(.9, .96, 1.), n), in1*lit*mix(.75, .3 + .5*spot, n)); // light fills it when pressed, strongest under the finger
  over(vec3(.45, .82, 1.), in1*lit*smoothstep(-.1, 1.1, mid)*mix(.3, .34, n)*(.35 + .65*spot));
  float hl = dot(g, normalize(vec2(-.45, -1.))); hl = pow(abs(hl), 2.2)*(hl > 0. ? 1. : .72);
  over(vec3(1.), in1*exp(d/4.5)*(.12 + .5*hl)*mix(.75, .2, n));                                                                // thick bright edge inside
  over(vec3(.08, .08, .2), smoothstep(px, 0., abs(d - .1*px))*mix(.17, .45, n));                                               // thin outline
  over(vec3(1.), in1*smoothstep(1.35 + px*.5, .35, abs(d + 1.15))*mix(.35 + .6*hl, .13 + .52*hl + .4*lit, n));                 // light that runs along the rim
}`;
if (gl) {
  const p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(k); gl.shaderSource(s, '#version 300 es\nprecision highp float; ' + src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
  gl.linkProgram(p); gl.useProgram(p); U = Object.fromEntries(['view', 'box', 'opt', 'ptr', 'n', 'px'].map(k => [k, gl.getUniformLocation(p, k)])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  cv.addEventListener('webglcontextlost', () => { gl = null; cv.remove(); bar.classList.add('plain'); });
} else { cv.remove(); bar.classList.add('plain'); }

// ---------- What the header shows right now ----------
let GAP = 10, H = 48, away = false, open = null, from = slots[1], panelH = 300, panelW = 400, tone = root.classList.contains('night') ? 1 : 0, dpr = 1, vw = 0, vh = 0, ptr = [0, 0], raf = 0, last = 0, shown = false, live = false;
function aim(jump) {
  let x = 0; slots.forEach(s => {
    const flip = s.id === 'work' ? away : open === s.id; if (flip !== s.flip || jump) { s.flip = flip; s.words.classList.toggle('on', !flip); s.icon.classList.toggle('on', flip); s.b.setAttribute('aria-label', flip ? s.alt : s.label); if (s.id !== 'work') s.b.setAttribute('aria-expanded', flip); }
    const w = flip ? H : s.wide; s.w.g = w; s.h.g = H; s.x.g = x + w/2; s.y.g = H/2; s.r.g = H/2; x += w + GAP;
  });
  if (open) { panelH = pages[open].offsetHeight; Object.assign(drop.x, { g: panelW/2 }); drop.y.g = H + 14 + panelH/2; drop.w.g = panelW; drop.h.g = panelH; drop.r.g = 30; } else follow();
  for (const k in pages) pages[k].classList.toggle('on', k === open); if (jump) for (const s of all) for (const k of ['x', 'y', 'w', 'h', 'r']) { s[k].x = s[k].g; s[k].v = 0; } wake();
}
// While closed, the panel hides inside the button it came from.
function follow(jump) { for (const k of ['x', 'y', 'w', 'h', 'r']) { drop[k].g = from[k].g; if (jump) { drop[k].x = from[k].x; drop[k].v = 0; } } }
function show(id) {
  if (id === open) id = null; if (id) { if (!live) { from = slots.find(s => s.id === id); follow(true); live = true; } else from = slots.find(s => s.id === id); drop.box.classList.add('open'); opened = scrollY; }
  open = id; aim();
}
let opened = 0;
function measure(jump) {
  const nw = root.clientWidth, nh = innerHeight; vw = nw; vh = nh; H = parseFloat(getComputedStyle(bar).height); GAP = vw < 700 ? 6 : 10; dpr = Math.min(devicePixelRatio || 1, 2);
  slots.forEach(s => { s.wide = Math.round(s.words.offsetWidth + H*(vw < 700 ? .6 : .84)); }); panelW = Math.min(420, vw - bar.offsetLeft*2 - (vw < 700 ? 0 : 20)); for (const a of Object.values(pages)) a.style.width = panelW + 'px'; aim(jump); draw();
}

// ---------- Motion ----------
const K = { x: [250, 23], y: [170, 21], w: [250, 23], h: [170, 21], r: [170, 24] };
const step = (s, k, c, h) => { s.v += ((s.g - s.x)*k - c*s.v)*h; s.x += s.v*h; }, busy = s => Math.abs(s.g - s.x) > .04 || Math.abs(s.v) > .6;
function frame(now) {
  raf = 0; let dt = Math.min(last ? now - last : 16, 40)/1000; last = now;
  if (calm) for (const s of all) for (const k in K) { s[k].x = s[k].g; s[k].v = 0; }
  for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004); for (const s of all) { for (const k in K) step(s[k], ...(s === drop && (k === 'x' || k === 'w') ? [150, 20] : K[k]), h); step(s.press, 420, 26, h); } }
  slots.forEach(s => { s.press.g = s.down || now < s.lift ? 1 : s.hover ? .3 : 0; });
  let go = slots.some(s => Math.abs(s.press.g - s.press.x) > .004 || Math.abs(s.press.v) > .05 || now < s.lift) || all.some(s => (s !== drop || live) && Object.keys(K).some(k => busy(s[k])));
  if (!go) for (const s of all) for (const k in K) { s[k].x = s[k].g; s[k].v = 0; }
  if (live && !open && !Object.keys(K).some(k => Math.abs(drop[k].x - from[k].x) > 2)) { live = false; drop.box.classList.remove('open'); }
  draw(); if (go) wake(); else last = 0;
}
const wake = () => { raf ||= requestAnimationFrame(frame); };
const boxes = new Float32Array(16), opts = new Float32Array(12);
function draw() {
  let R = 0, B = H; const apart = live ? smooth((Math.hypot(drop.x.x - from.x.x, drop.y.x - from.y.x) + Math.abs(drop.h.x - H))/60) : 0;
  all.forEach((s, i) => {
    const on = s !== drop || live, p = s.press.x, rush = s === drop ? 0 : Math.min(7, Math.abs(s.w.v)*.012), w = Math.max(8, s.w.x + p*13 + rush*.4), h = Math.max(8, s.h.x + p*8 + rush), x = s.x.x, y = s.y.x, r = s === drop ? Math.min(s.r.x, h/2, w/2) : h/2;
    boxes.set(on ? [x, y, w/2, h/2] : [0, 0, 0, 0], i*4); opts.set([r, clamp(p), s === drop ? 22*apart : GAP*1.6 + rush], i*3); if (on) { R = Math.max(R, x + w/2); B = Math.max(B, y + h/2); }
    const f = s.fog.style; f.width = w - 1 + 'px'; f.height = h - 1 + 'px'; f.borderRadius = r + 'px'; f.transform = `translate(${x - w/2 + .5}px,${y - h/2 + .5}px)`; f.display = on ? '' : 'none';
    if (s === drop) { const b = s.box.style; b.width = w + 'px'; b.height = h + 'px'; b.borderRadius = r + 'px'; b.transform = `translate(${x - w/2}px,${y - h/2}px)`; }
    else { s.b.style.width = s.w.x + 'px'; s.b.style.transform = `translateX(${s.x.x - s.w.x/2}px) scale(${1 + p*.045})`; }
  });
  if (!gl) return; const wide = slots.reduce((a, s) => a + s.wide + GAP + 24, 0), W = Math.max(wide, live ? panelW + 20 : 0) + PAD*2, T = (live ? Math.max(B, H + 14 + panelH) + 24 : H + 24) + PAD*2, cw = Math.ceil(W*dpr), ch = Math.ceil(T*dpr);
  if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; cv.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${cw/dpr}px;height:${ch/dpr}px`; }
  gl.viewport(0, 0, cw, ch); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.view, cw/dpr, ch/dpr); gl.uniform4fv(U.box, boxes); gl.uniform3fv(U.opt, opts); gl.uniform2f(U.ptr, ...ptr); gl.uniform1f(U.n, tone); gl.uniform1f(U.px, 1/dpr); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

// ---------- Touch, scroll, keys ----------
const ride = top => { open = null; if (window.RIDE && !calm) RIDE(top); else scrollTo({ top: typeof top === 'function' ? top() : top, behavior: calm ? 'instant' : 'smooth' }); aim(); };
slots.forEach(s => {
  const at = e => { const r = bar.getBoundingClientRect(); ptr = [e.clientX - r.left, e.clientY - r.top]; };
  s.b.addEventListener('pointerdown', e => { if (e.button) return; at(e); s.down = true; wake(); }); s.b.addEventListener('pointermove', e => { at(e); if (s.press.x > .02) wake(); });
  s.b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { at(e); s.hover = true; wake(); } }); s.b.addEventListener('pointerleave', () => { s.hover = false; if (s.down) { s.down = false; } wake(); });
  // A quick tap still gets a full swell, and the change starts at its peak, as in the reference.
  s.b.addEventListener('click', e => { if (!e.detail) ptr = [s.x.x, s.y.x]; s.down = false; s.lift = performance.now() + 190; wake(); setTimeout(() => s.id === 'work' ? ride(away ? 0 : WORK_TOP()) : s.id === 'about' ? openAbout() : window.openContact ? openContact(s.b) : show(s.id), calm ? 0 : 120); });
});
addEventListener('pointerup', () => { for (const s of slots) if (s.down) { s.down = false; s.lift = Math.max(s.lift, performance.now() + 90); wake(); } }); addEventListener('pointercancel', () => { for (const s of slots) s.down = false; wake(); });
const close = back => { if (!open) return; const s = slots.find(s => s.id === open); open = null; aim(); if (back) s.b.focus({ preventScroll: true }); };
addEventListener('pointerdown', e => { if (open && !bar.contains(e.target) && !e.target.closest('.switch')) close(); });
addEventListener('keydown', e => { if (e.key === 'Escape') close(true); });
bar.querySelector('.see').addEventListener('click', () => ride(WORK_TOP()));
addEventListener('scroll', () => { if (!window.WORK_TOP) return; const a = scrollY > WORK_TOP()*.72; if (a !== away) { away = a; aim(); } if (open && Math.abs(scrollY - opened) > 90) close(); }, { passive: true });
addEventListener('tone', e => { tone = e.detail; if (!raf) draw(); }); addEventListener('resize', () => measure(true)); document.fonts.ready.then(() => { if (shown) measure(false); else measure(true); }); document.fonts.addEventListener('loadingdone', () => measure(false));

// The buttons pour out of a single drop once the name has landed.
function arrive() {
  if (shown) return; shown = true; measure(true); if (!calm) { slots.forEach(s => { for (const [k, v] of [['x', H/2], ['w', H*.7], ['h', H*.7]]) s[k].x = v; s.words.classList.remove('on'); s.icon.classList.remove('on'); }); setTimeout(() => slots.forEach(s => (s.flip ? s.icon : s.words).classList.add('on')), 160); }
  draw(); bar.classList.remove('wait'); wake();
  // Draw the panel once, invisibly, so its first opening is as smooth as the rest.
  setTimeout(() => { bar.querySelector('.me').decode?.().catch(() => {}); if (open || live) return; for (const f of [drop.fog, drop.box]) f.style.opacity = .001; from = slots[1]; follow(true); live = true; drop.box.classList.add('open'); draw(); requestAnimationFrame(() => setTimeout(() => { for (const f of [drop.fog, drop.box]) f.style.opacity = ''; if (!open) { live = false; drop.box.classList.remove('open'); draw(); } }, 60)); }, 1100);
}
measure(true); addEventListener('siteopen', e => { if (e.detail) addEventListener('namedone', arrive, { once: true }); else arrive(); }, { once: true }); if (!root.classList.contains('loading') && !root.classList.contains('naming')) arrive();
})();
