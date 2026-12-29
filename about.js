// About. The Dynamic Island grows into a small player under the cursor. A tap opens the film player: the film fills a card in its own
// shape with its controls on it, the neighbouring films wait behind it, and a separate dock below changes film.
(() => {
const about = document.querySelector('.about'), isle = document.querySelector('.isle'), LIST = window.FILMS; if (!about || !LIST) return;
const $ = s => about.querySelector(s), root = document.documentElement, card = $('.ab-card'), sur = $('.ab-sur'), film = $('.ab-film'), black = $('.ab-black'), stage = $('.lp-stage'), ui = $('.lp-ui'), opener = isle.querySelector('.is-open');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = x => (x = clamp(x), x*x*(3 - 2*x)), mix = (a, b, k) => a + (b - a)*k;

// ---------- Layout ----------
const spot = () => innerWidth < 900 ? 10 : clamp(innerWidth*.02, 16, 32) + 15;   // how far the island sits from the top
let vw = 0, vh = 0, C = { y: 0, w: 1, h: 1, r: 40 }, em = 16, slim = false, sized = '';
function measure() {
  vw = root.clientWidth; vh = innerHeight; slim = vw < 900; about.classList.toggle('slim', slim); if (slim) { C.w = Math.min(vw - 44, 560); em = Math.min(vw - 16, 460)/24; } else { em = clamp(vh/52, 11, 19); C.w = Math.min(vw*.76, (vh - 48 - 12.1*em)*16/9); }
  card.style.width = C.w + 'px'; card.style.fontSize = em + 'px'; stage.style.height = '0px'; const rest = card.offsetHeight; C.t = slim ? clamp(vh - 50 - rest, C.w*9/16, C.w*.9*16/9) : C.w*9/16; stage.style.height = C.t + 'px';
  C.h = rest + C.t; C.r = (slim ? 1.4 : 2)*em; C.y = Math.max(slim ? 14 : 20, (vh - C.h)/2); card.style.marginTop = C.y + 'px'; card.style.marginBottom = '20px'; sized = innerWidth + 'x' + innerHeight;
  for (const c of cards) { shape(c); const s = c.e.style; s.width = c.w + 'px'; s.height = c.h + 'px'; s.marginLeft = -c.w/2 + 'px'; s.marginTop = -c.h/2 + 'px'; } U.w = cards[cur].w; U.h = cards[cur].h; U.vw = U.vh = 0; fitUi(); fitStrip(); fitName(); drawDeck();
}

// ---------- The player ----------
const seek = $('[data-r=seek]'), times = [...about.querySelectorAll('.lp-time span')]; let cur = 0, want = false, shuffle = false, loop = false, shown = 0, drag = false, seen = 0;
const clock = s => { s = Math.max(0, Math.round(s)); return (s/60 | 0) + ':' + String(s % 60).padStart(2, '0'); }, len = () => film.duration || LIST[cur].d;
const say = () => { about.classList.toggle('paused', !want); isle.classList.toggle('still', !want); $i('[data-im=play]').setAttribute('aria-label', want ? 'Pause' : 'Play'); $('[data-do=play]').setAttribute('aria-label', want ? 'Pause' : 'Play'); stir(); };
const play = () => { want = true; film.play().catch(() => {}); say(); wake(); }, pause = () => { want = false; film.pause(); say(); wake(); };
// The buttons fade once nothing has moved for two seconds, and come back when the cursor moves over the film.
const $i = q => isle.querySelector(q); let nap = 0; const stir = (after = 2000) => { about.classList.remove('rest'); clearTimeout(nap); nap = setTimeout(() => { if (drag || $('.lp-ui :focus-visible')) stir(); else { about.classList.add('rest'); wake(); } }, after); wake(); };
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) stage.addEventListener(e, ev => { if (e !== 'pointerdown' || ev.pointerType === 'mouse') stir(); }, { passive: true });
stage.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !about.classList.contains('rest')) stir(500); });
function clocks() { const d = len(); if (!drag) shown = clamp(film.currentTime/d); const a = clock(shown*d), b = clock(d); if (times[0].textContent !== a) { times[0].textContent = a; seek.setAttribute('aria-valuetext', a); } if (times[1].textContent !== b) times[1].textContent = b; if (!drag) seek.value = Math.round(shown*1000); seek.style.setProperty('--v', `calc(.45em + (100% - .9em)*${shown.toFixed(4)})`); }
seek.addEventListener('input', () => { drag = true; shown = seek.value/1000; film.currentTime = shown*len(); wake(); }); seek.addEventListener('change', () => { drag = false; stir(); wake(); });
const sound = on => { film.muted = !on; const b = $('[data-do=sound]'); b.setAttribute('aria-pressed', String(on)); b.classList.toggle('mute', !on); b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); const m = $i('[data-im=sound]'); m.setAttribute('aria-pressed', String(on)); m.setAttribute('aria-label', b.getAttribute('aria-label')); };

// ---------- The deck: films as cards on a carousel ----------
// d is a card's place: 0 in front, 1 and -1 waiting at the sides, 2 and -2 hidden behind the front card. Each card rides its own spring,
// so a new choice can interrupt a move. Halfway the two cards stand side by side, which is where they swap depth.
const deck = $('.lp-deck'), N = LIST.length, cards = LIST.map((f, i) => { const e = i ? document.createElement('div') : deck.firstElementChild; e.className = 'lp-c'; e.dataset.card = i; if (i) deck.append(e); return { e, i, pic: false, d: 2, v: 0, to: 2, on: false, shot: null }; }); let fan = 0, fv2 = 0;
// Each card has the shape of its film: wide films lie down, reels stand up. U is the size of the front card, which the buttons and the details follow.
const U = { w: 1, h: 1, vw: 0, vh: 0 }, shape = c => { const r = LIST[c.i].r; c.h = Math.min(C.t, C.w/r); c.w = c.h*r; };
function fitUi() { const s = ui.style; s.width = U.w + 'px'; s.height = U.h + 'px'; s.marginLeft = -U.w/2 + 'px'; s.marginTop = -U.h/2 + 'px'; card.style.setProperty('--up', ((C.t - U.h)/2).toFixed(1) + 'px'); }
const seat = (i, d, to = d) => { const c = cards[i]; if (!c.on || Math.abs(c.d) > 1.7) { c.d = d; c.v = 0; } c.to = to; c.on = true; ready4(c); }; const ready4 = c => { if (!c.pic) { c.pic = true; c.e.style.backgroundImage = `url(about/c${c.i}.webp)`; } }; seat(0, 0); seat(1, 1); seat(N - 1, -1);
function drawDeck() {
  const W = C.w, room = (vw - U.w)/2 - (slim ? 6 : 26), turnBy = slim ? 13 : 15, pop = 1 + (slim ? .02 : .03)*(1 - fan)*(p > .996 ? 1 : 0); ui.style.transform = pop > 1.0002 ? `scale(${pop.toFixed(4)})` : '';
  for (const c of cards) { const s = c.e.style; if (!c.on) { if (s.visibility !== 'hidden') s.visibility = 'hidden'; continue; }
    const a = Math.min(2, Math.abs(c.d)), g = Math.sign(c.d), near = Math.min(a, 1), far = Math.max(0, a - 1), hump = Math.sin(near*Math.PI), sw = .66*c.w, x1 = U.w/2 - sw/2 + Math.min(room, W*.17, sw*.72)*mix(-.2, 1, fan);
    const x = (mix(0, x1, near) + hump*(c.w*.375 + W*.03 - x1/2))*(1 - far), k = mix(pop, .66*mix(.82, 1, fan), near) - hump*.08 - far*.12, r = -g*(near*9 + hump*turnBy)*(1 - far*.5);
    s.visibility = a > .5 && fan < .02 && !moving ? 'hidden' : ''; s.zIndex = 100 - Math.round(a*40); s.opacity = clamp((1.75 - a)/.5)*(a > .5 ? clamp(fan*1.7) + (moving ? 1 : 0) : 1); s.setProperty('--shade', (mix(0, .42, smooth(near)) + far*.3).toFixed(3)); s.transform = a < .0005 && pop < 1.0002 ? '' : `translateX(${(g*x).toFixed(2)}px) rotateY(${r.toFixed(2)}deg) scale(${k.toFixed(4)})`; }
}
let moving = false;
// Pictures are painted onto the cards just ahead of time, so a card never has to be decoded in the middle of a move. Only a few stay in memory.
const canvas = c => { if (!c.shot) { const e = c.shot = document.createElement('canvas'); const r = LIST[c.i].r; e.width = r > 1 ? 960 : Math.round(960*r); e.height = r > 1 ? Math.round(960/r) : 960; c.e.prepend(e); const spare = cards.filter(x => x.shot && !x.on && x !== c); if (spare.length > 6) { const x = spare[0]; x.shot.remove(); x.shot = null; } } return c.shot; };
async function ink(i) { const c = cards[(i + N) % N]; if (c.shot || c.busy) return; c.busy = true; try { const b = await createImageBitmap(await (await fetch(`about/c${c.i}.webp`)).blob()); if (!c.shot) { const e = canvas(c); e.getContext('2d').drawImage(b, 0, 0, e.width, e.height); } b.close(); } catch {} c.busy = false; }
const around = () => { for (const k of [0, 1, -1, 2, -2]) ink(cur + k); };
function choose(i, dir) {
  i = (i + N) % N; if (i === cur) { film.currentTime = 0; play(); return; } dir ||= i > cur ? 1 : -1; if ((i + dir + N) % N === cur) dir = -dir; const f = LIST[i], was = cards[cur], prev = cur;
  // The film leaves its last picture on the old card and moves to the new one.
  if (film.videoWidth && film.readyState > 1 && !film.classList.contains('wait')) { const c = canvas(was); try { c.getContext('2d').drawImage(film, 0, 0, c.width, c.height); } catch {} }
  cur = i; seat(i, dir*2, 0); const next = (i + dir + N) % N; cards.forEach((c, k) => { if (!c.on || k === i) return; if (k === prev) c.to = -dir; else if (k !== next) c.to = Math.sign(c.d || -dir)*2; }); if (next !== prev) seat(next, dir*2, dir);
  const me = ++seen; film.classList.add('wait'); cards[i].e.append(film); film.src = f.f; film.setAttribute('aria-label', f.t + ', a film by Aakash'); shown = 0; drag = false; about.classList.toggle('hush', !f.s);
  const go = () => { if (me === seen) { film.classList.remove('wait'); wake(); } }; film.requestVideoFrameCallback ? film.requestVideoFrameCallback(go) : film.addEventListener('playing', go, { once: true }); setTimeout(go, 1500); play(); name(f); marks(); setTimeout(tall, p > 0 && !calm ? 200 : 0); if (p <= 0) snap(); setTimeout(() => { if (me === seen) around(); }, 900);
}
const tall = () => { about.classList.toggle('tall', LIST[cur].r < 1.1); };
// With the page closed nothing is seen moving, so everything goes straight to its place.
function snap() { for (const c of cards) if (c.on) { c.d = c.to; c.v = 0; if (Math.abs(c.to) > 1.9) c.on = false; } const c = cards[cur]; U.w = c.w; U.h = c.h; U.vw = U.vh = 0; fitUi(); drawDeck(); G.x = G.to; G.v = 0; P.x = cur; P.v = 0; if (G.st !== null) { roll.scrollLeft = G.st; G.st = null; } drawStrip(); }
// A long title gets smaller until it fits on its line.
function fitName() { const e = $('#ab-title'); e.style.fontSize = ''; const k = e.parentNode.clientWidth/e.scrollWidth; if (k < 1) { e.style.fontSize = 1.85*k*.985 + 'em'; e.style.lineHeight = 2.3125/(1.85*k*.985); } else e.style.lineHeight = ''; }
function name(f) {
  const box = $('.lp-name'), a = box.lastElementChild, b = a.cloneNode(); [...box.children].slice(0, -1).forEach(e => e.remove()); a.removeAttribute('id'); a.setAttribute('aria-hidden', 'true'); b.id = 'ab-title'; b.textContent = f.t; b.removeAttribute('style'); box.append(b); fitName(); $i('.im-t b').textContent = f.t; if (calm) { a.remove(); return; }
  const o = { duration: 460, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'both' }; a.animate([{ opacity: 1, filter: 'blur(0)', transform: 'none' }, { opacity: 0, filter: 'blur(9px)', transform: 'translateY(-55%)' }], o).onfinish = () => a.remove(); b.animate([{ opacity: 0, filter: 'blur(9px)', transform: 'translateY(55%)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], o);
}
const step = d => { if (d < 0 && film.currentTime > 3) { film.currentTime = 0; wake(); return; } let i = cur + d; if (shuffle && d > 0) do i = Math.random()*LIST.length | 0; while (i === cur); choose(i, d); };
film.addEventListener('ended', () => { if (loop) { film.currentTime = 0; play(); } else step(1); }); film.addEventListener('seeked', () => wake()); film.loop = false;

// The dock. It holds every film and scrolls: by wheel, by dragging, by swiping. Pictures grow under the cursor, as in the Mac dock (G),
// and the film that is playing stays popped up over the bar (P). Both are springs with a little bounce.
const strip = $('.lp-strip'), roll = $('.lp-roll'), inner = $('.lp-in'), tip = $('.lp-tip'), hit = $('.lp-hit'), track = $('.lp-track'), pics = LIST.map(() => { const e = document.createElement('i'); e.style.backgroundImage = 'url(about/dock.webp)'; e.last = ''; track.append(e); return e; }), here = track.appendChild(document.createElement('u')), G = { x: 0, v: 0, to: 0, i: 0, on: 0, ov: 0, w: 1, at: [], c: 0, sl: 0, st: null, aim: false }, P = { x: 0, v: 0, s: 1, sv: 0 };
LIST.forEach((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Play ' + f.t); b.dataset.film = i; hit.append(b); });
const most = () => Math.max(0, G.full - G.w), rollTo = x => { if (G.st === null) G.sl = roll.scrollLeft; G.st = clamp(x, 0, most()); wake(); }, spotOf = i => G.pad + (i + .5)*G.pitch + G.ex*.9 - G.w/2, centre = i => rollTo(spotOf(i));
const marks = () => { if (!G.aim) { G.to = cur; G.i = cur; } P.sv = 5; hit.querySelector('[aria-current]')?.removeAttribute('aria-current'); hit.children[cur].setAttribute('aria-current', 'true'); centre(cur); };
function fitStrip() { G.w = roll.clientWidth; const H = strip.clientHeight; G.pad = (slim ? 1.1 : 1.5)*em; G.pitch = (slim ? 4.4 : 5.7)*em; G.tw = G.pitch - (slim ? .5 : .7)*em; G.th = H - (slim ? 1.5 : 1.6)*em; G.big = slim ? .42 : .5; G.ex = G.tw*G.big; G.full = G.pad*2 + G.ex*3.4 + G.pitch*N; inner.style.width = G.full + 'px'; inner.style.setProperty('--pad', G.pad + 'px'); const z = Math.max(G.tw/240, G.th/160), tw = 240*z, th = 160*z; pics.forEach((e, i) => { const s = e.style; s.backgroundSize = `${tw*10}px auto`; s.backgroundPosition = `${-(i % 10)*tw - (tw - G.tw)/2}px ${-(i/10 | 0)*th - (th - G.th)/2}px`; s.width = G.tw + 'px'; s.height = G.th + 'px'; e.last = ''; }); drawStrip(); G.st = null; roll.scrollLeft = clamp(spotOf(cur), 0, most()); }
const move = (e, v) => { if (e.last !== v) { e.last = v; e.style.transform = v; } }, bell = (d, r) => d < r ? (1 + Math.cos(Math.PI*d/r))/2 : 0;
function drawStrip() {
  const at = G.at; let x = G.pad; for (let i = 0; i < N; i++) { const m = Math.max(bell(Math.abs(i - G.x), 2.4)*G.on, bell(Math.abs(i - P.x), 1.5)*.92*P.s), w = G.pitch + G.ex*m; at[i] = x + w/2; x += w; move(pics[i], `translateX(${(at[i] - G.tw/2).toFixed(1)}px) scale(${(1 + G.big*m).toFixed(4)})`); }
  const L = clamp(P.x, 0, N - 1), i = Math.min(L | 0, N - 2); here.style.transform = `translateX(${mix(at[i], at[i + 1], L - i).toFixed(1)}px)`; G.c = at[clamp(G.i, 0, N - 1)];
}
// The name of the film under the cursor, while you look through the dock.
function drawTip() { tip.classList.toggle('on', G.aim && !hold.on); if (!G.aim) return; const f = LIST[G.i], text = f.t; if (tip.textContent !== text) { tip.textContent = text; tip.w = tip.offsetWidth; } const x = clamp(G.c - roll.scrollLeft - tip.w/2, 0, G.w - tip.w); tip.style.transform = `translateX(${x.toFixed(1)}px)`; }
const over = e => { const x = G.px = e.clientX - roll.getBoundingClientRect().left + roll.scrollLeft; let b = 0; for (let i = 1; i < N; i++) if (Math.abs(G.at[i] - x) < Math.abs(G.at[b] - x)) b = i; return b; }, look = e => { if (e.pointerType !== 'mouse') return; hold.e = e; aim(e); G.aim = true; ink(G.i); wake(); }, aim = e => { const i = G.i = over(e), a = G.at; G.to = clamp(i + clamp((G.px - a[i])/G.pitch, -.5, .5), 0, N - 1); if (G.on < .05) G.x = G.to; }, leave = () => { G.aim = false; wake(); };
const hold = { on: false, x: 0, s: 0, v: 0, t: 0, moved: false, e: null };
strip.addEventListener('pointerdown', e => { hold.moved = false; if (e.pointerType !== 'mouse') { G.st = null; return; } if (e.button) return; Object.assign(hold, { down: true, x: e.clientX, s: roll.scrollLeft, v: 0, t: e.timeStamp, last: e.clientX }); });
addEventListener('pointermove', e => { if (!hold.down) return; const d = e.clientX - hold.x; if (!hold.on && Math.abs(d) > 6) { hold.on = hold.moved = true; G.st = null; strip.classList.add('grab'); } if (!hold.on) return; const dt = Math.max(1, e.timeStamp - hold.t); hold.v = mix(hold.v, (hold.last - e.clientX)/dt, .4); hold.last = e.clientX; hold.t = e.timeStamp; roll.scrollLeft = hold.s - d; }, { passive: true });
addEventListener('pointerup', e => { if (hold.on) { strip.classList.remove('grab'); if (e.timeStamp - hold.t < 80) rollTo(roll.scrollLeft + hold.v*260); } hold.down = hold.on = false; });
strip.addEventListener('pointermove', look, { passive: true }); strip.addEventListener('pointerleave', leave); strip.addEventListener('pointercancel', leave); roll.addEventListener('scroll', () => { if (G.aim && hold.e && !hold.on) aim(hold.e); wake(); }, { passive: true });
strip.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)*(e.deltaMode ? 32 : 1); rollTo((G.st ?? roll.scrollLeft) + d*1.4); }, { passive: false });
strip.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { G.to = G.i = +e.target.dataset.film; G.aim = true; centre(G.i); } }); strip.addEventListener('focusout', leave);

// Light from the film, spread over the whole page.
const glow = $('.lp-glow'), gc = glow.getContext('2d'), dot = document.createElement('canvas'), dc = dot.getContext('2d'); dot.width = 8; dot.height = 5; gc.imageSmoothingQuality = 'high'; let lit = 0, warm = 0;
const still = new Image(); still.src = 'about/reel.webp'; still.decode?.().then(() => { if (!warm) shine(still, 1); }).catch(() => {});
function shine(src, k) { try { dc.drawImage(src, 0, 0, 8, 5); gc.globalAlpha = k; gc.drawImage(dot, .5, .5, 7, 4, 0, 0, glow.width, glow.height); warm = 1; } catch {} }

// ---------- The island. Under the cursor it grows into a small player (H); a tap takes it from there to the page (p) ----------
const H = { s: 0, v: 0 }, I = { y: -90, v: 0 }; let p = 0, pv = 0, open = false, raf = 0, last = 0, t0 = 0, hover = false, shutAt = 0, gone = null, ready = false;
const pill = () => { const small = vw < 900, k = H.s, w = Math.min(400, vw - 24); return { w: mix(small ? 118 : 190, w, k), h: mix(small ? 32 : 38, 192, k), r: mix(small ? 16 : 19, 38, clamp(k)), top: spot() - Math.min(12, spot() - 10)*clamp(k) + I.y }; };
const im = $i('.im'), pic = $i('.im-pic'), px = pic.getContext('2d'), wave = $i('.im-line canvas'), wx = wave.getContext('2d'), range = $i('.im-line input'), dab = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); dab.canvas.width = 4; dab.canvas.height = 3; let mark = -1, fadeIn = 0, tinted = 0, swell = 1, phase = 0;
$i('.im-t b').textContent = LIST[0].t;
function mini(now, dt) {
  // The film fills the small player. A new film fades in over the old one.
  const w = film.videoWidth, h = film.videoHeight; if (mark !== seen) { mark = seen; fadeIn = 0; tinted = 0; }
  if (film.readyState > 1 && w) { const k = Math.max(800/w, 384/h), a = w*k, b = h*k; fadeIn = Math.min(1, fadeIn + dt*2.6); px.globalAlpha = fadeIn < 1 ? .16 : 1; try { px.drawImage(film, (800 - a)/2, (384 - b)*.3, a, b); } catch {}
    if (now - tinted > 1500) { tinted = now; try { dab.drawImage(film, 0, 0, 4, 3); const d = dab.getImageData(0, 0, 4, 3).data, c = [0, 0, 0]; for (let i = 0; i < 48; i++) if (i % 4 < 3) c[i % 4] += d[i]/12; const m = Math.max(...c, 24); im.style.setProperty('--tint', `rgb(${c.map(v => Math.round(mix(255, 255*v/m, .3))).join()})`); } catch {} } }
  // The line: a wave up to where the film is, then straight. It lies flat when the film is paused.
  swell += ((want ? 1 : 0) - swell)*(1 - Math.exp(-dt*8)); phase += dt*5*swell; const W = wave.clientWidth, z = Math.min(2, devicePixelRatio || 1); if (!W) return; if (wave.width !== Math.round(W*z)) { wave.width = Math.round(W*z); wave.height = Math.round(24*z); }
  const e = 2 + (W - 4)*shown; wx.setTransform(z, 0, 0, z, 0, 0); wx.clearRect(0, 0, W, 24); wx.lineCap = 'round'; wx.lineWidth = 3; wx.strokeStyle = 'rgba(255,255,255,.34)'; if (e < W - 8) { wx.beginPath(); wx.moveTo(e + 5, 12); wx.lineTo(W - 2, 12); wx.stroke(); }
  wx.strokeStyle = '#fff'; wx.beginPath(); for (let x = 2; x <= e; x += 1.5) wx.lineTo(x, 12 + Math.sin(x*.26 - phase)*2.8*swell*Math.min(1, (e - x)/8)); wx.lineTo(e, 12); wx.stroke(); if (document.activeElement !== range || !drag) range.value = Math.round(shown*1000);
}
range.addEventListener('input', () => { drag = true; shown = range.value/1000; film.currentTime = shown*len(); wake(); }); range.addEventListener('change', () => { drag = false; wake(); });
const grow = on => { if (open || on === hover) return; hover = on; if (on) { film.preload = 'auto'; play(); setTimeout(() => { if (hover || open) around(); }, 600); } else { if (!film.muted) sound(false); drag = false; pause(); if (isle.contains(document.activeElement) && document.activeElement !== opener) opener.focus({ preventScroll: true }); } wake(); };
function paint() {
  const a = pill(), k = clamp(p), kw = 1 - (1 - k)**1.45, kh = k**1.12, top = mix(a.top, C.y - about.scrollTop, k), w = mix(a.w, C.w, kw), h = mix(a.h, C.h, kh), r = Math.min(mix(a.r, C.r, k**.6), h/2), melt = H.s > .3 ? .34 : .1, pillish = k < melt, on = k > .001;
  isle.classList.toggle('gone', !pillish); isle.classList.toggle('big', H.s > .02); about.classList.toggle('on', on); about.style.pointerEvents = open ? '' : 'none';
  if (pillish) { const z = isle.style, m = clamp(H.s); z.width = w + 'px'; z.height = h + 'px'; z.borderRadius = r + 'px'; z.transform = `translate(-50%,0) translateY(${top}px)`; z.opacity = on && m > .3 ? 1 - smooth(k/melt) : ''; z.setProperty('--in', 1 - smooth(m/.3)); z.setProperty('--im', smooth((m - .15)/.55)); z.setProperty('--ch', 1 - smooth(k/.12)); if (H.s > .02) im.style.transform = `scale(${Math.max(w/400, h/192).toFixed(4)})`; } else isle.style.opacity = '';
  if (on) { // the card itself rides up to the island, so the opening always covers it
    const lift = (C.y - spot())*(1 - k), full = k > .996, l = (C.w - w)/2, t = Math.max(0, top - C.y + lift + about.scrollTop), b = Math.max(0, C.h - t - h); card.style.transform = k < 1 ? `translateY(${(-lift).toFixed(1)}px)` : ''; card.style.clipPath = full ? '' : `inset(${t.toFixed(1)}px ${l.toFixed(1)}px ${b.toFixed(1)}px round ${r.toFixed(1)}px)`; card.style.setProperty('--c', smooth((k - .5)/.42)); }
  black.style.opacity = (1 - smooth((k - .3)/.5))*(1 - clamp(H.s*1.2)); sur.style.opacity = smooth((k - .04)/.6);
}
function frame(now) {
  raf = 0; const dt = Math.min(last ? now - last : 13, 34)/1000; last = now; let live = false; const to = +(open || fan > .1 && p > .9), big = +(hover && (!open || p < .9)), lift = +G.aim, ft = +(open && p > .996 && !about.classList.contains('rest')), F = cards[cur];
  if (calm) { p = to; pv = 0; H.s = big; H.v = I.y = I.v = 0; G.x = G.to; G.v = 0; G.on = lift; G.ov = 0; P.x = cur; P.v = 0; P.s = 1; P.sv = 0; fan = ft; fv2 = 0; U.w = F.w; U.h = F.h; U.vw = U.vh = 0; fitUi(); for (const c of cards) { c.d = c.to; c.v = 0; } }
  for (let d = dt; d > 0; d -= .004) { const h = Math.min(d, .004), w = open ? 8.4 : 9;
    pv += ((to - p)*w*w - 2*w*pv)*h; p += pv*h;                                                    // never overshoots, so nothing jolts
    H.v += ((big - H.s)*(big ? 190 : 230) - (big ? 20 : 27)*H.v)*h; H.s += H.v*h; if (ready) { I.v += (-I.y*120 - 17*I.v)*h; I.y += I.v*h; }
    G.v += ((G.to - G.x)*420 - 36*G.v)*h; G.x += G.v*h; G.ov += ((lift - G.on)*200 - 26*G.ov)*h; G.on += G.ov*h; P.v += ((cur - P.x)*110 - 19*P.v)*h; P.x += P.v*h; P.sv += ((1 - P.s)*210 - 12*P.sv)*h; P.s += P.sv*h;
    const fw = !open ? 22 : 9; fv2 += ((ft - fan)*fw*fw - 2*fw*fv2)*h; fan += fv2*h; U.vw += ((F.w - U.w)*68 - 16.5*U.vw)*h; U.w += U.vw*h; U.vh += ((F.h - U.h)*68 - 16.5*U.vh)*h; U.h += U.vh*h; for (const c of cards) if (c.on) { c.v += ((c.to - c.d)*68 - 15.4*c.v)*h; c.d += c.v*h; } }
  if (Math.abs(to - p) + Math.abs(pv)*.1 > .0002) live = true; else { p = to; pv = 0; }
  if (Math.abs(big - H.s) + Math.abs(H.v)*.05 > .0008) live = true; else { H.s = big; H.v = 0; } if (ready && Math.abs(I.y) + Math.abs(I.v)*.05 > .05) live = true;
  if (H.s > .02 && p < .4) { if (p <= 0) clocks(); mini(now, dt); if (big) live = true; }
  if (p > 0) {
    if (Math.abs(G.to - G.x)*G.on + Math.abs(G.v)*.05*G.on + Math.abs(lift - G.on) + Math.abs(G.ov)*.05 + Math.abs(cur - P.x) + Math.abs(P.v)*.05 + Math.abs(1 - P.s) + Math.abs(P.sv)*.05 > .002) { live = true; G.busy = true; drawStrip(); } else if (G.busy) { G.busy = false; G.on = lift; P.x = cur; P.s = 1; P.v = P.sv = G.ov = 0; drawStrip(); }
    if (Math.abs(F.w - U.w) + Math.abs(F.h - U.h) + (Math.abs(U.vw) + Math.abs(U.vh))*.05 > .1) { live = true; U.busy = true; fitUi(); } else if (U.busy) { U.busy = false; U.w = F.w; U.h = F.h; U.vw = U.vh = 0; fitUi(); }
    if (G.st !== null) { G.sl += (G.st - G.sl)*(1 - Math.exp(-dt*9)); if (Math.abs(G.st - G.sl) < .4) { G.sl = G.st; G.st = null; } else live = true; roll.scrollLeft = G.sl; } drawTip();
    moving = false; for (const c of cards) if (c.on) { if (Math.abs(c.to - c.d) + Math.abs(c.v)*.05 > .0008) { live = true; if (Math.abs(c.to - c.d) > .04) moving = true; } else { c.d = c.to; c.v = 0; if (Math.abs(c.to) > 1.9) c.on = false; } } about.classList.toggle('swing', moving && Math.abs(cards[cur].d) > .06);
    if (Math.abs(ft - fan) + Math.abs(fv2)*.05 > .0008) live = true; else { fan = ft; fv2 = 0; } drawDeck(); if (want && !film.paused) live = true; clocks();
    if (film.readyState > 1 && now - lit > 45) { lit = now; shine(film, .09); } }
  paint(); if (!open && p === 0 && gone) { const then = gone; gone = null; film.pause(); then(); }
  if (live) wake(); else last = 0;
}
const wake = () => { raf ||= requestAnimationFrame(frame); };

// ---------- Open and close ----------
let covered = false, mine = false, back = null, off = []; addEventListener('herocover', e => { if (!mine) covered = e.detail; });
const cover = c => { mine = true; dispatchEvent(new CustomEvent('herocover', { detail: c })); mine = false; };
window.openAbout = () => {
  if (open) return; open = true; gone = null; back = document.activeElement; if (sized !== innerWidth + 'x' + innerHeight) measure(); t0 = performance.now(); isle.classList.remove('off'); about.scrollTop = 0; tall();
  film.preload = 'auto'; cover(true); play(); last = 0; wake();
  // The heavier page work waits until the movement is over.
  setTimeout(() => { if (!open) return; off = [...document.body.children].filter(e => e !== about && e !== isle && !e.inert && !/SCRIPT|STYLE/.test(e.tagName)); off.forEach(e => { e.inert = true; }); hover = false; $('[data-do=shut]').focus({ preventScroll: true }); around(); }, calm ? 0 : 900);
};
function shut(then) {
  if (!open) return; open = false; hover = false; shutAt = performance.now(); last = 0; setTimeout(() => { if (!open) cover(covered); }, calm ? 0 : 420); off.forEach(e => { e.inert = false; }); off = []; if (!film.muted) sound(false);
  gone = () => { if (!document.activeElement || about.contains(document.activeElement)) (back?.isConnected ? back : opener).focus?.({ preventScroll: true }); }; then?.(); wake();
}
// The cursor on the island opens the small player. A tap on it, away from its buttons, opens the page. A tap on any empty place closes the page.
const ctl = { play: () => want ? pause() : play(), next: () => step(1), like: () => acts.like(), sound: () => acts.sound(), repeat: () => acts.repeat() };
isle.addEventListener('click', e => { const b = e.target.closest('[data-im]'); if (b) ctl[b.dataset.im](); else if (!e.target.closest('input')) open ? shut() : openAbout(); });
about.addEventListener('click', e => { if (tapped === 'touch' && about.classList.contains('rest') && e.target.closest('.lp-stage')) { stir(); return; } if (open && (!card.contains(e.target) || !e.target.closest('a,button,input,.lp-c,.lp-strip,.ab-so'))) shut(); }); let away = 0; const near = e => { if (e.pointerType !== 'mouse' || open || performance.now() - shutAt < 700) return; clearTimeout(away); grow(true); }; isle.addEventListener('pointerenter', near); isle.addEventListener('pointermove', near, { passive: true }); isle.addEventListener('pointerleave', () => { clearTimeout(away); away = setTimeout(() => { if (!drag) grow(false); }, 180); });
isle.addEventListener('focusin', e => { if (!open && e.target.matches(':focus-visible') && performance.now() - shutAt > 700) grow(true); }); isle.addEventListener('focusout', e => { if (!open && !isle.contains(e.relatedTarget) && !isle.matches(':hover')) grow(false); }); isle.addEventListener('keydown', e => { if (e.key === 'Escape' && hover && !open) grow(false); });
// Scrolling anywhere outside the dock turns the carousel, one film for each push of the wheel. On a phone, swipe the film sideways, or pull down to close.
let roll1 = 0, rollT = 0, rested = true; about.addEventListener('wheel', e => { e.preventDefault(); e.stopPropagation(); if (p < .95 || !open) return; if (e.timeStamp - rollT > 220) { roll1 = 0; rested = true; } rollT = e.timeStamp; if (!rested) return; roll1 += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)*(e.deltaMode ? 32 : 1); if (Math.abs(roll1) > 40) { rested = false; choose(cur + Math.sign(roll1), Math.sign(roll1)); } }, { passive: false });
let tx = 0, slid = false; stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; slid = false; }, { passive: true }); stage.addEventListener('touchmove', e => { const d = e.touches[0].clientX - tx; if (slid || e.target.closest('input') || Math.abs(d) < 44 || Math.abs(d) < Math.abs(e.touches[0].clientY - ty)*1.3) return; slid = true; choose(cur - Math.sign(d), -Math.sign(d)); }, { passive: true });
let ty = 0; about.addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true }); about.addEventListener('touchmove', e => { if (e.target.closest('input,.lp-strip')) return; const d = e.touches[0].clientY - ty; if (about.scrollTop <= 0 && d > 0 || about.scrollHeight - about.clientHeight <= 2) { if (e.cancelable) e.preventDefault(); if (d > 110 && p > .95 && !slid) shut(); } }, { passive: false });
addEventListener('keydown', e => { if (!open || document.querySelector('.cmodal')) return; if (e.key === 'Escape') { e.preventDefault(); shut(); } else if (e.key !== 'Tab' && e.target.matches?.('input')) return; else if (e.key === ' ' && !e.target.closest?.('button,.so')) { e.preventDefault(); acts.play(); } else if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)) { e.preventDefault(); about.scrollTop += /Up|Home/.test(e.key) ? -200 : 200; }
  else if (e.key === 'Tab') { const f = [...about.querySelectorAll('button,.so,input')].filter(b => b.offsetWidth), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } });

// ---------- What the buttons do ----------
const press = (k, on) => { $(`[data-do=${k}]`).setAttribute('aria-pressed', String(on)); $i(`[data-im=${k}]`)?.setAttribute('aria-pressed', String(on)); }; let liked = false; try { liked = localStorage.liked === '1'; } catch {}
const acts = { shut: () => shut(), contact: b => openContact(b), play: () => want ? pause() : play(), next: () => step(1), prev: () => step(-1), sound: () => sound(film.muted), shuffle: () => press('shuffle', shuffle = !shuffle), repeat: () => press('repeat', loop = !loop),
  like: () => { liked = !liked; try { localStorage.liked = +liked; } catch {} press('like', liked); },
  full: () => { sound(true); play(); (film.requestFullscreen || film.webkitEnterFullscreen)?.call(film)?.catch?.(() => {}); } };
press('like', liked); press('repeat', loop);
card.addEventListener('click', e => { const b = e.target.closest('[data-do]'), n = e.target.closest('[data-film]'); if (b) acts[b.dataset.do](b); else if (n) { if (!e.detail) choose(+n.dataset.film); else if (!hold.moved) choose(over(e)); } else { const c = e.target.closest('[data-card]'); if (!c) return; const k = +c.dataset.card; if (k !== cur) choose(k, Math.sign(cards[k].d)); else if (tapped === 'touch' && about.classList.contains('rest')) stir(); else acts.play(); } }); let tapped = ''; card.addEventListener('pointerdown', e => { tapped = e.pointerType; }, true);
document.addEventListener('fullscreenchange', () => { film.controls = document.fullscreenElement === film; if (!film.controls) { want = !film.paused; say(); wake(); } });
// Social logos. Each one links out once its address is filled in at the top of header.js.
const web = base => v => /^https?:/.test(v) ? v : base + v.replace(/^@/, ''), LINK = { email: v => 'mailto:' + v, phone: v => 'tel:' + v.replace(/\s+/g, ''), whatsapp: v => /^https?:/.test(v) ? v : 'https://wa.me/' + v.replace(/\D/g, ''), instagram: web('https://instagram.com/'), youtube: web('https://youtube.com/@'), linkedin: web('https://linkedin.com/in/'), behance: web('https://behance.net/') };
{ const line = $('p.t'), words = line.innerHTML; let q; about.querySelectorAll('.so').forEach(a => { const v = window.CONTACT?.[a.dataset.so]; if (v) { a.href = LINK[a.dataset.so](v); a.removeAttribute('role'); a.removeAttribute('tabindex'); if (a.dataset.so !== 'email') { a.target = '_blank'; a.rel = 'noopener'; } return; }
  const soon = () => { line.textContent = a.getAttribute('aria-label') + ' link coming soon'; clearTimeout(q); q = setTimeout(() => { line.innerHTML = words; }, 1800); }; a.addEventListener('click', soon); a.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); soon(); } }); }); }
// ---------- The contact card, popping out of whatever opened it ----------
let modal = null, before = null;
function openContact(from) {
  if (modal) return; before = document.activeElement; const C = window.CONTACT || {}, link = LINK;
  modal = document.createElement('div'); modal.className = 'cmodal'; modal.innerHTML = `<div class="ccard ab-glass" role="dialog" aria-modal="true" aria-labelledby="ctitle"><button class="cclose" type="button" aria-label="Close">×</button><h3 id="ctitle">Let's make something</h3><p>Tell me about your wedding, event, shoot or edit.</p><ul></ul></div>`;
  const ul = modal.querySelector('ul'), rows = Object.entries(C).filter(([, v]) => v);
  for (const [k, v] of rows) { const li = document.createElement('li'), a = document.createElement('a'); a.href = (link[k] || (x => x))(v); if (k !== 'email' && k !== 'phone') { a.target = '_blank'; a.rel = 'noopener'; } a.innerHTML = `<span></span><em></em>`; a.firstChild.textContent = k[0].toUpperCase() + k.slice(1); a.lastChild.textContent = v; li.append(a); ul.append(li); }
  if (!rows.length) { const li = document.createElement('li'); li.innerHTML = '<span class="row"><span>My contact links</span><em>coming soon</em></span>'; ul.append(li); }
  document.body.append(modal); const card = modal.querySelector('.ccard'); if (from) { const r = from.getBoundingClientRect(), c = card.getBoundingClientRect(); card.style.setProperty('--ox', (r.left + r.width/2 - c.left) + 'px'); card.style.setProperty('--oy', (r.top + r.height/2 - c.top) + 'px'); }
  requestAnimationFrame(() => modal.classList.add('on'));
  // An elastic pop: grows past its size, then settles.
  if (!calm) { let s = .2, v = 0, l = 0; const pop = n => { const d = Math.min(l ? n - l : 16, 40)/1000; l = n; for (let k = d; k > 0; k -= .004) { const h = Math.min(k, .004); v += ((1 - s)*260 - 13*v)*h; s += v*h; } card.style.transform = `scale(${s.toFixed(4)})`; if (Math.abs(1 - s) + Math.abs(v)*.01 > .001 && modal) requestAnimationFrame(pop); else card.style.transform = ''; }; requestAnimationFrame(pop); }
  const shut = () => { if (!modal) return; const m = modal; modal = null; m.classList.remove('on'); setTimeout(() => m.remove(), 260); before?.focus?.({ preventScroll: true }); };
  modal.querySelector('.cclose').addEventListener('click', shut); modal.addEventListener('click', e => { if (e.target === modal) shut(); }); modal.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); }); modal.querySelector('.cclose').focus({ preventScroll: true });
}
window.openContact = openContact;
addEventListener('resize', () => { measure(); wake(); }); document.fonts.ready.then(measure);
document.addEventListener('visibilitychange', () => { if (!open && !hover) return; if (document.hidden) film.pause(); else { if (want) film.play().catch(() => {}); last = 0; wake(); } });
tall(); measure(); sound(false); marks(); paint();
// The island drops in once the name has landed.
const arrive = () => { if (ready) return; ready = true; isle.classList.remove('off'); if (calm) I.y = 0; paint(); wake(); };
addEventListener('siteopen', e => { if (e.detail) addEventListener('namedone', arrive, { once: true }); else arrive(); }, { once: true }); if (!root.classList.contains('loading') && !root.classList.contains('naming')) arrive();
window.ABOUTPAGE = () => ({ open, p, cur, mini: +H.s.toFixed(3), size: [Math.round(U.w), Math.round(U.h)], want, x: +G.x.toFixed(3), t: film.currentTime, fan, deck: cards.map((c, i) => c.on ? [i, +c.d.toFixed(2)] : 0).filter(Boolean), idle: ready && Math.abs(I.y) < .3 });
})();
