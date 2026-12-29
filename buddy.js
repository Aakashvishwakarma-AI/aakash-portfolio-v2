// The little green fellow who lives in the hero. He sleeps on the name, wakes when the cursor moves, trots after it, and gets
// curious when it stops. He is a small 3D model built from soft shapes that melt together, posed by a simple skeleton.
// States: sleeping, waking, walking, idle, reaction (and returning, when he has been left alone and goes back to bed).
(() => {
const home = document.querySelector('.home'), h1 = document.querySelector('.name'), root = document.documentElement; if (!home || !h1) return;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, box = document.createElement('div'), cv = document.createElement('canvas'); box.className = 'buddy'; box.setAttribute('aria-hidden', 'true');
const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return; box.append(cv); box.insertAdjacentHTML('beforeend', '<span class="ouch">Ouch!</span><span class="say">Tap to make my day</span><span class="dz"><i>✦</i><i>✦</i><i>✦</i></span><span class="zz"><i>z</i><i>z</i><i>Z</i></span><span class="hm">?</span><span class="nt"><i>♪</i><i>♫</i><i>♪</i></span>');
const TAU = Math.PI*2, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, mix = (a, b, k) => a + (b - a)*k, smooth = x => (x = clamp(x), x*x*(3 - 2*x)), bump = (t, a, b, f = .25) => smooth((t - a)/f)*(1 - smooth((t - b)/f));

// ---------- Drawing ----------
const BW = 11.6, BH = 13.6, FOOT = 1.5, N = 13, pr = gl.createProgram();   // the picture, in body units: he is 7.7 tall
for (const [k, s] of [[gl.VERTEX_SHADER, `out vec2 p; void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1); p = vec2((c.x - .5)*${BW.toFixed(1)}, c.y*${BH.toFixed(1)} - ${FOOT.toFixed(1)}); gl_Position = vec4(c*2. - 1., 0, 1); }`],
[gl.FRAGMENT_SHADER, `in vec2 p; out vec4 o; uniform vec4 A[${N}], B[${N}], cupP; uniform vec3 hp, gaze, mouth, brow, lid; uniform mat3 hr, cupR; uniform float px, n, sh, ctype, hpk;
float cap(vec3 p, vec4 a, vec4 b){ vec3 q = p - a.xyz, d = b.xyz - a.xyz; float h = clamp(dot(q, d)/max(dot(d, d), 1e-5), 0., 1.); return length(q - d*h) - mix(a.w, b.w, h*h*(3. - 2.*h)); }
float ell(vec3 p, vec3 r){ float a = length(p/r), b = length(p/(r*r)); return a*(a - 1.)/max(b, 1e-4); }
float melt(float a, float b, float k){ float h = max(k - abs(a - b), 0.)/k; return min(a, b) - h*h*k*.25; }
float eyeR(){ return .43*lid.z; } vec3 eyeC(float s){ return vec3(.64*s, 2.07, 1.20); }
float skin, eye, dark, hood, wht, cupd, pant, hair, shoe;
float cup(vec3 p){ if (cupP.w < .02) return 9.; vec3 q = cupR*(p - cupP.xyz)/cupP.w;
  if (ctype < 1.5) return (ell(q - vec3(0, .25, 0), vec3(.42, .26, .3)))*cupP.w;
  float d = max(length(q.xz) - .26, abs(q.y - .5) - .5) - .02; d = min(d, max(length(q.xz) - .2, abs(q.y - 1.02) - .03)); return d*cupP.w; }
float map(vec3 p){
  float d = cap(p, A[0], B[0]); for (int i = 1; i < 5; i++) d = melt(d, cap(p, A[i], B[i]), i < 3 ? .34 : .16); for (int i = 5; i < 7; i++) d = melt(d, cap(p, A[i], B[i]), .16); float arm = 9.; for (int i = 7; i < ${N}; i++) arm = melt(arm, cap(p, A[i], B[i]), .1);
  d = melt(d, arm, .05); vec3 q = hr*(p - hp); eye = dark = wht = 9.; float far = length(q - vec3(0, 2.1, .3)) - 3.1;
  vec3 ax = normalize(B[0].xyz - A[0].xyz), bk = vec3(0, 0, -1)*hr; float hd = cap(p, vec4(A[0].xyz, A[0].w + .09), vec4(B[0].xyz, B[0].w + .16));
  for (int i = 5; i < 7; i++) hd = melt(hd, cap(p, vec4(A[i].xyz, A[i].w + .07), vec4(B[i].xyz, B[i].w + .06)), .16);
  for (int i = 7; i < 9; i++) hd = melt(hd, cap(p, vec4(A[i].xyz, A[i].w + .06), vec4(mix(A[i].xyz, B[i].xyz, .7), B[i].w + .08)), .1);
  vec3 q0 = p - B[0].xyz; float al = dot(q0, ax); hd = melt(hd, length(vec2(length(q0 - ax*al) - .58, al + .02)) - .22, .14); hd = melt(hd, length(q0 - bk*.5 + ax*.1) - .45, .2);
  float pd = min(cap(p, vec4(A[1].xyz, A[1].w + .11), vec4(mix(A[1].xyz, B[1].xyz, .96), B[1].w + .17)), cap(p, vec4(A[2].xyz, A[2].w + .11), vec4(mix(A[2].xyz, B[2].xyz, .96), B[2].w + .17)));
  pd = melt(pd, cap(p, vec4(A[0].xyz - ax*.12, A[0].w - .02), vec4(A[0].xyz + ax*.22, A[0].w - .02)), .22); d = melt(d, pd, .04); pant = pd;
  float sd = 9.; for (int i = 3; i < 5; i++) { vec3 up = vec3(0, .06, 0); sd = min(sd, melt(cap(p, vec4(A[i].xyz + up, A[i].w + .07), vec4(B[i].xyz + up*.5, B[i].w + .06)), cap(p, vec4(A[i].xyz - up*1.2, A[i].w + .09), vec4(B[i].xyz - up*1.5, B[i].w + .08)), .06)); } d = melt(d, sd, .03); shoe = sd;
  d = melt(d, hd, .04); hood = hd; cupd = cup(p);
  if (far > .6) { skin = melt(d, far + .4, .1); hair = 9.; return min(min(d, far), cupd); }                                    // far from the head: skip its details
  float h = melt(ell(q - vec3(0, 1.42, 0), vec3(1.86, 1.32, 1.62)), ell(q - vec3(0, 2.2, -.05), vec3(1.66, 1.28, 1.52)), .5); h = melt(h, cap(q, vec4(0, -.35, 0, .56), vec4(0, .7, 0, .62)), .62);
  float a = cap(q, vec4(1., 3.0, .45, .52), vec4(-.75, 3.14, .85, .50)); a = melt(a, cap(q, vec4(-.75, 3.12, .85, .47), vec4(-2.12, 2.52, .80, .15)), .2);
  float b = melt(cap(q, vec4(.5, 3.2, -.1, .52), vec4(-.62, 3.55, .15, .34)), cap(q, vec4(-.62, 3.55, .15, .33), vec4(-1.32, 3.62, .22, .19)), .15);
  float c = melt(cap(q, vec4(.45, 3.1, 1.0, .36), vec4(-.08, 2.72, 1.62, .13)), cap(q, vec4(.9, 3.0, .8, .36), vec4(1.52, 2.62, .92, .16)), .1);
  a = melt(melt(a, b, .12), c, .13); a = melt(a, ell(q - vec3(0, 2.75, -.5), vec3(1.6, .95, 1.25)), .3); hair = a; h = melt(h, a, .1); skin = melt(d, h, .42);
  vec3 m = vec3(abs(q.x), q.yz); eye = length(m - eyeC(1.)) - eyeR(); float s = sign(q.x), up = s < 0. ? brow.x : brow.y;
  dark = cap(m, vec4(.36, 2.68 + up - brow.z, 1.50, .06), vec4(.98, 2.70 + up + brow.z*.3, 1.32, .075));
  vec3 g = m - vec3(1.06, 2.12, 1.92); dark = min(dark, length(vec2(length(g.xy) - .90, g.z)) - .062); dark = min(dark, cap(m, vec4(0, 2.30, 1.98, .062), vec4(.2, 2.22, 1.93, .055))); dark = min(dark, cap(m, vec4(1.95, 2.2, 1.88, .05), vec4(1.76, 2.2, .1, .05)));
  if (hpk > .02) { vec3 c0 = vec3(0, 1.6, .1), hq = (q - c0)/hpk + c0, hm = vec3(abs(hq.x), hq.yz); float band = max(length(vec2(length(hq.xy - vec3(0, 1.55, 0).xy) - 2.02, hq.z - .1)) - .12, 1.55 - hq.y);
    float cups = cap(hm, vec4(1.80, 1.45, .15, .46), vec4(2.12, 1.45, .15, .42)); wht = melt(band, cups, .12)*hpk; }                    // headphones
  return min(min(skin, cupd), min(min(eye, dark), wht));
}
vec3 lin(vec3 c){ return c*c*(c*.3 + .7); }
void main(){
  const float TILT = .17; vec3 rd = vec3(0, -sin(TILT), -cos(TILT)), up = vec3(0, cos(TILT), -sin(TILT)), ro = vec3(p.x, 0, 0) + up*p.y - rd*12.; o = vec4(0);
  // Soft shadow where he meets the floor.
  vec3 f = ro - rd*(ro.y/rd.y); float s = 0.; for (int i = 3; i < 5; i++) { vec2 e = f.xz - (A[i].xz + B[i].xz)*.5; s = max(s, .62*exp(-dot(e, e)*1.25)*exp(-max(A[i].y - .3, 0.)*1.1)); } { vec2 e = (f.xz - A[0].xz)*vec2(.62, .8); s = max(s, .26*exp(-dot(e, e)*.75)); } o = vec4(vec3(.04, .03, .03)*s*sh, s*sh)*mix(.62, 1., n);
  float t = 5., d = 1., near = 9., nt = 0.; bool hit = false; for (int i = 0; i < 64; i++) { d = map(ro + rd*t); if (d < near) { near = d; nt = t; } if (d < .006) { hit = true; break; } t += d*.92; if (t > 20.) break; }
  float a = hit ? 1. : clamp(1. - near/px, 0., 1.); vec3 c = vec3(0); if (!hit) t = nt;
  vec3 O = hr*(ro - hp), D = hr*rd;
  if (a > 0.) {
    vec3 P = ro + rd*t; vec2 e = vec2(1., -1.)*.012; vec3 nn = normalize(e.xyy*map(P + e.xyy) + e.yyx*map(P + e.yyx) + e.yxy*map(P + e.yxy) + e.xxx*map(P + e.xxx)); map(P); float sk = skin, ey = eye, dk = dark, hd = hood, wh = wht, cu = cupd, pa = pant, hh = hair, so = shoe; vec3 q = hr*(P - hp);
    vec3 key = normalize(vec3(-.5, .95, .75)); float ndl = dot(nn, key), fr = pow(1. - max(dot(nn, -rd), 0.), 3.), occ = 1.; for (int i = 1; i < 4; i++) { float h = float(i)*.16; occ -= (h - map(P + nn*h))*(.85/float(i)); } occ = clamp(occ, .25, 1.);
    float shade = 1.; { float u = .12; for (int i = 0; i < 9; i++) { float h = map(P + nn*.03 + key*u); shade = min(shade, .5 + .5*h/(.16*u + .04)); u += clamp(h, .12, .6); if (shade < 0. || u > 4.) break; } shade = smoothstep(0., 1., clamp(shade, 0., 1.)); }
    vec3 hv = normalize(key - rd); float wrap = clamp((ndl + .45)/1.45, 0., 1.), lit = wrap*mix(.42, 1., shade), sky = .5 + .5*nn.y; float mn = min(min(sk, ey), min(min(dk, wh), cu)); bool isEye = ey <= mn, isDark = dk <= mn && !isEye, isW = wh <= mn && !isEye && !isDark, isCup = cu <= mn && !isEye && !isDark && !isW, isHood = !isEye && !isDark && !isW && !isCup && hd < sk + .012, isPant = !isEye && !isDark && !isW && !isCup && !isHood && pa < sk + .012, isHair = !isEye && !isDark && !isW && !isCup && !isHood && !isPant && hh < sk + .006, isShoe = !isEye && !isDark && !isW && !isCup && !isHood && !isPant && !isHair && so < sk + .01;
    vec3 base = vec3(.714, .509, .431), body = mix(vec3(.17, .09, .075), base*1.28, lit)*occ + vec3(.10, .09, .09)*sky*occ + vec3(.08, .05, .04)*max(-nn.y, 0.); body += vec3(1., .95, .9)*(pow(max(dot(nn, hv), 0.), 26.)*.20*shade + pow(max(dot(nn, hv), 0.), 5.)*.055); 
    vec3 back = normalize(vec3(.8, .35, -.55)); body += mix(vec3(1., .88, .82), vec3(.6, .6, 1.), n)*fr*(.22 + .75*max(dot(nn, back), 0.) + .3*max(dot(nn, back*vec3(-1, 1, 1)), 0.))*occ; c = body;
    if (isHood) {                                                                                         // black hoodie with two drawstrings
      vec3 ax = normalize(B[0].xyz - A[0].xyz), fw = normalize(vec3(0, 0, 1)*hr), sd = normalize(cross(ax, fw)); vec3 r0 = P - B[0].xyz; float lx = dot(r0, sd), ly = dot(r0, ax), lz = dot(r0, fw);
      vec3 hb = vec3(.022, .022, .026); float ds = smoothstep(.035, .012, abs(abs(lx) - .24 - ly*.03))*step(ly, -.2)*step(-1.05, ly)*step(.25, lz); hb = mix(hb, vec3(.33), ds);
      hb *= 1. - .4*smoothstep(.05, .0, abs(fract(lx*9.) - .5) - .38)*smoothstep(-1.7, -1.85, ly);
      c = hb*(mix(.2, 1.15, lit)*occ + vec3(.12, .13, .15)*sky*occ*.55) + vec3(1.)*pow(max(dot(nn, hv), 0.), 8.)*.03 + mix(vec3(.9, .95, 1.), vec3(.5, .62, 1.), n)*fr*(.12 + .6*max(dot(nn, back), 0.) + .25*max(dot(nn, back*vec3(-1, 1, 1)), 0.))*occ*.8; }
    else if (isPant) {                                                                                    // baggy white jeans: soft folds stacked at the ankles, a seam down the side
      float fy = min(P.y - B[1].y, P.y - B[2].y), fold = smoothstep(1.1, .2, fy)*(.5 + .5*sin(P.y*16. + P.x*4.)), weave = .92 + .08*fract(sin(dot(floor(P*70.), vec3(12.9, 78.2, 37.7)))*4.4e4);
      vec3 pb = vec3(.80, .80, .77)*weave*(1. - .22*fold); c = pb*(mix(.32, 1.06, lit)*occ + vec3(.10, .11, .12)*sky*occ) + vec3(.9)*pow(max(dot(nn, hv), 0.), 10.)*.05*shade + mix(vec3(.6, .65, .7), vec3(.45, .55, 1.), n)*fr*.35*occ; }
    else if (isW) { vec3 hq = (q - vec3(0, 1.6, .1))/max(hpk, .01); float ring = smoothstep(.04, .0, abs(length(hq.yz - vec2(-.15, .05)) - .26))*step(.45, abs(hq.x)); c = vec3(.03)*(.4 + .7*lit) + vec3(.35)*pow(max(dot(nn, hv), 0.), 24.)*shade + fr*.08; c = mix(c, vec3(.75, .76, .8)*(.5 + .6*lit), ring); }
    else if (isShoe) {                                                                                    // casual white sneakers: grey sole, dark laces, a stripe on the side
      int i = distance(P, (A[3].xyz + B[3].xyz)*.5) < distance(P, (A[4].xyz + B[4].xyz)*.5) ? 3 : 4; vec3 ax = B[i].xyz - A[i].xyz; float h = clamp(dot(P - A[i].xyz, ax)/dot(ax, ax), 0., 1.); vec3 c0 = A[i].xyz + ax*h; float yy = P.y - c0.y; vec3 sd = normalize(cross(ax, vec3(0, 1, 0))); float lat = dot(P - c0, sd);
      vec3 sb = vec3(.86, .86, .84); sb = mix(sb, vec3(.55, .56, .58), smoothstep(-.12, -.16, yy)); sb = mix(sb, vec3(.08, .09, .12), smoothstep(.05, .03, abs(lat))*smoothstep(.12, .17, yy)*smoothstep(.15, .25, h)*smoothstep(.75, .6, h));
      sb = mix(sb, vec3(.16, .2, .32), smoothstep(.025, .0, abs(yy + .01 - (h - .5)*.12))*smoothstep(.2, .3, abs(lat))*smoothstep(.1, .25, h)*smoothstep(.85, .7, h));
      c = sb*(mix(.3, 1.08, lit)*occ + vec3(.1, .1, .11)*sky*occ) + vec3(1.)*pow(max(dot(nn, hv), 0.), 20.)*.12*shade + mix(vec3(.6, .65, .7), vec3(.45, .55, 1.), n)*fr*.3*occ; }
    else if (isHair) { float st = .85 + .15*sin(q.x*14. + q.z*9. + q.y*3.); c = vec3(.115, .042, .015)*st*(mix(.25, 1.25, lit)*occ + vec3(.10, .07, .06)*sky*occ) + vec3(.9, .75, .6)*pow(max(dot(nn, hv), 0.), 18.)*.12*shade + mix(vec3(.55, .4, .3), vec3(.4, .45, .9), n)*fr*.35*occ; }
    else if (isCup && ctype < 1.5) c = vec3(.03)*(.4 + .7*lit) + vec3(.3)*pow(max(dot(nn, hv), 0.), 24.)*shade;
    else if (isCup && ctype > 1.5) { vec3 cq = cupR*(P - cupP.xyz)/max(cupP.w, .01); float band = step(.28, cq.y)*step(cq.y, .74); vec3 b3 = mix(vec3(.62, .63, .66), vec3(.55, .02, .03), band); float wv = smoothstep(.03, .0, abs(cq.y - .5 - .08*sin(atan(cq.x, cq.z)*2.)))*band; b3 = mix(b3, vec3(.9), wv);
      c = b3*(mix(.25, 1.1, lit)*occ + vec3(.1)*sky) + vec3(1.)*pow(max(dot(nn, hv), 0.), 40.)*(band > .5 ? .25 : .9)*shade + fr*.2; }
    else if (isCup) { vec3 cq = cupR*(P - cupP.xyz)/max(cupP.w, .01); vec3 b2 = vec3(.9, .89, .86); b2 = mix(b2, vec3(.48, .30, .15), step(.18, cq.y)*step(cq.y, .43)); float lg = length(vec2(atan(cq.x, cq.z)*.18, cq.y - .305)); b2 = mix(b2, vec3(.02, .38, .22), smoothstep(.07, .06, lg)*step(0., cq.z)); b2 = mix(b2, vec3(.9), smoothstep(.035, .03, abs(lg - .045))*step(0., cq.z)*smoothstep(.07, .06, lg));
      c = b2*(mix(.3, 1.1, lit)*occ + vec3(.1)*sky) + vec3(.5)*pow(max(dot(nn, hv), 0.), 30.)*shade + fr*.1; }
    else if (isDark) c = vec3(.012) + vec3(.25)*pow(max(dot(nn, hv), 0.), 30.) + fr*.05;
    else if (isEye) {
      vec3 v = normalize(q - eyeC(sign(q.x))); vec3 w = vec3(.86, .88, .90)*(.45 + .55*wrap)*mix(.7, 1., occ); float r = length(v - normalize(gaze)); vec3 iris = mix(vec3(.03, .36, .62), vec3(.01, .10, .24), smoothstep(.30, .56, r)); iris *= .8 + .5*smoothstep(.2, -.5, v.y - gaze.y);
      c = mix(w, iris, smoothstep(.60, .54, r)); c = mix(c, vec3(.004), smoothstep(.31, .26, r)); c = mix(c, vec3(1.), smoothstep(.17, .11, length(v - normalize(gaze + vec3(-.20, .24, 0.)))));
      float L = lid.x, y = v.y + v.x*v.x*.25*lid.y, over = smoothstep(L - .05, L + .05, y); c = mix(c, body, over); c *= 1. - .35*smoothstep(.30, .0, L - y)*(1. - over); c = mix(c, body, lid.y); c = mix(c, vec3(.28, .12, .09), smoothstep(.11, .05, abs(y - L))*mix(.55, 1., lid.y)); }
    else if (q.z > .4 && q.y < 1.75) {                                                                    // mouth
      float x = q.x/mouth.x, y0 = .98 + mouth.y*x*x, lo = y0 - mouth.z*max(1. - x*x, 0.), e2 = .035; float edge = smoothstep(1.06, .96, abs(x)), line = smoothstep(.075, .03, abs(q.y - y0)), in1 = smoothstep(y0 + e2, y0 - e2, q.y)*smoothstep(lo - e2, lo + e2, q.y);
      vec3 inner = mix(vec3(.10, .008, .01), vec3(.62, .10, .10), smoothstep(.10, -.02, q.y - lo - mouth.z*.28)); inner = mix(inner, vec3(.85), smoothstep(y0 - .13, y0 - .09, q.y)*smoothstep(.12, .2, mouth.z)*step(mouth.y, 5.)); c = mix(c, inner, in1*edge*step(.03, mouth.z)); c = mix(c, vec3(.28, .12, .09), max(line, smoothstep(.06, .02, abs(q.y - lo))*step(.03, mouth.z))*edge*.9); }
  }
  c = pow(clamp(c, 0., 1.), vec3(1./2.2)); o = vec4(c*a, a) + o*(1. - a);
  // Glasses: two thin lenses with a slanting reflection.
  if (abs(D.z) > .02) { float g = (1.92 - O.z)/D.z; if (g < t + (a > 0. ? 0. : 99.)) { vec3 q = O + D*g; vec2 l = vec2(abs(q.x) - 1.06, q.y - 2.12); float r = length(l), in1 = smoothstep(.90, .87, r); float st = q.x*.75 + q.y; float streak = smoothstep(.0, .05, st - 2.25)*smoothstep(.62, .57, st - 2.25) + smoothstep(.0, .05, st - 2.98)*smoothstep(.16, .11, st - 2.98); float w = in1*(.07 + .20*streak + .16*smoothstep(.55, .9, r)*smoothstep(-.2, .6, l.y)); o = vec4(vec3(w), w) + o*(1. - w); } }
}`]]) { const q = gl.createShader(k); gl.shaderSource(q, '#version 300 es\nprecision highp float; ' + s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(q)); gl.attachShader(pr, q); }
gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return; gl.useProgram(pr); const U = Object.fromEntries(['A', 'B', 'hp', 'hr', 'gaze', 'mouth', 'brow', 'lid', 'px', 'n', 'sh', 'cupP', 'cupR', 'ctype', 'hpk'].map(k => [k, gl.getUniformLocation(pr, k)]));

// ---------- Skeleton ----------
const rx = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, c, -s, 0, s, c]; }, ry = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 1, 0, -s, 0, c]; }, rz = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, s, c, 0, 0, 0, 1]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mm = (a, b) => { const o = Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r*3 + c] = a[r*3]*b[c] + a[r*3 + 1]*b[3 + c] + a[r*3 + 2]*b[6 + c]; return o; }, mv = (m, v) => [m[0]*v[0] + m[1]*v[1] + m[2]*v[2], m[3]*v[0] + m[4]*v[1] + m[5]*v[2], m[6]*v[0] + m[7]*v[1] + m[8]*v[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
// Every channel of the pose glides towards its goal, which is what makes one state flow into the next.
const REST = { lie: 0, lean: 0, sway: 0, crouch: 0, hy: 0, hp: 0, hr: 0, lid: .93, shut: 0, eye: 1.04, b1: .05, b2: .05, frown: -.05, mw: .72, mc: .24, mo: .13, gx: 0, gy: 0, lx: -1.42, ly: 1.75, lz: .3, rx: 1.42, ry: 1.75, rz: .3, breath: 1, walk: 0, cup: 0, tilt: 0, tap: 0, sit: 0, phones: 0, sip: 0 }, P = { ...REST }, G = { ...REST };
const RATE = { lie: 7, lid: 22, shut: 22, gx: 14, gy: 14, hy: 8, hp: 8, hr: 7, walk: 9, eye: 14, lx: 13, ly: 13, lz: 13, rx: 13, ry: 13, rz: 13, cup: 9, tilt: 7, tap: 18, sit: 8, phones: 10, sip: 9 }; let yaw = 0, phase = 0, hopY = 0, squash = 0, sqv = 0, T = 0, blink = 2;
const A = new Float32Array(N*4), B = new Float32Array(N*4);
function pose() {
  const w = P.walk, c1 = Math.sin(phase), br = Math.sin(T*(P.lie > .5 ? 1.75 : 2.6))*P.breath, sq = squash, lie = P.lie; let i = 0;
  const W0 = 0, W = ry(yaw*(1 - lie)), L = rz(-lie*1.33*lieDir), R = mm(L, W), pel = [0, mix(1.66, .95, P.sit) - P.crouch - sq*.5 + Math.abs(Math.cos(phase))*.2*w - .1*w, 0], off = add([mix(0, -1.75, lie)*lieDir, mix(0, 1.0 - .0, lie) + hopY, 0], mv(R, [0, 0, 0]));
  // Lying down turns him around his hips, which then rest at their own thickness above the letters.
  const world = v => { const r = mv(R, [v[0], v[1] - pel[1]*lie, v[2]]); return add(r, off); }, put = (a, ra, b, rb) => { A.set([...world(a), ra], i*4); B.set([...world(b), rb], i*4); i++; };
  const tr = mm(rx(P.lean + .07*w), rz(P.sway + c1*.07*w)), chest = v => add(pel, mv(tr, v)), wide = 1 + br*.022 + sq*.16; put(pel, .93*wide, chest([0, 2.02 - sq*.3 + br*.02, 0]), .56*(1 + sq*.1));
  const foot = s => { const ph = phase + (s > 0 ? 0 : Math.PI), z = -Math.cos(ph)*.95*w, y = Math.max(0, Math.sin(ph))*.62*w + (s > 0 ? P.tap : 0); const st = [s*mix(.56, .46, w), .29 + y, z + lie*(s > 0 ? .35 : .75)]; return [mix(st[0], s*.52, P.sit), mix(st[1], -.62 + .12*Math.sin(T*2.4 + s), P.sit), mix(st[2], 1.05, P.sit)]; }, F = [-1, 1].map(foot);
  [-1, 1].forEach((s, k) => put(add(pel, [s*.47, -.42, 0]), .49, add(F[k], [0, .12, -.05]), .34)); [-1, 1].forEach((s, k) => { const toe = Math.max(0, F[k][1] - .3)*.5; put(add(F[k], [0, 0, -.06]), .29, add(F[k], [s*.05, -toe - .02 + lie*.2, .46]), .27); });
  const H = [[P.lx, P.ly + br*.03, P.lz], [P.rx, P.ry + br*.03, P.rz]], up = [], fo = []; [-1, 1].forEach((s, k) => { const S = chest([s*.64, 1.50, .02]), h = H[k].slice(); h[2] += (k ? 1 : -1)*Math.cos(phase)*1.0*w; h[1] += Math.abs(Math.cos(phase))*.25*w; const d = [h[0] - S[0], h[1] - S[1], h[2] - S[2]]; let l = Math.hypot(...d); const LEN = 1.08; if (l > LEN*1.98) { const q = LEN*1.98/l; h.forEach((_, j) => { h[j] = S[j] + d[j]*q; }); l = LEN*1.98; }
    const b = Math.sqrt(Math.max(0, LEN*LEN - l*l/4)), pl = [s*.72, -.45, -.52], e = [0, 1, 2].map(j => (S[j] + h[j])/2 + pl[j]*b), dir = [0, 1, 2].map(j => (h[j] - e[j])/LEN); up.push([S, e]); fo.push([e, h, dir, s]); });
  up.forEach(([a, b]) => put(a, .36, b, .275)); fo.forEach(([a, b]) => put(a, .275, b, .225)); fo.forEach(([, h, d, s]) => put(h, .20, add(h, [d[0]*.30 - s*.24, d[1]*.30 + .1, d[2]*.30 + .16]), .095)); fo.forEach(([, h, d, s]) => put(add(h, [d[0]*.1, d[1]*.1, d[2]*.1]), .22, add(h, [d[0]*.46 + s*.05, d[1]*.46, d[2]*.46]), .125));
  const HR = mm(mm(R, tr), mm(ry(P.hy), mm(rx(P.hp - Math.max(0, P.lean)*.65 + sq*.2), rz(P.hr - c1*.05*w)))), hp = world(chest([0, 2.24 - sq*.35 + br*.02, 0])); { const [, h] = fo[held === 2 ? 0 : 1]; let cp = world(add(h, held === 2 ? [0, -.5, .22] : [0, -.2, .2])); if (held === 2 && P.sip > .01) { const lips = add(hp, mv(HR, [0, .9, 1.45])), ax = mv(mm(R, rx(-P.tilt)), [0, 1, 0]), bot = sub(lips, ax.map(v => v*1.12)); cp = cp.map((v, j) => mix(v, bot[j], P.sip)); } gl.uniform4f(U.cupP, ...cp, (held === 2 ? 1.1 : 1)*P.cup); gl.uniformMatrix3fv(U.cupR, false, mm(R, rx(-P.tilt))); gl.uniform1f(U.ctype, held || 1); gl.uniform1f(U.hpk, P.phones); }
  gl.uniform4fv(U.A, A); gl.uniform4fv(U.B, B); gl.uniform3f(U.hp, ...hp); gl.uniformMatrix3fv(U.hr, false, HR);
  return mv(HR, [0, 2, 0]).map((v, j) => v + hp[j]);
}
let mode = 'hero', host = home, dropV = 0, nod = -9, job = 0, jt = 0, pick = 0, rot = 0, spin = 0, flyV = 0, lieDir = 1, held = 0, seat = [0, 0], canAt = [0, 0], u = 20, w = 0, h = 0, q = 1, X = 0, Y = 0, tone = root.classList.contains('night') ? 1 : 0, ready = false, seen = true, raf = 0, last = 0, bed = [0, 0], floor = 0, top = 0, pop = 0, headAt = [0, 6, 0];
function draw() {
  gl.viewport(0, 0, cv.width, cv.height); headAt = pose(); gl.uniform3f(U.gaze, P.gx, P.gy, 1); gl.uniform3f(U.mouth, P.mw, P.mc, P.mo); gl.uniform3f(U.brow, P.b1, P.b2, P.frown); gl.uniform3f(U.lid, P.lid, P.shut, P.eye); gl.uniform1f(U.px, BW/cv.width*1.1); gl.uniform1f(U.n, tone); gl.uniform1f(U.sh, (state === 'fly' ? 0 : 1)*(1 - P.lie*.75)*(1 - P.sit)*Math.exp(-hopY*.35)*pop); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  if (state !== 'fly' && state !== 'drop') rot = 0; box.style.transformOrigin = `50% ${((BH - FOOT - 3.6)/BH*100).toFixed(1)}%`;
  box.style.transform = `translate3d(${(X - BW*u/2).toFixed(2)}px,${(Y - (BH - FOOT)*u).toFixed(2)}px,0) scale(${pop.toFixed(3)}) rotate(${rot.toFixed(3)}rad)`; box.style.setProperty('--hx', ((BW/2 + headAt[0])*u).toFixed(1) + 'px'); box.style.setProperty('--hy', ((BH - FOOT - headAt[1])*u).toFixed(1) + 'px');
}
function size() {
  const r = host.getBoundingClientRect(); w = r.width; h = r.height; const vh2 = home.getBoundingClientRect().height, narrow = w <= 700, tall = narrow ? clamp(vh2*.135, 84, 118) : clamp(vh2*.19, 110, 190); u = tall/7.7; res();
  if (mode === 'fly') { top = 0; floor = h; return; }
  if (mode === 'about') { top = 9*u; floor = window.ABOUT.floorY(); X = clamp(X, 2.7*u, w - 2.7*u); if (state !== 'drop') Y = Math.min(Y, floor); return; } const bar = document.querySelector('.bar'); top = (bar && bar.offsetHeight ? 24 + 56 : 80) + 8*u;
  // Bed: the flat tops of the last small letters of the name.
  const cs = getComputedStyle(h1), c = document.createElement('canvas').getContext('2d'), span = h1.lastElementChild, a = span.getBoundingClientRect(), hb = h1.getBoundingClientRect(); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = c.measureText('x'), base = h1.offsetTop + (a.top - hb.top) + (a.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)/2 + m.fontBoundingBoxAscent;
  bed = [Math.min(h1.offsetLeft + a.right - hb.left - 4.3*u, w - 5*u), base - m.actualBoundingBoxAscent + .05*u]; floor = Math.min(h1.offsetTop + h1.offsetHeight + 3.4*u, h - 1.2*u);
  { const s0 = h1.firstElementChild.getBoundingClientRect(), b0 = h1.offsetTop + (s0.top - hb.top) + (s0.height - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent)/2 + m.fontBoundingBoxAscent; const tn = h1.firstElementChild.firstChild, at = i => { const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1); const q = rg.getBoundingClientRect(); return h1.offsetLeft + q.left - hb.left + q.width/2; }, top0 = b0 - m.actualBoundingBoxAscent;
  seat = [at(Math.min(4, tn.length - 1)), top0 + .05*u]; canAt = [at(Math.min(3, tn.length - 1)), top0]; placeCan(); } if (state === 'sleeping') [X, Y] = bed; else { X = clamp(X, 2.7*u, w - 2.7*u); Y = clamp(Y, top, h - .8*u); }
}
function res() { const d = clamp((devicePixelRatio || 1)*1.6, 2, 3)*q; cv.width = Math.round(BW*u*d); cv.height = Math.round(BH*u*d); cv.style.width = BW*u + 'px'; cv.style.height = BH*u + 'px'; box.style.setProperty('--u', u + 'px'); }

// ---------- Behaviour ----------
let state = 'sleeping', at = 0, born = 0, mx = 0, my = 0, moved = -9, vx = 0, vy = 0, side = 1, hop = null, turn = 0, act = 0, tx = 0, ty = 0, woke = false;
const set = s => { state = s; at = T; react = 0; box.dataset.state = s; box.classList.remove('ask', 'music', 'dizzy', 'ouchy', 'saying'); };
const leap = (x, y, H, D, then) => { hop = { x0: X, y0: Y, x: clamp(x, 2.7*u, w - 2.7*u), y, H, D, t: 0, then }; vx = vy = 0; };
// Where to stand: beside the cursor, never under it, and always fully inside the hero.
function goal() {
  const gap = 4.3*u; if (Math.abs(X - mx) > u) side = X > mx ? 1 : -1; let s = side; if (mx + s*gap > w - 2.7*u || mx + s*gap < 2.7*u) s = -s; tx = clamp(mx + s*gap, 2.7*u, w - 2.7*u); ty = clamp(my + 3.3*u, top, h - .8*u);
}
function look(k = 1) { const hx = X + headAt[0]*u, hy = Y - headAt[1]*u, a = Math.atan2(mx - hx, 7*u)*k, b = Math.atan2(my - hy, 9*u)*k; G.hy = clamp(a - yaw, -1, 1)*.72; G.hp = clamp(b, -.5, .42)*.6; G.gx = clamp((a - yaw - P.hy)*1.1, -.5, .5); G.gy = clamp(-(b - P.hp)*1.1, -.38, .4); return a; }
function walkTo(dt, x, y, fast) {
  const dx = x - X, dy = y - Y, d = Math.hypot(dx, dy), vmax = Math.min(620, w*.42)*fast, sp = Math.min(d*3.1, vmax), k = 1 - Math.exp(-5.2*dt); vx += ((d ? dx/d*sp : 0) - vx)*k; vy += ((d ? dy/d*sp : 0) - vy)*k; X += vx*dt; Y += vy*dt; X = clamp(X, 2.7*u, w - 2.7*u); Y = clamp(Y, top, h - .8*u);
  const v = Math.hypot(vx, vy), m = clamp(v/(7*u)); if (v > 6) turnTo(Math.atan2(vx/v, .34 + vy/v*.66), dt, 9); phase += dt*Math.min(17, 5 + v/u*.62)*smooth(m*3); G.walk = smooth(m*1.6); G.lean = m*.08 + clamp(v/vmax)*.13; return d;
}
function turnTo(a, dt, r) { let d = (a - yaw)%TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; yaw += d*(1 - Math.exp(-r*dt)); yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); }
const thud = v => { sqv += v; };
function think(dt) {
  Object.assign(G, REST); if (state !== 'reaction' && state !== 'tosit' && state !== 'sitting' && state !== 'sleeping' && state !== 'fall' && P.phones > .02) G.phones = 0; const t = T - at, still = T - moved, near = () => { goal(); return Math.hypot(tx - X, ty - Y); };
  if (hop) { hop.t += dt/hop.D; const k = clamp(hop.t); X = mix(hop.x0, hop.x, k); Y = mix(hop.y0, hop.y, smooth(k)); hopY = hop.H*4*k*(1 - k); G.lx = -2.3; G.rx = 2.3; G.ly = G.ry = 3.6; G.mo = .35; G.b1 = G.b2 = .14; G.eye = 1.08; turnTo((hop.x - hop.x0) > 0 ? .5 : -.5, dt, 8); if (k >= 1) { const f = hop.then; hop = null; hopY = 0; thud(5.5); f(); } }
  else if (state === 'sleeping') {
    Object.assign(G, { lie: 1, shut: 1, lid: -.15, hy: .0, hp: .10, hr: .05, mw: .34, mc: .10, mo: .04 + .07*Math.max(0, Math.sin(T*1.75)), b1: -.03, b2: -.03, frown: 0, lx: -.5, ly: 2.2, lz: 1.55, rx: .95, ry: 3.35, rz: 1.75, breath: 2.4 }); yaw = 0;
    if (woke && T - born > 2.4) set('waking');
  } else if (state === 'waking') {                                                             // eyes open, a stretch and a yawn, then a jump down
    const s = bump(t, .5, 1.25, .3); G.lie = t < .42 ? 1 : 0; G.eye = 1 + .15*bump(t, .08, .42, .1); G.b1 = G.b2 = .16*bump(t, .05, .45, .1); G.lid = t < .1 ? -.15 : mix(.95, .05, s); G.shut = t < .1 ? 1 : s > .9 ? 1 : 0; if (s > .02) { G.lx = mix(REST.lx, -2.5, s); G.rx = -G.lx; G.ly = G.ry = mix(REST.ly, 4.6, s); G.mw = mix(.72, .40, s); G.mo = .55*s; G.mc = .1; G.hp = -.22*s; }
    if (t > .42 && t < .5) thud(.5); turnTo(0, dt, 8); if (t > 1.65) { goal(); G.crouch = .3; if (t > 1.8) leap(X + clamp(tx - X, -3*u, 3*u), floor, 2.2, .52, () => set('walking')); }
  } else if (state === 'walking') {
    goal(); const d = walkTo(dt, tx, ty, 1); look(); if (d < .45*u && Math.hypot(vx, vy) < 2.2*u) set('idle');
  } else if (state === 'idle') {
    walkTo(dt, tx, ty, 1); const a = look(); turnTo(clamp(a*.4, -.5, .5), dt, 6); if (near() > 1.5*u) set('walking'); else if (still > 3 && t > .6) { turn = 1; set('reaction'); }
  } else if (state === 'reaction') {
    // Music break: a hand into the hoodie pocket, out come the headphones, on they go, and he vibes.
    walkTo(dt, tx, ty, 1); turnTo(.15, dt, 4); G.lean = 0; G.walk *= .4;
    const pk = bump(t, .1, .75, .2), lift = bump(t, .75, 1.45, .2); G.rx = mix(mix(REST.rx, .45, pk), 2.0, lift); G.ry = mix(mix(REST.ry, 1.95, pk), 5.2, lift); G.rz = mix(mix(REST.rz, 1.15, pk), .35, lift); if (t > .62 && t < 1.32) { held = 1; G.cup = 1; } else G.cup = 0; if (pk > .2) G.hp = .18*pk;
    if (t > 1.3) G.phones = 1; const music = smooth((t - 1.5)/.5), beat = T*TAU*1.65;
    if (t < 1.5) look(.5); else { const bob = Math.sin(beat); G.hy = .1; G.gx = G.gy = 0; G.hp = (.08*bob - .03)*music; G.hr = .08*Math.sin(beat*.5)*music; G.sway = .06*Math.sin(beat*.5)*music; G.crouch = .06*(.5 + .5*bob)*music; G.tap = .16*Math.max(0, Math.sin(beat))*music; G.shut = 1; G.lid = .05; G.mw = .78; G.mc = .3; G.mo = .14; G.lx = mix(REST.lx, -1.95, music); G.ly = mix(REST.ly, 5.0, music); G.lz = .4; }
    box.classList.toggle('music', music > .5); if (t > 7.5) { set('tosit'); }
  } else if (state === 'tosit') {                                                                 // off to the name, still listening
    G.phones = 1; box.classList.add('music'); const d = walkTo(dt, seat[0], floor, .55); look(.3); if (d < u*.7 && !hop) leap(seat[0], seat[1], 2.4, .6, () => { set('sitting'); vx = vy = 0; });
  } else if (state === 'sitting') {
    // Sits on the letters with his legs dangling, picks up the cola standing there and sips it, then puts it down and dozes off.
    G.sit = 1; G.phones = 1; yaw *= .9; G.walk = 0; const beat = T*TAU*1.65, bob = Math.sin(beat); box.classList.toggle('music', t < 10.5);
    G.lx = -1.25; G.ly = 1.25; G.lz = .5; G.rx = 1.25; G.ry = 1.25; G.rz = .5; G.hp = .05*bob; G.hr = .05*Math.sin(beat*.5); G.mw = .75; G.mc = .28; G.mo = .12;
    const reach = bump(t, .9, 1.7, .25), hold = t > 1.55 && t < 10.6, back = bump(t, 10.3, 11.1, .25); if (hold) { held = 2; G.cup = 1; } else G.cup = 0; setCan(!hold);
    if (reach > 0 || back > 0) { const k = Math.max(reach, back); G.lx = mix(G.lx, -clamp((seat[0] - canAt[0])/u, 1.2, 2.3), k); G.ly = mix(G.ly, .55, k); G.lz = mix(G.lz, .3, k); G.hy = -.35*k; G.gx = -.4*k; G.gy = -.3*k; }
    if (hold && back === 0) { G.lx = -.6; G.ly = 1.55; G.lz = 1.2; G.tilt = .05; const sp = (t - 2)%3.2, up = t > 2 ? smooth((sp - .2)/.5)*(1 - smooth((sp - 1.9)/.5)) : 0; G.lx = mix(G.lx, -.3, up); G.ly = mix(G.ly, 3.75, up); G.lz = mix(G.lz, 1.35, up); G.tilt = mix(G.tilt, .85, up); G.hp = mix(G.hp, -.18, up); G.sip = up; if (up > .6) { G.shut = 1; G.lid = -.1; G.mw = .3; G.mo = 0; G.mc = .02; } }
    else if (t < 1.5) { G.shut = 1; G.lid = .05; }
    if (t > 11) { const y = bump(t, 11, 12, .3); G.mw = .4; G.mo = .5*y; G.lid = mix(.6, 0, y); G.shut = y > .85 ? 1 : 0; }
    if (t > 12.2) { bed = [X, seat[1]]; setCan(true); set('sleeping'); woke = false; born = T; vx = vy = 0; }
  } else if (state === 'fall') {
    // Tapped: he topples over, sees stars, then gets back up and shakes it off.
    G.shut = t < 1.7 ? 1 : 0; G.lid = .1; G.mw = .4; G.mo = .35; G.mc = -.05; G.b1 = G.b2 = .18; G.lx = -2.1; G.rx = 2.1; G.ly = G.ry = 2.6; G.lz = G.rz = .6; box.classList.toggle('dizzy', t > .35 && t < 1.9); box.classList.toggle('ouchy', t > .3 && t < 1.5);
    if (t > 1.9) { const sh = bump(t, 2.2, 2.9, .15); G.hy = .35*Math.sin(t*22)*sh; G.shut = 0; G.mo = .2; }
    if (t > 3.0) { lieDir = 1; if (mode === 'about') set(window.ABOUT.logos().some(l => l.st !== 'off') ? (window.ABOUT.logos().every(l => l.st === 'placed') ? 'proud' : 'build') : 'sad'); else if (Y < floor - u) leap(X, floor, 1.5, .45, () => set('walking')); else set('walking'); }
  } else if (state === 'fly') {
    // Up off the letters, then down: he drifts to the middle of the screen and tumbles there as the pages rush upwards.
    G.lx = -2.2 + .5*Math.sin(T*18); G.rx = 2.2 - .5*Math.sin(T*18 + 1); G.ly = G.ry = 4.3; G.lz = G.rz = .4; G.mo = .5; G.mw = .42; G.mc = 0; G.eye = 1.18; G.b1 = G.b2 = .24;
    flyV += 2600*dt; if (flyV > 0 && Y > h*.38) { flyV *= Math.exp(-7*dt); Y += (h*.46 + Math.sin(T*3)*.4*u - Y)*Math.min(1, dt*4); } Y += flyV*dt; Y = Math.min(Y, h*.7); X += (w*.5 - X)*Math.min(1, dt*1.2); rot += spin*dt;
    const st = window.ABOUT.stage.getBoundingClientRect(), sc = window.ABOUT.stage.closest('.about').getBoundingClientRect(); if (sc.top < innerHeight*.32 && t > .6) { mode = 'about'; host = window.ABOUT.stage; X -= st.left; Y -= st.top; host.append(box); if (!watched) { watched = true; let k; new ResizeObserver(() => { clearTimeout(k); k = setTimeout(size, 100); }).observe(host); } size(); dropV = Math.max(200, flyV); set('drop'); }
  } else if (state === 'drop') {
    // From the hero down into About: arms flailing, falling faster and faster until he hits the glass floor.
    G.lx = -2.2 + .5*Math.sin(T*18); G.rx = 2.2 - .5*Math.sin(T*18 + 1); G.ly = G.ry = 4.3; G.lz = G.rz = .4; G.mo = .45; G.mw = .42; G.mc = 0; G.eye = 1.15; G.b1 = G.b2 = .22; G.hp = -.15;
    { const tr = Math.round(rot/TAU)*TAU; rot += (tr - rot)*Math.min(1, dt*7); } if (host.closest('.about').getBoundingClientRect().top < innerHeight*.32) { dropV += 2600*dt; Y += dropV*dt; if (Y >= floor) { Y = floor; window.ABOUT.hitFloor(Math.min(1.2, dropV/1800)); thud(6); lieDir = Math.random() < .5 ? 1 : -1; set('ouch'); } }
  } else if (state === 'ouch') {
    G.shut = t < 1.9 ? 1 : 0; G.lid = .1; G.mw = .4; G.mo = .4; G.mc = -.1; G.b1 = G.b2 = .2; G.lx = -2.1; G.rx = 2.1; G.ly = G.ry = 2.6; G.lz = G.rz = .6; box.classList.toggle('ouchy', t < 1.7); box.classList.toggle('dizzy', t > .4 && t < 2.0);
    if (t > 2.0) { const sh = bump(t, 2.2, 2.8, .15); G.hy = .3*Math.sin(t*20)*sh; G.shut = 0; G.mo = .1; } if (t > 3.0) { lieDir = 1; set('sad'); }
  } else if (state === 'sad') {
    // Hurt and a bit sad: head down, shoulders low, a sigh now and then, and a little request.
    const sigh = bump(t%3.6, 2.4, 3.2, .3); G.lean = .1; G.hp = .3 - .12*sigh; G.lid = .52; G.frown = -.24; G.mw = .4; G.mc = -.3; G.mo = .03 + .1*sigh; G.b1 = G.b2 = -.04; G.lx = -1.2; G.rx = 1.2; G.ly = G.ry = 1.35; G.lz = G.rz = .2; G.gy = -.3; G.crouch = .08*sigh; G.sway = .03*Math.sin(t*.8);
    box.classList.toggle('saying', t > .5);
  } else if (state === 'cheer') {
    // Made his day: a happy jump, and his software comes raining down.
    G.mw = .85; G.mc = .34; G.mo = .36; G.eye = 1.08; G.b1 = G.b2 = .14; G.lx = -1.5; G.rx = 1.5; G.ly = G.ry = 5.2; G.lz = G.rz = .3;
    if (!react) { react = 1; leap(X, Y, 1.8, .5, () => {}); } if (react === 1 && t > .45) { react = 2; window.ABOUT.rain(); } if (t > 1.0 && !hop) set('watch');
  } else if (state === 'watch') {
    // Watches them land, wide eyed, then gets to work.
    const L = window.ABOUT.logos(), f = L.find(l => l.st === 'fall') || L[0]; mx = f.x; my = f.y; look(.9); G.eye = 1.1; G.mw = .5; G.mo = .3; G.mc = .1; G.b1 = G.b2 = .16; G.lx = -1.3; G.rx = 1.3; G.ly = G.ry = 2.2;
    if (t > 1.2 && window.ABOUT.settled()) { job = 0; jt = 0; set('build'); }
  } else if (state === 'build') {
    // One logo at a time: walk over, pick it up, carry it overhead to the pyramid and toss it into its place.
    const A2 = window.ABOUT, L = A2.logos(), s0 = A2.size(), sl = A2.slot(0); G.mw = .7; G.mc = .26; G.mo = .14; G.b1 = G.b2 = .06;
    while (job < L.length && L[job].st === 'placed') { job++; jt = 0; } if (job >= L.length) { set('proud'); }
    else { const l = L[job], left = sl.x - s0*1.7 - 2.2*u; jt += dt;
      if (l.st === 'rest') { const tx2 = clamp(l.x + (l.x > X ? -1 : 1)*.9*u, 2.7*u, w - 2.7*u), d = walkTo(dt, tx2, floor, 1.25); mx = l.x; my = l.y; look(.7);
        if (d < .4*u) { if (!pick) pick = T; const k = clamp((T - pick)/.26, 0, 1); G.crouch = .45*Math.sin(k*Math.PI); G.lx = mix(-1.3, -.7, k); G.rx = mix(1.3, .7, k); G.ly = G.ry = mix(1.2, .5, k); G.lz = G.rz = 1.1; G.hp = .3; if (k >= 1) { pick = 0; A2.carry(job, X, Y - 8.4*u); } } else pick = 0; }
      else if (l.st === 'carry') { const d = walkTo(dt, clamp(Math.min(left, sl.x - 3*u), 2.7*u, w - 2.7*u), floor, 1.05); G.lx = -.75; G.rx = .75; G.ly = G.ry = 6.9; G.lz = G.rz = .35; G.hp = -.12; A2.carry(job, X + Math.sin(phase)*.05*u, Y - (8.4 + .15*Math.abs(Math.cos(phase)))*u);
        if (d < .5*u) { if (!pick) pick = T; const k = clamp((T - pick)/.22, 0, 1); G.lz = G.rz = mix(.35, 1.4, k); G.ly = G.ry = mix(6.9, 5.6, k); turnTo(.6, dt, 8); if (k >= 1) { pick = 0; A2.place(job); thud(.6); } } } }
  } else if (state === 'proud') {
    // Done: arms up, a little dance in front of his pyramid.
    const b2 = Math.sin(t*9); G.mw = .9; G.mc = .36; G.mo = .32; G.eye = 1.06; G.b1 = G.b2 = .14; G.lx = -1.5 - .2*b2; G.rx = 1.5 - .2*b2; G.ly = G.ry = 5.4 + .4*b2; G.sway = .07*b2; G.crouch = .06*(.5 + .5*Math.cos(t*18)); turnTo(.25, dt, 4);
    if (t < 2.2) { if (t > .1 && !react) { react = 1; leap(X, Y, 1.4, .45, () => {}); } } else { G.lx = -1.25; G.rx = 1.25; G.ly = G.ry = 1.6; G.sway = 0; G.crouch = 0; G.shut = t%4 > 3.6 ? 1 : 0; }
  }
  // Blinking now and then.
  if (state !== 'sleeping' && state !== 'waking') { if (T > blink) { if (T > blink + .11) blink = T + 1.8 + Math.random()*3; else { G.shut = 1; G.lid = -.1; } } }
  for (const k in G) P[k] += (G[k] - P[k])*(1 - Math.exp(-(RATE[k] || 10)*dt));
  if (state === 'fall' || state === 'ouch') { const t2 = T - at; P.lie = t2 < .32 ? (t2/.32)**2 : t2 < 1.9 ? 1 + .1*Math.sin((t2 - .32)*24)*Math.exp(-(t2 - .32)*7) : 1 - smooth((t2 - 1.9)/.5); if (t2 > .3 && t2 < .34) thud(3); }
  if (!G.cup && P.cup < .03) held = 0; if (state === 'sleeping') { if (T - born < .1) Object.assign(P, G); }
  sqv += (-squash*420 - 19*sqv)*dt; squash += sqv*dt; squash = clamp(squash, -.3, .5); pop += ((ready ? 1 : 0) - pop)*(1 - Math.exp(-9*dt));
}
let react = 0, odd = false, slow = 0, sum = 0, cnt = 0;
function frame(now) {
  raf = 0; if (!seen) { last = 0; return; }
  if (mode === 'about') { const r = host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { last = 0; if (scrollY < innerHeight*.6) { goHome(); return; } raf = -1; setTimeout(() => { if (raf === -1) raf = requestAnimationFrame(frame); }, 300); return; } } const ms = last ? now - last : 16; last = now; let dt = Math.min(ms, 60)/1000; const s0 = state; for (; dt > 0; dt -= .008) { const d = Math.min(dt, .008); T += d; think(d); } if (s0 !== state) react = 0;
  odd = !odd; if (state !== 'sleeping' || pop < .99 || odd) draw();                               // asleep he needs only half the frames
  sum += Math.min(ms, 100); if (++cnt === 45) { if (sum/45 > 21 && q > .55 && !document.querySelector('video.on') && ++slow > 1) { q *= .78; res(); slow = 0; } sum = cnt = 0; } raf = requestAnimationFrame(frame);
}
const go = () => { if (ready && seen && !raf && !calm) raf = requestAnimationFrame(frame); };
function point(e) {
  if (mode === 'fly') return;
  if (mode === 'about') { if (e.type !== 'pointerdown' || !ready || hop) return; const r = host.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, lx = x - X, ly = Y - y;
    const onHim = Math.abs(lx) < 2.2*u && ly > -.5*u && ly < 8.2*u, onSay = state === 'sad' && lx > -6.5*u && lx < 3*u && ly > 6*u && ly < 11.5*u;
    if (state === 'sad' && (onHim || onSay)) set('cheer'); else if ((state === 'proud' || state === 'build' && window.ABOUT.logos()[job]?.st !== 'carry') && onHim) { lieDir = lx > 0 ? -1 : 1; set('fall'); } return; }
  const r = home.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (!ready || scrollY > innerHeight*.5 || y < 0 || y > r.height || x < 0 || x > r.width) return; if (Math.hypot(x - mx, y - my) < 2) return; mx = x; my = y; moved = T; act = 0; if (turn && state !== 'reaction') turn = Math.max(0, turn - 1); if (T - born > .4) woke = true;
  if (e.type === 'pointerdown' && state !== 'sleeping' && state !== 'waking' && state !== 'fall' && !hop) { const lx = x - X, ly = Y - y; if (Math.abs(lx) < 2.1*u && ly > -.5*u && ly < 8.2*u) { lieDir = lx > 0 ? -1 : 1; if (state === 'sitting') setCan(true); held = 0; set('fall'); return; } }
  if (state === 'reaction' || state === 'tosit') { if (!hop) { set('walking'); } }
  else if (state === 'sitting' && !hop) { setCan(true); held = 0; leap(X, floor, 1.6, .45, () => set('walking')); set('walking'); }
}
const can = document.createElement('canvas'); can.className = 'cola'; can.setAttribute('aria-hidden', 'true');
function placeCan() {   // a plain silver and red cola can standing on the letters
  const cw = .58*u, ch = 1.12*u, d = Math.min(devicePixelRatio || 1, 2)*2; can.width = Math.round(cw*d); can.height = Math.round(ch*d); can.style.cssText = `width:${cw}px;height:${ch}px;left:${canAt[0] - cw/2}px;top:${canAt[1] - ch}px`; const g = can.getContext('2d'); g.scale(d, d);
  const body = g.createLinearGradient(0, 0, cw, 0); [[0, '#7d8087'], [.22, '#eef0f3'], [.5, '#b9bcc3'], [.8, '#8c9098'], [1, '#5f636b']].forEach(([o, c]) => body.addColorStop(o, c)); const r2 = cw*.12;
  g.fillStyle = body; g.beginPath(); g.roundRect(0, ch*.06, cw, ch*.9, r2); g.fill(); { const sh = g.createLinearGradient(0, ch*.9, 0, ch*.96); sh.addColorStop(0, 'rgba(0,0,0,.25)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, ch*.88, cw, ch*.08); } const red = g.createLinearGradient(0, 0, cw, 0); [[0, '#6e0008'], [.25, '#e3172a'], [.55, '#b80c1c'], [1, '#5c0007']].forEach(([o, c]) => red.addColorStop(o, c)); g.fillStyle = red; g.fillRect(0, ch*.32, cw, ch*.42);
  g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = ch*.035; g.beginPath(); g.moveTo(0, ch*.55); g.bezierCurveTo(cw*.3, ch*.42, cw*.6, ch*.66, cw, ch*.5); g.stroke(); g.fillStyle = '#c7cad0'; g.beginPath(); g.ellipse(cw/2, ch*.07, cw*.46, ch*.05, 0, 0, 7); g.fill(); g.fillStyle = '#8d9098'; g.fillRect(cw*.3, ch*.045, cw*.4, ch*.03);
}
const setCan = v => can.classList.toggle('held', !v);
let watched = false;
function goAbout() {
  if (!ready || mode === 'about' || !window.ABOUT) return; mode = 'about'; host = window.ABOUT.stage; host.append(box); if (!watched) { watched = true; let k; new ResizeObserver(() => { clearTimeout(k); k = setTimeout(size, 100); }).observe(host); }
  hop = null; hopY = 0; held = 0; setCan(true); Object.assign(P, REST); size(); X = clamp(w*(w > 700 ? .76 : .5), 2.7*u, w - 2.7*u); Y = -4*u; dropV = 0; yaw = 0; set('drop'); eyes();
}
function goHome() {
  mode = 'hero'; host = home; home.append(box); window.ABOUT?.reset(); hop = null; hopY = 0; held = 0; Object.assign(P, REST, { lie: 1, shut: 1, lid: -.15 }); size(); [X, Y] = bed; set('sleeping'); woke = false; born = T; eyes();
}
// The character stays in the hero. The code that took him into the old About page is kept but switched off.
const IN_ABOUT = false;
if (IN_ABOUT) addEventListener('aboutseen', () => goAbout());
// Tapping About: he jumps off the name and you watch him tumble down the screen while the pages scroll past behind him.
let flyLayer = null;
function startFly() {
  if (!ready && !calm) start(); if (!ready || mode !== 'hero' || !window.ABOUT) return; const r0 = home.getBoundingClientRect(), sx = r0.left + X, sy = r0.top + Y; flyLayer ??= Object.assign(document.createElement('div'), { className: 'fly' }); document.body.append(flyLayer);
  mode = 'fly'; host = flyLayer; host.append(box); hop = null; hopY = 0; held = 0; Object.assign(P, REST); P.lie = 0; size(); X = sx; Y = sy; flyV = -1100; spin = (Math.random() < .5 ? -1 : 1)*5.5; set('fly'); eyes();
}
if (IN_ABOUT) addEventListener('aboutgo', startFly);
function start() {
  if (ready) return; home.append(can, box); size(); Object.assign(P, REST, { lie: 1, shut: 1, lid: -.15 }); ready = true; born = T; box.dataset.state = state; let k; new ResizeObserver(() => { clearTimeout(k); k = setTimeout(() => { size(); if (calm) draw(); }, 100); }).observe(home);
  if (calm) { pop = 1; T = 1; for (let i = 0; i < 200; i++) think(.016); draw(); return; } go();
}
addEventListener('pointermove', point, { passive: true }); addEventListener('pointerdown', point, { passive: true }); addEventListener('tone', e => { tone = e.detail; if (calm && ready) draw(); });
let covered = false; const eyes = () => { seen = !document.hidden && (mode !== 'hero' || !covered); if (raf === -1) raf = 0; go(); }; addEventListener('herocover', e => { covered = e.detail; eyes(); }); document.addEventListener('visibilitychange', eyes);
cv.addEventListener('webglcontextlost', () => { seen = false; ready = false; box.remove(); }); addEventListener('siteopen', e => { if (!e.detail) setTimeout(start, 500); }, { once: true }); addEventListener('namedone', () => setTimeout(start, 500), { once: true });
window.BUDDY = () => ({ mode, state, x: X, y: Y, u, w, h, top, turn, q, hop: !!hop, mx, my });
})();
