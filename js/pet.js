// Critical — Élevage : on fait grandir son propre astre, de la poussière d'étoile à la galaxie, puis on monte le niveau de sa galaxie.
// Nourriture (« poussière stellaire ») gagnée en jouant (fusions, secteurs) et offerte chaque jour ; un soin toutes les 3 h rend l'astre heureux.
// Plus il est heureux au moment d'évoluer, plus il a de chances de devenir une variante rare. Galaxie : niveaux 1 à 25, sa rareté monte
// tous les 5 niveaux (spirale → critique) ; au niveau 25, le skin exclusif « Soleil gardien » (7:3) est débloqué dans la Collection.
// api : { paint(canvas, clé, px, live, free), name(clé), unlock(clé), toast, vib, sfx, today(), rare(tier) → bool (variante à pouvoir existante) }
import * as LQ from './liquid.js';
const KEY = 'critical.pet.v1';
const st = { stage: 0, v: 0, xp: 0, glvl: 0, gxp: 0, food: 25, mood: 70, careAt: 0, day: '', born: 0, reward: false, fed: 0, evo: [], eDay: '', eXp: 0 };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
let api = { big: () => null, snd: {}, paint: () => {}, name: (k) => k, unlock: () => {}, toast: () => {}, vib: () => {}, sfx: () => {}, today: () => '', rare: () => false, style: () => [] };
export const NEED = [30, 45, 60, 80, 100, 130, 160, 200, 240, 280, 330, 380]; // XP pour passer du rang i au rang i + 1 (≈ 1 mois de jeu régulier jusqu'à la galaxie)
export const GNEED = (l) => 120 + l * 8, GMAX = 25, FEED = 1, CARE_H = 1, E_CAP = 60, SKIN = '7:3'; // 1 toucher = 1 poussière ; une caresse par heure ; énergie (gouttes) : 60 XP par jour au plus
const GAL_NAMES = ['spirale', 'barrée dorée', 'émeraude', 'annulaire', 'prismatique', 'critique'];
const fmt = (n) => Math.round(n).toLocaleString('fr-FR');
export const key = () => (st.stage >= 12 ? '12:' + Math.min(5, Math.floor(st.glvl / 5)) : st.v ? st.stage + ':' + st.v : String(st.stage));
export const rareChance = () => Math.min(0.25, 0.06 + (st.mood / 100) * 0.19); // 6 % (astre délaissé) à 25 % (astre comblé)
export function info() { const g = st.stage >= 12; return { ...st, key: key(), galaxy: g, need: g ? GNEED(st.glvl) : NEED[st.stage], cur: g ? st.gxp : st.xp, careIn: Math.max(0, st.careAt + CARE_H * 3600e3 - Date.now()), rare: rareChance(), galName: GAL_NAMES[Math.min(5, Math.floor(st.glvl / 5))] }; }
function daily() { // cadeau du jour ; l'humeur baisse un peu les jours sans soin (jamais de mort, jamais de perte)
  const d = api.today(); if (!d || st.day === d) return false;
  if (st.day) { const gap = Math.max(1, Math.round((Date.parse(d) - Date.parse(st.day)) / 864e5)); st.mood = Math.max(15, st.mood - 12 * (gap - 1)); }
  st.day = d; st.food += 15; if (!st.born) st.born = Date.now(); save(); return true;
}
function gain(x) { // expérience : évolutions et niveaux de galaxie ; renvoie les événements (évolution, niveau, récompense)
  const ev = []; x = Math.max(0, Math.round(x));
  while (x > 0) {
    if (st.stage < 12) { const need = NEED[st.stage], take = Math.min(x, need - st.xp); st.xp += take; x -= take; if (st.xp >= need) { st.xp = 0; evolve(ev); } }
    else { if (st.glvl >= GMAX) { st.gxp = 0; break; } const need = GNEED(st.glvl), take = Math.min(x, need - st.gxp); st.gxp += take; x -= take; if (st.gxp >= need) { st.gxp = 0; st.glvl++; ev.push({ t: 'lvl', l: st.glvl }); if (st.glvl % 5 === 0) ev.push({ t: 'rar', name: GAL_NAMES[Math.min(5, st.glvl / 5)] }); if (st.glvl >= GMAX && !st.reward) { st.reward = true; api.unlock(SKIN); ev.push({ t: 'skin' }); } } }
  }
  save(); return ev;
}
function evolve(ev) { // nouveau rang ; chance de variante rare (pouvoir) ou de style, selon l'humeur
  st.stage++; st.v = 0;
  if (st.stage >= 12) { st.glvl = 1; st.gxp = 0; ev.push({ t: 'evo', key: key(), galaxy: true }); st.evo.push(key()); return; }
  const r = Math.random();
  if (api.rare(st.stage) && r < rareChance()) st.v = 1;
  else { const sty = api.style(st.stage); if (sty.length && r < rareChance() + 0.3) st.v = sty[Math.floor(Math.random() * sty.length)]; }
  ev.push({ t: 'evo', key: key(), rare: st.v === 1 }); st.evo.push(key());
}
export function feed() { if (st.food < FEED) return { ok: false }; st.food -= FEED; st.fed++; st.mood = Math.min(100, st.mood + 0.4); return { ok: true, ev: gain(2) }; } // un toucher sur l'astre
export const energyLeft = () => { const d = api.today(); if (st.eDay !== d) { st.eDay = d; st.eXp = 0; } return Math.max(0, E_CAP - st.eXp); };
export function drink(v) { const x = Math.min(Math.max(0, Math.round(v)), energyLeft()); st.eXp += x; st.mood = Math.min(100, st.mood + 3); return { x, ev: gain(x) }; } // une goutte d'énergie absorbée
export function care() { if (Date.now() - st.careAt < CARE_H * 3600e3) return { ok: false }; st.careAt = Date.now(); st.mood = Math.min(100, st.mood + 25); return { ok: true, ev: gain(8) }; }
// Nourriture gagnée en jouant (appelé en fin de partie : Univers, Blitz, Shaker)
export function fromRun(run) { const n = Math.max(1, Math.min(40, Math.round((run.fusions || 0) / 8 + (run.depth || 0) * 2))); st.food += n; save(); return n; }
export const admin = { food: (n) => { st.food += n; save(); }, xp: (n) => gain(n), reset: () => { Object.assign(st, { stage: 0, v: 0, xp: 0, glvl: 0, gxp: 0, food: 25, mood: 70, careAt: 0, reward: false, fed: 0, evo: [], eDay: '', eXp: 0 }); save(); } };
export function init(a) { api = { ...api, ...a }; daily(); }
export const badge = () => (Date.now() - st.careAt >= CARE_H * 3600e3) || st.food >= 10; // quelque chose à faire : pastille sur l'accueil

/* ---------------- la nurserie ----------------
   Une seule toile : fond spatial animé + astre (haute définition) + fumée lumineuse ; par-dessus, un calque de verre liquide (js/liquid.js)
   pour les billes d'énergie, qui réfracte cette toile. Gestes : toucher l'astre = le nourrir (combo) ; glisser sur le côté = le faire tourner
   (plus vite = plus d'énergie) ; la fumée forme des billes qui fusionnent en gouttes ; glisser une goutte dans l'astre = il l'absorbe. */
const CSS = `#pet{position:fixed;inset:0;z-index:60;display:none;color:#fff;overflow:hidden;background:#02030c;touch-action:none;user-select:none;-webkit-user-select:none}#pet.on{display:block}
#pet canvas{position:absolute;inset:0;width:100%;height:100%}#pet .pet-gl{pointer-events:none}
.pet-ui{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px calc(env(safe-area-inset-bottom,0px) + 18px);box-sizing:border-box;pointer-events:none}
.pet-ui button,.pet-top{pointer-events:auto}
.pet-top{width:100%;display:flex;align-items:center;justify-content:space-between}.pet-x{width:42px;height:42px;border-radius:21px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:17px}
.pet-food{display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:20px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);font:800 14px var(--disp,system-ui)}.pet-food i{font-style:normal;color:#ffd75a}.pet-food.bump{animation:pet-b .25s}
@keyframes pet-b{50%{transform:scale(1.12)}}
.pet-h{margin:10px 0 0;font:900 12px var(--disp,system-ui);letter-spacing:.2em;color:#c79bff;text-transform:uppercase}.pet-n{margin:3px 0 0;font:900 25px var(--disp,system-ui);text-align:center;text-shadow:0 0 22px rgba(160,120,255,.7)}
.pet-s{margin:3px 0 0;font:600 12px var(--font,system-ui);color:rgba(255,255,255,.7);text-align:center}
.pet-sp{flex:1}
.pet-bars{width:100%;max-width:380px;display:flex;flex-direction:column;gap:7px}.pet-bar{display:flex;align-items:center;gap:10px;font:700 11px var(--font,system-ui);color:rgba(255,255,255,.75)}.pet-bar span{width:78px}.pet-bar i{flex:1;height:8px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.pet-bar b{display:block;height:100%;border-radius:4px;transition:width .3s}.pet-bar em{font-style:normal;min-width:70px;text-align:right}
.pet-btns{width:100%;max-width:380px;display:flex;gap:10px;margin-top:12px}.pet-btns button{flex:1;height:50px;border-radius:20px;border:0;font:800 13px var(--disp,system-ui);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:linear-gradient(135deg,#4df3ff,#8a6bff)}.pet-btns button small{font:600 10.5px var(--font,system-ui);opacity:.85}.pet-btns button:disabled{opacity:.4}
.pet-tip{margin:10px 0 0;max-width:380px;font:500 11.5px var(--font,system-ui);line-height:1.4;color:rgba(255,255,255,.6);text-align:center}
.pet-pop{position:absolute;left:50%;top:22%;transform:translate(-50%,-50%) scale(.8);opacity:0;pointer-events:none;text-align:center;transition:opacity .4s,transform .4s;width:90%}.pet-pop.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.pet-pop b{display:block;font:900 24px var(--disp,system-ui);text-shadow:0 0 24px #ff4fd8}.pet-pop span{font:700 13px var(--font,system-ui)}`;
let root = null, raf = 0, cv, cx, gl = null, glC, W = 0, H = 0, DPR = 1, rig = null, rigKey = '', rigPx = 0, last = 0, T = 0;
let rot = 0, surf = 0, omega = 0, squash = 0, combo = 0, comboT = 0, energy = 0, flash = 0;
let smoke = [], sparks = [], floats = [], orbs = [], drag = null, ptr = null;
const hsl = (h, s2, l) => { const k = (n) => (n + h / 30) % 12, a = s2 * Math.min(l, 1 - l), f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)); };
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const STARS = Array.from({ length: 150 }, (_, i) => { const h = (n) => { const x = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); }; return { x: h(1), y: h(2), z: 0.2 + h(3) * 0.8, p: h(4) * 6.28 }; });
const C = () => ({ x: W / 2, y: H * 0.47, R: Math.min(W * 0.3, H * 0.2, 150) }); // centre et rayon visible de l'astre
const col = () => (rig ? rig.color : [200, 180, 255]);
function ensureRig() { const k = key(), c = C(), px = Math.round(c.R / 0.36); if (k !== rigKey || Math.abs(px - rigPx) > 4) { rig = api.big(k, px); rigKey = k; rigPx = px; } }
function resize() { DPR = Math.min(devicePixelRatio || 1, 2); W = root.clientWidth; H = root.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
function burst(x, y, n, c, sp) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + Math.random()); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 0, m: 0.5 + Math.random() * 0.4, c, s: 1.5 + Math.random() * 2 }); } }
function float(txt, x, y, c) { floats.push({ txt, x, y, l: 0, c }); }
function step(dt) {
  const c = C();
  surf -= omega * dt * 0.45; omega *= Math.exp(-dt * 0.8); // axe vertical : la surface défile vers la droite (omega > 0) ou la gauche if (Math.abs(omega) < 0.02) omega = 0;
  squash *= Math.exp(-dt * 9); if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  // fumée lumineuse : libérée par le bord de l'astre quand il tourne vite
  const sp = Math.abs(omega), dir = Math.sign(omega) || 1;
  if (sp > 1.2) {
    const n = Math.min(14, sp * dt * 14 + (Math.random() < sp * dt * 9 % 1 ? 1 : 0));
    const heat = Math.min(1, sp / 14); // plus ça tourne, plus la fumée est intense et colorée (arc-en-ciel à pleine vitesse)
    for (let i = 0; i < n; i++) { const yy = (Math.random() * 2 - 1) * 0.9, side = Math.random() < 0.75 ? dir : -dir, ex = side * Math.sqrt(1 - yy * yy), tv = sp * c.R * 0.2;
      const hue = (T * 90 + Math.random() * 140 + (yy + 1) * 60) % 360, hc = hsl(hue, 1, 0.62), base = col(), cl = base.map((v, j) => Math.round(v + (hc[j] - v) * heat));
      smoke.push({ x: c.x + ex * c.R * 0.96, y: c.y + yy * c.R * 0.96, vx: dir * tv + ex * 14, vy: yy * 14 - 10 * Math.random(), l: 0, m: 1.3 + Math.random() * 0.9 + heat * 0.6, s: 10 + Math.random() * 12 + heat * 14, a: 0.4 + heat * 0.55, cl, tx: null }); }
    if (energyLeft() > 0) { energy += sp * dt * 0.07; if (energy >= 1 && orbs.length < 7) { energy -= 1; spawnOrb(c); } }
  }
  for (const p of smoke) { p.l += dt; if (p.tx != null) { const k = Math.min(1, dt * 3.2); p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; } else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.exp(-dt * 1.4); p.vy *= Math.exp(-dt * 1.4); } p.s += dt * 16; }
  smoke = smoke.filter((p) => p.l < p.m); if (smoke.length > 260) smoke.splice(0, smoke.length - 260);
  for (const p of sparks) { p.l += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; } sparks = sparks.filter((p) => p.l < p.m);
  for (const f of floats) { f.l += dt; f.y -= dt * 46; } floats = floats.filter((f) => f.l < 0.9);
  // billes d'énergie : flottent en orbite, s'attirent, fusionnent en gouttes (aire conservée)
  for (const o of orbs) {
    o.age += dt; o.r += (o.tr - o.r) * Math.min(1, dt * 7);
    if (o.eat) { o.eat += dt; const k = Math.min(1, dt * 9); o.x += (c.x - o.x) * k; o.y += (c.y - o.y) * k; o.tr = Math.max(0, o.tr - dt * 60); continue; }
    if (o === drag) continue;
    const dx = o.x - c.x, dy = o.y - c.y, d = Math.hypot(dx, dy) || 1, ring = Math.min(c.R * 1.7, W * 0.44 - o.r) + o.r * 0.3; // orbite qui reste dans l'écran
    o.vx += (-dy / d) * 10 * dt + (dx / d) * (ring - d) * 2.2 * dt; o.vy += (dx / d) * 10 * dt + (dy / d) * (ring - d) * 2.2 * dt;
    for (const q of orbs) { if (q === o || q.eat || q === drag) continue; const ex = q.x - o.x, ey = q.y - o.y, e = Math.hypot(ex, ey) || 1; if (e < 110) { o.vx += (ex / e) * 40 * dt; o.vy += (ey / e) * 40 * dt; } }
    o.vx *= Math.exp(-dt * 2.2); o.vy *= Math.exp(-dt * 2.2); o.x += o.vx * dt; o.y += o.vy * dt;
    o.x = Math.max(o.r, Math.min(W - o.r, o.x)); o.y = Math.max(H * 0.18, Math.min(H * 0.78, o.y));
  }
  for (let i = 0; i < orbs.length; i++) for (let j = i + 1; j < orbs.length; j++) { const a = orbs[i], b = orbs[j]; if (a.eat || b.eat) continue; if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.8) {
    const ra = a.tr * a.tr, rb = b.tr * b.tr, t = Math.min(42, Math.sqrt(ra + rb)); const keep = b === drag ? b : a, gone = keep === a ? b : a;
    if (keep !== drag) { keep.x = (a.x * ra + b.x * rb) / (ra + rb); keep.y = (a.y * ra + b.y * rb) / (ra + rb); }
    keep.tr = t; keep.r = Math.max(keep.r, t * 0.85); gone.dead = true; api.snd.ping && api.snd.ping(); api.vib(8); } }
  orbs = orbs.filter((o) => !o.dead && !(o.eat && o.eat > 0.4));
}
function spawnOrb(c) { const a = Math.random() * 6.283, d0 = Math.min(c.R * 1.7, W * 0.4), x = c.x + Math.cos(a) * d0, y = c.y + Math.sin(a) * d0;
  orbs.push({ x, y, r: 3, tr: 13, vx: 0, vy: 0, age: 0 });
  let n = 0; for (let i = smoke.length - 1; i >= 0 && n < 14; i--) if (smoke[i].tx == null) { smoke[i].tx = x; smoke[i].ty = y; smoke[i].m = Math.max(smoke[i].m, smoke[i].l + 0.6); n++; } } // la fumée converge vers la bille
function draw() {
  const c = C(), k = DPR; cx.setTransform(k, 0, 0, k, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#02030c'; cx.fillRect(0, 0, W, H);
  const t = RM ? 0 : T, neb = (x, y, r, cc, a) => { const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${cc},${a})`); g.addColorStop(1, `rgba(${cc},0)`); cx.fillStyle = g; cx.fillRect(x - r, y - r, r * 2, r * 2); };
  cx.globalCompositeOperation = 'lighter';
  neb(W * (0.3 + 0.05 * Math.sin(t * 0.1)), H * 0.3, W * 0.9, '90,60,220', 0.22); neb(W * (0.75 + 0.05 * Math.cos(t * 0.08)), H * 0.62, W * 0.8, '255,70,180', 0.15); neb(c.x, c.y, c.R * 3, col().join(','), 0.12 + 0.05 * Math.sin(t * 0.6) + Math.min(0.25, Math.abs(omega) * 0.012));
  for (const s of STARS) { const y = (s.y + t * 0.004 * s.z) % 1, a = (0.3 + 0.7 * Math.abs(Math.sin(t * s.z * 1.5 + s.p))) * s.z; cx.fillStyle = `rgba(220,230,255,${a})`; cx.fillRect(s.x * W, y * H, 1 + s.z * 1.4, 1 + s.z * 1.4); }
  for (let i = 0; i < 40; i++) { const a = t * (0.2 + (i % 5) * 0.05) + i * 2.39 - surf * 0.4, r = c.R * 1.25 + (i * 37) % (c.R * 1.1); cx.fillStyle = `rgba(${i % 3 ? '200,180,255' : '255,220,150'},${0.3 + 0.25 * Math.sin(t * 2 + i)})`; cx.beginPath(); cx.arc(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r * 0.42, 1.1 + (i % 3) * 0.5, 0, 6.283); cx.fill(); }
  // fumée lumineuse (sous l'astre et au-dessus du fond)
  const cc = col(), lite = cc.map((v) => Math.min(255, v + 90));
  for (const p of smoke) { const q = p.l / p.m, a = (q < 0.15 ? q / 0.15 : 1 - q) * (p.a || 0.55), pc = p.cl || cc, pl = pc.map((v) => Math.min(255, v + 90)), g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); g.addColorStop(0, `rgba(${pl.join(',')},${a})`); g.addColorStop(0.5, `rgba(${pc.join(',')},${a * 0.45})`); g.addColorStop(1, `rgba(${pc.join(',')},0)`); cx.fillStyle = g; cx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }
  cx.globalCompositeOperation = 'source-over';
  // l'astre : rotation, rebond (étirement) au toucher, léger souffle
  ensureRig(); const br = 1 + (RM ? 0 : 0.02 * Math.sin(t * 2)); if (rig) rig.draw(cx, T, c.x, c.y, 0, br * (1 + squash * 0.1), br * (1 - squash * 0.08), surf);
  cx.globalCompositeOperation = 'lighter';
  for (const p of sparks) { const a = 1 - p.l / p.m; cx.fillStyle = `rgba(${p.c},${a})`; cx.beginPath(); cx.arc(p.x, p.y, p.s * a + 0.5, 0, 6.283); cx.fill(); }
  if (flash > 0) { cx.fillStyle = `rgba(255,255,255,${flash})`; cx.fillRect(0, 0, W, H); flash = Math.max(0, flash - 0.035); }
  cx.globalCompositeOperation = 'source-over';
  for (const f of floats) { cx.globalAlpha = 1 - f.l / 0.9; cx.font = '900 18px Orbitron,system-ui'; cx.textAlign = 'center'; cx.fillStyle = f.c; cx.shadowColor = f.c; cx.shadowBlur = 12; cx.fillText(f.txt, f.x, f.y); cx.shadowBlur = 0; } cx.globalAlpha = 1;
  if (combo >= 3) { cx.font = `900 ${16 + Math.min(14, combo * 0.4)}px Orbitron,system-ui`; cx.textAlign = 'center'; cx.fillStyle = '#ffd75a'; cx.shadowColor = '#ff8a3d'; cx.shadowBlur = 16; cx.fillText('×' + combo, c.x, c.y - c.R - 26); cx.shadowBlur = 0; }
  // billes : verre liquide (WebGL) ou repli 2D
  const shapes = orbs.filter((o) => o.r > 0.5).map((o) => ({ x: o.x, y: o.y, w: o.r, h: o.r, r: o.r }));
  if (gl && shapes.length) { try { gl.render(cv, 0, 0, cv.width, cv.height, shapes.slice(0, 8), W, H, 1); glC.style.opacity = 1; } catch (e) { gl = null; } } else if (glC) glC.style.opacity = 0;
  if (!gl) for (const o of orbs) { const g = cx.createRadialGradient(o.x - o.r * 0.35, o.y - o.r * 0.4, o.r * 0.1, o.x, o.y, o.r); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.3, `rgba(${lite.join(',')},.45)`); g.addColorStop(1, `rgba(${cc.join(',')},.25)`); cx.fillStyle = g; cx.beginPath(); cx.arc(o.x, o.y, o.r, 0, 6.283); cx.fill(); cx.strokeStyle = 'rgba(255,255,255,.6)'; cx.lineWidth = 1.2; cx.stroke(); }
  for (const o of orbs) if (o.tr >= 26 && !o.eat) { cx.strokeStyle = `rgba(255,255,255,${0.35 + 0.25 * Math.sin(T * 5)})`; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(o.x, o.y, o.r + 6, 0, 6.283); cx.stroke(); } // goutte prête : elle pulse
}
function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; T += dt; if (W !== root.clientWidth || H !== root.clientHeight) resize(); step(dt); draw(); }
const ui = (s) => root.querySelector(s);
function render() {
  const I = info(), el = energyLeft();
  ui('.pet-food b').textContent = fmt(I.food);
  ui('.pet-n').textContent = I.galaxy ? `Galaxie ${I.galName}` : api.name(I.key);
  ui('.pet-s').textContent = I.galaxy ? `Niveau ${I.glvl} / ${GMAX}` + (I.glvl >= GMAX ? ' · maximum atteint' : ` · rareté supérieure au niveau ${Math.min(GMAX, (Math.floor(I.glvl / 5) + 1) * 5)}`) : `Rang ${I.stage + 1} / 13 · prochaine évolution : ${api.name(String(I.stage + 1))}`;
  ui('.pet-xp b').style.width = Math.round((I.cur / I.need) * 100) + '%'; ui('.pet-xp em').textContent = `${fmt(I.cur)} / ${fmt(I.need)}`;
  ui('.pet-mood b').style.width = I.mood + '%'; ui('.pet-mood em').textContent = I.mood >= 80 ? 'comblé' : I.mood >= 50 ? 'heureux' : I.mood >= 30 ? 'calme' : 's\'ennuie';
  ui('.pet-en b').style.width = Math.round(((E_CAP - el) / E_CAP) * 100) + '%'; ui('.pet-en em').textContent = el > 0 ? `${E_CAP - el} / ${E_CAP}` : 'rassasié';
  const cb = ui('.pet-care'); cb.disabled = I.careIn > 0; cb.querySelector('small').textContent = I.careIn > 0 ? `dans ${Math.ceil(I.careIn / 60000)} min` : 'disponible';
  ui('.pet-tip').textContent = I.food < 1 ? 'Plus de poussière stellaire : joue une partie pour en gagner. Tu peux toujours faire tourner ton astre pour récolter de l\'énergie.'
    : `Touche ton astre pour le nourrir · glisse sur le côté pour le faire tourner · ramène les gouttes d'énergie dans l'astre. Variante rare à la prochaine évolution : ${Math.round(I.rare * 100)} %.`;
}
function showPop(title, sub) { const p = ui('.pet-pop'); p.querySelector('b').textContent = title; p.querySelector('span').textContent = sub || ''; p.classList.add('on'); clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove('on'), 2200); }
function events(ev) {
  for (const e of ev || []) {
    const c = C();
    if (e.t === 'evo') { flash = 0.85; squash = 1; api.vib([30, 60, 30]); api.snd.win && api.snd.win(); burst(c.x, c.y, 60, '255,240,200', 320); showPop(e.galaxy ? 'GALAXIE !' : 'ÉVOLUTION !', (e.rare ? 'Variante rare : ' : '') + api.name(e.key)); }
    else if (e.t === 'lvl') { showPop('NIVEAU ' + e.l, 'Ta galaxie grandit'); burst(c.x, c.y, 30, '200,180,255', 220); }
    else if (e.t === 'rar') { flash = 0.6; showPop('RARETÉ SUPÉRIEURE', 'Galaxie ' + e.name); }
    else if (e.t === 'skin') { flash = 0.9; showPop('SKIN EXCLUSIF !', 'Soleil gardien débloqué'); api.toast('Skin exclusif débloqué : Soleil gardien (Collection › Cartes)'); }
  }
}
function tapFeed(x, y) { // nourrir : un toucher = une poussière ; combo pour les touchers rapides
  const c = C(), r = feed(); if (!r.ok) { squash = -0.4; api.vib(20); api.toast('Plus de poussière stellaire : joue une partie pour en gagner'); return; }
  combo = comboT > 0 ? combo + 1 : 1; comboT = 0.7; squash = 1; api.vib(combo % 5 === 0 ? 18 : 6);
  api.snd.mult && api.snd.mult(Math.min(8, 1 + Math.floor(combo / 4)));
  burst(x, y, 6 + Math.min(14, combo), '255,215,120', 140 + combo * 6); for (let i = 0; i < 3; i++) smoke.push({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 10, vx: 0, vy: 0, l: 0, m: 0.6, s: 10, tx: c.x, ty: c.y });
  float('+2', x, y - 10, '#ffd75a'); const fe = ui('.pet-food'); fe.classList.remove('bump'); void fe.offsetWidth; fe.classList.add('bump');
  events(r.ev); render();
}
function absorb(o) { const r = drink(Math.round((o.tr * o.tr) / 36)); o.eat = 0.0001; const c = C(); squash = 1; flash = 0.2; burst(c.x, c.y, 24, '200,240,255', 240); api.snd.gulp && api.snd.gulp(); api.vib([10, 30, 10]); float(r.x ? '+' + r.x : 'rassasié', c.x, c.y - c.R - 8, '#9fe9ff'); events(r.ev); render(); }
function onDown(e) {
  const p = { x: e.clientX, y: e.clientY }, c = C();
  const o = orbs.slice().reverse().find((q) => !q.eat && Math.hypot(q.x - p.x, q.y - p.y) < q.r + 16);
  if (o) { drag = o; ptr = { id: e.pointerId, mode: 'orb' }; return; }
  if (Math.hypot(p.x - c.x, p.y - c.y) < c.R * 1.7) ptr = { id: e.pointerId, mode: 'astre', x0: p.x, y0: p.y, x: p.x, y: p.y, t0: performance.now(), t: performance.now(), moved: false };
}
function onMove(e) {
  if (!ptr || e.pointerId !== ptr.id) return; const p = { x: e.clientX, y: e.clientY };
  if (ptr.mode === 'orb' && drag) { drag.x = p.x; drag.y = p.y; return; }
  const now = performance.now(), dt = Math.max(0.008, (now - ptr.t) / 1000), dx = p.x - ptr.x, dy = p.y - ptr.y, c = C();
  if (Math.hypot(p.x - ptr.x0, p.y - ptr.y0) > 10) ptr.moved = true;
  if (ptr.moved) { // glisser : couple = vitesse tangentielle (haut vers la droite = sens horaire)
    omega += (dx / dt / c.R) * 0.55; omega = Math.max(-30, Math.min(30, omega)); // axe vertical : seule la vitesse horizontale du doigt compte
  }
  ptr.x = p.x; ptr.y = p.y; ptr.t = now;
}
function onUp(e) {
  if (!ptr || e.pointerId !== ptr.id) return; const p = { x: e.clientX, y: e.clientY }, c = C();
  if (ptr.mode === 'orb' && drag) { if (Math.hypot(drag.x - c.x, drag.y - c.y) < c.R * 1.05) absorb(drag); drag = null; }
  else if (ptr.mode === 'astre' && !ptr.moved && performance.now() - ptr.t0 < 400 && Math.hypot(p.x - c.x, p.y - c.y) < c.R * 1.1) tapFeed(p.x, p.y);
  ptr = null;
}
export function open() {
  if (!root) {
    const s2 = document.createElement('style'); s2.textContent = CSS; document.head.append(s2);
    root = document.createElement('div'); root.id = 'pet';
    root.innerHTML = `<canvas class="pet-cv"></canvas><canvas class="pet-gl"></canvas><div class="pet-ui"><div class="pet-top"><button class="pet-x" aria-label="Fermer">✕</button><div class="pet-food"><i>✦</i><b>0</b></div></div>
<p class="pet-h">Élevage</p><p class="pet-n"></p><p class="pet-s"></p><div class="pet-sp"></div><div class="pet-pop"><b></b><span></span></div>
<div class="pet-bars"><div class="pet-bar pet-xp"><span>Croissance</span><i><b style="background:linear-gradient(90deg,#4df3ff,#ff4fd8)"></b></i><em></em></div><div class="pet-bar pet-mood"><span>Humeur</span><i><b style="background:linear-gradient(90deg,#ffb347,#5dffc0)"></b></i><em></em></div><div class="pet-bar pet-en"><span>Énergie du jour</span><i><b style="background:linear-gradient(90deg,#9fe9ff,#c79bff)"></b></i><em></em></div></div>
<div class="pet-btns"><button class="pet-care">Caresser<small></small></button></div><p class="pet-tip"></p></div>`;
    document.body.append(root); cv = root.querySelector('.pet-cv'); cx = cv.getContext('2d'); glC = root.querySelector('.pet-gl');
    try { gl = LQ.supported() ? LQ.glass(glC, { ior: 1.45, bezel: 16, depth: 18, disp: 0.05, blur: 0.6, tint: 0.05, fuse: 26, spec: 1.3, shadow: 0.25 }, 8) : null; } catch (e) { gl = null; }
    root.querySelector('.pet-x').addEventListener('click', close);
    root.querySelector('.pet-care').addEventListener('click', () => { const r = care(); if (!r.ok) return; const c = C(); flash = 0.2; squash = 0.6; api.vib([10, 30, 10]); api.snd.star && api.snd.star(2); burst(c.x, c.y, 26, '255,170,210', 200); float('♥', c.x, c.y - c.R - 10, '#ff8ad0'); showPop('♥', 'Ton astre est ravi'); events(r.ev); render(); });
    cv.addEventListener('pointerdown', onDown); window.addEventListener('pointermove', (e) => { if (root.classList.contains('on')) onMove(e); }); window.addEventListener('pointerup', (e) => { if (root.classList.contains('on')) onUp(e); }); window.addEventListener('pointercancel', () => { ptr = null; drag = null; });
    setInterval(() => { if (root.classList.contains('on')) render(); }, 15000);
  }
  daily(); root.classList.add('on'); resize(); render(); last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
export function close() { if (!root) return; root.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; save(); }
export const _orbs = () => orbs.map((o) => ({ x: Math.round(o.x), y: Math.round(o.y), r: Math.round(o.tr) })); // (tests)
export const _state = () => ({ omega: +omega.toFixed(2), ptr: ptr && ptr.mode, energy: +energy.toFixed(2), smoke: smoke.length }); // (tests)
