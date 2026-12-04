// Critical — Observatoire (prototype admin) : on fouille un ciel infini au télescope pour découvrir planètes, étoiles, trous noirs, galaxies…
// Le ciel est fait de cases générées à partir d'une graine propre au joueur (js/obsart.js) : chaque objet a une vraie position.
// Lentille au centre : filtre (visible, infrarouge, radio, rayons X), pose (rester immobile éclaircit l'image), mise au point, zoom.
// Une nuit = 2 min d'observation ; 3 nuits par jour (+1 par ciel clair). Découverte = récompenses + apparence jouable sur un rang du jeu.
// api : { toast, vib, sfx:{select,fuse,boom,chime}, dust(), spend(n,l), grant(n,l), xp(n), pack(id,n), setSkins(map), today() }
import * as O from './obsart.js';

const UP = { miroir: ['Miroir', 'Voir des objets plus faibles', [500, 1500, 4000, 9000]], filtres: ['Filtres', 'Débloque l\'infrarouge, puis la radio, puis les rayons X', [800, 2500, 6000]], capteur: ['Capteur', 'Poses plus rapides', [400, 1200, 3000, 7000]], monture: ['Monture', 'Plus de zoom, verrouillage plus rapide', [400, 1200, 3000, 7000]] };
const PAY = [[60, 20], [160, 45], [450, 90], [1200, 180], [3000, 400]]; // [Voidium, XP] par rareté
const PACK = [null, null, ['nebuleuse', 1], ['galaxie', 1], ['galaxie', 2]];
const NIGHT = 120, TILE = 256;
const FPAL = {
  vis: { bg: [3, 5, 14], neb: [[60, 90, 210], [150, 70, 210], [40, 130, 170]], na: 0.1, star: [[255, 255, 255], [190, 215, 255], [255, 240, 210]], ns: 46, tint: null },
  ir: { bg: [14, 4, 3], neb: [[255, 90, 40], [255, 160, 70], [210, 40, 40]], na: 0.24, star: [[255, 150, 110], [255, 110, 80]], ns: 26, tint: [255, 110, 50] },
  radio: { bg: [2, 10, 8], neb: [[40, 255, 160], [20, 170, 130]], na: 0.13, star: [[120, 255, 190]], ns: 12, tint: [60, 255, 170] },
  x: { bg: [8, 3, 16], neb: [[170, 80, 255], [90, 60, 255]], na: 0.12, star: [[230, 200, 255], [255, 255, 255]], ns: 9, tint: [180, 110, 255] },
};
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
const make = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const CSS = `
#obs{position:fixed;inset:0;z-index:80;background:#000;color:#fff;font-family:var(--font);touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}
#obs canvas.ob-sky{position:absolute;inset:0;width:100%;height:100%}
.ob-top{position:absolute;left:0;right:0;top:0;display:flex;align-items:center;gap:8px;padding:calc(env(safe-area-inset-top) + 10px) 12px 8px;background:linear-gradient(rgba(0,0,0,.75),transparent)}
.ob-top h1{flex:1;min-width:0;margin:0;font:900 14px var(--disp);letter-spacing:.24em;background:linear-gradient(90deg,#bfe9ff,#fff,#c9b8ff);-webkit-background-clip:text;background-clip:text;color:transparent}
.ob-top h1 small{display:block;font:600 10px var(--font);letter-spacing:.06em;color:rgba(255,255,255,.6);-webkit-text-fill-color:currentColor}
.ob-x{width:38px;height:38px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#fff;font:800 16px var(--font)}
.ob-pill{padding:6px 8px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);font:800 12px var(--font);white-space:nowrap}
.ob-moons{letter-spacing:0;font-size:11px}.ob-moons i{font-style:normal;opacity:.25}.ob-moons i.on{opacity:1}
.ob-meter{position:absolute;right:10px;top:34%;width:30px;display:flex;flex-direction:column;align-items:center;gap:6px;font:800 8.5px var(--font);letter-spacing:.1em;color:rgba(255,255,255,.6)}
.ob-meter .bar{position:relative;width:12px;height:150px;border-radius:6px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16);overflow:hidden}
.ob-meter .bar u{position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(0deg,#4df3ff,#a3ffce 60%,#fff);transition:height .15s;text-decoration:none}
.ob-meter .bar b{position:absolute;left:0;right:0;bottom:0;height:0;background:repeating-linear-gradient(0deg,rgba(255,79,216,.55) 0 3px,transparent 3px 6px);transition:height .3s}
.ob-read{position:absolute;left:0;right:0;text-align:center;font:700 11px ui-monospace,Menlo,monospace;color:rgba(190,240,255,.85);text-shadow:0 0 8px rgba(0,0,0,.9);pointer-events:none}
.ob-hint{position:absolute;left:16px;right:16px;text-align:center;font:700 13px var(--font);text-shadow:0 1px 8px #000;pointer-events:none;transition:opacity .3s}
.ob-panel{position:absolute;left:0;right:0;bottom:0;padding:10px 12px calc(env(safe-area-inset-bottom) + 12px);display:flex;flex-direction:column;gap:9px;background:linear-gradient(transparent,rgba(0,0,0,.82) 22%)}
.ob-seg{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}.ob-seg button{height:36px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#fff;font:800 11.5px var(--font)}
.ob-seg button.on{border-color:transparent;color:#000;background:var(--fc,#fff);box-shadow:0 0 14px var(--fc,#fff)}.ob-seg button.lk{opacity:.4}
.ob-sl{display:grid;grid-template-columns:86px 1fr 40px;align-items:center;gap:8px;font:700 11.5px var(--font);color:rgba(255,255,255,.8)}.ob-sl input{width:100%;accent-color:#9fe8ff}.ob-sl output{font:800 11px ui-monospace,Menlo,monospace;color:#9fe8ff;text-align:right}
.ob-row{display:flex;gap:6px}.ob-row button{flex:1;height:44px;border-radius:15px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.07);color:#fff;font:800 12.5px var(--font)}
.ob-row button.go{flex:1.6;border:0;color:#03101c;background:linear-gradient(135deg,#bfe9ff,#7fd6ff 50%,#c9b8ff);box-shadow:0 6px 22px rgba(127,214,255,.35)}.ob-row button.go[disabled]{opacity:.45}
.ob-sheet{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;background:rgba(3,5,14,.94);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);padding:calc(env(safe-area-inset-top) + 12px) 14px calc(env(safe-area-inset-bottom) + 14px);overflow-y:auto;animation:obin .25s ease}
@keyframes obin{from{opacity:0;transform:translateY(16px)}}
.ob-sheet h2{display:flex;align-items:center;gap:10px;margin:0 0 4px;font:900 16px var(--disp);letter-spacing:.14em}.ob-sheet h2 span{flex:1}.ob-sheet>p{margin:0 0 12px;font:500 12px/1.45 var(--font);color:rgba(255,255,255,.65)}
.ob-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.ob-card{position:relative;padding:6px 4px 8px;border-radius:16px;text-align:center;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.ob-card canvas{display:block;margin:0 auto;width:78px;height:78px}
.ob-card b{display:block;font:800 10.5px var(--font);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ob-card small{font:700 9.5px var(--font)}.ob-card i{position:absolute;top:5px;right:6px;font-style:normal;font-size:11px}
.ob-up{display:grid;grid-template-columns:1fr auto;gap:4px 10px;align-items:center;padding:12px;margin-bottom:8px;border-radius:18px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)}.ob-up b{font:800 14px var(--font)}.ob-up small{grid-column:1;font:500 11px var(--font);color:rgba(255,255,255,.6)}
.ob-up .pips{grid-column:1;display:flex;gap:4px}.ob-up .pips i{width:20px;height:6px;border-radius:3px;background:rgba(255,255,255,.15)}.ob-up .pips i.on{background:linear-gradient(90deg,#7fd6ff,#c9b8ff);box-shadow:0 0 6px #7fd6ff}
.ob-up button{grid-row:1/4;grid-column:2;min-width:96px;height:42px;border-radius:14px;border:0;font:800 12px var(--font);color:#03101c;background:linear-gradient(135deg,#ffd36b,#ffb347)}.ob-up button[disabled]{background:rgba(255,255,255,.1);color:rgba(255,255,255,.5)}
.ob-rev{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:20px;background:radial-gradient(70% 50% at 50% 38%,rgba(var(--rc),.28),rgba(0,0,0,.94) 70%);animation:obin .35s ease;overflow-y:auto}
.ob-rev .sub{font:800 11px var(--disp);letter-spacing:.3em;color:rgb(var(--rc))}.ob-rev canvas{width:240px;height:240px;animation:obfloat 5s ease-in-out infinite}@keyframes obfloat{50%{transform:translateY(-6px) scale(1.02)}}
.ob-rev input{width:min(300px,86vw);height:44px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;text-align:center;font:900 18px var(--disp);letter-spacing:.04em}
.ob-rev .ty{font:700 13px var(--font);color:rgba(255,255,255,.75)}.ob-facts{width:min(330px,90vw);display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font:600 11.5px var(--font)}.ob-facts span{color:rgba(255,255,255,.55)}.ob-facts b{text-align:right;font-weight:700}
.ob-gain{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}.ob-gain span{padding:5px 10px;border-radius:11px;background:rgba(255,255,255,.08);font:800 12px var(--font)}
.ob-rev .ob-row{width:min(330px,90vw)}
.ob-flash{position:absolute;inset:0;pointer-events:none;background:#fff;opacity:0;transition:opacity .5s}
`;

let api = null, root = null, cv = null, ctx = null, raf = 0, S = null, V = null, night = null, last = 0, modal = false;
let expo = 0, lock = { id: null, p: 0 }, drag = null, meter = 0, meterX = 0, target = null, hintT = '', W = 0, H = 0, DPR = 1;
const tiles = new Map(), cells = new Map(), sprs = new Map(), el = {};
const FILT = () => O.FILTERS.findIndex((f) => f[0] === V.filter);
const gain = () => 0.6 + 0.11 * S.up.miroir + (S.clear ? 0.08 : 0);
const expoTime = () => 4 - 0.6 * S.up.capteur;
const zoomMax = () => 3 + 1.25 * S.up.monture;
const lockTime = () => 1.6 - 0.15 * S.up.monture;
const lens = () => ({ x: W / 2, y: H * 0.42, r: Math.min(W * 0.4, H * 0.27) });
const FCOL = { vis: '#e8f4ff', ir: '#ff8a50', radio: '#4dffb0', x: '#b98cff' };

function daily() { const d = api.today ? api.today() : new Date().toISOString().slice(0, 10); if (S.day === d) return; S.day = d; S.clear = O.rng(O.hash(S.seed, Date.parse(d) / 864e5 | 0))() < 0.3; S.nights = 3 + (S.clear ? 1 : 0); O.save(); }
function objsAt(ci, cj) { const k = ci + ',' + cj; let o = cells.get(k); if (!o) { o = O.cellObjs(S.seed, ci, cj); cells.set(k, o); if (cells.size > 600) cells.delete(cells.keys().next().value); } return o; }
const isFound = (id) => S.found.some((f) => f.id === id);

// ---------- ciel : tuiles pré-dessinées par filtre ----------
function tile(f, tx, ty) {
  const k = f + tx + ',' + ty; let t = tiles.get(k); if (t) return t;
  const P = FPAL[f], c = document.createElement('canvas'); c.width = c.height = TILE; const x = c.getContext('2d'), ox = tx * TILE, oy = ty * TILE;
  x.fillStyle = rgba(P.bg, 1); x.fillRect(0, 0, TILE, TILE);
  const M = 600; x.globalCompositeOperation = 'lighter';
  for (let mx = Math.floor((ox - 320) / M); mx <= Math.floor((ox + TILE + 320) / M); mx++) for (let my = Math.floor((oy - 320) / M); my <= Math.floor((oy + TILE + 320) / M); my++) {
    const r = O.rng(O.hash(S.seed, mx, my, 3)); for (let i = 0; i < 3; i++) { const bx = mx * M + r() * M - ox, by = my * M + r() * M - oy, br = 110 + r() * 210, col = P.neb[Math.floor(r() * P.neb.length)], a = P.na * (0.4 + r() * 0.8);
      if (bx + br < 0 || by + br < 0 || bx - br > TILE || by - br > TILE) continue; const g = x.createRadialGradient(bx, by, 0, bx, by, br); g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(bx - br, by - br, br * 2, br * 2);
      if (f === 'radio') { x.strokeStyle = rgba(col, a * 0.9); x.lineWidth = 1; for (let k2 = 1; k2 <= 4; k2++) { x.beginPath(); x.ellipse(bx, by, br * k2 * 0.2, br * k2 * 0.16, 0.4, 0, 6.3); x.stroke(); } } } }
  const r = O.rng(O.hash(S.seed, tx, ty, 11 + FILT()));
  for (let i = 0; i < P.ns; i++) { const sx = r() * TILE, sy = r() * TILE, m = r() ** 3, col = P.star[Math.floor(r() * P.star.length)];
    if (m > 0.55) { const g = x.createRadialGradient(sx, sy, 0, sx, sy, 2 + m * 5); g.addColorStop(0, rgba(col, 0.9)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(sx - 8, sy - 8, 16, 16); }
    x.fillStyle = rgba(col, 0.35 + m * 0.65); const s = 0.5 + m * 1.3; x.fillRect(sx - s / 2, sy - s / 2, s, s); }
  tiles.set(k, c); if (tiles.size > 140) tiles.delete(tiles.keys().next().value); return c;
}
function drawSky(x0, y0, x1, y1, f) { for (let tx = Math.floor(x0 / TILE); tx <= Math.floor(x1 / TILE); tx++) for (let ty = Math.floor(y0 / TILE); ty <= Math.floor(y1 / TILE); ty++) ctx.drawImage(tile(f, tx, ty), tx * TILE, ty * TILE, TILE + 0.5, TILE + 0.5); }
// sprite d'un objet, teinté selon le filtre
function spr(o, f) {
  const k = o.id + f; let c = sprs.get(k); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d');
  O.paint(x, 100, 100, 70, o); const t = FPAL[f].tint;
  if (t) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = rgba(t, 0.55); x.fillRect(0, 0, 200, 200); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(100, 100, 0, 100, 100, 100); g.addColorStop(0, rgba(t, 0.25)); g.addColorStop(1, rgba(t, 0)); x.fillStyle = g; x.fillRect(0, 0, 200, 200); }
  sprs.set(k, c); if (sprs.size > 80) sprs.delete(sprs.keys().next().value); return c;
}
function cloudAt(wx, wy) { if (!night || !night.clouds.length) return 0; let s = 0; const t = night.t; for (const c of night.clouds) { const dx = wx - (c.x + c.vx * t), dy = wy - c.y, d = Math.sqrt(dx * dx + dy * dy) / c.r; if (d < 1) s += (1 - d * d) * c.a; } return clamp(s); }

// ---------- image ----------
function frame(now) {
  raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
  if (!modal && night) { night.t += dt; night.left -= dt; if (night.left <= 0) endNight(); }
  if (!drag && !modal) expo = Math.min(1, expo + dt / expoTime());
  const L = lens(), z = V.zoom, f = V.filter, fi = FILT();
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  // vue large
  ctx.save(); ctx.translate(L.x - V.x, L.y - V.y); drawSky(V.x - L.x, V.y - L.y, V.x - L.x + W, V.y - L.y + H, f);
  if (night) for (const c of night.clouds) { const cx = c.x + c.vx * night.t, g = ctx.createRadialGradient(cx, c.y, 0, cx, c.y, c.r); g.addColorStop(0, `rgba(20,24,34,${c.a * 0.9})`); g.addColorStop(1, 'rgba(20,24,34,0)'); ctx.fillStyle = g; ctx.fillRect(cx - c.r, c.y - c.r, c.r * 2, c.r * 2); }
  for (const o of S.found) { const sx = o.x, sy = o.y; if (Math.abs(sx - V.x) > W || Math.abs(sy - V.y) > H) continue; ctx.strokeStyle = rgba(O.RAR[o.rar][1], 0.7); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, 6.3); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '700 10px system-ui'; ctx.textAlign = 'left'; ctx.fillText(o.name, sx + 10, sy + 3); }
  ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(L.x, L.y, L.r, 0, 6.3, true); ctx.fill('evenodd');
  // lentille
  ctx.save(); ctx.beginPath(); ctx.arc(L.x, L.y, L.r, 0, 6.3); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
  const rad = L.r / z, cl = cloudAt(V.x, V.y), g0 = gain() * expo * (1 - cl * 0.85);
  ctx.save(); ctx.translate(L.x, L.y); ctx.scale(z, z); ctx.translate(-V.x, -V.y); ctx.globalAlpha = 0.55 + 0.45 * expo; drawSky(V.x - rad, V.y - rad, V.x + rad, V.y + rad, f); ctx.globalAlpha = 1;
  // étoiles fines que seul le télescope montre
  const P = FPAL[f], C2 = 48; for (let i = Math.floor((V.x - rad) / C2); i <= Math.floor((V.x + rad) / C2); i++) for (let j = Math.floor((V.y - rad) / C2); j <= Math.floor((V.y + rad) / C2); j++) { const r = O.rng(O.hash(S.seed, i, j, 21 + fi)); for (let k = 0; k < 7; k++) { const sx = i * C2 + r() * C2, sy = j * C2 + r() * C2, m = r(); if (m > 0.35 + 0.5 * expo) continue; ctx.fillStyle = rgba(P.star[k % P.star.length], 0.3 + 0.6 * expo * (1 - m)); const s = (0.6 + (1 - m)) / z * 1.4; ctx.fillRect(sx - s / 2, sy - s / 2, s, s); } }
  // objets cachés
  target = null; let best = 0, hidden = 0;
  for (let ci = Math.floor((V.x - 700) / O.CELL); ci <= Math.floor((V.x + 700) / O.CELL); ci++) for (let cj = Math.floor((V.y - 700) / O.CELL); cj <= Math.floor((V.y + 700) / O.CELL); cj++) for (const o of objsAt(ci, cj)) {
    if (isFound(o.id)) continue; const dx = o.x - V.x, dy = o.y - V.y, d = Math.sqrt(dx * dx + dy * dy), seenF = o.f.includes(f), canF = o.f.some((ff) => O.FILTERS.findIndex((q) => q[0] === ff) <= S.up.filtres);
    const near = clamp(1 - d / 650); if (seenF && gain() + 0.08 >= o.mag) best = Math.max(best, near); else if (near > 0) hidden = Math.max(hidden, near * (canF ? 0.6 : 1));
    if (!seenF || d > rad + o.size * 2) continue;
    const vis = clamp((g0 - o.mag) / 0.18), q = clamp(1 - Math.abs(V.focus - o.fz) / 0.22); if (vis <= 0.01) continue;
    const s = spr(o, f), sz = o.size * 2.6, blur = (1 - q) * 10 / z, flick = vis < 0.5 ? 0.6 + 0.4 * Math.sin(now / 90 + o.seed) : 1, a = vis * (0.35 + 0.65 * q) * flick;
    if (blur > 0.3) { for (let k = 0; k < 6; k++) { const an = k * 1.047; ctx.globalAlpha = a / 4; ctx.drawImage(s, o.x - sz + Math.cos(an) * blur, o.y - sz + Math.sin(an) * blur, sz * 2, sz * 2); } }
    else { ctx.globalAlpha = a; ctx.drawImage(s, o.x - sz, o.y - sz, sz * 2, sz * 2); }
    ctx.globalAlpha = 1; const px = o.size * z;
    if (vis > 0.6 && q > 0.72 && px >= 9 && d * z < L.r * 0.45) target = o;
  }
  ctx.restore();
  meter += (best - meter) * 0.15; meterX += (hidden - meterX) * 0.1;
  // grain de la pose
  if (expo < 1) { ctx.globalAlpha = (1 - expo) * 0.55; for (let k = 0; k < 140; k++) { ctx.fillStyle = Math.random() < 0.5 ? '#fff' : '#7fb0ff'; ctx.fillRect(L.x - L.r + Math.random() * L.r * 2, L.y - L.r + Math.random() * L.r * 2, 1.2, 1.2); } ctx.globalAlpha = 1; }
  const vg = ctx.createRadialGradient(L.x, L.y, L.r * 0.6, L.x, L.y, L.r); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = vg; ctx.fillRect(L.x - L.r, L.y - L.r, L.r * 2, L.r * 2);
  ctx.restore();
  // monture de la lentille, réticule, verrouillage
  ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,225,255,.5)'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r + 2, 0, 6.3); ctx.stroke();
  ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(190,225,255,.25)'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r + 8, 0, 6.3); ctx.stroke();
  for (let k = 0; k < 72; k++) { const a = (k / 72) * 6.283, l = k % 6 ? 4 : 9; ctx.beginPath(); ctx.moveTo(L.x + Math.cos(a) * (L.r + 8), L.y + Math.sin(a) * (L.r + 8)); ctx.lineTo(L.x + Math.cos(a) * (L.r + 8 + l), L.y + Math.sin(a) * (L.r + 8 + l)); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(190,225,255,.35)'; ctx.beginPath(); for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { ctx.moveTo(L.x + a * L.r * 0.12, L.y + b * L.r * 0.12); ctx.lineTo(L.x + a * L.r * 0.4, L.y + b * L.r * 0.4); } ctx.stroke();
  ctx.strokeStyle = 'rgba(190,225,255,.2)'; ctx.beginPath(); ctx.arc(L.x, L.y, L.r * 0.45, 0, 6.3); ctx.stroke();
  if (target && night && !modal) { if (lock.id !== target.id) lock = { id: target.id, p: 0 }; lock.p += dt / lockTime(); }
  else lock.p = Math.max(0, lock.p - dt * 2);
  if (lock.p > 0 && target) { const px = L.x + (target.x - V.x) * z, py = L.y + (target.y - V.y) * z, rr = Math.max(16, target.size * z * 1.4); ctx.strokeStyle = '#7fffd4'; ctx.lineWidth = 3; ctx.shadowColor = '#7fffd4'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(px, py, rr, -1.57, -1.57 + 6.283 * Math.min(1, lock.p)); ctx.stroke(); ctx.shadowBlur = 0;
    for (const k of [0, 1, 2, 3]) { const a = k * 1.5708 + now / 600; ctx.beginPath(); ctx.moveTo(px + Math.cos(a) * (rr + 4), py + Math.sin(a) * (rr + 4)); ctx.lineTo(px + Math.cos(a) * (rr + 12), py + Math.sin(a) * (rr + 12)); ctx.stroke(); } }
  if (lock.p >= 1 && target) { const o = target; lock = { id: null, p: 0 }; discover(o); }
  hud(L, cl);
}
function hud(L, cl) {
  el.meter.style.height = Math.round(meter * 100) + '%'; el.meterX.style.height = Math.round(meterX * 100) + '%';
  el.read.style.top = L.y + L.r + 18 + 'px'; el.read.textContent = `RA ${(V.x / 100).toFixed(2)} · DEC ${(-V.y / 100).toFixed(2)} · ×${V.zoom.toFixed(1)} · POSE ${Math.round(expo * 100)} %${cl > 0.15 ? ' · NUAGES' : ''}`;
  let h = '';
  if (!night) h = S.nights > 0 ? 'Explore librement, puis lance une nuit pour pouvoir verrouiller une découverte.' : 'Plus de nuit aujourd\'hui : reviens demain (tu peux explorer le ciel).';
  else if (lock.p > 0.05 && target) h = 'Verrouillage… ne bouge plus !';
  else if (target) h = 'Objet net : garde-le au centre.';
  else if (meter > 0.65) h = 'Signal très fort tout près…';
  else if (meterX > 0.5 && meter < 0.3) h = S.up.filtres < 3 ? 'Un signal inconnu : un autre filtre le verrait peut-être.' : 'Un signal : essaie un autre filtre.';
  if (h !== hintT) { hintT = h; el.hint.textContent = h; } el.hint.style.top = L.y - L.r - 40 + 'px';
  if (night) { const s = Math.max(0, Math.ceil(night.left)); el.time.textContent = `🌙 ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; el.time.style.color = s <= 15 ? '#ff9b8a' : ''; }
}

// ---------- nuit ----------
function startNight() {
  if (night || S.nights <= 0) return; S.nights--; O.save();
  const r = O.rng((Math.random() * 2 ** 31) | 0), clouds = []; if (!S.clear) for (let i = 0; i < 4; i++) clouds.push({ x: V.x + (r() - 0.5) * 1400, y: V.y + (r() - 0.5) * 900, r: 160 + r() * 260, vx: (r() < 0.5 ? -1 : 1) * (12 + r() * 20), a: 0.5 + r() * 0.4 });
  night = { t: 0, left: NIGHT, finds: [], clouds }; api.sfx.select && api.sfx.select(); paintUI();
  api.toast(S.clear ? 'Nuit claire : le ciel est parfait ✨' : 'La nuit tombe : quelques nuages passent…');
}
function endNight() {
  const n = night; night = null; paintUI(); modal = true;
  const sh = make('div', 'ob-sheet'); sh.innerHTML = `<h2><span>L'AUBE SE LÈVE</span></h2><p>${n.finds.length ? `${n.finds.length} découverte${n.finds.length > 1 ? 's' : ''} cette nuit.` : 'Aucune découverte cette nuit : le ciel garde ses secrets… Écoute le signal et essaie les filtres.'} Nuits restantes aujourd'hui : ${S.nights}.</p>`;
  const g = make('div', 'ob-grid'); n.finds.forEach((o) => g.append(cardOf(o))); sh.append(g);
  const row = make('div', 'ob-row'), ok = make('button', 'go', 'Continuer'); ok.style.marginTop = '14px'; ok.addEventListener('click', () => { sh.remove(); modal = false; }); row.append(ok); sh.append(row); root.append(sh);
}
// ---------- découverte ----------
function discover(o) {
  const f = { id: o.id, type: o.type, rar: o.rar, seed: o.seed, x: o.x, y: o.y, f: o.f, name: O.code(o), at: Date.now(), by: V.filter };
  S.found.push(f); O.save(); if (night) night.finds.push(f);
  const [v, xp] = PAY[o.rar]; api.grant(v, 'Observatoire'); api.xp(xp); const pk = PACK[o.rar]; if (pk) api.pack(pk[0], pk[1]);
  if (api.sfx.rare) api.sfx.rare(o.rar); else if (api.sfx.chime) api.sfx.chime();
  api.vib && api.vib(o.rar >= 3 ? [30, 40, 60] : 25);
  el.flash.style.transition = 'none'; el.flash.style.opacity = 0.9; requestAnimationFrame(() => { el.flash.style.transition = 'opacity .9s'; el.flash.style.opacity = 0; });
  reveal(f, true);
}
function reveal(f, isNew) {
  modal = true; const R = O.RAR[f.rar], T = O.TYPES[f.type], tier = T[1];
  const w = make('div', 'ob-rev'); w.style.setProperty('--rc', R[1].join(','));
  const c = make('canvas'), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = 240 * d; const x = c.getContext('2d'); x.scale(d, d); O.paint(x, 120, 120, 84, f);
  const inp = make('input'); inp.maxLength = 24; inp.value = f.name; inp.addEventListener('change', () => { const v = inp.value.replace(/[<>]/g, '').trim(); f.name = v || O.code(f); inp.value = f.name; O.save(); });
  w.append(make('div', 'sub', (isNew ? 'NOUVELLE DÉCOUVERTE · ' : '') + R[0].toUpperCase()), c, inp, make('div', 'ty', `${T[0]} · baptise-la comme tu veux`));
  w.append(make('div', 'ob-facts', O.facts(f).map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join('')));
  if (isNew) { const [v, xp] = PAY[f.rar], pk = PACK[f.rar]; w.append(make('div', 'ob-gain', `<span>+${fmt(v)} Voidium</span><span>+${xp} XP</span>${pk ? `<span>+${pk[1]} pack ${pk[0] === 'galaxie' ? 'Galaxie' : 'Nébuleuse'}</span>` : ''}`)); }
  const row = make('div', 'ob-row');
  if (tier != null) { const on = S.eq[tier] === f.id, b = make('button', on ? '' : 'go', on ? 'Retirer de la partie' : 'Utiliser dans la partie');
    b.addEventListener('click', () => { if (S.eq[tier] === f.id) delete S.eq[tier]; else S.eq[tier] = f.id; O.save(); api.setSkins(O.skinMap()); api.toast(S.eq[tier] === f.id ? `${f.name} remplace maintenant l'astre de ce rang dans tes parties !` : 'Apparence d\'origine rétablie'); b.textContent = S.eq[tier] === f.id ? 'Retirer de la partie' : 'Utiliser dans la partie'; b.className = S.eq[tier] === f.id ? '' : 'go'; });
    row.append(b); }
  const ok = make('button', tier == null ? 'go' : '', 'Continuer'); ok.addEventListener('click', () => { inp.dispatchEvent(new Event('change')); w.remove(); modal = !!root.querySelector('.ob-sheet,.ob-rev'); if (!modal) last = 0; refreshSheets(); }); row.append(ok); w.append(row);
  root.append(w);
}
function cardOf(f) { const c = make('div', 'ob-card'), cv2 = make('canvas'); cv2.width = cv2.height = 156; O.paint(cv2.getContext('2d'), 78, 78, 50, f); const R = O.RAR[f.rar], tier = O.TYPES[f.type][1];
  c.append(cv2, make('b', '', f.name), make('small', '', `<span style="color:${`rgb(${R[1].join(',')})`}">${R[0]}</span> · ${O.TYPES[f.type][0]}`)); if (tier != null && S.eq[tier] === f.id) c.append(make('i', '', '🎮'));
  c.addEventListener('click', () => reveal(f, false)); return c; }
// ---------- Atlas, télescope ----------
let sheetFns = [];
function refreshSheets() { sheetFns = sheetFns.filter((fn) => fn()); }
function atlas() {
  modal = true; const sh = make('div', 'ob-sheet'), head = make('h2', '', '<span>ATLAS</span>'), x = make('button', 'ob-x', '✕'); head.append(x); sh.append(head);
  const p = make('p'), g = make('div', 'ob-grid'); sh.append(p, g);
  const fill = () => { if (!sh.isConnected) return false; const n = S.found.length, by = [0, 0, 0, 0, 0]; S.found.forEach((f) => by[f.rar]++);
    p.innerHTML = n ? `${n} découverte${n > 1 ? 's' : ''} · ${by.map((k, i) => (k ? `${k} ${O.RAR[i][0].toLowerCase()}${k > 1 ? 's' : ''}` : '')).filter(Boolean).join(' · ')}. Touche une découverte pour la renommer ou l'utiliser dans la partie (🎮 = utilisée).` : 'Ton Atlas est vide : lance une nuit d\'observation !';
    g.textContent = ''; S.found.slice().sort((a, b) => b.rar - a.rar || b.at - a.at).forEach((f) => g.append(cardOf(f))); return true; };
  root.append(sh); fill(); sheetFns.push(fill); x.addEventListener('click', () => { sh.remove(); modal = false; last = 0; });
}
function scope() {
  modal = true; const sh = make('div', 'ob-sheet'), head = make('h2', '', '<span>TÉLESCOPE</span>'), x = make('button', 'ob-x', '✕'); head.append(x); sh.append(head);
  const p = make('p'), box = make('div'); sh.append(p, box);
  const fill = () => { if (!sh.isConnected) return false; p.innerHTML = `Améliore ton télescope avec tes Voidium (solde : <b>${fmt(api.dust())}</b>). La chance et le flair comptent toujours le plus.`; box.textContent = '';
    for (const k in UP) { const [n, d, costs] = UP[k], lv = S.up[k], cost = costs[lv], u = make('div', 'ob-up');
      u.innerHTML = `<b>${n} · niveau ${lv}</b><small>${d}${k === 'filtres' ? ` (actuel : ${O.FILTERS.slice(0, lv + 1).map((f) => f[1]).join(', ')})` : ''}</small><div class="pips">${costs.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</div>`;
      const b = make('button', '', cost == null ? 'Maximum' : `${fmt(cost)} V`); b.disabled = cost == null || api.dust() < cost;
      b.addEventListener('click', () => { if (cost == null || !api.spend(cost, 'Télescope : ' + n)) return; S.up[k]++; O.save(); api.sfx.select && api.sfx.select(); api.toast(`${n} amélioré !`); V.zoom = Math.min(V.zoom, zoomMax()); paintUI(); fill(); });
      u.append(b); box.append(u); }
    const adm = make('div', 'ob-row'), b1 = make('button', '', '+3 nuits (admin)'); b1.addEventListener('click', () => { S.nights += 3; O.save(); paintUI(); api.toast('+3 nuits'); }); adm.append(b1); adm.style.marginTop = '6px'; box.append(adm); return true; };
  root.append(sh); fill(); sheetFns.push(fill); x.addEventListener('click', () => { sh.remove(); modal = false; last = 0; });
}
// ---------- interface ----------
function paintUI() {
  el.moons.innerHTML = Array.from({ length: Math.max(3, S.nights) }, (_, i) => `<i class="${i < S.nights ? 'on' : ''}">🌙</i>`).join('');
  el.weather.textContent = S.clear ? '✨' : '☁'; el.weather.title = S.clear ? 'Ciel clair' : 'Nuageux';
  el.go.disabled = !!night || S.nights <= 0; el.go.textContent = night ? 'Nuit en cours' : S.nights > 0 ? '🌙 Commencer la nuit' : 'Plus de nuit aujourd\'hui';
  el.time.hidden = !night;
  el.seg.querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', O.FILTERS[i][0] === V.filter); b.classList.toggle('lk', i > S.up.filtres); b.textContent = (i > S.up.filtres ? '🔒 ' : '') + O.FILTERS[i][1].replace('Infrarouge', 'Infra'); b.style.setProperty('--fc', FCOL[O.FILTERS[i][0]]); });
  el.zoom.max = zoomMax(); el.zoom.value = V.zoom; el.zo.textContent = '×' + V.zoom.toFixed(1);
}
function resize() { DPR = Math.min(2, window.devicePixelRatio || 1); W = root.clientWidth; H = root.clientHeight; cv.width = W * DPR; cv.height = H * DPR; }
export function open(a) {
  api = a; if (root) return; S = O.state(); daily();
  if (!document.getElementById('ob-css')) { const s = make('style'); s.id = 'ob-css'; s.textContent = CSS; document.head.append(s); }
  V = { x: (S.pos && S.pos[0]) || 0, y: (S.pos && S.pos[1]) || 0, zoom: 2, filter: 'vis', focus: 0.5 };
  root = make('div'); root.id = 'obs'; cv = make('canvas', 'ob-sky'); ctx = cv.getContext('2d'); root.append(cv);
  const top = make('div', 'ob-top'), x = make('button', 'ob-x', '✕'); top.append(x, make('h1', '', 'OBSERVATOIRE<small>prototype admin</small>'));
  el.time = make('div', 'ob-pill'); el.weather = make('div', 'ob-pill'); el.moons = make('div', 'ob-pill ob-moons'); top.append(el.time, el.weather, el.moons); root.append(top);
  const m = make('div', 'ob-meter', '<span>SIGNAL</span>'), bar = make('div', 'bar'); el.meter = make('u'); el.meterX = make('b'); bar.append(el.meterX, el.meter); m.append(bar, make('span', '', '<span style="color:#ff8ad8">▮</span> autre filtre')); root.append(m);
  el.read = make('div', 'ob-read'); el.hint = make('div', 'ob-hint'); root.append(el.read, el.hint);
  const pan = make('div', 'ob-panel'); el.seg = make('div', 'ob-seg');
  O.FILTERS.forEach(([id], i) => { const b = make('button'); b.addEventListener('click', () => { if (i > S.up.filtres) { api.toast('Filtre verrouillé : améliore les Filtres du télescope'); return; } if (V.filter !== id) { V.filter = id; expo = 0; lock.p = 0; api.sfx.select && api.sfx.select(); el.flash.style.transition = 'none'; el.flash.style.background = FCOL[id]; el.flash.style.opacity = 0.35; requestAnimationFrame(() => { el.flash.style.transition = 'opacity .5s'; el.flash.style.opacity = 0; }); paintUI(); } }); el.seg.append(b); });
  const sl = (name, min, max, step, val, on) => { const r = make('div', 'ob-sl'), i = make('input'), o = make('output'); i.type = 'range'; i.min = min; i.max = max; i.step = step; i.value = val; i.addEventListener('input', () => on(+i.value, o)); r.append(make('span', '', name), i, o); on(+val, o); return [r, i, o]; };
  const [fr] = sl('Mise au point', 0, 1, 0.005, V.focus, (v, o) => { V.focus = v; o.textContent = Math.round(v * 100); });
  const [zr, zi, zo] = sl('Zoom', 1.5, zoomMax(), 0.1, V.zoom, (v, o) => { V.zoom = v; o.textContent = '×' + v.toFixed(1); expo = Math.max(0, expo - 0.15); }); el.zoom = zi; el.zo = zo;
  const row = make('div', 'ob-row'), bA = make('button', '', '📖 Atlas'), bT = make('button', '', '🔭 Télescope'); el.go = make('button', 'go');
  bA.addEventListener('click', atlas); bT.addEventListener('click', scope); el.go.addEventListener('click', startNight); row.append(bA, el.go, bT);
  pan.append(el.seg, fr, zr, row); root.append(pan);
  el.flash = make('div', 'ob-flash'); root.append(el.flash);
  document.body.append(root); resize(); window.addEventListener('resize', resize); paintUI();
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; const k = 1 / Math.sqrt(V.zoom); V.x -= (e.clientX - drag.x) * k; V.y -= (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; expo = Math.max(0, expo - 0.06); lock.p = 0; });
  const up = () => { drag = null; S.pos = [Math.round(V.x), Math.round(V.y)]; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  x.addEventListener('click', close);
  last = 0; raf = requestAnimationFrame(frame);
  if (!S.seen) { S.seen = 1; O.save(); setTimeout(() => tuto(), 300); }
}
function tuto() { modal = true; const sh = make('div', 'ob-sheet'); sh.innerHTML = `<h2><span>BIENVENUE À L'OBSERVATOIRE</span></h2><p>Le ciel cache des planètes, des étoiles, des trous noirs et même des galaxies. À toi de les trouver.</p>
<p>👆 <b>Fais glisser</b> le ciel pour déplacer le télescope.<br>📶 La jauge <b>SIGNAL</b> monte quand un objet est tout près.<br>⏳ <b>Reste immobile</b> : la pose éclaircit l'image et révèle les objets faibles.<br>🎯 Règle la <b>mise au point</b> jusqu'à ce que l'objet soit net, et zoome s'il est trop petit.<br>🌈 Certains objets ne se voient qu'en <b>infrarouge</b>, en <b>radio</b> ou en <b>rayons X</b>.<br>🔒 Garde-le au centre : il est <b>verrouillé</b>, et il est à toi.</p>
<p>Une nuit dure 2 minutes, et tu as 3 nuits par jour (une de plus quand le ciel est clair). Tes plus belles planètes et étoiles peuvent remplacer les astres de ta partie !</p>`;
  const row = make('div', 'ob-row'), ok = make('button', 'go', 'C\'est parti'); ok.addEventListener('click', () => { sh.remove(); modal = false; last = 0; }); row.append(ok); sh.append(row); root.append(sh); }
export function close() { if (!root) return; cancelAnimationFrame(raf); S.pos = [Math.round(V.x), Math.round(V.y)]; if (night) { S.nights++; } O.save(); window.removeEventListener('resize', resize); root.remove(); root = null; night = null; modal = false; tiles.clear(); sprs.clear(); }
export const _dbg = () => ({ V, S, night, lock, objsAt, expo: () => expo }); // tests navigateur
