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
void main(){float m=aK.w<.5?1.45:aK.w>1.5?3.2:1.05;vec3 p=aC.xyz+vec3(aQ*aC.w*m,0.);vUV=aQ*m;vK=aK;vS=aS;gl_Position=uProj*vec4(p,1.);}`;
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
  float ang=atan(vUV.y,vUV.x),edge=.78+.22*n2(vec2(ang*2.2+vS.x*40.,vS.x*9.));if(d>edge)discard;
  float dd=d/edge;vec3 n=normalize(vec3(vUV/edge,sqrt(max(0.,1.-dd*dd))));n.xy+=(vec2(n2(vUV*5.+vS.x*13.),n2(vUV*5.+vS.x*31.))-.5)*.9;n=normalize(n);
  float Ld=max(dot(n,normalize(uSun)),0.);vec3 c=col*(.05+Ld*1.25)*(.7+.6*n2(vUV*8.+vS.x*5.));float a=smoothstep(edge,edge-.04,d);o=vec4(c*a,a);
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
let S = null, W = 0, H = 0, DPR = 1, objs = [], inst = null, vao = {};
const rnd = (a, b) => a + Math.random() * (b - a);
function reset() {
  S = { cam: [0, 0, 0], ship: [0, 0], tgt: [0, 0], v: 160, d: 0, t: 0, roll: 0, bank: 0, shake: 0, flash: 0, dead: false, deadT: 0, zone: 0, zoneT: -9, nextGiant: 260, nextAst: 0, cracks: [], best: +(localStorage.getItem('critical.voyage.best') || 0) };
  objs = []; for (let i = 0; i < 70; i++) spawnAst(-rnd(200, 2600));
  spawnGiant(-1400, true);
}
const zone = () => ZONES.reduce((z, x, i) => (S.d >= x.at ? i : z), 0);
function spawnAst(dz) { const z = ZONES[zone()], s = S; objs.push({ k: 1, sd: -dz, p: [rnd(-CX - 14, CX + 14), rnd(-CY - 10, CY + 10), s.cam[2] + dz], r: rnd(1.6, 7) * (Math.random() < 0.08 ? 2.5 : 1), c: [0.55 + rnd(-0.1, 0.1), 0.5, 0.47].map((v, i) => v * (0.8 + 0.4 * z.p[0][i] / 255)), seed: Math.random(), vel: [rnd(-6, 6), rnd(-4, 4)] }); }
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
function step(dt) {
  const s = S; s.t += dt;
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
    if (o.k === 1 && o.p[2] < z0 + o.r && o.p[2] > s.cam[2] - o.r && Math.hypot(dx, dy) < o.r + 0.9) { crash(dx, dy); break; }
    if (o.k === 0 && Math.abs(rz) < o.r && Math.hypot(dx, dy, rz) < o.r) { crash(dx, dy); break; } }
  objs = objs.filter((o) => o.p[2] - s.cam[2] < o.r + 30);
}
function crash(dx, dy) { const s = S; s.dead = true; s.deadT = 0; s.shake = 18; s.flash = 0.8; api.vib([80, 40, 160]); api.snd.boom && api.snd.boom(3);
  const cx = W / 2 - dx * 8, cy = H / 2 + dy * 8; for (let i = 0; i < 9; i++) { const a = rnd(0, 6.283), L = rnd(80, Math.max(W, H)); const pts = [[cx, cy]]; let x = cx, y = cy; for (let k = 0; k < 6; k++) { x += Math.cos(a + rnd(-0.4, 0.4)) * L / 6; y += Math.sin(a + rnd(-0.4, 0.4)) * L / 6; pts.push([x, y]); } s.cracks.push(pts); }
  if (s.d > s.best) { s.best = Math.floor(s.d); try { localStorage.setItem('critical.voyage.best', String(s.best)); } catch (e) { /* ignore */ } }
  setTimeout(() => { if (root && S === s) root.querySelector('.vy-end').classList.add('on'); }, 1600);
  root.querySelector('.vy-end b').textContent = fmt(s.d) + ' km'; root.querySelector('.vy-end .vy-rec').textContent = 'Record : ' + fmt(Math.max(s.best, s.d)) + ' km';
}
const fmt = (n) => Math.floor(n).toLocaleString('fr-FR');
function draw() {
  const s = S, z = ZONES[s.zone], fov = (68 + Math.min(32, (s.v - 160) * 0.07)) * Math.PI / 180, P = persp(fov, W / H, 0.5, 9000);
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
  for (const { o, r } of list) { const x = r[0] * c - r[1] * sn + sh[0] * -r[2] * 0.01, y = r[0] * sn + r[1] * c + sh[1] * -r[2] * 0.01; D.set([x, y, r[2], o.r, o.c[0], o.c[1], o.c[2], o.k, o.seed, o.cl || 0, o.spin || 0, Math.min(1, Math.max(0, (o.sd + r[2]) / (o.sd * 0.28)))], n * 12); n++; }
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
  const zt = s.t - s.zoneT; if (zt < 3.2) { hx.globalAlpha = Math.min(1, zt * 2, (3.2 - zt) * 2); hx.font = '900 20px Orbitron,system-ui'; hx.fillStyle = '#fff'; hx.shadowColor = '#ff4fd8'; hx.shadowBlur = 18; hx.fillText(ZONES[s.zone].n.toUpperCase(), W / 2, H * 0.3); hx.shadowBlur = 0; hx.globalAlpha = 1; }
  if (s.cracks.length) { hx.strokeStyle = 'rgba(230,245,255,.85)'; hx.lineWidth = 1.6; for (const pts of s.cracks) { hx.beginPath(); pts.forEach(([x, y], i) => (i ? hx.lineTo(x, y) : hx.moveTo(x, y))); hx.stroke(); } hx.fillStyle = `rgba(255,40,60,${Math.max(0, 0.35 - s.deadT * 0.15)})`; hx.fillRect(0, 0, W, H); }
}
function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; if (W !== root.clientWidth || H !== root.clientHeight) resize(); step(dt); draw(); }
function resize() { DPR = Math.min(devicePixelRatio || 1, 1.5); W = root.clientWidth; H = root.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); hud.width = Math.round(W * DPR); hud.height = Math.round(H * DPR); }
// ---------- pilotage : le doigt déplace le vaisseau (relatif) ----------
let drag = null;
function onDown(e) { drag = { x: e.clientX, y: e.clientY }; }
function onMove(e) { if (!drag || !S || S.dead) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; S.tgt[0] = Math.max(-CX, Math.min(CX, S.tgt[0] + dx * 0.22)); S.tgt[1] = Math.max(-CY, Math.min(CY, S.tgt[1] - dy * 0.22)); }
function onUp() { drag = null; }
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
    root.innerHTML = '<canvas class="vy-gl"></canvas><canvas class="vy-hud"></canvas><button class="vy-x" aria-label="Quitter">✕</button><span class="vy-tag">PROTOTYPE · ADMIN</span><div class="vy-end"><h2>TOUCHÉ</h2><small>Tu es tombé après</small><b></b><small class="vy-rec"></small><div><button class="vy-again">Repartir</button><button class="vy-quit">Quitter</button></div></div>';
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
export const _state = () => S && { ship: S.ship.map(Math.round), near: objs.filter((o) => o.k === 1 && Math.abs(o.p[0] - S.ship[0]) < 25 && Math.abs(o.p[1] - S.ship[1]) < 25).length, d: Math.round(S.d), v: Math.round(S.v), dead: S.dead, objs: objs.length, zone: S.zone }; // (tests)
export const _jump = (d) => { if (S) { S.d = d; S.nextGiant = d; } }; // (tests)
export const _hit = () => { if (S) objs.push({ k: 1, sd: 40, p: [S.ship[0], S.ship[1], S.cam[2] - 40], r: 4, c: [0.6, 0.5, 0.45], seed: 0.3 }); }; // (tests)
