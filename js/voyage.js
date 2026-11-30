// Critical — Voyage (prototype 3D, réservé à l'administrateur) : on file dans l'espace à bord d'un vaisseau, on frôle des astres
// gigantesques, on évite les astéroïdes ; un choc et c'est la chute. WebGL2 pur, sans dépendance :
// • fond : nébuleuse procédurale (une passe plein écran) ; • étoiles : traits de vitesse (lignes, une passe) ;
// • astres, étoiles et astéroïdes : des carrés face caméra dont le shader calcule une vraie sphère (relief, lumière, atmosphère) — une passe instanciée.
// Le monde avance vers la caméra : la caméra file vers -z, les objets ont des positions fixes ; ils sont recyclés une fois dépassés.
let root = null, gl = null, cv, hud, hx, progs = null, raf = 0, last = 0, api = { toast: () => {}, vib: () => {}, snd: {} };
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const ZONES = [
  { at: 0, n: 'Ceinture d\'astéroïdes', a: [0.25, 0.3, 0.75], b: [0.5, 0.3, 0.9], p: [[110, 150, 255], [200, 160, 120], [120, 200, 255]] },
  { at: 3000, n: 'Nébuleuse d\'Orion', a: [0.9, 0.25, 0.6], b: [0.2, 0.8, 0.8], p: [[255, 120, 200], [120, 255, 220], [255, 190, 110]] },
  { at: 7000, n: 'Tempête du pulsar', a: [0.2, 0.55, 1.0], b: [0.95, 0.95, 1.0], p: [[150, 220, 255], [255, 255, 255], [190, 150, 255]] },
];
// ---------- shaders ----------
const NOISE = `float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n2(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}`;
const BG_VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
const BG_FS = `#version 300 es
precision highp float;uniform vec2 uRes,uLook;uniform float uT,uD,uFlash;uniform vec3 uA,uB;out vec4 o;${NOISE}
void main(){vec2 uv=(gl_FragCoord.xy-.5*uRes)/uRes.y+uLook;float f=fbm(uv*1.8+vec2(uT*.01,uD*.00004));float g=fbm(uv*3.6+f*1.7-uT*.015);
 vec3 c=vec3(.006,.006,.02)+uA*smoothstep(.42,.95,f)*.42+uB*pow(g,3.)*.55;c*=1.-.45*dot(uv,uv);o=vec4(c+uFlash,1.);}`;
const ST_VS = `#version 300 es
in vec3 aP;in float aE;uniform mat4 uProj;uniform vec3 uCam;uniform float uLen,uRoll;out float vA;
void main(){vec3 r=aP-uCam;r.x=mod(r.x+300.,600.)-300.;r.y=mod(r.y+300.,600.)-300.;r.z=mod(r.z+1600.,1600.)-1600.;
 r.z+=aE*uLen;float c=cos(uRoll),s=sin(uRoll);r.xy=mat2(c,-s,s,c)*r.xy;vA=clamp(1.+r.z/1600.,0.,1.)*(aE>.5?.15:1.);gl_Position=uProj*vec4(r,1.);gl_PointSize=1.5;}`;
const ST_FS = `#version 300 es
precision mediump float;in float vA;out vec4 o;void main(){o=vec4(vec3(.85,.9,1.)*vA,vA);}`;
const OB_VS = `#version 300 es
in vec2 aQ;in vec4 aC;in vec4 aK;in vec4 aS;uniform mat4 uProj;out vec2 vUV;out vec4 vK;out vec4 vS;
void main(){float m=aK.w<.5?1.45:aK.w<1.5?1.05:aK.w<2.5?3.2:2.4;vec3 p=aC.xyz+vec3(aQ*aC.w*m,0.);vUV=aQ*m;vK=aK;vS=aS;gl_Position=uProj*vec4(p,1.);}`;
const OB_FS = `#version 300 es
precision highp float;in vec2 vUV;in vec4 vK;in vec4 vS;uniform float uT;uniform vec3 uSun;out vec4 o;${NOISE}
void main(){float d=length(vUV),ty=vK.w;vec3 col=vK.rgb;
 if(ty<.5){ // astre géant : bandes, nuages, atmosphère, terminateur jour/nuit
  vec3 L=normalize(uSun);
  if(d>1.){float hl=exp(-(d-1.)*7.)*.9;vec2 dir=vUV/d;float lit=.35+.65*max(dot(dir,normalize(L.xy+vec2(1e-3))),0.);hl*=lit;if(hl<.004)discard;o=vec4(col*hl,hl*.6)*vS.w;return;}
  vec3 n=vec3(vUV,sqrt(1.-d*d));float lat=asin(n.y),lon=atan(n.x,n.z)+uT*vS.z+vS.x*6.;
  float b=fbm(vec2(lon*1.6,lat*7.+vS.x*9.)),cl=fbm(vec2(lon*4.,lat*4.)+vS.x*3.+uT*.02);
  vec3 s=mix(col*.35,col*1.2,b);s=mix(s,mix(col,vec3(1.),.6),smoothstep(.55,.8,cl)*vS.y);
  float Ld=max(dot(n,L),0.),rim=pow(1.-n.z,3.);vec3 c=s*(.04+Ld*1.15)+col*rim*(.15+Ld)*1.1;
  float a=smoothstep(1.,.992,d);o=vec4(c*a,a);
 }else if(ty<1.5){ // astéroïde : silhouette bosselée, relief, lumière rasante
  float ang=atan(vUV.y,vUV.x),edge=mix(.78+.22*n2(vec2(ang*2.2+vS.x*40.,vS.x*9.)),.97,vS.y);if(d>edge)discard;
  float dd=d/edge;vec3 n=normalize(vec3(vUV/edge,sqrt(max(0.,1.-dd*dd))));n.xy+=(vec2(n2(vUV*5.+vS.x*13.),n2(vUV*5.+vS.x*31.))-.5)*.9;n=normalize(n);
  float Ld=max(dot(n,normalize(uSun)),0.);vec3 c=col*(.05+Ld*1.25)*(.7+.6*n2(vUV*8.+vS.x*5.));c+=col*vS.z*(.6+.4*sin(uT*5.+vS.x*30.));float a=smoothstep(edge,edge-.04,d);o=vec4(c*a,a);
 }else if(ty>2.5){ // trou noir : horizon noir, anneau de photons, disque d'accrétion incliné, halo
  float ph=exp(-pow((d-.43)*28.,2.)),dk=length(vUV*vec2(1.,3.2)),disk=exp(-pow((dk-.72)*5.,2.))*(.6+.4*n2(vec2(atan(vUV.y*3.2,vUV.x)*4.-uT*3.,dk*6.)));
  float inside=step(d,.42);disk*=max(1.-inside,step(vUV.y,0.));float halo=exp(-d*3.)*.35*(1.-inside);
  vec3 c=vec3(1.,.62,.25)*disk*1.6+vec3(1.,.9,.8)*ph*1.4+vec3(.5,.3,1.)*halo;o=vec4(c,max(inside,clamp(disk+ph+halo,0.,1.)));
 }else{ // étoile : cœur aveuglant, halo, branches
  float g=exp(-d*2.2)*1.1+exp(-d*9.)*1.5,ray=exp(-abs(vUV.x)*28.)*exp(-abs(vUV.y)*1.4)+exp(-abs(vUV.y)*28.)*exp(-abs(vUV.x)*1.4);
  vec3 c=col*(g+ray*.6)+vec3(1.)*pow(max(0.,1.-d*3.),3.);float a=clamp(g*.8+ray*.3,0.,1.);o=vec4(c,a);}
 o*=vS.w;
}`;
function prog(vs, fs) { const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; }
const U = (p, names) => Object.fromEntries(names.map((n) => [n, gl.getUniformLocation(p, n)]));
// ---------- état ----------
const CX = 48, CY = 34, MAXO = 220, NSTAR = 1400;
// débris fusionnables : 0 poussière d'étoile · 1 astéroïde · 2 lune · 3 planète · 4 trou noir (deux planètes)
const RK = [{ n: 'Poussière', r: 1.7, pts: 0 }, { n: 'Astéroïde', r: 3.6, pts: 10 }, { n: 'Lune', r: 6.8, pts: 30 }, { n: 'Planète', r: 12, pts: 100 }, { n: 'Trou noir', r: 15, pts: 500 }];
const LIFE_MARK = 2.6, HITPX = 30;
let S = null, W = 0, H = 0, DPR = 1, objs = [], inst = null, vao = {};
const rnd = (a, b) => a + Math.random() * (b - a);
function reset() {
  S = { pts: 0, fus: 0, combo: 0, lastF: -9, ts: 1, mark: null, markT: 0, pops: [], rings: [], cam: [0, 0, 0], ship: [0, 0], tgt: [0, 0], v: 160, d: 0, t: 0, roll: 0, bank: 0, shake: 0, flash: 0, dead: false, deadT: 0, zone: 0, zoneT: -9, nextGiant: 260, nextAst: 0, cracks: [], best: +(localStorage.getItem('critical.voyage.best') || 0) };
  objs = []; for (let i = 0; i < 70; i++) spawnAst(-rnd(200, 2600));
  spawnGiant(-1400, true);
}
const shType = (o) => (o.k !== 1 ? o.k : o.rk === 3 ? 0 : o.rk === 4 ? 3 : 1);
const zone = () => ZONES.reduce((z, x, i) => (S.d >= x.at ? i : z), 0);
function spawnAst(dz) { const q = Math.random(), rk = q < 0.46 ? 0 : q < 0.86 ? 1 : q < 0.98 ? 2 : 3; objs.push(debris(rk, [rnd(-CX - 14, CX + 14), rnd(-CY - 10, CY + 10), S.cam[2] + dz], -dz, [rnd(-6, 6), rnd(-4, 4)])); }
function debris(rk, p, sd, vel) { // apparence selon le rang (couleur teintée par la zone)
  const z = ZONES[zone()], t = z.p[Math.floor(Math.random() * z.p.length)].map((v) => v / 255), o = { k: 1, rk, sd, p, vel, r: RK[rk].r * rnd(0.85, 1.15), seed: Math.random(), cl: 0, spin: 0 };
  if (rk === 0) { o.c = t.map((v) => 0.35 + v * 0.5); o.cl = 0.55; o.spin = 0.9; }
  else if (rk === 1) o.c = [0.55 + rnd(-0.1, 0.1), 0.5, 0.47].map((v, i) => v * (0.8 + 0.4 * z.p[0][i] / 255));
  else if (rk === 2) { const g = rnd(0.7, 0.85); o.c = [g, g, g + 0.04]; o.cl = 0.85; }
  else if (rk === 3) { o.c = t; o.cl = Math.random(); o.spin = 0.04; }
  else { o.c = [1, 0.6, 0.3]; }
  return o; }
function spawnGiant(dz, first) { // astre gigantesque qui passe juste à côté (parfois une étoile au loin)
  const z = ZONES[zone()], R = first ? 420 : rnd(260, 1100), side = Math.random() < 0.5 ? -1 : 1, col = z.p[Math.floor(Math.random() * z.p.length)].map((v) => v / 255);
  if (!first && Math.random() < 0.25) { objs.push({ k: 2, sd: 7800, p: [side * rnd(300, 900), rnd(-300, 300), S.cam[2] - 7800], r: rnd(60, 140), c: col, seed: Math.random() }); return; }
  objs.push({ k: 0, sd: first ? 99999 : 7800, p: [side * (R + rnd(CX + 14, CX + 90)), rnd(-R * 0.35, R * 0.35), S.cam[2] + (dz || -7800)], r: R, c: col, seed: Math.random(), cl: Math.random(), spin: rnd(0.01, 0.05) });
}
function persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2), nf = 1 / (n - f); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * nf, -1, 0, 0, 2 * f * n * nf, 0]); }
function initGL() {
  progs = { bg: prog(BG_VS, BG_FS), st: prog(ST_VS, ST_FS), ob: prog(OB_VS, OB_FS) };
  progs.bgU = U(progs.bg, ['uRes', 'uLook', 'uT', 'uD', 'uFlash', 'uA', 'uB']); progs.stU = U(progs.st, ['uProj', 'uCam', 'uLen', 'uRoll']); progs.obU = U(progs.ob, ['uProj', 'uT', 'uSun']);
  // fond
  vao.bg = gl.createVertexArray(); gl.bindVertexArray(vao.bg); const tb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  let l = gl.getAttribLocation(progs.bg, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  // étoiles : deux sommets par étoile (tête, queue)
  vao.st = gl.createVertexArray(); gl.bindVertexArray(vao.st); const sd = new Float32Array(NSTAR * 8);
  for (let i = 0; i < NSTAR; i++) { const x = rnd(-300, 300), y = rnd(-300, 300), z = rnd(-1600, 0); sd.set([x, y, z, 0, x, y, z, 1], i * 8); }
  const sb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, sd, gl.STATIC_DRAW);
  l = gl.getAttribLocation(progs.st, 'aP'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 16, 0);
  l = gl.getAttribLocation(progs.st, 'aE'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 1, gl.FLOAT, false, 16, 12);
  // objets : un carré instancié
  vao.ob = gl.createVertexArray(); gl.bindVertexArray(vao.ob); const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  l = gl.getAttribLocation(progs.ob, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  inst = { buf: gl.createBuffer(), data: new Float32Array(MAXO * 12) }; gl.bindBuffer(gl.ARRAY_BUFFER, inst.buf); gl.bufferData(gl.ARRAY_BUFFER, inst.data.byteLength, gl.DYNAMIC_DRAW);
  [['aC', 0], ['aK', 16], ['aS', 32]].forEach(([n, off]) => { const a = gl.getAttribLocation(progs.ob, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 48, off); gl.vertexAttribDivisor(a, 1); });
  gl.bindVertexArray(null);
}
// ---------- boucle ----------
function step(rdt) {
  const s = S; s.ts += ((s.mark && !s.dead ? 0.45 : 1) - s.ts) * Math.min(1, rdt * 6); const dt = rdt * s.ts; s.t += dt;
  if (s.mark && (s.t - s.markT > LIFE_MARK || !objs.includes(s.mark) || s.mark.p[2] - s.cam[2] > -20)) s.mark = null;
  fuseStep(dt);
  if (!s.dead) { s.v = Math.min(620, s.v + dt * (7 + s.d / 900)); s.d += s.v * dt * 0.1; } else { s.deadT += dt; s.v *= Math.exp(-dt * 1.6); }
  const z0 = s.cam[2]; s.cam[2] -= s.v * dt;
  if (!s.dead) { s.ship[0] += (s.tgt[0] - s.ship[0]) * Math.min(1, dt * 6); s.ship[1] += (s.tgt[1] - s.ship[1]) * Math.min(1, dt * 6); }
  const vx = (s.tgt[0] - s.ship[0]); s.bank += (-vx * 0.03 - s.bank) * Math.min(1, dt * 5); s.roll += ((s.dead ? s.deadT * 2.2 : 0) - s.roll) * Math.min(1, dt * (s.dead ? 1.5 : 4));
  s.cam[0] = s.ship[0]; s.cam[1] = s.ship[1] - (s.dead ? s.deadT * s.deadT * 12 : 0);
  s.shake *= Math.exp(-dt * 5); s.flash *= Math.exp(-dt * 3);
  const z = zone(); if (z !== s.zone) { s.zone = z; s.zoneT = s.t; api.vib([20, 40, 20]); }
  if (z === 2 && !s.dead && Math.random() < dt * 0.25) s.flash = 0.35; // tempête du pulsar : éclairs
  // apparitions
  s.nextAst -= dt * (5 + s.d / 260); while (s.nextAst <= 0 && !s.dead) { s.nextAst += 1; spawnAst(-2600); }
  if (s.d >= s.nextGiant && !s.dead) { s.nextGiant = s.d + rnd(200, 420); spawnGiant(); }
  for (const o of objs) if (o.vel) { o.p[0] += o.vel[0] * dt; o.p[1] += o.vel[1] * dt; }
  // collisions : un astéroïde qui croise le vaisseau, ou un astre géant traversé
  if (!s.dead) for (const o of objs) { const rz = o.p[2] - s.cam[2], dx = o.p[0] - s.ship[0], dy = o.p[1] - s.ship[1];
    const hr = o.rk === 4 ? o.r * 0.45 : o.r; if (o.k === 1 && !o.gone && o.p[2] < z0 + hr && o.p[2] > s.cam[2] - hr && Math.hypot(dx, dy) < hr + 0.9) { crash(dx, dy); break; }
    if (o.k === 0 && Math.abs(rz) < o.r && Math.hypot(dx, dy, rz) < o.r) { crash(dx, dy); break; } }
  objs = objs.filter((o) => !o.gone && o.p[2] - s.cam[2] < o.r + 30);
  for (const q of s.pops) q.t += rdt; s.pops = s.pops.filter((q) => q.t < 1.1); for (const q of s.rings) q.t += rdt; s.rings = s.rings.filter((q) => q.t < 0.7);
}
// ---------- fusions ----------
function fuseStep(dt) { const s = S;
  for (const o of objs) {
    if (o.pair && !o.gone) { const b = o.pair; o.ft += dt; const k = Math.min(1, dt * 9);
      const m = [(o.p[0] + b.p[0]) / 2, (o.p[1] + b.p[1]) / 2, (o.p[2] + b.p[2]) / 2]; for (const x of [o, b]) for (let i = 0; i < 3; i++) x.p[i] += (m[i] - x.p[i]) * k;
      if (o.ft > 0.32) merge(o, b, m); }
    if (o.rk === 4 && !o.gone) for (const x of objs) { if (x === o || x.k !== 1 || x.rk === 4 || x.gone || x.pair) continue; // le trou noir avale les débris proches
      const dx = o.p[0] - x.p[0], dy = o.p[1] - x.p[1], dz = o.p[2] - x.p[2], d = Math.hypot(dx, dy, dz * 0.3); if (d > 110) continue;
      const f = Math.min(1, dt * (2.5 + 160 / (d + 8))); x.p[0] += dx * f; x.p[1] += dy * f; x.p[2] += dz * f; x.r *= 1 - dt * 1.2;
      if (d < 4 || x.r < 0.4) { x.gone = true; s.pts += 5; o.ate = (o.ate || 0) + 1; } } } }
function merge(a, b, m) { const s = S; a.gone = b.gone = true; const rk = Math.min(4, a.rk + 1);
  const out = [m[0] - s.ship[0], m[1] - s.ship[1]], L = Math.hypot(out[0], out[1]) || 1; // l'astre né s'écarte de la trajectoire
  const n = debris(rk, m, 99999, [out[0] / L * (rk === 4 ? 6 : 14), out[1] / L * (rk === 4 ? 4 : 10)]); n.born = s.t; objs.push(n);
  s.combo = s.t - s.lastF < 2.5 ? s.combo + 1 : 1; s.lastF = s.t; s.fus++; const g = Math.round(RK[rk].pts * (1 + 0.5 * (s.combo - 1))); s.pts += g;
  const q = proj(n); if (q) { s.rings.push({ x: q.x, y: q.y, r: q.r, t: 0, c: rk === 4 ? '255,170,90' : '160,240,255' }); s.pops.push({ x: q.x, y: q.y - q.r - 10, t: 0, txt: (rk === 4 ? 'TROU NOIR ! ' : RK[rk].n + ' ') + '+' + g + (s.combo > 1 ? '  ×' + (1 + 0.5 * (s.combo - 1)) : '') }); }
  api.vib(rk >= 3 ? [30, 30, 60] : 18); api.snd.fuse && api.snd.fuse(Math.min(4, rk), s.combo); if (rk === 4) { s.flash = 0.5; s.shake = 6; } }
let lastP = null;
function proj(o) { if (!lastP || !S) return null; const x = o.p[0] - S.cam[0], y = o.p[1] - S.cam[1], z = o.p[2] - S.cam[2]; if (z > -1) return null;
  return { x: (lastP[0] * x / -z * 0.5 + 0.5) * W, y: (0.5 - lastP[5] * y / -z * 0.5) * H, r: lastP[5] * o.r / -z * 0.5 * H, z }; }
function tapAt(px, py) { const s = S; if (!s || s.dead) return; let best = null, bd = 1e9;
  for (const o of objs) { if (o.k !== 1 || o.gone || o.pair || o.rk === 4) continue; const q = proj(o); if (!q || q.z < -1900 || q.z > -25) continue;
    const d = Math.hypot(q.x - px, q.y - py) / Math.max(HITPX, q.r * 1.3); if (d < 1 && d < bd) { bd = d; best = o; } }
  if (!best) return;
  if (s.mark && s.mark !== best && s.mark.rk === best.rk && Math.abs(s.mark.p[2] - best.p[2]) < 1400) { // deuxième débris identique : ils s'attirent et fusionnent
    s.mark.pair = best; s.mark.ft = 0; best.pair = s.mark; best.ft = -99; s.mark = null; api.snd.select && api.snd.select(); return; }
  s.mark = best === s.mark ? null : best; s.markT = s.t; api.vib(10); api.snd.select && api.snd.select(); }
function crash(dx, dy) { const s = S; s.dead = true; s.deadT = 0; s.shake = 18; s.flash = 0.8; api.vib([80, 40, 160]); api.snd.boom && api.snd.boom(3);
  const cx = W / 2 - dx * 8, cy = H / 2 + dy * 8; for (let i = 0; i < 9; i++) { const a = rnd(0, 6.283), L = rnd(80, Math.max(W, H)); const pts = [[cx, cy]]; let x = cx, y = cy; for (let k = 0; k < 6; k++) { x += Math.cos(a + rnd(-0.4, 0.4)) * L / 6; y += Math.sin(a + rnd(-0.4, 0.4)) * L / 6; pts.push([x, y]); } s.cracks.push(pts); }
  const sc = Math.floor(s.d) + s.pts; if (sc > s.best) { s.best = sc; try { localStorage.setItem('critical.voyage.best', String(s.best)); } catch (e) { /* ignore */ } }
  setTimeout(() => { if (root && S === s) root.querySelector('.vy-end').classList.add('on'); }, 1600);
  root.querySelector('.vy-end b').textContent = fmt(sc) + ' pts'; root.querySelector('.vy-end .vy-sub').textContent = fmt(s.d) + ' km · ' + s.fus + ' fusion' + (s.fus > 1 ? 's' : '') + ' (' + fmt(s.pts) + ' pts)'; root.querySelector('.vy-end .vy-rec').textContent = 'Record : ' + fmt(s.best) + ' pts';
}
const fmt = (n) => Math.floor(n).toLocaleString('fr-FR');
function draw() {
  const s = S, z = ZONES[s.zone], fov = (68 + Math.min(32, (s.v - 160) * 0.07)) * Math.PI / 180, P = persp(fov, W / H, 0.5, 9000); lastP = P;
  gl.viewport(0, 0, cv.width, cv.height); gl.disable(gl.DEPTH_TEST);
  // fond
  gl.disable(gl.BLEND); gl.useProgram(progs.bg); gl.bindVertexArray(vao.bg); const u = progs.bgU;
  gl.uniform2f(u.uRes, cv.width, cv.height); gl.uniform2f(u.uLook, s.ship[0] * 0.0006, s.ship[1] * 0.0006); gl.uniform1f(u.uT, s.t); gl.uniform1f(u.uD, s.d * 20); gl.uniform1f(u.uFlash, s.flash * 0.25);
  gl.uniform3fv(u.uA, z.a); gl.uniform3fv(u.uB, z.b); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // étoiles en traits de vitesse
  gl.useProgram(progs.st); gl.bindVertexArray(vao.st); const su = progs.stU; gl.uniformMatrix4fv(su.uProj, false, P);
  gl.uniform3f(su.uCam, s.cam[0] * 0.4, s.cam[1] * 0.4, s.cam[2]); gl.uniform1f(su.uLen, -Math.min(260, s.v * 0.32)); gl.uniform1f(su.uRoll, s.roll); gl.drawArrays(gl.LINES, 0, NSTAR * 2);
  // objets, du plus lointain au plus proche (dans le repère de la caméra, roulis compris)
  const list = objs.map((o) => { const r = [o.p[0] - s.cam[0], o.p[1] - s.cam[1], o.p[2] - s.cam[2]]; return { o, r }; }).filter((q) => q.r[2] < -0.6).sort((a, b) => a.r[2] - b.r[2]).slice(-MAXO);
  const c = Math.cos(s.roll), sn = Math.sin(s.roll), D = inst.data; let n = 0;
  const sh = s.shake ? [rnd(-1, 1) * s.shake * 0.04, rnd(-1, 1) * s.shake * 0.04] : [0, 0];
  for (const { o, r } of list) { const x = r[0] * c - r[1] * sn + sh[0] * -r[2] * 0.01, y = r[0] * sn + r[1] * c + sh[1] * -r[2] * 0.01; D.set([x, y, r[2], o.r, o.c[0], o.c[1], o.c[2], shType(o), o.seed, o.cl || 0, o.spin || 0, Math.min(1, Math.max(0, (o.sd + r[2]) / (o.sd * 0.28)))], n * 12); n++; }
  gl.useProgram(progs.ob); gl.bindVertexArray(vao.ob); const ou = progs.obU; gl.uniformMatrix4fv(ou.uProj, false, P); gl.uniform1f(ou.uT, s.t); gl.uniform3f(ou.uSun, -0.55, 0.35, 0.75);
  gl.bindBuffer(gl.ARRAY_BUFFER, inst.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D, 0, n * 12); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  gl.bindVertexArray(null);
  // interface : viseur, vitesse, distance, zone, fissures
  const k = DPR; hx.setTransform(k, 0, 0, k, 0, 0); hx.clearRect(0, 0, W, H);
  if (!s.dead) { hx.save(); hx.translate(W / 2, H / 2); hx.rotate(s.bank); hx.strokeStyle = 'rgba(160,230,255,.55)'; hx.lineWidth = 1.5; hx.beginPath(); hx.arc(0, 0, 18, 0, 6.283); hx.moveTo(-34, 0); hx.lineTo(-22, 0); hx.moveTo(22, 0); hx.lineTo(34, 0); hx.stroke(); hx.restore();
    const ex = Math.max(0, (Math.abs(s.ship[0]) - CX * 0.82) / (CX * 0.18)), ey = Math.max(0, (Math.abs(s.ship[1]) - CY * 0.82) / (CY * 0.18));
    if (ex > 0) { const L = s.ship[0] < 0, g = hx.createLinearGradient(L ? 0 : W, 0, L ? 60 : W - 60, 0); g.addColorStop(0, `rgba(255,90,120,${0.45 * ex})`); g.addColorStop(1, 'rgba(255,90,120,0)'); hx.fillStyle = g; hx.fillRect(0, 0, W, H); }
    if (ey > 0) { const T = s.ship[1] > 0, g = hx.createLinearGradient(0, T ? 0 : H, 0, T ? 60 : H - 60); g.addColorStop(0, `rgba(255,90,120,${0.45 * ey})`); g.addColorStop(1, 'rgba(255,90,120,0)'); hx.fillStyle = g; hx.fillRect(0, 0, W, H); } }
  const vg = hx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${0.45 + Math.min(0.3, s.v / 2000)})`); hx.fillStyle = vg; hx.fillRect(0, 0, W, H);
  hx.fillStyle = '#fff'; hx.font = '900 26px Orbitron,system-ui'; hx.textAlign = 'center'; hx.fillText(fmt(s.d) + ' km', W / 2, 74); hx.font = '700 11px Orbitron,system-ui'; hx.fillStyle = 'rgba(160,230,255,.8)'; hx.fillText(Math.round(s.v * 9) + ' km/s', W / 2, 94);
  hx.font = '800 12px Orbitron,system-ui'; hx.fillStyle = '#ffd27a'; hx.fillText('✦ ' + fmt(s.pts) + (s.combo > 1 && s.t - s.lastF < 2.5 ? '   COMBO ×' + (1 + 0.5 * (s.combo - 1)) : ''), W / 2, 114);
  if (s.mark && !s.dead) { const q = proj(s.mark), pulse = 1 + 0.12 * Math.sin(s.t * 14); hx.lineWidth = 2;
    const cand = []; for (const o of objs) { if (o === s.mark || o.k !== 1 || o.gone || o.pair || o.rk !== s.mark.rk) continue; const c = proj(o); if (c && c.z > -1000 && c.z < -25) cand.push(c); } // les 4 jumeaux les plus proches à l'écran
    if (q) cand.sort((u, v) => Math.hypot(u.x - q.x, u.y - q.y) - Math.hypot(v.x - q.x, v.y - q.y)); hx.strokeStyle = 'rgba(160,240,255,.4)'; hx.setLineDash([4, 4]); for (const c of cand.slice(0, 4)) { hx.beginPath(); hx.arc(c.x, c.y, Math.max(12, c.r * 1.25), 0, 6.283); hx.stroke(); } hx.setLineDash([]);
    if (q) { hx.strokeStyle = '#7ff3ff'; hx.shadowColor = '#4df3ff'; hx.shadowBlur = 12; hx.beginPath(); hx.arc(q.x, q.y, Math.max(16, q.r * 1.35) * pulse, 0, 6.283); hx.stroke(); hx.shadowBlur = 0;
      hx.font = '800 10px Orbitron,system-ui'; hx.fillStyle = '#bff9ff'; hx.fillText(RK[s.mark.rk].n.toUpperCase() + ' · touche son jumeau', q.x, q.y - Math.max(16, q.r * 1.35) - 8); } }
  for (const o of objs) if (o.pair && o.ft >= 0) { const a = proj(o), b = proj(o.pair); if (a && b) { hx.strokeStyle = 'rgba(160,240,255,.7)'; hx.lineWidth = 2; hx.beginPath(); hx.moveTo(a.x, a.y); hx.lineTo(b.x, b.y); hx.stroke(); } }
  for (const q of s.rings) { hx.strokeStyle = `rgba(${q.c},${1 - q.t / 0.7})`; hx.lineWidth = 3; hx.beginPath(); hx.arc(q.x, q.y, q.r + 10 + q.t * 160, 0, 6.283); hx.stroke(); }
  for (const q of s.pops) { hx.globalAlpha = Math.min(1, (1.1 - q.t) * 3); hx.font = '900 13px Orbitron,system-ui'; hx.fillStyle = '#fff'; hx.shadowColor = '#4df3ff'; hx.shadowBlur = 10; hx.fillText(q.txt, Math.min(W - 90, Math.max(90, q.x)), q.y - q.t * 40); hx.shadowBlur = 0; hx.globalAlpha = 1; }
  if (!s.fus && s.t > 1 && s.t < 7 && !s.dead) { hx.globalAlpha = Math.min(1, (s.t - 1) * 2, (7 - s.t) * 2); hx.font = '700 12px Orbitron,system-ui'; hx.fillStyle = '#bff9ff'; hx.fillText('Glisse pour piloter', W / 2, H * 0.76); hx.fillText('Touche deux débris identiques : ils fusionnent', W / 2, H * 0.76 + 20); hx.globalAlpha = 1; }
  const zt = s.t - s.zoneT; if (zt < 3.2) { hx.globalAlpha = Math.min(1, zt * 2, (3.2 - zt) * 2); hx.font = '900 20px Orbitron,system-ui'; hx.fillStyle = '#fff'; hx.shadowColor = '#ff4fd8'; hx.shadowBlur = 18; hx.fillText(ZONES[s.zone].n.toUpperCase(), W / 2, H * 0.3); hx.shadowBlur = 0; hx.globalAlpha = 1; }
  if (s.cracks.length) { hx.strokeStyle = 'rgba(230,245,255,.85)'; hx.lineWidth = 1.6; for (const pts of s.cracks) { hx.beginPath(); pts.forEach(([x, y], i) => (i ? hx.lineTo(x, y) : hx.moveTo(x, y))); hx.stroke(); } hx.fillStyle = `rgba(255,40,60,${Math.max(0, 0.35 - s.deadT * 0.15)})`; hx.fillRect(0, 0, W, H); }
}
function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (W !== root.clientWidth || H !== root.clientHeight) resize(); step(dt); draw(); }
function resize() { DPR = Math.min(devicePixelRatio || 1, 1.5); W = root.clientWidth; H = root.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); hud.width = Math.round(W * DPR); hud.height = Math.round(H * DPR); }
// ---------- pilotage : le doigt déplace le vaisseau (relatif) ----------
const ptr = new Map();
function onDown(e) { ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() }); }
function onMove(e) { const drag = ptr.get(e.pointerId); if (!drag || !S || S.dead) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; S.tgt[0] = Math.max(-CX, Math.min(CX, S.tgt[0] + dx * 0.22)); S.tgt[1] = Math.max(-CY, Math.min(CY, S.tgt[1] - dy * 0.22)); }
function onUp(e) { const d = ptr.get(e.pointerId); ptr.delete(e.pointerId); if (d && e.type === 'pointerup' && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 12 && performance.now() - d.t0 < 350) tapAt(e.clientX, e.clientY); }
const CSS = `#vy{position:fixed;inset:0;z-index:70;display:none;background:#000;touch-action:none;user-select:none;-webkit-user-select:none}#vy.on{display:block}#vy canvas{position:absolute;inset:0;width:100%;height:100%}
#vy .vy-x{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 14px);left:14px;width:42px;height:42px;border-radius:21px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:17px}
#vy .vy-tag{position:absolute;z-index:2;top:calc(env(safe-area-inset-top,0px) + 22px);right:16px;font:800 10px Orbitron,system-ui;letter-spacing:.12em;color:#ffc247}
#vy .vy-end{position:absolute;z-index:3;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;transition:.4s;display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 26px;border-radius:26px;background:rgba(10,12,30,.72);border:1px solid rgba(255,255,255,.2);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;text-align:center}
#vy .vy-end.on{opacity:1;pointer-events:auto;transform:translate(-50%,-50%) scale(1)}#vy .vy-end h2{margin:0;font:900 22px Orbitron,system-ui;color:#ff6a8a}#vy .vy-end b{font:900 30px Orbitron,system-ui}#vy .vy-end small{color:rgba(255,255,255,.65)}
#vy .vy-end div{display:flex;gap:10px;margin-top:8px}#vy .vy-end button{height:46px;padding:0 18px;border-radius:18px;border:0;font:800 13px Orbitron,system-ui;color:#fff;background:linear-gradient(135deg,#4df3ff,#8a6bff)}#vy .vy-end button+button{background:rgba(255,255,255,.12)}`;
export const supported = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } };
export function open(a = {}) {
  api = { ...api, ...a };
  if (!root) {
    const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
    root = document.createElement('div'); root.id = 'vy';
    root.innerHTML = '<canvas class="vy-gl"></canvas><canvas class="vy-hud"></canvas><button class="vy-x" aria-label="Quitter">✕</button><span class="vy-tag">PROTOTYPE · ADMIN</span><div class="vy-end"><h2>TOUCHÉ</h2><small class="vy-sub"></small><b></b><small class="vy-rec"></small><div><button class="vy-again">Repartir</button><button class="vy-quit">Quitter</button></div></div>';
    document.body.append(root); cv = root.querySelector('.vy-gl'); hud = root.querySelector('.vy-hud'); hx = hud.getContext('2d');
    gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { root.remove(); root = null; api.toast('Voyage : WebGL2 indisponible sur cet appareil'); return false; }
    try { initGL(); } catch (e) { root.remove(); root = null; api.toast('Voyage : ' + e.message.slice(0, 80)); return false; }
    root.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) onDown(e); }); window.addEventListener('pointermove', (e) => { if (root.classList.contains('on')) onMove(e); }); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
    root.querySelector('.vy-x').addEventListener('click', close); root.querySelector('.vy-quit').addEventListener('click', close);
    root.querySelector('.vy-again').addEventListener('click', () => { root.querySelector('.vy-end').classList.remove('on'); reset(); });
  }
  reset(); root.classList.add('on'); resize(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); return true;
}
export function close() { if (!root) return; root.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; }
export const _state = () => S && { pts: S.pts, fus: S.fus, mark: S.mark ? S.mark.rk : -1, ranks: [0, 1, 2, 3, 4].map((r) => objs.filter((o) => o.k === 1 && !o.gone && o.rk === r).length), ship: S.ship.map(Math.round), near: objs.filter((o) => o.k === 1 && Math.abs(o.p[0] - S.ship[0]) < 25 && Math.abs(o.p[1] - S.ship[1]) < 25).length, d: Math.round(S.d), v: Math.round(S.v), dead: S.dead, objs: objs.length, zone: S.zone }; // (tests)
export const _jump = (d) => { if (S) { S.d = d; S.nextGiant = d; } }; // (tests)
export const _fuseTest = () => { // (tests) deux astéroïdes identiques devant le vaisseau, marqués puis fusionnés
  if (!S) return null; const a = debris(1, [S.ship[0] - 12, S.ship[1] + 8, S.cam[2] - 500], 99999, [0, 0]), b = debris(1, [S.ship[0] + 12, S.ship[1] + 8, S.cam[2] - 520], 99999, [0, 0]); a.test = b.test = true; objs.push(a, b);
  const pa = proj(a), pb = proj(b); return pa && pb ? [pa, pb].map((q) => ({ x: Math.round(q.x), y: Math.round(q.y) })) : null; };
export const _scr = () => objs.filter((o) => o.test && !o.gone).map((o) => { const q = proj(o); return q && { x: Math.round(q.x), y: Math.round(q.y) }; });
export const _bh = () => { if (S) { const n = debris(4, [S.ship[0] + 20, S.ship[1], S.cam[2] - 320], 99999, [0, 0]); objs.push(n); } };
export const _hit = () => { if (S) objs.push({ k: 1, sd: 40, p: [S.ship[0], S.ship[1], S.cam[2] - 40], r: 4, c: [0.6, 0.5, 0.45], seed: 0.3 }); }; // (tests)
