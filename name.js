// After the loader opens: a black elastic ball drops in, bounces and throws out glass app icons. It then hops along the row,
// flattening each logo, which springs back up as a letter, and ends as the dot of the "i".
// All movement is gravity arcs and damped springs written as functions of time, so it is identical at any frame rate.
(() => {
const root = document.documentElement, h1 = document.querySelector('.name');
const hold = new URLSearchParams(location.search).get('name');
if (!h1 || matchMedia('(prefers-reduced-motion:reduce)').matches) return;

// One app icon per letter, in sheet order: the colour each one melts into.
const LOGOS = ['#5b55e8', '#31a8ff', '#f2336d', '#7a6cf0', '#00c4cc', '#d97757', '#e64b3d', '#ff0000', '#ff9a00', '#3186ff', '#0a66c2', '#fa0f00', '#a259ff', '#31a8ff', '#0057ff', '#0b0b0b', '#0b0b0b'];
const NIGHT = document.documentElement.classList.contains('night'), INK = NIGHT ? '#f4f4f7' : '#0b0b0b', N = 220, TAU = Math.PI*2, sheet = new Image(); sheet.src = 'logos.webp';
const FALL = .36, T1 = .48, T2 = .4, HIT = FALL + T1 + T2, CONV0 = HIT + 1.12, STEP = .235, CONV = .8, HOME = .74, SPEED = 1.5;   // SPEED: 1 = original pace
const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, mix = (a, b, k) => a + (b - a)*k;
const smooth = x => (x = clamp(x), x*x*x*(x*(6*x - 15) + 10));
const spring = (x, w = 10, d = 5.5) => x <= 0 ? 0 : 1 - Math.exp(-d*x)*Math.cos(w*x);          // 0 to 1, overshooting
const ring = (x, w = 20, d = 7) => x <= 0 ? 0 : Math.exp(-d*x)*Math.sin(w*x);                  // a knock that dies away
let cv, c, vw, vh, dpr, fs, font, cap, slots, win, sprites, dotSlot, ballR, t = 0, last = null, end;

// ---------- Letter outlines, traced from whichever font the visitor's device shows ----------
const glyphs = {};
function resample(p, n) {
  const L = [0]; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; L.push(L[i] + Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); }
  const r = []; let j = 0; for (let i = 0; i < n; i++) { const d = i/n*L[p.length]; while (L[j + 1] < d) j++;
    const a = p[j], b = p[(j + 1) % p.length], k = (d - L[j])/((L[j + 1] - L[j]) || 1); r.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]); } return r;
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0]*b[1] - b[0]*a[1]; }, 0)/2;
function trace(ch) {
  const S = 200, w = 300, h = 300, ox = 40, oy = 210, k = document.createElement('canvas'); k.width = w; k.height = h;
  const x = k.getContext('2d', { willReadFrequently: true }); x.font = font(S); x.fillText(ch, ox, oy);
  const d = x.getImageData(0, 0, w, h).data, v = (i, j) => d[(j*w + i)*4 + 3]/255 - .5, next = new Map();
  const add = (a, b) => next.set(a[2], [a, b]);
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const a = v(i, j), b = v(i + 1, j), e = v(i + 1, j + 1), f = v(i, j + 1), m = (a > 0) | (b > 0) << 1 | (e > 0) << 2 | (f > 0) << 3; if (!m || m === 15) continue;
    const T = () => [i + a/(a - b), j, 'h' + i + ',' + j], R = () => [i + 1, j + b/(b - e), 'v' + (i + 1) + ',' + j], Bt = () => [i + f/(f - e), j + 1, 'h' + i + ',' + (j + 1)], Lf = () => [i, j + a/(a - f), 'v' + i + ',' + j];
    ({ 1: () => add(Lf(), T()), 2: () => add(T(), R()), 3: () => add(Lf(), R()), 4: () => add(R(), Bt()), 5: () => { add(Lf(), T()); add(R(), Bt()); }, 6: () => add(T(), Bt()), 7: () => add(Lf(), Bt()),
       8: () => add(Bt(), Lf()), 9: () => add(Bt(), T()), 10: () => { add(T(), R()); add(Bt(), Lf()); }, 11: () => add(Bt(), R()), 12: () => add(R(), Lf()), 13: () => add(R(), T()), 14: () => add(T(), Lf()) })[m]();
  }
  const loops = []; while (next.size) { let [key] = next.keys(); const p = []; while (next.has(key)) { const [a, b] = next.get(key); next.delete(key); p.push([(a[0] - ox)/S, (a[1] - oy)/S]); key = b[2]; } if (p.length > 12) loops.push(p); }
  loops.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
  const s0 = Math.sign(area(loops[0])), info = p => ({ p, x: p.reduce((s, q) => s + q[0], 0)/p.length, y: p.reduce((s, q) => s + q[1], 0)/p.length });
  return { main: resample(loops[0], N), holes: loops.slice(1).filter(p => Math.sign(area(p)) !== s0).map(info), dots: loops.slice(1).filter(p => Math.sign(area(p)) === s0).map(info), sign: s0 };
}
// Rotate the start shape's points so each travels the shortest way to its place on the letter.
function align(from, to, sign) {
  let p = resample(from, N); if (Math.sign(area(p)) !== sign) p.reverse();
  let best = 0, bd = 1e9; for (let o = 0; o < N; o += 4) { let d = 0; for (let i = 0; i < N; i += 5) { const a = p[(i + o) % N], b = to[i]; d += (a[0] - b[0])**2 + (a[1] - b[1])**2; } if (d < bd) { bd = d; best = o; } }
  return to.map((_, i) => p[(i + best) % N]);
}
const bar = (x, y, w, h) => { const p = [], r = h*.28; for (const [cx, cy, a] of [[x + w - r, y + r, -1], [x + w - r, y + h - r, 0], [x + r, y + h - r, 1], [x + r, y + r, 2]]) for (let k = 0; k <= 4; k++) { const q = (a + k/4)*Math.PI/2; p.push([cx + r*Math.cos(q), cy + r*Math.sin(q)]); } return p; };

// ---------- Layout ----------
let ICON = .84, GAP = .95;         // logo size and spacing, in ems; smaller where the name takes two lines
function layout() {
  dpr = Math.min(devicePixelRatio || 1, 2); vw = innerWidth; vh = innerHeight;
  const home = h1.parentElement.getBoundingClientRect(); cv.width = Math.round(vw*dpr); cv.height = Math.round(vh*dpr);
  const cs = getComputedStyle(h1); fs = parseFloat(cs.fontSize); font = s => `${cs.fontWeight} ${s}px ${cs.fontFamily}`;
  c.font = font(fs); const m = c.measureText('A'); cap = c.measureText('V').actualBoundingBoxAscent/fs;
  const asc = m.fontBoundingBoxAscent, dsc = m.fontBoundingBoxDescent; slots = []; let li = -1, py = -1e9;
  // Exact resting place of every letter, read from the real heading so the hand-over is invisible.
  for (const span of h1.children) { const n = span.firstChild; for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect();
    if (b.top > py + fs*.5) li++; py = b.top; slots.push({ ch: n.data[i], x: b.left, w: b.width, y: b.top - home.top + (b.height - asc - dsc)/2 + asc, line: li, gap: 0 }); } }
  ICON = li ? .7 : .84; GAP = li ? .78 : .95;
  slots.forEach((s, i) => { const q = slots[i - 1]; if (q && q.line === s.line) s.gap = s.x - q.x - q.w;
    const g = glyphs[s.ch] ??= trace(s.ch), aw = s.w/fs; s.g = g; s.from = align(bar(aw/2 - .36, -.13, .72, .13), g.main, g.sign); });
  const room = li ? Math.min(vw*.94, vw - 24) : vw - slots[0].x - 24; for (win = 7; win > 3; win--) { let ok = true;
    for (let k = 0; k <= slots.length && ok; k++) for (let l = 0; l <= li; l++) { let w = 0; slots.forEach((s, i) => { if (s.line === l) w += i < k ? s.w + s.gap : i < k + win ? GAP*fs : 0; }); if (w + (li ? .6*GAP*fs : 0) > room) ok = false; } if (ok) break; }
  let at = CONV0; slots.forEach((s, i) => { const q = slots[i - 1]; if (i) at += STEP + (q.line !== s.line || s.gap > fs*.1 ? .1 : 0); s.conv = at; });
  slots.forEach((s, i) => { s.fly = i < win ? .5 + i*.035 : .42; s.land = i < win ? HIT + s.fly + .02*i : slots[i - win].conv + .5; });
  dotSlot = slots.find(s => s.g.dots.length); end = at + (dotSlot ? HOME + .62 : CONV) + .05; ballR = fs*(li ? .17 : .16);
  // Where each hop touches down, taking the moving row into account.
  slots.forEach(s => { place(s.conv); s.hx = s.cx; s.hy = s.y - ICON*fs; }); place(HIT); mid = rest(0);
  if (dotSlot) { const o = dotSlot.g.dots[0], ys = o.p.map(p => p[1]); dotSlot.dy = (Math.min(...ys) + Math.max(...ys))/2; dotSlot.dr = (Math.max(...ys) - Math.min(...ys))/2; dotSlot.dx = o.x; }
  bake();
}
let mid;
// Widths ease between logo and letter. Each line stays centred while they do, but never starts left of the finished name,
// so a row that is wider than the name grows to the right, where there is space.
function place(t) {
  const sum = {}; slots.forEach((s, i) => { const k = smooth((t - s.conv - .04)/.5), a = i < win ? 1 : smooth((t - s.land + .5)/.45);
    s.cw = mix(GAP*fs*a, s.w, k); s.cg = s.gap*(s.gap > fs*.1 ? a : k); sum[s.line] = (sum[s.line] || 0) + s.cw + s.cg; });
  const x = {}, li2 = slots[slots.length - 1].line; slots.forEach(s => { x[s.line] ??= Math.max(rest(s.line) - sum[s.line]/2, li2 ? 12 : slots[0].x); x[s.line] += s.cg; s.cx = x[s.line] + s.cw/2; s.lx = s.cx - s.w/2; x[s.line] += s.cw; });
}
const rest = l => { const a = slots.filter(s => s.line === l), z = a[a.length - 1]; return (a[0].x + z.x + z.w)/2; };

// ---------- Glass app icons: a glass tile, the logo floating on its own layer, and an edge light that moves ----------
const CELL = 360, TILE = 272, FOOT = 306/360;      // sheet geometry: cell size, tile width, where the tile's bottom edge sits
function bake() {
  const P = Math.ceil(fs*ICON*dpr*CELL/TILE); if (sprites && sprites.P === P) return;
  const cut = n => { const k = document.createElement('canvas'); k.width = k.height = P; const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(sheet, n%6*CELL, (n/6 | 0)*CELL, CELL, CELL, 0, 0, P, P); return k; };
  sprites = LOGOS.map((_, i) => ({ tile: cut(i), mark: cut(i + 18) })); sprites.left = cut(17); sprites.right = cut(35); sprites.P = P;
}
const shade = (() => { const k = document.createElement('canvas'); k.width = 128; k.height = 32; const x = k.getContext('2d'); x.scale(1, .25); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(10,10,20,.5)'); g.addColorStop(.5, 'rgba(10,10,20,.2)'); g.addColorStop(1, 'rgba(10,10,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return k; })();
function shadow(x, y, w, up, a = 1) { const k = clamp(1 - up/(fs*2.2)); if (k <= 0) return; c.globalAlpha = a*k*k; const W = w*(1.35 - .35*k); c.drawImage(shade, x - W/2, y - W*.07, W, W*.17); c.globalAlpha = 1; }
// x, y is the middle of the bottom edge; yaw turns it left and right, roll tips it over.
function logo(i, x, y, sx, sy, yaw, roll) {
  const s = sprites[i], S = fs*ICON*CELL/TILE, w = S*Math.cos(yaw), X = -w/2, Y = -S*FOOT, sn = Math.sin(yaw), k = clamp(.5 + sn*1.1);
  c.save(); c.translate(x, y); c.rotate(roll); c.scale(sx, sy); c.transform(1, sn*.07, 0, 1, 0, 0);
  c.drawImage(s.tile, X, Y, w, S); c.drawImage(s.mark, X - sn*S*.055, Y, w, S);          // the logo layer slides against the tile, which gives the depth
  const a = c.globalAlpha; c.globalAlpha = a*(1 - k); c.drawImage(sprites.left, X, Y, w, S); c.globalAlpha = a*k; c.drawImage(sprites.right, X, Y, w, S); c.restore();
}

// ---------- Drawing ----------
const rgb = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), INKS = rgb(INK), SOFT = LOGOS.map(h => rgb(h === '#0b0b0b' ? INK : h));
const tint = (i, k) => `rgb(${SOFT[i].map((v, j) => Math.round(mix(v, INKS[j], smooth(k))))})`;
// The knock a letter or logo feels when the ball lands near it.
function knock(i) { let r = 0, u = 0; for (let j = Math.max(0, i - 3); j < Math.min(slots.length, i + 3); j++) { if (j === i || slots[j].line !== slots[i].line) continue; const d = i - j, x = t - slots[j].conv - .03*Math.abs(d); if (x > 0 && x < .8) { const f = 1/(d*d + .6); r += ring(x, 17, 6)*.16*f*Math.sign(d); u += Math.max(0, ring(x, 15, 7))*.13*f; } } return [r, u*fs]; }
function letter(s, i, x) {
  const k = spring(x, 13, 7.5), jelly = ring(x - .05, 22, 6.5)*.2, [r, u] = knock(i); c.save(); c.translate(s.cx, s.y - u); c.rotate(r*.35); c.scale(fs*(1 - jelly*.6), fs*(1 + jelly)); c.translate(-s.w/2/fs, 0);
  c.beginPath(); s.g.main.forEach((q, j) => { const f = s.from[j], X = mix(f[0], q[0], k), Y = mix(f[1], q[1], k); j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath();
  const hk = clamp(spring(x - .1, 9, 8)); if (hk > .02) for (const o of s.g.holes) { o.p.forEach(([X, Y], j) => { X = o.x + (X - o.x)*hk; Y = o.y + (Y - o.y)*hk; j ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.closePath(); }
  c.fillStyle = tint(i, x*2.6 - .15); c.fill('evenodd'); c.restore();
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, vw, vh); c.imageSmoothingQuality = 'high'; place(t);
  for (let i = slots.length - 1; i >= 0; i--) { const s = slots[i], x = t - s.conv, SQ = .075;
    if (x >= SQ) { letter(s, i, x - SQ); continue; }
    const f = t - s.land + s.fly; if (f < 0) continue;
    const u = clamp(f/s.fly), a = t - s.land, side = i % 2 ? 1 : -1; let X = s.cx, up, grow = 1, roll = 0, yaw, sq = 0;
    if (i < win) { X = mix(mid, s.cx, u); up = 4*fs*(.75 + .07*i)*u*(1 - u); grow = Math.min(1, spring(u*.75, 7, 5)*1.02); roll = (1 - u)*side*.9; }   // thrown out by the ball
    else { up = (1 - u*u)*(s.y + fs); roll = (1 - u)*side*.5; }                                                                                       // dropped in from above
    if (a > 0) { const h = a/.26, h2 = (a - .26)/.16; up = h < 1 ? 4*fs*.13*h*(1 - h) : h2 < 1 ? 4*fs*.035*h2*(1 - h2) : 0; sq = ring(a, 24, 7)*.26; roll = ring(a, 13, 5)*.1*side; }
    else sq = -.12*u*u;                                                                                                                               // stretches as it falls
    const [r, ku] = knock(i); up += ku; yaw = side*(1 - u)*1.1 + (a > 0 ? ring(a, 8, 2.6)*.5*side : 0) + .2*Math.sin(t*2.1 + i*1.3);
    const z = clamp(x/SQ), flat = z*z;                                                                                                                // crushed by the ball
    shadow(X, s.y + fs*.035, fs*ICON*1.05*grow, up, .42*(1 - flat));
    logo(i, X, s.y - up*(1 - flat), grow*(1 + sq*.7)*mix(1, 1.18, flat), grow*(1 - sq)*mix(1, .16, flat), yaw, roll + r);
  }
  ball();
}
// Ball position at any moment, as arcs under gravity from one touch-down to the next.
function track(t) {
  const y0 = slots[0].y - ballR, arc = (a, b, u, h) => [mix(a[0], b[0], u), mix(a[1], b[1], u) - 4*h*u*(1 - u)];
  const run = Math.min(vw*.3, (mid - ballR*3)/1.44), A = [mid - run, y0], B = [mid - run*.43, y0], C = [mid, y0], n = slots.length;
  if (t < FALL) { const u = t/FALL; return [mix(A[0] - run*.43, A[0], u), y0 - (1 - u*u)*(y0 + ballR*3)]; }
  if (t < FALL + T1) return arc(A, B, (t - FALL)/T1, vh*.26);
  if (t < HIT) return arc(B, C, (t - FALL - T1)/T2, vh*.17);
  const P = i => [slots[i].hx, slots[i].hy - ballR];
  if (t < CONV0) return arc(C, P(0), (t - HIT)/(CONV0 - HIT), Math.min(vh*.4, y0*.8));
  for (let i = 1; i < n; i++) if (t < slots[i].conv) { const T = slots[i].conv - slots[i - 1].conv; return arc(P(i - 1), P(i), (t - slots[i - 1].conv)/T, fs*(slots[i - 1].line ? .32 : .62)*(T/STEP)**2); }
  const u = (t - slots[n - 1].conv)/HOME, D = dotSlot ? [dotSlot.x + dotSlot.dx*fs, dotSlot.y + dotSlot.dy*fs] : [mid, -ballR*3];
  return u < 1 ? arc(P(n - 1), D, u, fs*1.25) : D;
}
function ball() {
  const lastHit = slots[slots.length - 1].conv, home = t - lastHit - HOME; if (home >= 0 && !dotSlot) return;
  const [x, y] = track(t), [x1, y1] = track(t + .004), [x0, y0] = track(t - .004), vx = (x1 - x0)/.008, vy = (y1 - y0)/.008, speed = Math.hypot(vx, vy);
  let R = ballR, st = Math.min(.34, speed/(fs*42)), rot = Math.atan2(vy, vx), press = 0;
  for (const [h, f] of [[FALL, .8], [FALL + T1, .7], [HIT, 1.15], ...slots.map(s => [s.conv, .75])]) { const d = Math.abs(t - h), w = .036*f + .012; if (d < w) { press = Math.cos(d/w*Math.PI/2)*.38*f; } }
  if (home > -.3 && dotSlot) R = mix(ballR, dotSlot.dr*fs, smooth((home + .3)/.3));
  if (home >= 0) { const j = ring(home, 21, 6.5)*.42; c.fillStyle = INK; c.save(); c.translate(x, y - Math.max(0, ring(home, 15, 7))*fs*.13); c.scale(1 + j, 1 - j);
    const o = dotSlot.g.dots[0], k = smooth(home/.25); c.beginPath();                                                  // the round ball settles into the font's own dot
    o.p.forEach(([X, Y], q) => { const px = (X - dotSlot.dx)*fs, py = (Y - dotSlot.dy)*fs, l = Math.hypot(px, py) || 1; const a = mix(px/l*R, px, k), b = mix(py/l*R, py, k); q ? c.lineTo(a, b) : c.moveTo(a, b); }); c.closePath(); c.fill(); c.restore(); return; }
  if (t < CONV0) shadow(x, slots[0].y + fs*.03, R*3, slots[0].y - y - R, .9);
  // Stretches along its path, flattens where it touches.
  st *= 1 - clamp(press*3); c.save(); c.translate(x, y + press*R); c.scale(1 + press*.85, 1 - press); c.rotate(rot); c.scale(1 + st, 1/(1 + st)); c.beginPath(); c.arc(0, 0, R, 0, TAU);
  if (slots[slots.length - 1].line && t > CONV0) { c.strokeStyle = NIGHT ? '#0c0d11' : '#fff'; c.lineWidth = fs*.1; c.stroke(); }   // stays visible while it crosses the line above
  c.fillStyle = INK; c.fill(); c.restore();
}
function frame(now) {
  if (last !== null) t += Math.min(now - last, 40)/1000*SPEED; last = now; if (hold !== null) t = window.NAME_T ?? +hold;   // ?name=2.4 freezes the animation there, for checking
  if (t >= end) return done(); draw(); requestAnimationFrame(frame);
}
function done() { root.classList.remove('naming'); root.classList.add('named'); removeEventListener('resize', layout); cv.remove(); sprites = null; dispatchEvent(new Event('namedone')); }
// The loader calls this before its first frame, so no heavy work happens while anything is moving.
let prep; const wait = ms => new Promise(r => setTimeout(r, ms));
window.NAME_PREP = () => prep ??= (async () => {
  cv = document.createElement('canvas'); cv.className = 'name-stage'; cv.setAttribute('aria-hidden', 'true'); c = cv.getContext('2d');
  await Promise.race([Promise.all([sheet.decode(), document.fonts.ready]), wait(2500).then(() => { throw 'logos too slow'; })]);
  layout(); t = 1.7; draw(); t = 0; c.clearRect(0, 0, vw, vh); addEventListener('resize', layout);
})();
addEventListener('siteopen', async e => {
  if (!e.detail && hold === null) return;
  root.classList.add('naming');
  try { await window.NAME_PREP(); } catch (err) { console.warn(err); return done(); }
  h1.parentElement.append(cv); if (hold === null) await wait(200); requestAnimationFrame(frame);
}, { once: true });
})();
