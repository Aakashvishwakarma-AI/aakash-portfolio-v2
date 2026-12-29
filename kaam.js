// On the laptop's screen, before the work: a white page where a line types itself in a pixel font. It writes "average", thinks
// better of it, rubs it out and writes "AVERAGE !!!". As the camera flies into the screen the white fades and the folders appear.
// Everything follows the scroll, so it types backwards too.
(() => {
const stage = document.querySelector('.work'), root = document.documentElement; if (!stage || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.className = 'kaam'; cv.setAttribute('aria-hidden', 'true'); stage.prepend(cv);
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, smooth = v => (v = clamp(v), v*v*(3 - 2*v));
const FONT = getComputedStyle(document.body).fontFamily; let vw = 0, vh = 0, dpr = 1, raf = 0, last = 0, T = 0, tone = root.classList.contains('night') ? 1 : 0, fontsOk = false, steps = [];
// What is on screen after each key press. A pause is a few presses with no change.
function script(tall) {
  const a = tall ? 'Inspired\nby the fear\nof being ' : 'Inspired by the fear\nof being ', s = []; let t = '';
  for (const [op, v] of [['+', a + 'average'], ['=', 4], ['-', 7], ['=', 3], ['+', 'AVERAGE !!!']]) { if (op === '+') for (const ch of v) s.push(t += ch); else if (op === '-') for (let i = 0; i < v; i++) s.push(t = t.slice(0, -1)); else for (let i = 0; i < v; i++) s.push(t); } return s;
}
function size() { vw = root.clientWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = Math.round(vw*dpr); cv.height = Math.round(vh*dpr); steps = script(vw < vh*.8); }
function draw() {
  const P = window.MACP ?? 0, k = (P - .42)/.22, fade = smooth((P - .78)/.12), on = P > .395 && fade < 1; cv.style.visibility = on ? 'visible' : 'hidden'; stage.classList.toggle('poster', P > .4 && fade < .6); if (!on) return;
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, vw, vh); x.globalAlpha = 1 - fade;
  const n = Math.round(clamp(k)*(steps.length - 1)), text = steps[n], full = steps[steps.length - 1].split('\n'), tall = full.length > 2;
  x.fillStyle = tone ? '#f4f4f6' : '#ffffff'; x.fillRect(0, 0, vw, vh);
  let F = Math.min(vw*(tall ? .11 : .062), vh*(tall ? .085 : .105)); x.font = `600 ${F}px ${FONT}`; const wide = Math.max(...full.map(l => x.measureText(l).width)); if (wide > vw*.86) { F *= vw*.86/wide; x.font = `600 ${F}px ${FONT}`; }
  const lh = F*1.18, W2 = Math.max(...full.map(l => x.measureText(l).width)), x0 = vw/2 - W2/2, y0 = vh*.5 - lh*(full.length - 1)/2 + F*.35, lines = text.split('\n'); x.fillStyle = '#0b0b0b'; x.textBaseline = 'alphabetic';
  lines.forEach((l, i) => x.fillText(l, x0, y0 + i*lh)); const cx = x0 + x.measureText(lines[lines.length - 1]).width + F*.08, cy = y0 + (lines.length - 1)*lh;
  // The cursor: a solid block, lit while typing, blinking while it waits.
  const busy = n > 0 && n < steps.length - 1 && steps[n] !== steps[n - 1]; if (busy || Math.floor(T*2.2)%2 === 0) x.fillRect(cx, cy - F*.78, F*.52, F*.92); x.globalAlpha = 1;
}
function frame(now) { raf = 0; T += Math.min(last ? now - last : 16, 50)/1000; last = now; draw(); const P = window.MACP ?? 0; if (P > .39 && P < .92 && !document.hidden) raf = requestAnimationFrame(frame); else last = 0; }
const wake = () => { if (fontsOk) raf ||= requestAnimationFrame(frame); };
addEventListener('scroll', wake, { passive: true }); addEventListener('macmove', wake); addEventListener('resize', () => { size(); wake(); }); addEventListener('tone', e => { tone = e.detail; wake(); });
// Waits for the pixel font, but never long: after a moment it types in the device's own monospace font.
const ready = () => { if (fontsOk) return; fontsOk = true; size(); wake(); }; document.fonts.ready.then(ready, ready); setTimeout(ready, 3000);
})();
