// Critical — Élevage : on fait grandir son propre astre, de la poussière d'étoile à la galaxie, puis on monte le niveau de sa galaxie.
// Nourriture (« poussière stellaire ») gagnée en jouant (fusions, secteurs) et offerte chaque jour ; un soin toutes les 3 h rend l'astre heureux.
// Plus il est heureux au moment d'évoluer, plus il a de chances de devenir une variante rare. Galaxie : niveaux 1 à 25, sa rareté monte
// tous les 5 niveaux (spirale → critique) ; au niveau 25, le skin exclusif « Soleil gardien » (7:3) est débloqué dans la Collection.
// api : { paint(canvas, clé, px, live, free), name(clé), unlock(clé), toast, vib, sfx, today(), rare(tier) → bool (variante à pouvoir existante) }
const KEY = 'critical.pet.v1';
const st = { stage: 0, v: 0, xp: 0, glvl: 0, gxp: 0, food: 25, mood: 70, careAt: 0, day: '', born: 0, reward: false, fed: 0, evo: [] };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
let api = { paint: () => {}, name: (k) => k, unlock: () => {}, toast: () => {}, vib: () => {}, sfx: () => {}, today: () => '', rare: () => false, style: () => [] };
export const NEED = [30, 45, 60, 80, 100, 130, 160, 200, 240, 280, 330, 380]; // XP pour passer du rang i au rang i + 1 (≈ 1 mois de jeu régulier jusqu'à la galaxie)
export const GNEED = (l) => 120 + l * 8, GMAX = 25, FEED = 10, CARE_H = 3, SKIN = '7:3';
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
export function feed() { if (st.food < FEED) return { ok: false }; st.food -= FEED; st.fed++; st.mood = Math.min(100, st.mood + 4); return { ok: true, ev: gain(FEED * 2) }; }
export function care() { if (Date.now() - st.careAt < CARE_H * 3600e3) return { ok: false }; st.careAt = Date.now(); st.mood = Math.min(100, st.mood + 25); return { ok: true, ev: gain(8) }; }
// Nourriture gagnée en jouant (appelé en fin de partie : Univers, Blitz, Shaker)
export function fromRun(run) { const n = Math.max(1, Math.min(40, Math.round((run.fusions || 0) / 8 + (run.depth || 0) * 2))); st.food += n; save(); return n; }
export const admin = { food: (n) => { st.food += n; save(); }, xp: (n) => gain(n), reset: () => { Object.assign(st, { stage: 0, v: 0, xp: 0, glvl: 0, gxp: 0, food: 25, mood: 70, careAt: 0, reward: false, fed: 0, evo: [] }); save(); } };
export function init(a) { api = { ...api, ...a }; daily(); }
export const badge = () => (Date.now() - st.careAt >= CARE_H * 3600e3) || st.food >= FEED; // quelque chose à faire : pastille sur l'accueil

/* ---------------- la nurserie : fond spatial animé, l'astre au centre, nourrir / prendre soin ---------------- */
const CSS = `#pet{position:fixed;inset:0;z-index:60;display:none;color:#fff;overflow:hidden;background:#02030c}#pet.on{display:block}
#pet canvas.pet-bg{position:absolute;inset:0;width:100%;height:100%}
.pet-ui{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:calc(env(safe-area-inset-top,0px) + 14px) 18px calc(env(safe-area-inset-bottom,0px) + 18px);box-sizing:border-box}
.pet-top{width:100%;display:flex;align-items:center;justify-content:space-between}.pet-x{width:42px;height:42px;border-radius:21px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.08);color:#fff;font-size:17px}
.pet-food{display:flex;align-items:center;gap:6px;padding:8px 14px;border-radius:20px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18);font:800 14px var(--disp,system-ui)}.pet-food i{font-style:normal;color:#ffd75a}
.pet-h{margin:12px 0 0;font:900 13px var(--disp,system-ui);letter-spacing:.2em;color:#c79bff;text-transform:uppercase}.pet-n{margin:4px 0 0;font:900 26px var(--disp,system-ui);text-align:center;text-shadow:0 0 22px rgba(160,120,255,.7)}
.pet-s{margin:4px 0 0;font:600 12.5px var(--font,system-ui);color:rgba(255,255,255,.7);text-align:center}
.pet-stage{position:relative;flex:1;width:100%;min-height:200px;display:grid;place-items:center}.pet-stage canvas{width:min(68vw,300px);height:min(68vw,300px);cursor:pointer;touch-action:manipulation}
.pet-bars{width:100%;max-width:380px;display:flex;flex-direction:column;gap:8px}.pet-bar{display:flex;align-items:center;gap:10px;font:700 11px var(--font,system-ui);color:rgba(255,255,255,.75)}.pet-bar span{width:74px}.pet-bar i{flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.1);overflow:hidden}.pet-bar b{display:block;height:100%;border-radius:5px;transition:width .4s}.pet-bar em{font-style:normal;min-width:66px;text-align:right}
.pet-btns{width:100%;max-width:380px;display:flex;gap:10px;margin-top:14px}.pet-btns button{flex:1;height:54px;border-radius:20px;border:0;font:800 13px var(--disp,system-ui);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}.pet-btns button small{font:600 10.5px var(--font,system-ui);opacity:.8}
.pet-feed{background:linear-gradient(135deg,#ffb347,#ff5fd8)}.pet-care{background:linear-gradient(135deg,#4df3ff,#8a6bff)}.pet-btns button:disabled{opacity:.4}
.pet-tip{margin:12px 0 0;max-width:380px;font:500 11.5px var(--font,system-ui);line-height:1.4;color:rgba(255,255,255,.55);text-align:center}
.pet-pop{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) scale(.8);opacity:0;pointer-events:none;text-align:center;transition:opacity .4s,transform .4s}.pet-pop.on{opacity:1;transform:translate(-50%,-50%) scale(1)}.pet-pop b{display:block;font:900 24px var(--disp,system-ui);text-shadow:0 0 24px #ff4fd8}.pet-pop span{font:700 13px var(--font,system-ui)}
@media (prefers-reduced-motion:reduce){.pet-pop{transition:none}}`;
let root = null, raf = 0, bg, bx, pc, parts = [], flash = 0, pop = null, popT = 0, t0 = 0;
const STARS = Array.from({ length: 140 }, (_, i) => { const h = (n) => { const x = Math.sin(n * 127.1 + i * 311.7) * 43758.5453; return x - Math.floor(x); }; return { x: h(1), y: h(2), z: 0.2 + h(3) * 0.8, p: h(4) * 6.28 }; });
function drawBg(t) { // nébuleuse qui respire, trois couches d'étoiles en parallaxe, poussières qui tournent autour de l'astre
  const W = bg.clientWidth, H = bg.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (bg.width !== Math.round(W * k)) { bg.width = Math.round(W * k); bg.height = Math.round(H * k); }
  bx.setTransform(k, 0, 0, k, 0, 0); bx.fillStyle = '#02030c'; bx.fillRect(0, 0, W, H);
  const neb = (x, y, r, c, a) => { const g = bx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); bx.fillStyle = g; bx.fillRect(x - r, y - r, r * 2, r * 2); };
  bx.globalCompositeOperation = 'lighter';
  neb(W * (0.3 + 0.05 * Math.sin(t * 0.1)), H * 0.3, W * 0.9, '90,60,220', 0.22); neb(W * (0.75 + 0.05 * Math.cos(t * 0.08)), H * 0.62, W * 0.8, '255,70,180', 0.15); neb(W * 0.5, H * 0.45, W * 0.55, '60,200,255', 0.10 + 0.04 * Math.sin(t * 0.5));
  for (const s of STARS) { const y = (s.y + t * 0.004 * s.z) % 1, a = (0.3 + 0.7 * Math.abs(Math.sin(t * s.z * 1.5 + s.p))) * s.z; bx.fillStyle = `rgba(220,230,255,${a})`; bx.fillRect(s.x * W, y * H, 1 + s.z * 1.4, 1 + s.z * 1.4); }
  const cx = W / 2, cy = pc ? pc.getBoundingClientRect().top + pc.clientHeight / 2 : H * 0.45; // poussières en orbite
  for (let i = 0; i < 46; i++) { const a = t * (0.2 + (i % 5) * 0.05) + i * 2.39, r = 90 + (i * 37) % 120 + 6 * Math.sin(t + i); bx.fillStyle = `rgba(${i % 3 ? '200,180,255' : '255,220,150'},${0.35 + 0.3 * Math.sin(t * 2 + i)})`; bx.beginPath(); bx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.45, 1.2 + (i % 3) * 0.5, 0, 6.283); bx.fill(); }
  for (const p of parts) { p.l += 1 / 60; const q = Math.min(1, p.l / p.m), x = p.x + (cx - p.x) * q * q, y = p.y + (cy - p.y) * q * q; bx.fillStyle = `rgba(255,215,120,${1 - q * 0.6})`; bx.beginPath(); bx.arc(x, y, 3 * (1 - q * 0.5), 0, 6.283); bx.fill(); }
  parts = parts.filter((p) => p.l < p.m);
  if (flash > 0) { bx.fillStyle = `rgba(255,255,255,${flash})`; bx.fillRect(0, 0, W, H); flash = Math.max(0, flash - 0.03); }
  bx.globalCompositeOperation = 'source-over';
}
function loop(now) { raf = requestAnimationFrame(loop); const t = (now - t0) / 1000; drawBg(t); const s = 1 + 0.03 * Math.sin(t * 2) + (popT > now ? 0.12 * ((popT - now) / 600) : 0); pc.style.transform = `scale(${s.toFixed(3)})`; api.paint(pc, key(), Math.min(300, innerWidth * 0.68), true, true); }
function render() {
  const I = info(), $ = (s) => root.querySelector(s);
  $('.pet-food b').textContent = fmt(I.food);
  $('.pet-n').textContent = I.galaxy ? `Galaxie ${I.galName}` : api.name(I.key);
  $('.pet-s').textContent = I.galaxy ? `Niveau ${I.glvl} / ${GMAX}` + (I.glvl >= GMAX ? ' · maximum atteint' : ` · rareté supérieure au niveau ${Math.min(GMAX, (Math.floor(I.glvl / 5) + 1) * 5)}`) : `Rang ${I.stage + 1} / 13 · prochaine évolution : ${api.name(String(I.stage + 1))}`;
  $('.pet-xp b').style.width = Math.round((I.cur / I.need) * 100) + '%'; $('.pet-xp em').textContent = `${fmt(I.cur)} / ${fmt(I.need)}`;
  $('.pet-mood b').style.width = I.mood + '%'; $('.pet-mood em').textContent = I.mood >= 80 ? 'comblé' : I.mood >= 50 ? 'heureux' : I.mood >= 30 ? 'calme' : 's\'ennuie';
  const fb = $('.pet-feed'), cb = $('.pet-care'); fb.disabled = I.food < FEED; cb.disabled = I.careIn > 0;
  fb.querySelector('small').textContent = `${FEED} poussières stellaires`; cb.querySelector('small').textContent = I.careIn > 0 ? `dans ${Math.ceil(I.careIn / 60000) >= 60 ? Math.ceil(I.careIn / 3600000) + ' h' : Math.ceil(I.careIn / 60000) + ' min'}` : 'disponible';
  $('.pet-tip').textContent = I.galaxy ? (I.glvl >= GMAX ? 'Ta galaxie a atteint son sommet : le skin exclusif « Soleil gardien » t\'attend dans Collection › Cartes.' : `Chaque niveau la rend plus brillante ; tous les 5 niveaux, sa rareté monte. Au niveau ${GMAX} : un skin exclusif.`)
    : `Chance de variante rare à la prochaine évolution : ${Math.round(I.rare * 100)} % (plus ton astre est heureux, plus elle monte). Gagne de la poussière stellaire en jouant : fusions et secteurs atteints.`;
}
function showPop(title, sub) { const p = root.querySelector('.pet-pop'); p.querySelector('b').textContent = title; p.querySelector('span').textContent = sub || ''; p.classList.add('on'); clearTimeout(p._t); p._t = setTimeout(() => p.classList.remove('on'), 2200); }
function events(ev) {
  for (const e of ev || []) {
    if (e.t === 'evo') { flash = 0.85; popT = performance.now() + 600; api.vib([30, 60, 30]); api.sfx(); showPop(e.galaxy ? 'GALAXIE !' : 'ÉVOLUTION !', (e.rare ? 'Variante rare : ' : '') + api.name(e.key)); }
    else if (e.t === 'lvl') showPop('NIVEAU ' + e.l, 'Ta galaxie grandit');
    else if (e.t === 'rar') { flash = 0.6; showPop('RARETÉ SUPÉRIEURE', 'Galaxie ' + e.name); }
    else if (e.t === 'skin') { flash = 0.9; showPop('SKIN EXCLUSIF !', 'Soleil gardien débloqué'); api.toast('Skin exclusif débloqué : Soleil gardien (Collection › Cartes)'); }
  }
}
export function open() {
  if (!root) {
    const st2 = document.createElement('style'); st2.textContent = CSS; document.head.append(st2);
    root = document.createElement('div'); root.id = 'pet';
    root.innerHTML = `<canvas class="pet-bg"></canvas><div class="pet-ui"><div class="pet-top"><button class="pet-x" aria-label="Fermer">✕</button><div class="pet-food"><i>✦</i><b>0</b></div></div>
<p class="pet-h">Élevage</p><p class="pet-n"></p><p class="pet-s"></p><div class="pet-stage"><canvas class="pet-c" aria-label="Ton astre : touche-le"></canvas><div class="pet-pop"><b></b><span></span></div></div>
<div class="pet-bars"><div class="pet-bar pet-xp"><span>Croissance</span><i><b style="background:linear-gradient(90deg,#4df3ff,#ff4fd8)"></b></i><em></em></div><div class="pet-bar pet-mood"><span>Humeur</span><i><b style="background:linear-gradient(90deg,#ffb347,#5dffc0)"></b></i><em></em></div></div>
<div class="pet-btns"><button class="pet-feed">Nourrir<small></small></button><button class="pet-care">Prendre soin<small></small></button></div><p class="pet-tip"></p></div>`;
    document.body.append(root); bg = root.querySelector('.pet-bg'); bx = bg.getContext('2d'); pc = root.querySelector('.pet-c');
    root.querySelector('.pet-x').addEventListener('click', close);
    root.querySelector('.pet-feed').addEventListener('click', () => { const r = feed(); if (!r.ok) return api.toast('Plus assez de poussière stellaire : joue une partie pour en gagner'); const W = innerWidth, H = innerHeight; for (let i = 0; i < 14; i++) parts.push({ x: W * (0.2 + Math.random() * 0.6), y: H * 0.95, l: 0, m: 0.6 + Math.random() * 0.4 }); popT = performance.now() + 300; api.vib(12); events(r.ev); render(); });
    root.querySelector('.pet-care').addEventListener('click', () => { const r = care(); if (!r.ok) return; flash = 0.25; popT = performance.now() + 500; api.vib([10, 30, 10]); showPop('♥', 'Ton astre est ravi'); events(r.ev); render(); });
    pc.addEventListener('click', () => { popT = performance.now() + 350; api.vib(6); });
  }
  daily(); render(); root.classList.add('on'); t0 = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
export function close() { if (!root) return; root.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; }
