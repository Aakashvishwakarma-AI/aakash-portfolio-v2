// Play with the name: a drop of liquid glass follows the cursor over it. It bends the letters underneath, stretches when it moves
// fast, trails smaller drops that melt back in, and splashes apart on a click.
(() => {
const home = document.querySelector('.home'), h1 = document.querySelector('.name'), role = document.querySelector('.role'), flag = role.querySelector('.flag'), root = document.documentElement; if (!home || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return; cv.className = 'name-glass'; cv.setAttribute('aria-hidden', 'true');
const PAD = 110, N = 7, clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, pr = gl.createProgram();
for (const [k, s] of [[gl.VERTEX_SHADER, `uniform vec2 view; out vec2 p; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = c*view; gl_Position = vec4(c.x*2. - 1., 1. - c.y*2., 0, 1); }`],
[gl.FRAGMENT_SHADER, `in vec2 p; out vec4 o; uniform sampler2D word, flag; uniform vec4 fr; uniform vec2 view; uniform vec3 b[${N}], ink, paper; uniform vec4 pull; uniform float px, n, R;
float melt(float a, float c, float k){ float h = max(k - abs(a - c), 0.)/k; return min(a, c) - h*h*k*.25; }
float drop(vec2 q){ vec2 v = q - b[0].xy; float along = dot(v, pull.xy); v += pull.xy*along*(1./pull.z - 1.); vec2 s = vec2(-pull.y, pull.x); v += s*dot(v, s)*(pull.z - 1.)*.55; float d = length(v) - b[0].z; for (int i = 1; i < ${N}; i++) if (b[i].z > .5) d = melt(d, length(q - b[i].xy) - b[i].z, R*.62); return d; }
void over(vec3 c, float a){ o = vec4(c*a, a) + o*(1. - a); }
void main(){
  float d = drop(p); o = vec4(0); if (d > R*.6 || b[0].z < 1.) { return; }
  float in1 = clamp(.5 - d/px, 0., 1.); over(vec3(.05, .05, .14), (1. - in1)*mix(.15, .4, n)*exp(-max(drop(p - vec2(0., R*.13)), 0.)/(R*.13)));
  if (in1 > 0.) {
    vec2 e = vec2(1., 0.), g = vec2(drop(p + e) - drop(p - e), drop(p + e.yx) - drop(p - e.yx)); g /= max(length(g), 1e-4); float t = clamp(-d/(R*.72), 0., 1.), rim = 1. - t;
    // Thick at the edge, almost flat in the middle: letters swell a little in the centre and fold round the border.
    float bend = R*(.62*rim*rim*rim + .10*rim); vec3 w, fc = vec3(0), fa = vec3(0); for (int i = 0; i < 3; i++) { float f = 1. + (float(i) - 1.)*.16*(.25 + rim); vec2 at = p - g*bend*f; w[i] = texture(word, at/view).a; vec2 q = (at - fr.xy)/fr.zw; if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) { vec4 s = texture(flag, q); fc[i] = s[i]; fa[i] = s.a; } }
    vec3 c = mix(mix(paper, ink, w), fc, fa); c = mix(c, mix(vec3(1.), vec3(.62, .68, .95), n), mix(.10, .09, n)*(.4 + rim));
    float hl = dot(g, normalize(vec2(-.5, -1.))), a = pow(abs(hl), 2.4)*(hl > 0. ? 1. : .75);
    c += mix(-.10, .05, n)*pow(rim, 5.)*(1. - a);                                                      // shade round the edge gives it a body
    vec3 rainbow = .5 + .5*cos(6.283*(vec3(.0, .33, .67) + atan(g.y, g.x)*.32 + rim*.5)); c = mix(c, rainbow, pow(rim, 4.)*mix(.20, .26, n)*(1. - .5*a));
    c = mix(c, vec3(1.), clamp(pow(rim, 7.)*(.15 + .85*a)*mix(.95, .6, n) + smoothstep(2.1, .5, abs(d + 1.7))*(.22 + .78*a)*mix(.9, .75, n), 0., 1.));
    vec2 s = (p - b[0].xy)/R - vec2(-.30, -.44); c = mix(c, vec3(1.), .55*smoothstep(.17, .0, length(s*vec2(.75, 1.5)))*smoothstep(R*.3, R*.6, b[0].z));
    over(clamp(c, 0., 1.), in1); over(vec3(.1, .1, .3), smoothstep(px*1.2, 0., abs(d))*mix(.16, .1, n));
  }
}`]]) { const s1 = gl.createShader(k); gl.shaderSource(s1, '#version 300 es\nprecision highp float; ' + s); gl.compileShader(s1); if (!gl.getShaderParameter(s1, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s1)); gl.attachShader(pr, s1); }
gl.linkProgram(pr); gl.useProgram(pr); const U = Object.fromEntries(['view', 'b', 'ink', 'paper', 'pull', 'px', 'n', 'R', 'flag', 'fr'].map(k => [k, gl.getUniformLocation(pr, k)])); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

let w = 0, h = 0, dpr = 1, R = 60, ready = false, raf = 0, last = 0, t = 0, over = false, tone = root.classList.contains('night') ? 1 : 0, mx = 0, my = 0, tex = gl.createTexture(), ftex = gl.createTexture(), size = 0, sv = 0, zones = [], small = 0, fit = 1;
const drops = Array.from({ length: N }, (_, i) => ({ x: 0, y: 0, vx: 0, vy: 0, r: i ? [0, .46, .36, .28, .24, .20, .17][i] : 1, k: i ? [0, 95, 62, 44, 70, 52, 38][i] : 260 })), buf = new Float32Array(N*3);
// A copy of the name, letter for letter where the page has it, for the glass to bend.
function measure() {
  const a = h1.offsetLeft - PAD, y0 = h1.offsetTop - PAD, cs = getComputedStyle(h1), f = parseFloat(cs.fontSize); let right = 0; const box = h1.getBoundingClientRect(), words = [...h1.children].map(s => { const r = s.getBoundingClientRect(); right = Math.max(right, r.right - box.left); return { t: s.textContent, x: r.left - box.left + PAD, y: r.top - box.top + PAD, h: r.height }; });
  // The subline sits under the name; its place is read without the slide-in it may still be doing.
  const rb = role.getBoundingClientRect(), ox = role.offsetLeft - h1.offsetLeft + PAD - rb.left, oy = role.offsetTop - h1.offsetTop + PAD - rb.top, sr = role.firstChild.getBoundingClientRect(), fb = flag.getBoundingClientRect(), rs = getComputedStyle(role);
  right = Math.max(right, fb.right + ox - PAD); small = role.offsetTop - h1.offsetTop + PAD; zones = [[PAD, PAD, right + PAD, PAD + h1.offsetHeight], [sr.left + ox, small, fb.right + ox, small + role.offsetHeight]]; zones[0][2] = Math.max(...words.map((s, i) => s.x + h1.children[i].getBoundingClientRect().width));
  w = Math.ceil(right + PAD*2); h = Math.ceil(small + role.offsetHeight + PAD); dpr = Math.min(devicePixelRatio || 1, 2); R = Math.max(34, Math.min(f*.62, 92)); cv.width = Math.round(w*dpr); cv.height = Math.round(h*dpr); cv.style.cssText = `left:${a}px;top:${y0}px;width:${w}px;height:${h}px`;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = cv.width; c.height = cv.height; x.scale(dpr, dpr); x.font = `${cs.fontWeight} ${f}px ${cs.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing;
  for (const s of words) { const m = x.measureText(s.t), up = m.fontBoundingBoxAscent, dn = m.fontBoundingBoxDescent; x.fillText(s.t, s.x, s.y + (s.h - up - dn)/2 + up); }
  x.font = `${rs.fontWeight} ${rs.fontSize} ${rs.fontFamily}`; if ('letterSpacing' in x) x.letterSpacing = rs.letterSpacing; { const m = x.measureText(role.firstChild.textContent), up = m.fontBoundingBoxAscent; x.fillText(role.firstChild.textContent, sr.left + ox, sr.top + oy + (sr.height - up - m.fontBoundingBoxDescent)/2 + up); }
  gl.uniform4f(U.fr, fb.left + ox, fb.top + oy, fb.width, fb.height); gl.uniform1i(U.flag, 1); const fc = document.createElement('canvas'); fc.width = 288; fc.height = 192; if (flag.complete && flag.naturalWidth) fc.getContext('2d').drawImage(flag, 0, 0, 288, 192);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, ftex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fc); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
function draw() {
  const d = drops[0], v = Math.hypot(d.vx, d.vy), st = 1 + Math.min(.38, v/3600), night = tone; drops.forEach((q, i) => { const wob = i ? 0 : Math.sin(t*3.1)*.018; buf.set([q.x, q.y, Math.max(0, q.r*R*fit*size*(1 + wob))], i*3); });
  gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.view, w, h); gl.uniform3fv(U.b, buf); const m = (a, b) => a.map((x, i) => (x + (b[i] - x)*night)/255);
  gl.uniform3f(U.ink, ...m([11, 11, 11], [244, 244, 247])); gl.uniform3f(U.paper, ...m([255, 255, 255], [12, 13, 17])); gl.uniform4f(U.pull, v > 1 ? d.vx/v : 1, v > 1 ? d.vy/v : 0, st, 0); gl.uniform1f(U.px, 1/dpr); gl.uniform1f(U.n, night); gl.uniform1f(U.R, R*fit); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
function frame(now) {
  raf = 0; let dt = Math.min(last ? now - last : 16, 40)/1000; last = now; t += dt;
  for (; dt > 0; dt -= .004) { const s = Math.min(dt, .004); sv += (((over ? 1 : 0) - size)*(over ? 170 : 210) - (over ? 17 : 27)*sv)*s; size += sv*s; fit += ((my > small - 4 ? Math.max(.5, 30/R) : 1) - fit)*Math.min(1, s*9);
    drops.forEach((q, i) => { const a = i ? drops[0] : null, ang = t*(.7 + i*.13) + i*2.1, tx = a ? a.x + Math.cos(ang)*R*.42 : mx, ty = a ? a.y + Math.sin(ang)*R*.42 : my, c = i ? 9.5 : 25; q.vx += ((tx - q.x)*q.k - c*q.vx)*s; q.vy += ((ty - q.y)*q.k - c*q.vy)*s; q.x += q.vx*s; q.y += q.vy*s; }); }
  if (!over && size < .02) { size = 0; sv = 0; last = 0; gl.clear(gl.COLOR_BUFFER_BIT); return; } draw(); wake();
}
const wake = () => { raf ||= requestAnimationFrame(frame); };
function at(e) {
  if (!ready) return; const r = h1.getBoundingClientRect(), x = e.clientX - r.left + PAD, y = e.clientY - r.top + PAD, pad = R*.35, was = over;
  over = e.type !== 'pointerleave' && !document.hidden && scrollY < innerHeight*.4 && !e.target.closest?.('.bar,.switch') && zones.some(z => x > z[0] - pad && x < z[2] + pad && y > z[1] - pad && y < z[3] + pad*.7); if (!over) { if (was) wake(); return; }
  mx = x; my = y; if (!was && size < .05) for (const q of drops) { q.x = x; q.y = y; q.vx = q.vy = 0; } wake();
}
addEventListener('pointermove', e => { if (e.pointerType !== 'touch') at(e); }, { passive: true }); root.addEventListener('pointerleave', at); addEventListener('blur', () => { over = false; });
addEventListener('pointerdown', e => { at(e); if (!over) return; drops.forEach((q, i) => { if (!i) { sv -= 5; return; } const a = i/(N - 1)*6.283 + t, f = R*(17 + i*1.6); q.vx += Math.cos(a)*f; q.vy += Math.sin(a)*f; }); if (e.pointerType === 'touch') setTimeout(() => { over = false; }, 1100); }, { passive: true });
addEventListener('scroll', () => { if (over && scrollY > innerHeight*.4) over = false; }, { passive: true }); addEventListener('tone', e => { tone = e.detail; });
const start = () => { if (ready) return; ready = true; measure(); home.append(cv); let q; new ResizeObserver(() => { clearTimeout(q); q = setTimeout(measure, 120); }).observe(h1); document.fonts.ready.then(measure); if (!flag.complete) flag.addEventListener('load', measure, { once: true });
  // Warm up the graphics card off to the side, so the first touch is smooth.
  size = .5; draw(); size = 0; gl.clear(gl.COLOR_BUFFER_BIT); };
cv.addEventListener('webglcontextlost', () => { ready = false; cv.remove(); }); addEventListener('siteopen', e => { if (!e.detail) setTimeout(start, 300); }, { once: true }); addEventListener('namedone', () => setTimeout(start, 300), { once: true });
})();
