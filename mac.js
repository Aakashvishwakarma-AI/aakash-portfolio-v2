// The way into page two. A laptop rises, its lid opens with the real page running on the screen, and the camera flies in until
// that screen is the whole window. Everything follows the scroll, so it plays backwards too.
(() => {
const root = document.documentElement, home = document.querySelector('.home'), mac = document.querySelector('.mac'), stage = mac.querySelector('.mac-stage'), work = document.querySelector('.work'), hold = document.querySelector('.hold'), pin = document.querySelector('.pin');
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a)*k, ease = x => (x = clamp(x), x*x*x*(x*(6*x - 15) + 10)), smooth = x => (x = clamp(x), x*x*(3 - 2*x));
const cv = document.createElement('canvas'), gl = matchMedia('(prefers-reduced-motion:reduce)').matches ? null : cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
let end = 1, covered = false; window.LANDED = false;
window.WORK_TOP = () => end;
const cover = c => { if (c !== covered) { covered = c; dispatchEvent(new CustomEvent('herocover', { detail: c })); } };
const land = l => { if (l !== window.LANDED) { window.LANDED = l; dispatchEvent(new CustomEvent('landed', { detail: l })); } };

// Without 3D (reduced motion, old browsers) page two simply follows the hero.
if (!gl) {
  root.classList.add('nomac'); const pin = document.querySelector('.pin'); const go = () => { end = pin.offsetTop || 1; cover(scrollY >= end); if (!root.classList.contains('loading')) land(scrollY > end*.5); };
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); addEventListener('siteopen', go); go(); return;
}
stage.append(cv);

// ---------- Small matrix kit (column order) ----------
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k*4 + r]*b[c*4 + k]; o[c*4 + r] = s; } return o; };
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2], cross = (a, b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]], unit = a => { const l = Math.hypot(...a); return a.map(v => v/l); };
const look = (e, t) => { const z = unit(sub(e, t)), x = unit(cross([0, 1, 0], z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };

// ---------- Model, in centimetres ----------
const W = 30.4, HB = 1.02, HL = .42, CHIN = .95, RIM = .5, CR = .74, OPEN = 103*Math.PI/180, FOV = 26*Math.PI/180; let A = 0, D = 19, sw = W - RIM*2, sh = 17, parts = {}, tex, keys = [];
// A slab with rounded corners and soft edges, standing on y = 0.
function slab(out, w, d, h, r, b, m, ox = 0, oy = 0, oz = 0, q = 9) {
  const prof = []; for (let i = 0; i <= 4; i++) { const a = i/4*Math.PI/2; prof.push([b - Math.sin(a)*b, b - Math.cos(a)*b, Math.sin(a), -Math.cos(a)]); } for (let i = 0; i <= 4; i++) { const a = i/4*Math.PI/2; prof.push([b - Math.cos(a)*b, h - b + Math.sin(a)*b, Math.cos(a), Math.sin(a)]); }
  const ang = []; for (let c = 0; c < 4; c++) for (let i = 0; i <= q; i++) ang.push([c, (c + i/q)*Math.PI/2]);
  const pt = (p, [c, a]) => { const sx = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1, R = Math.max(.001, r - p[0]); return [ox + sx*(w/2 - r) + Math.cos(a)*R, oy + p[1], oz + sz*(d/2 - r) + Math.sin(a)*R, Math.cos(a)*p[2], p[3], Math.sin(a)*p[2], m]; };
  const n = ang.length; for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) { const a = pt(prof[j], ang[i]), b = pt(prof[j], ang[(i + 1) % n]), c = pt(prof[j + 1], ang[i]), e = pt(prof[j + 1], ang[(i + 1) % n]); out.push(...a, ...b, ...c, ...c, ...b, ...e); }
  for (const [p, ny] of [[prof[0], -1], [prof[prof.length - 1], 1]]) for (let i = 0; i < n; i++) out.push(ox, oy + p[1], oz, 0, ny, 0, m, ...pt(p, ang[i]), ...pt(p, ang[(i + 1) % n]));
}
const ROWS = [[['esc', 1.5], ...'F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12'.split(' ').map(k => [k, 1]), ['', 1]], [...'` 1 2 3 4 5 6 7 8 9 0 - ='.split(' ').map(k => [k, 1]), ['delete', 1.5]], [['tab', 1.5], ...'Q W E R T Y U I O P [ ] \\'.split(' ').map(k => [k, 1])],
  [['caps lock', 1.75], ..."A S D F G H J K L ; '".split(' ').map(k => [k, 1]), ['return', 1.75]], [['shift', 2.25], ...'Z X C V B N M , . /'.split(' ').map(k => [k, 1]), ['shift', 2.25]], [['fn', 1], ['control', 1], ['option', 1], ['command', 1.25], ['', 5], ['command', 1.25], ['option', 1], ['◀', 1], ['▲', 1, 1], ['▶', 1]]];
function build() {
  D = sh + CHIN + RIM; const base = [], lid = [], kw = W*.845, px = kw/14.5, kz = -D/2 + D*.075, ph = D*.535/6, g = .15; keys = [];
  slab(base, W, D, HB, 1.25, .2, 0, 0, 0, 0, 12); slab(lid, W, D, HL, 1.25, .15, 2, 0, 0, D/2, 12); slab(base, W*.8, .62, .5, .24, .2, 3, 0, HB - .42, -D/2 + .1, 4);
  ROWS.forEach((r, j) => { let x = -kw/2; for (const [t, u, half] of r) { const w = u*px, z = kz + j*ph; for (const [hz, hh, l] of half ? [[z, ph/2 + g/4, '▲'], [z + ph/2 - g/4, ph/2 + g/4, '▼']] : [[z, ph, t]]) { keys.push([x + w/2, hz + hh/2, w - g, hh - g, l]); slab(base, w - g, hh - g, .12, .2, .05, 1, x + w/2, HB - .05, hz + hh/2, 2); } x += w; } });
  for (const [k, v] of [['base', base], ['lid', lid], ['floor', [-1, 0, -1, 0, 1, 0, 4, 1, 0, -1, 0, 1, 0, 4, -1, 0, 1, 0, 1, 0, 4, -1, 0, 1, 0, 1, 0, 4, 1, 0, -1, 0, 1, 0, 4, 1, 0, 1, 0, 1, 0, 4]]]) {
    const p = parts[k] ??= { vao: gl.createVertexArray(), buf: gl.createBuffer() }; p.n = v.length/7; gl.bindVertexArray(p.vao); gl.bindBuffer(gl.ARRAY_BUFFER, p.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); [[3, 0], [3, 12], [1, 24]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 28, o); }); }
  // Keyboard letters, trackpad and speaker holes are painted once and laid on the deck.
  const c = document.createElement('canvas'), S = 2048/W; c.width = 2048; c.height = Math.round(D*S); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.setTransform(S, 0, 0, S, 1024, c.height/2);
  x.fillStyle = '#0c0c0e'; x.beginPath(); x.roundRect(-kw/2 - .12, kz - .12, kw + .1, ph*6 + .1, .3); x.fill();
  x.fillStyle = '#6d6d72'; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < Math.round(ph*6/.2); j++) { x.beginPath(); x.arc(s*(kw/2 + .55 + i*.2), kz + .1 + j*.2, .045, 0, 7); x.fill(); }
  const tw = W*.43, tz = kz + ph*6 + D*.035, th = D/2 - tz - D*.03; x.fillStyle = '#f4f4f4'; x.strokeStyle = '#8d8d92'; x.lineWidth = .05; x.beginPath(); x.roundRect(-tw/2, tz, tw, th, .35); x.fill(); x.stroke();
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#d9dade'; for (const [kx, z, w, h, t] of keys) { x.fillStyle = '#17171a'; x.fillRect(kx - w/2, z - h/2, w, h); x.fillStyle = '#d9dade'; x.font = `500 ${t.length > 2 ? .3 : t.length > 1 ? .36 : .56}px ${getComputedStyle(document.body).fontFamily}`; x.fillText(t, kx, z + (t.length > 2 ? h*.22 : 0), w*.9); }
  tex ??= gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}
// ---------- Studio light and materials ----------
const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, `layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in float c; uniform mat4 vp, m; out vec3 w, l, nl, nw; flat out float t; void main(){ l = a; nl = b; t = c; vec4 q = m*vec4(a, 1.); w = q.xyz; nw = mat3(m)*b; gl_Position = vp*q; }`],
[gl.FRAGMENT_SHADER, `in vec3 w, l, nl, nw; flat in float t; out vec4 o; uniform sampler2D deck, sticker; uniform vec3 eye, page; uniform vec4 dim; uniform float n, on, th, lift;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
// A photo studio: a wide soft light overhead, two tall strips at the sides, a floor that bounces a little.
vec3 studio(vec3 r, float soft){
  float up = smoothstep(-.35 - soft, .55 + soft, r.y); vec3 c = mix(mix(vec3(.40, .41, .44), vec3(.06, .065, .09), n), mix(vec3(.86, .87, .9), vec3(.27, .285, .35), n), up);
  float top = smoothstep(.52 - soft, .9 + soft*.4, dot(r, normalize(vec3(-.25, .9, .42)))); c += top*mix(vec3(.34), vec3(.5, .53, .66), n);
  float s1 = exp(-pow((r.x + .72)/(.10 + soft*.5), 2.)), s2 = exp(-pow((r.x - .78)/(.08 + soft*.5), 2.)); float tall = smoothstep(-.4, .3, r.y);
  return c + tall*(s1*mix(vec3(.30), vec3(.45, .50, .95), n) + s2*mix(vec3(.24), vec3(.75, .62, .5), n)*.8);
}
void main(){
  vec3 N = normalize(nw), V = normalize(eye - w), g = vec3(0);
  if (t > 3.5) { vec2 p = l.xz*vec2(${W.toFixed(1)}, dim.x)*1.25, b = vec2(${(W/2).toFixed(1)}, dim.x*.5); vec2 d = abs(p) - b + 1.2; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - 1.2; float edge = 1. - smoothstep(.75, 1., max(abs(l.x), abs(l.z)));
    o = vec4(0, 0, 0, (.42*exp(-max(s, 0.)*1.5) + .2*exp(-max(s, 0.)*.42))*edge*mix(.8, 1.25, n)*lift); o.a = min(o.a, .9); return; }
  float grain = (hash(floor(l.xz*42.) + floor(l.y*42.)) - .5)*.05; vec3 alu = mix(vec3(.93, .935, .95), vec3(.66, .68, .75), n), R = reflect(-V, N); float fr = pow(1. - max(dot(N, V), 0.), 5.), glow = on*exp(-(l.z + dim.x*.5)/(dim.x*.55))*max(N.y, 0.);
  if (t < .5) {                                                                                       // body
    vec3 c = alu*(studio(normalize(R + N*.6), .32)*(1. + grain)); vec2 uv = l.xz/vec2(${W.toFixed(1)}, dim.x) + .5; vec3 k = texture(deck, uv).rgb; float topf = smoothstep(.9, .99, nl.y);
    float metal = smoothstep(.1, .9, k.r); c = mix(c, mix(vec3(.018)*(1. + studio(R, .3)), c*k, metal), topf);
    float shut = mix(1., smoothstep(-.05, .9, th), topf); c *= mix(.12, 1., shut); c += page*glow*topf*mix(.05, .34, n)*mix(.15, 1., metal);
    float scoop = smoothstep(2.3, 2.1, abs(l.x))*smoothstep(dim.x*.5 - .32, dim.x*.5 - .1, l.z)*smoothstep(.62, .8, l.y); c *= 1. - .5*scoop;
    vec2 pt = vec2(l.z + dim.x*.5, l.y); if (abs(nl.x) > .8) for (int i = 0; i < 3; i++) { vec2 q = abs(pt - vec2(1.9 + float(i)*1.7, .52)) - vec2(.42, .02); c = mix(c, vec3(.03), smoothstep(.17, .13, length(max(q, 0.)))); }
    g = c + fr*.12;
  } else if (t < 1.5) {                                                                               // keys
    vec3 k = texture(deck, l.xz/vec2(${W.toFixed(1)}, dim.x) + .5).rgb; g = (k*.85 + .02)*(.55 + .5*studio(N, .6)) + studio(R, .35)*(.035 + .25*fr); g *= mix(.1, 1., smoothstep(-.05, .9, th)); g += page*glow*mix(.02, .11, n); g += smoothstep(.55, 1., k.r)*n*.35*on;
  } else if (t < 2.5) {                                                                               // lid
    if (nl.y < -.95) { vec2 p = vec2(l.x, l.z - dim.z*.5 - ${CHIN}); vec2 d = abs(p) - vec2(dim.y, dim.z)*.5 + ${CR}; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - ${CR}, e = fwidth(s)*.75; g = vec3(.012) + studio(R, .03)*(.028 + .5*fr);
      g = mix(g, page*on + (1. - on)*vec3(.0196, .0196, .0235), smoothstep(e, -e, s)); vec2 b = abs(vec2(l.x, l.z - dim.x*.5)) - vec2(${(W/2).toFixed(1)}, dim.x*.5) + 1.25; float r = length(max(b, 0.)) + min(max(b.x, b.y), 0.) - 1.25; g = mix(g, alu*studio(normalize(R + N*.6), .3), smoothstep(-.15 - fwidth(r), -.15 + fwidth(r), r)); }
    else { g = alu*studio(normalize(R + N*.55), .3)*(1. + grain); if (nl.y > .9) {                    // his initials, polished into the lid
        vec2 p = vec2(-l.x, l.z - dim.x*.5)*vec2(-1., 1.)/1.55; float s = 9.; vec2 a = vec2(p.x + .55, p.y); 
        #define SEG(q, A, B) (length((q) - (A) - ((B) - (A))*clamp(dot((q) - (A), (B) - (A))/dot((B) - (A), (B) - (A)), 0., 1.)) - .085)
        s = min(s, SEG(a, vec2(-.48, .62), vec2(0., -.62))); s = min(s, SEG(a, vec2(0., -.62), vec2(.48, .62))); vec2 v = vec2(p.x - .55, p.y); s = min(s, SEG(v, vec2(-.48, -.62), vec2(0., .62))); s = min(s, SEG(v, vec2(0., .62), vec2(.48, -.62)));
        float e = fwidth(s); g = mix(g, studio(R, .04)*mix(vec3(.62), vec3(1.1), n), smoothstep(e, -e, s)); } g += fr*.12; }
  } else g = vec3(.03) + studio(R, .25)*.10;                                                          // hinge
  o = vec4(clamp(g + (hash(gl_FragCoord.xy) - .5)/255., 0., 1.), 1.);
}`]]) { const o = gl.createShader(k); gl.shaderSource(o, '#version 300 es\nprecision highp float; ' + s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); gl.attachShader(pr, o); }
gl.linkProgram(pr); gl.useProgram(pr); const U = Object.fromEntries(['vp', 'm', 'eye', 'page', 'dim', 'n', 'on', 'th', 'lift', 'sticker'].map(k => [k, gl.getUniformLocation(pr, k)])); gl.uniform1i(U.sticker, 2);
// The sticker on the lid: four little app tiles spelling Cr Ea Ti Ve on white vinyl, drawn here so it stays sharp at any size.
const stickerTex = gl.createTexture(); function sticker() {
  const W2 = 1320, H2 = 340, c = document.createElement('canvas'); c.width = W2; c.height = H2; const g = c.getContext('2d'), r = 46; g.fillStyle = '#fbfbfa'; g.beginPath(); g.roundRect(4, 4, W2 - 8, H2 - 8, r); g.fill(); g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 3; g.stroke();
  const tiles = [['Cr', '#0c1f2e', '#33c3f3'], ['Ea', '#2d1806', '#f5931a'], ['Ti', '#330a1d', '#f0398f'], ['Ve', '#2a0f33', '#dc7cf6']], ts = 236, gap = (W2 - 70*2 - ts*4)/3;
  tiles.forEach(([t, bg, fg], i) => { const x = 70 + i*(ts + gap), y = (H2 - ts)/2; g.fillStyle = fg; g.fillRect(x, y, ts, ts); g.fillStyle = bg; g.fillRect(x + 13, y + 13, ts - 26, ts - 26); g.fillStyle = fg; g.font = `700 ${ts*.5}px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + ts/2, y + ts/2 + ts*.03); });
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, stickerTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0);
}
sticker(); document.fonts.ready.then(() => { sticker(); if (!raf && u < 1) render(); });
gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

// ---------- WORK, cast in glass and as wide as the window, standing behind the laptop ----------
// Each letter is kept as a distance field, so its edge can be bevelled, lit and split into colours like real glass.
const TP = .24, WORD = [...'WORK'], tp = gl.createProgram(); let glyph = null, UT;
// The look: a clear slab of glass. A crisp bevel round every letter, a dark groove inside it, a bright line catching the light, an almost clear face.
for (const [k, s] of [[gl.VERTEX_SHADER, `uniform vec4 r, cell; uniform vec2 view; uniform vec3 jel; out vec2 uv, e, sc; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); uv = cell.xy + c*cell.zw; e = c; vec2 p = r.xy + c*r.zw; sc = p/view; gl_Position = vec4(sc.x*2. - 1., 1. - sc.y*2., 0., 1.); }`],
[gl.FRAGMENT_SHADER, `in vec2 uv, e, sc; out vec4 o; uniform sampler2D f; uniform float al, n, px, sweep, time, mode; uniform vec2 tx, view; uniform vec3 jel, wa;
float D(vec2 p){ return texture(f, p).r; }
void over(vec3 c, float a){ o = vec4(c*a, a) + o*(1. - a); }
vec3 page(){ return mix(vec3(1.), vec3(.047, .051, .067), n); }
// Soft colour drifting behind the word. The glass bends exactly this, so what it shows matches what is around it.
vec3 glow(vec2 q, out float A){ vec2 s = (q - wa.xy)*vec2(view.x/view.y, 1.)/wa.z; vec3 c = page(); A = 0.;
  vec3 col[4] = vec3[4](mix(vec3(.45, .66, 1.), vec3(.16, .32, .95), n), mix(vec3(.74, .58, 1.), vec3(.46, .22, .85), n), mix(vec3(1., .72, .55), vec3(.85, .36, .38), n), mix(vec3(.50, .90, .84), vec3(.12, .62, .60), n));
  vec2 at[4] = vec2[4](vec2(-.62 + .10*sin(time*.31 + sweep*3.), -.10), vec2(-.05, .22 + .08*sin(time*.27)), vec2(.55 + .08*cos(time*.23 - sweep*2.), -.18), vec2(.95, .30 + .06*sin(time*.37)));
  for (int i = 0; i < 4; i++) { vec2 d = (s - at[i])/vec2(.62, .34); float k = exp(-dot(d, d))*mix(.62, .7, n); c = mix(c, col[i], k); A = 1. - (1. - A)*(1. - k); } return c; }
void main(){
  float A; if (mode > .5) { vec3 c = glow(sc, A); A = min(A, .9); o = vec4(max(c - page()*(1. - A), 0.), A)*al; return; }
  vec2 w = uv + vec2(sin(e.y*9. + time*14.)*.010, sin(e.x*7. - time*11.)*.012)*jel.y/tx;                 // the liquid ripple while it wobbles
  float d = D(w), in1 = clamp(.5 - d/px, 0., 1.), edge = smoothstep(0., .1, min(min(e.x, 1. - e.x), min(e.y, 1. - e.y))); o = vec4(0);
  float sh = D(w - vec2(.012, .05)/tx); float shade = (1. - in1)*edge*exp(-max(sh, 0.)/.045); over(mix(vec3(.10, .13, .25), vec3(0.), n), shade*mix(.16, .5, n));
  if (in1 > 0.) {
    vec2 h = vec2(.006, 0.), g = vec2(D(w + h/tx) - D(w - h/tx), D(w + h.yx/tx) - D(w - h.yx/tx)); g /= max(length(g), 1e-4);
    // A rounded lens: steep at the rim, flat in the middle. The steeper it is, the more it bends what is behind.
    float t = -d, band = .085, x = clamp(t/band, 0., 1.), rim = 1. - x, slope = rim/sqrt(max(1. - rim*rim, .02)), bend = rim*rim*(3. - 2.*rim);
    vec2 sg = g*vec2(1., -1.)*vec2(view.y/view.x, 1.); vec3 c;
    for (int i = 0; i < 3; i++) { float k = (.055*bend + .012)*(1. + (float(i) - 1.)*.22*(.3 + bend)); c[i] = glow(sc + sg*k*wa.z*1.6 - (sc - wa.xy)*.035, A)[i]; }
    c = c*1.04 + .03*(1. - n);                                                                          // glass gathers a little light
    vec3 N = normalize(vec3(g*min(slope, 6.)*.9, 1.)), L = normalize(vec3(-.45, -.75, .55)), H = normalize(L + vec3(0, 0, 1));
    float spec = pow(max(dot(N, H), 0.), 60.), soft = pow(max(dot(N, H), 0.), 8.), lit = dot(g, normalize(vec2(-.45, -.9)));
    c *= 1. - .18*pow(rim, 3.)*smoothstep(-.2, .9, -lit);                                                 // the far side of the rim is in shade
    c += vec3(1.)*(spec*1.4 + soft*.10)*mix(1., .8, n);
    c = mix(c, vec3(1.), smoothstep(px*1.6, 0., abs(t - px*.9))*(.45 + .55*smoothstep(-.5, .8, lit))*mix(.95, .75, n));        // bright outer edge
    c = mix(c, vec3(1.), smoothstep(.012, 0., abs(t - .03 - .01*rim))*.25*smoothstep(-.2, .8, -lit));                          // light caught on the inside of the far rim
    c += .07*smoothstep(.05, 0., abs(fract(sc.x*.8 + sc.y*1.2 - sweep*1.1) - .5) - .02)*x;                                     // a slow reflection across the face
    over(clamp(c, 0., 1.), in1*.97); over(mix(vec3(.30, .36, .50), vec3(.6, .66, .9), n), smoothstep(px*1.3, 0., abs(d))*mix(.35, .25, n));
  }
  o *= al;
}`]]) { const q = gl.createShader(k); gl.shaderSource(q, '#version 300 es\nprecision highp float; ' + s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(q)); gl.attachShader(tp, q); }
gl.linkProgram(tp); UT = Object.fromEntries(['r', 'cell', 'view', 'f', 'al', 'n', 'px', 'sweep', 'tx', 'jel', 'time', 'mode', 'wa'].map(k => [k, gl.getUniformLocation(tp, k)]));
// Each letter is a little jelly: it squashes when it lands, when the scroll changes pace and when the cursor brushes it, and wobbles until it settles.
const JL = WORD.map(() => ({ s: 0, v: 0, x: 0, w: 0, in: false, box: null })); let jt = 0, jmx = -1e4, jmy = 0, jlast = 0;
const jelly = dt => { let live = false; for (const j of JL) { j.v += (-j.s*230 - 7.5*j.v)*dt; j.s += j.v*dt; j.w += (-j.x*190 - 8*j.w)*dt; j.x += j.w*dt; if (Math.abs(j.s) + Math.abs(j.v)*.05 + Math.abs(j.x) + Math.abs(j.w)*.05 > .002) live = true; else j.s = j.v = j.x = j.w = 0; } return live; };
addEventListener('pointermove', e => { const t = e.timeStamp, dt = Math.max(8, t - jlast), vx = (e.clientX - jmx)/dt, vy = (e.clientY - jmy)/dt; jlast = t; jmx = e.clientX; jmy = e.clientY; if (!glyph || u < .1 || u > .9) return; let hit = false;
  JL.forEach(j => { const b = j.box; if (!b) return; const inside = jmx > b[0] && jmx < b[0] + b[2] && jmy > b[1] && jmy < b[1] + b[3]; if (inside && !j.in) { j.v += Math.min(2.4, Math.hypot(vx, vy)*1.1 + .5); j.w += vx*1.6; hit = true; } j.in = inside; }); if (hit) wake(); }, { passive: true });
// The distances are worked out in a background thread, so nothing on the page stutters meanwhile.
const measureInk = () => { onmessage = ({ data: { X, H, S, cells, ink } }) => {
  const out = new Float32Array(X*H), INF = 1e12, line = (a, off, step, n, F, V, Z) => { let k = 0; V[0] = 0; Z[0] = -INF; Z[1] = INF; F[0] = a[off]; for (let q = 1; q < n; q++) { F[q] = a[off + q*step]; let s; do { const r = V[k]; s = (F[q] - F[r] + q*q - r*r)/(q - r)/2; } while (s <= Z[k] && --k > -1); k++; V[k] = q; Z[k] = s; Z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (Z[k + 1] < q) k++; const r = V[k]; a[off + q*step] = F[r] + (q - r)*(q - r); } };
  for (const { x, w } of cells) { const A = new Float64Array(w*H), B = new Float64Array(w*H), m = Math.max(w, H) + 1, F = new Float64Array(m), Z = new Float64Array(m + 1), V = new Uint16Array(m);
    for (let y = 0; y < H; y++) for (let q = 0; q < w; q++) { const v = ink[(y*X + x + q)*4 + 3]/255, e = .5 - v, j = y*w + q; A[j] = v >= 1 ? 0 : v <= 0 ? INF : Math.max(0, e)**2; B[j] = v >= 1 ? INF : v <= 0 ? 0 : Math.max(0, -e)**2; }
    for (const f of [A, B]) { for (let q = 0; q < w; q++) line(f, q, w, H, F, V, Z); for (let j = 0; j < H; j++) line(f, j*w, 1, w, F, V, Z); }
    let D = new Float32Array(w*H), T = new Float32Array(w*H); for (let j = 0; j < w*H; j++) D[j] = (Math.sqrt(A[j]) - Math.sqrt(B[j]))/S;
    const c = (v, n) => v < 0 ? 0 : v > n ? n : v; for (let r = 0; r < 3; r++) { for (let y = 0; y < H; y++) for (let q = 0; q < w; q++) T[y*w + q] = (D[y*w + c(q - 1, w - 1)] + 2*D[y*w + q] + D[y*w + c(q + 1, w - 1)])/4; for (let y = 0; y < H; y++) for (let q = 0; q < w; q++) D[y*w + q] = (T[c(y - 1, H - 1)*w + q] + 2*T[y*w + q] + T[c(y + 1, H - 1)*w + q])/4; }
    for (let y = 0; y < H; y++) out.set(D.subarray(y*w, y*w + w), y*X + x); }
  postMessage(out, [out.buffer]); }; };
function cast() {
  const S = 320, WIDE = 1.2, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `900 ${S}px ${getComputedStyle(document.body).fontFamily}`; x.font = font; if ('fontStretch' in x) x.fontStretch = 'expanded'; const cap = x.measureText('K').actualBoundingBoxAscent/S, BOLD = .05, adv = WORD.map(l => x.measureText(l).width*WIDE/S + BOLD - .045);
  const H = Math.ceil((cap + TP*2)*S), cells = []; let X = 0, pen = 0; WORD.forEach((l, i) => { const w = Math.ceil((adv[i] + TP*2)*S); cells.push({ x: X, w, pen }); X += w; pen += adv[i]; }); c.width = X; c.height = H; x.font = font; cells.forEach((q, i) => { x.save(); x.translate(q.x + TP*S, (TP + cap)*S); x.scale(WIDE, 1); x.fillText(WORD[i], BOLD*S/2/WIDE, 0); x.lineWidth = BOLD*S/WIDE; x.lineJoin = 'round'; x.strokeText(WORD[i], BOLD*S/2/WIDE, 0); x.restore(); });
  const url = URL.createObjectURL(new Blob([`(${measureInk})()`], { type: 'text/javascript' })), job = new Worker(url), ink = x.getImageData(0, 0, X, H).data; job.postMessage({ X, H, S, cells, ink }, [ink.buffer]);
  job.onmessage = ({ data }) => { job.terminate(); URL.revokeObjectURL(url); const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, X, H, 0, gl.RED, gl.FLOAT, data);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.activeTexture(gl.TEXTURE0);
    glyph = { t, cells, X, H, S, cap, wide: pen }; warm(); if (!raf && u < 1) render(); };
}
// One invisible draw of everything, so the graphics card has it all ready before the first scroll.
function warm() { if (u > .002 || !parts.base) return; gl.viewport(0, 0, 2, 2); word(.45, 0); gl.uniformMatrix4fv(U.vp, false, I); part('floor', I); part('base', I); part('lid', I); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
const back = x => { x = clamp(x) - 1; return 1 + 2.6*x*x*x + 1.6*x*x; };                         // arrives a little too far, then settles
let jp = -1, jq = [0, 0, 0, 0];
function word(p, z) {
  if (!glyph || p < .1 || z > .75) { JL.forEach(j => { j.box = null; }); return; } const tall = vw < vh, F = Math.min(vw*(tall ? .94 : .92)/glyph.wide, vh*.6/glyph.cap), grow = 1 + z*1.1, cy = vh*(tall ? .205 : .42), G = F*grow;
  if (jp >= 0) { const dv = Math.max(-.08, Math.min(.08, p - jp)); JL.forEach((j, i) => { j.v -= dv*(6 + i*1.5); }); } jp = p;
  gl.useProgram(tp); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null); gl.uniform1i(UT.f, 1); gl.uniform2f(UT.view, vw, vh); gl.uniform1f(UT.n, tone); gl.uniform1f(UT.sweep, p); gl.uniform1f(UT.time, jt); gl.uniform2f(UT.tx, glyph.X/glyph.S, glyph.H/glyph.S);
  // The glow behind first, fading in with the word, then the letters.
  const fade = smooth((p - .15)/.2)*(1 - smooth((z - .3)/.4)); gl.uniform3f(UT.wa, .5, cy/vh, glyph.wide*G/2/vh*.8); if (fade > 0) { gl.uniform1f(UT.mode, 1); gl.uniform1f(UT.al, fade); gl.uniform4f(UT.r, 0, 0, vw, vh); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.uniform1f(UT.mode, 0);
  glyph.cells.forEach((c, i) => { const q = (p - .17 - i*.02)/.19, j = JL[i]; if (q > .82 && jq[i] <= .82) j.v += 2.6; jq[i] = q; if (q <= 0) { j.box = null; return; } const k = back(q), s = G*(.55 + .45*k), w = c.w/glyph.S, h = glyph.H/glyph.S, mx = vw/2 + (c.pen + (w - TP*2)/2 - glyph.wide/2)*G, base = cy + (1 - k)*vh*.42 + glyph.cap/2*s;
    // Squash and stretch about the baseline, leaning the way it was pushed.
    const sx = 1 + j.s*.55, sy = 1 - j.s*.75, W2 = w*s*sx, H2 = h*s*sy, bot = base + TP*s*sy, lean = j.x*.06*s;
    gl.uniform4f(UT.r, mx - W2/2 + lean, bot - H2, W2, H2); gl.uniform3f(UT.jel, j.s, Math.min(1, Math.abs(j.s)*3 + Math.abs(j.v)*.12), 0); gl.uniform4f(UT.cell, c.x/glyph.X, 0, c.w/glyph.X, 1); gl.uniform1f(UT.px, 1/(s*cv.width/vw)); gl.uniform1f(UT.al, smooth(q*2.2)*(1 - smooth((z - .3)/.4)));
    j.box = [mx - (w - TP*2)*s/2, bot - H2 + TP*s, (w - TP*2)*s, glyph.cap*s]; gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); });
  gl.enable(gl.DEPTH_TEST); gl.useProgram(pr);
}
document.fonts.ready.then(cast);

// ---------- Camera, screen, scroll ----------
let vw = 0, vh = 0, u = 0, uv = 0, raf = 0, last = 0, tone = root.classList.contains('night') ? 1 : 0, inside = false, drawn = false;
const I = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
function render() {
  const p = clamp(u), rise = ease(p/.32), o = ease((p - .25)/.35), z = ease((p - .59)/.41), th = o*OPEN, on = smooth((o - .42)/.36), asp = vw/vh, tn = Math.tan(FOV/2);
  const k = asp > A ? sw/vw : sh/vh, qh = vh*k, qw = vw*k, ct = Math.cos(th), st = Math.sin(th), hinge = [0, HB + .02, -D/2], M = new Float32Array([1, 0, 0, 0, 0, ct, -st, 0, 0, st, ct, 0, ...hinge, 1]);
  const mid = CHIN + sh/2, centre = [0, hinge[1] + mid*Math.sin(OPEN), hinge[2] + mid*Math.cos(OPEN)], room = asp < 1 ? .9 : .6, dB = Math.max(W/room/(2*tn*asp), (sh + 7)/.7/(2*tn)), dC = qh/2/tn;
  const flat = [0, 1, 1.5], half = [0, sh*.42, -1], t0 = flat.map((v, i) => mix(v, half[i], o)), tg = t0.map((v, i) => mix(v, centre[i], ease(z*1.25))), d = Math.exp(mix(Math.log(dB*mix(1.12, 1, o)), Math.log(dC), z)), yaw = mix(-.68, 0, smooth(p/.6)), pit = mix(mix(.62, .3, o), OPEN - Math.PI/2, z);
  const eye = [tg[0] + d*Math.sin(yaw)*Math.cos(pit), tg[1] + d*Math.sin(pit), tg[2] + d*Math.cos(yaw)*Math.cos(pit)], f = 1/tn, near = 2, far = 400, shift = -(1 - rise)*1.75;
  const P = new Float32Array([f/asp, 0, 0, 0, 0, f, 0, 0, 0, -shift, (far + near)/(near - far), -1, 0, 0, 2*far*near/(near - far), 0]), VP = mul(P, look(eye, tg)), page = [241, 241, 244].map((v, i) => mix(v, [21, 22, 28][i], tone)/255);
  { const w = clamp((p - .4)/.02)*(1 - smooth((p - .78)/.12)); for (let i = 0; i < 3; i++) page[i] = mix(page[i], .975, w); }   // the screen around a narrow page is white while the line types
  home.style.setProperty('--p', smooth(p/.34).toFixed(4)); cover(p > .34); window.MACP = p; dispatchEvent(new Event('macmove'));
  // The finished flight hands over to the real page, which is already sitting exactly there.
  const done = p >= 1; if (done) { leave(); return; } enter();
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); drawn = p > .002; stage.style.visibility = drawn ? 'visible' : 'hidden';
  if (drawn) {
    word(p, z); gl.uniformMatrix4fv(U.vp, false, VP); gl.uniform3f(U.eye, ...eye); gl.uniform3f(U.page, ...page); gl.uniform4f(U.dim, D, sw, sh, 0); gl.uniform1f(U.n, tone); gl.uniform1f(U.on, on); gl.uniform1f(U.th, th); gl.uniform1f(U.lift, rise);
    const fl = new Float32Array([W*1.25, 0, 0, 0, 0, 1, 0, 0, 0, 0, D*1.25, 0, 0, -.06, 0, 1]); gl.depthMask(false); part('floor', fl); gl.depthMask(true); part('base', I); part('lid', M);
  }
  // Lay the page on the screen: the same projection, written as a CSS matrix.
  if (o > .3) {
    const Q = mul(VP, M), q = (x, y, z, w) => [0, 1, 2, 3].map(r => Q[r]*x + Q[4 + r]*y + Q[8 + r]*z + Q[12 + r]*w), ex = q(k, 0, 0, 0), ey = q(0, 0, -k, 0), e0 = q(-qw/2, -.004, CHIN + sh/2 + qh/2, 1), css = c => [(c[0] + c[3])*.5*vw/e0[3], (c[3] - c[1])*.5*vh/e0[3], 0, c[3]/e0[3]];
    work.style.transform = `matrix3d(${[...css(ex), ...css(ey), 0, 0, 1, 0, ...css(e0)].map(v => +v.toFixed(9)).join()})`; work.style.opacity = 1; const s = work.style; s.setProperty('--off', (1 - on).toFixed(3)); s.setProperty('--nw', (sw*.115/k).toFixed(1) + 'px'); s.setProperty('--nh', (sh*.034/k).toFixed(1) + 'px'); s.setProperty('--no', (1 - smooth((z - .35)/.45)).toFixed(3)); s.borderRadius = asp > A - .01 && asp < A + .01 ? (CR/k*(1 - smooth((z - .86)/.14))).toFixed(1) + 'px' : '0'; work.scrollTop = Math.max(0, scrollY - end);
  } else work.style.opacity = 0;
}
const part = (k, m) => { gl.uniformMatrix4fv(U.m, false, m); gl.bindVertexArray(parts[k].vao); gl.drawArrays(gl.TRIANGLES, 0, parts[k].n); };
function enter() { if (inside) return; inside = true; hold.style.height = work.offsetHeight + 'px'; work.classList.add('screen'); pin.classList.add('on'); work.inert = true; land(false); }
function leave() { window.MACP = 1; dispatchEvent(new Event('macmove')); if (!inside) return; inside = false; work.classList.remove('screen'); pin.classList.remove('on'); work.inert = false; work.scrollTop = 0; work.style.cssText = ''; hold.style.height = ''; stage.style.visibility = 'hidden'; land(true); }
function frame(now) {
  raf = 0; let dt = Math.min(last ? now - last : 16, 50)/1000; const dt2 = dt; last = now; const g = scrollY/end, G = Math.min(1, g);
  for (; dt > 0; dt -= .004) { const h = Math.min(dt, .004), w = 13; uv += ((G - u)*w*w - 2*w*uv)*h; u += uv*h; }
  if (Math.abs(G - u) < .0004 && Math.abs(uv) < .004) { u = G; uv = 0; } jt += dt2; let live = false; for (let d = dt2; d > 0; d -= .004) live = jelly(Math.min(d, .004)); render(); if (u !== G || live) wake(); else last = 0;
}
const wake = () => { raf ||= requestAnimationFrame(frame); };
function size() {
  vw = root.clientWidth; vh = stage.clientHeight; const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(vw*dpr); cv.height = Math.round(vh*dpr); end = Math.max(1, mac.offsetTop + mac.offsetHeight - vh);
  const a = Math.min(2.3, Math.max(1.28, vw/vh)); if (Math.abs(a - A) > .002) { A = a; sh = sw/A; build(); } u = Math.min(1, scrollY/end); uv = 0; if (u < 1) inside = false; render();
}
addEventListener('scroll', () => { if (u !== 1 || scrollY < end) wake(); }, { passive: true }); addEventListener('resize', size); addEventListener('tone', e => { tone = e.detail; if (!raf && u < 1) render(); });
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => location.reload()); size();

// ---------- The header's Work and back buttons fly through at a pleasant speed ----------
let ride = 0; const halt = () => { cancelAnimationFrame(ride); ride = 0; }; for (const k of ['wheel', 'touchstart', 'keydown']) addEventListener(k, halt, { passive: true });
// The target may be a function: it is asked again every frame, so a page that grows on the way is still reached exactly.
window.RIDE = to => { halt(); const aim = typeof to === 'function' ? to : () => to; let s = scrollY, t1 = aim(); if (t1 < end && s > end + vh*2) scrollTo({ top: s = end + vh*2, behavior: 'instant' }); const t0 = performance.now(), T = 700 + 2500*Math.min(1, Math.abs(Math.min(t1, end) - Math.min(s, end))/end); const go = n => { const k = clamp((n - t0)/T); scrollTo({ top: s + (aim() - s)*(k < .5 ? 2*k*k : 1 - 2*(1 - k)*(1 - k)), behavior: 'instant' }); ride = k < 1 ? requestAnimationFrame(go) : 0; }; ride = requestAnimationFrame(go); };
})();
