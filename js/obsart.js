// Critical — Observatoire : le ciel (généré à partir d'une graine, infini) et le dessin des objets découverts.
// Petit fichier dans CORE : il sert aussi à dessiner, dans la vraie partie, les apparences d'astres découvertes au télescope.
// Tout est déterministe : une découverte = { type, seed, rar } suffit à la redessiner à l'identique.
const KEY = 'critical.obs.v1';
export const CELL = 320; // une case de ciel (unités) contient 0 à 2 objets cachés
export const FILTERS = [['vis', 'Visible'], ['ir', 'Infrarouge'], ['radio', 'Radio'], ['x', 'Rayons X']];
export const RAR = [['Commune', [170, 190, 230]], ['Rare', [77, 243, 255]], ['Épique', [255, 79, 216]], ['Légendaire', [255, 194, 71]], ['Mythique', [255, 255, 255]]];
// type : nom, rang du jeu dont il devient l'apparence (null : Atlas seulement), filtres qui le révèlent, taille apparente
export const TYPES = {
  lune: ['Lune', 3, ['vis', 'ir'], 7], roche: ['Planète rocheuse', 4, ['vis', 'ir'], 8], ocean: ['Planète océan', 4, ['vis'], 9], lave: ['Planète de lave', 4, ['ir', 'vis'], 8], glace: ['Planète de glace', 4, ['ir'], 8],
  gaz: ['Géante gazeuse', 5, ['vis', 'ir'], 12], brune: ['Naine brune', 6, ['ir'], 9], etoile: ['Étoile', 7, ['vis', 'x'], 10], rouge: ['Géante rouge', 8, ['ir', 'vis'], 14], pulsar: ['Pulsar', 9, ['radio', 'x'], 8],
  trou: ['Trou noir', 10, ['radio', 'x'], 12], quasar: ['Quasar', 11, ['x', 'radio'], 12], systeme: ['Système planétaire', null, ['vis', 'ir'], 18], nebuleuse: ['Nébuleuse', null, ['ir', 'vis'], 26], galaxie: ['Galaxie', null, ['vis', 'radio'], 24], comete: ['Comète', null, ['vis'], 12],
};
const POOL = [['lune', 'roche', 'roche', 'gaz', 'etoile', 'ocean'], ['ocean', 'lave', 'glace', 'gaz', 'brune', 'rouge', 'nebuleuse', 'comete'], ['systeme', 'pulsar', 'rouge', 'glace', 'nebuleuse', 'comete', 'gaz', 'lave'], ['trou', 'quasar', 'systeme', 'galaxie', 'pulsar'], ['galaxie', 'trou', 'quasar']];

// ---------- hasard à graine ----------
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const hash = (...a) => { let h = 2166136261; for (const v of a) { h = Math.imul(h ^ (v | 0), 16777619); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); } return (h ^ (h >>> 15)) >>> 0; };
const rgba = (c, a) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const TAU = Math.PI * 2;

// ---------- état du joueur (stockage local, sauvegardé dans le cloud) ----------
const st = { seed: 0, up: { miroir: 0, filtres: 0, capteur: 0, monture: 0 }, found: [], eq: {}, day: '', nights: 3, clear: false, pos: null, seen: 0 };
try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
if (!st.seed) st.seed = (Math.random() * 2 ** 31) >>> 0;
export const state = () => st;
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };

// ---------- objets cachés d'une case de ciel ----------
export function cellObjs(seed, ci, cj) {
  const r = rng(hash(seed, ci, cj, 7)), out = [], n = (r() < 0.78 ? 1 : 0) + (r() < 0.18 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    const u = r(), rar = u < 0.55 ? 0 : u < 0.83 ? 1 : u < 0.95 ? 2 : u < 0.992 ? 3 : 4, pool = POOL[rar], type = pool[Math.floor(r() * pool.length)], T = TYPES[type];
    out.push({ id: `${ci}_${cj}_${k}`, type, rar, seed: hash(seed, ci, cj, k, 99), x: ci * CELL + 40 + r() * (CELL - 80), y: cj * CELL + 40 + r() * (CELL - 80),
      mag: Math.min(0.95, 0.12 + rar * 0.15 + r() * 0.16), fz: 0.08 + r() * 0.84, size: T[3] * (0.75 + r() * 0.5) * (1 + rar * 0.08), f: T[2] });
  }
  return out;
}
// fiche « scientifique » d'une découverte (déterministe)
export function facts(o) {
  const r = rng(o.seed ^ 0x51ed), T = TYPES[o.type], star = ['etoile', 'rouge', 'pulsar', 'brune'].includes(o.type), far = ['galaxie', 'quasar'].includes(o.type);
  const dist = far ? Math.round(2e6 + r() * 9e8) : Math.round(4 + r() * (o.type === 'nebuleuse' || o.type === 'trou' ? 9000 : 1800));
  const temp = o.type === 'lave' ? 900 + r() * 1400 : o.type === 'glace' ? 20 + r() * 60 : star ? 2400 + r() * (o.type === 'pulsar' ? 9e5 : 30000) : o.type === 'trou' || o.type === 'quasar' ? 1e6 + r() * 9e7 : 80 + r() * 400;
  const out = [['Distance', dist >= 1e6 ? (dist / 1e6).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' millions d\'années-lumière' : dist.toLocaleString('fr-FR') + ' années-lumière'], ['Température', Math.round(temp).toLocaleString('fr-FR') + ' K'], ['Vu en', o.f.map((f) => FILTERS.find((x) => x[0] === f)[1]).join(', ')]];
  if (['roche', 'ocean', 'lave', 'glace', 'gaz', 'lune'].includes(o.type)) out.push(['Masse', (o.type === 'gaz' ? 30 + r() * 600 : 0.05 + r() * 6).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' × la Terre']);
  if (T[1] != null) out.push(['Apparence', 'jouable sur le rang « ' + ['Poussière', 'Débris', 'Astéroïde', 'Lune', 'Planète', 'Géante gazeuse', 'Naine orange', 'Soleil', 'Géante rouge', 'Étoile à neutrons', 'Trou noir', 'Quasar'][T[1]] + ' »']);
  return out;
}
export function code(o) { const r = rng(o.seed ^ 0xc0de), L = 'ABCDEFGHJKLMNPRSTVWXZ'; return `${L[Math.floor(r() * L.length)]}${L[Math.floor(r() * L.length)]}-${1000 + Math.floor(r() * 9000)}${['roche', 'ocean', 'lave', 'glace', 'gaz', 'lune'].includes(o.type) ? ' ' + 'bcdefg'[Math.floor(r() * 6)] : ''}`; }

// ---------- dessin d'un objet : x = contexte 2D, (cx, cy) centre, r = rayon ----------
function soft(x, cx, cy, r, c, a) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
function shade(x, cx, cy, r, atm, k = 0.8) {
  const g = x.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.05, cx, cy, r * 1.02); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.78, `rgba(0,0,12,${k * 0.45})`); g.addColorStop(1, `rgba(0,0,12,${k})`);
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
  if (atm) { x.save(); x.globalCompositeOperation = 'lighter'; const a = x.createRadialGradient(cx, cy, r * 0.88, cx, cy, r * 1.16); a.addColorStop(0, rgba(atm, 0)); a.addColorStop(0.45, rgba(atm, 0.42)); a.addColorStop(1, rgba(atm, 0)); x.fillStyle = a; x.beginPath(); x.arc(cx, cy, r * 1.16, 0, TAU); x.fill(); x.restore(); }
}
function rings(x, cx, cy, r, col, r0, front) { x.save(); x.translate(cx, cy); x.rotate(-0.32); for (const [k, w, al] of [[1.32, 0.1, 0.55], [1.5, 0.06, 0.4], [1.62, 0.03, 0.3]]) { x.strokeStyle = rgba(col, al); x.lineWidth = r * w; x.beginPath(); x.ellipse(0, 0, r * k, r * k * 0.26, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); x.stroke(); } x.restore(); }
function sphere(x, cx, cy, r, g, R) {
  const t = g.type, h0 = R() * 360, rar = g.rar;
  let atm = null, ring = null;
  if (t === 'gaz' && (rar >= 1 || R() < 0.45)) { ring = [220 + R() * 35, 200 + R() * 40, 160 + R() * 80]; rings(x, cx, cy, r, ring, 0, false); }
  if (t === 'glace' && rar >= 2) { ring = [200, 235, 255]; rings(x, cx, cy, r, ring, 0, false); }
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.clip();
  if (t === 'lune' || t === 'roche') {
    const hue = t === 'lune' ? 220 : 15 + R() * 30, sat = t === 'lune' ? 8 : 25 + R() * 25; x.fillStyle = hsl(hue, sat, 52); x.fillRect(cx - r, cy - r, r * 2, r * 2);
    for (let i = 0; i < 9; i++) soft(x, cx + (R() - 0.5) * r * 2, cy + (R() - 0.5) * r * 2, r * (0.3 + R() * 0.5), R() < 0.5 ? [30, 25, 30] : [255, 240, 220], 0.18);
    for (let i = 0; i < (t === 'lune' ? 22 : 12); i++) { const a = R() * TAU, d = Math.sqrt(R()) * r * 0.95, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d, cr = r * (0.04 + R() ** 2 * 0.18);
      x.fillStyle = 'rgba(0,0,0,.22)'; x.beginPath(); x.arc(px, py, cr, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = Math.max(0.6, cr * 0.18); x.beginPath(); x.arc(px - cr * 0.12, py - cr * 0.12, cr, 3.6, 5.6); x.stroke(); }
    if (rar >= 2) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) soft(x, cx + (R() - 0.5) * r * 1.6, cy + (R() - 0.5) * r * 1.6, r * 0.12, [120, 255, 230], 0.7); }
  } else if (t === 'ocean') {
    const hue = 195 + R() * 30; x.fillStyle = hsl(hue, 70, 38); x.fillRect(cx - r, cy - r, r * 2, r * 2); soft(x, cx - r * 0.2, cy - r * 0.2, r, [80, 200, 255], 0.35);
    const land = rar >= 2 ? [[200, 120, 255], [255, 140, 200]] : [[70, 150, 70], [170, 140, 90]];
    for (let c = 0; c < 4; c++) { const px = cx + (R() - 0.5) * r * 1.6, py = cy + (R() - 0.5) * r * 1.4, col = land[c % 2]; x.fillStyle = rgba(col, 0.9); x.beginPath(); for (let i = 0; i < 7; i++) { const a = R() * TAU, d = R() * r * 0.35; x.moveTo(px + Math.cos(a) * d, py + Math.sin(a) * d); x.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, r * (0.1 + R() * 0.16), 0, TAU); } x.fill(); }
    x.fillStyle = 'rgba(240,250,255,.85)'; x.beginPath(); x.ellipse(cx, cy - r * 0.95, r * 0.6, r * 0.18, 0, 0, TAU); x.ellipse(cx, cy + r * 0.97, r * 0.5, r * 0.14, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const py = cy + (R() - 0.5) * r * 1.7, px = cx + (R() - 0.5) * r * 1.4; x.lineWidth = r * (0.03 + R() * 0.05); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + r * 0.25, py - r * 0.08, px + r * (0.4 + R() * 0.4), py + (R() - 0.5) * r * 0.1); x.stroke(); }
    atm = [110, 190, 255];
  } else if (t === 'lave') {
    x.fillStyle = '#1c0c0a'; x.fillRect(cx - r, cy - r, r * 2, r * 2); for (let i = 0; i < 6; i++) soft(x, cx + (R() - 0.5) * r * 2, cy + (R() - 0.5) * r * 2, r * 0.5, [60, 20, 10], 0.6);
    x.globalCompositeOperation = 'lighter'; const lv = rar >= 2 ? [90, 200, 255] : [255, 110, 30];
    for (let k = 0; k < 7; k++) { let px = cx + (R() - 0.5) * r * 1.8, py = cy + (R() - 0.5) * r * 1.8; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += (R() - 0.5) * r * 0.6; py += (R() - 0.5) * r * 0.6; x.lineTo(px, py); }
      for (const [w, a] of [[0.12, 0.25], [0.05, 0.6], [0.02, 1]]) { x.strokeStyle = rgba(w < 0.03 ? [255, 240, 200] : lv, a); x.lineWidth = r * w; x.lineJoin = 'round'; x.stroke(); } }
    atm = rar >= 2 ? [90, 200, 255] : [255, 90, 30];
  } else if (t === 'glace') {
    x.fillStyle = hsl(195 + R() * 20, 50, 78); x.fillRect(cx - r, cy - r, r * 2, r * 2); for (let i = 0; i < 6; i++) soft(x, cx + (R() - 0.5) * r * 2, cy + (R() - 0.5) * r * 2, r * 0.5, [255, 255, 255], 0.35);
    x.strokeStyle = 'rgba(70,130,180,.55)'; x.lineWidth = Math.max(0.6, r * 0.02); for (let k = 0; k < 14; k++) { let px = cx + (R() - 0.5) * r * 2, py = cy + (R() - 0.5) * r * 2; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 4; s++) { px += (R() - 0.5) * r * 0.5; py += (R() - 0.5) * r * 0.5; x.lineTo(px, py); } x.stroke(); }
    atm = [200, 240, 255];
  } else if (t === 'gaz' || t === 'brune') {
    const base = t === 'brune' ? 330 + R() * 30 : R() < 0.5 ? 25 + R() * 25 : rar >= 2 ? 160 + R() * 140 : 190 + R() * 40, n = 7 + Math.floor(R() * 6);
    for (let i = 0; i < n; i++) { const y0 = cy - r + (i / n) * r * 2, hh = (r * 2) / n + r * 0.1, l = t === 'brune' ? 18 + R() * 16 : 42 + R() * 30; x.fillStyle = hsl(base + (R() - 0.5) * 30, t === 'brune' ? 45 : 55, l); x.beginPath(); x.moveTo(cx - r, y0);
      for (let k = 0; k <= 12; k++) x.lineTo(cx - r + (k / 12) * r * 2, y0 + Math.sin(k * 0.9 + i) * r * 0.03); x.lineTo(cx + r, y0 + hh); x.lineTo(cx - r, y0 + hh); x.fill(); }
    if (t === 'gaz' && (rar >= 1 || R() < 0.5)) { const sx = cx + (R() - 0.3) * r * 0.8, sy = cy + (R() - 0.5) * r * 0.8; x.fillStyle = hsl(base + 180 * (rar >= 3 ? 1 : 0) + 10, 70, 45); x.beginPath(); x.ellipse(sx, sy, r * 0.2, r * 0.11, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = r * 0.02; x.stroke(); }
    if (t === 'brune') { x.globalCompositeOperation = 'lighter'; soft(x, cx, cy, r * 1.1, [255, 60, 120], 0.25); }
    atm = t === 'brune' ? [255, 80, 140] : [255, 230, 190];
  }
  x.restore(); shade(x, cx, cy, r, atm, t === 'brune' ? 0.9 : 0.8);
  if (ring) rings(x, cx, cy, r, ring, 0, true);
}
function star(x, cx, cy, r, g, R) {
  const t = g.type, hot = t === 'pulsar' ? [170, 210, 255] : t === 'rouge' ? [255, 90, 60] : R() < 0.3 ? [150, 190, 255] : R() < 0.6 ? [255, 235, 170] : [255, 170, 90];
  x.save(); x.globalCompositeOperation = 'lighter';
  soft(x, cx, cy, r * 1.28, hot, 0.5);
  if (t !== 'rouge') { x.strokeStyle = rgba(hot, 0.5); x.lineCap = 'round'; const n = 4 + (g.rar >= 2 ? 4 : 0); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.4, l = r * (i % 2 ? 0.9 : 1.28); x.lineWidth = r * (i % 2 ? 0.03 : 0.05); x.beginPath(); x.moveTo(cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2); x.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l); x.stroke(); } }
  if (t === 'pulsar') { for (const s of [1, -1]) { const gg = x.createLinearGradient(cx, cy, cx + s * r * 0.5, cy - s * r * 1.25); gg.addColorStop(0, 'rgba(220,240,255,.95)'); gg.addColorStop(1, 'rgba(120,180,255,0)'); x.fillStyle = gg; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + s * r * 0.75, cy - s * r * 1.25); x.lineTo(cx + s * r * 0.25, cy - s * r * 1.28); x.fill(); }
    x.strokeStyle = 'rgba(150,200,255,.5)'; x.lineWidth = r * 0.03; for (const k of [0.45, 0.7]) { x.beginPath(); x.ellipse(cx, cy, r * k, r * k * 0.35, 0.5, 0, TAU); x.stroke(); } }
  x.restore();
  const cr = t === 'pulsar' ? r * 0.28 : t === 'rouge' ? r * 0.95 : r * 0.62;
  x.save(); x.beginPath(); x.arc(cx, cy, cr, 0, TAU); x.clip();
  const gc = x.createRadialGradient(cx - cr * 0.2, cy - cr * 0.2, 0, cx, cy, cr); gc.addColorStop(0, '#fff'); gc.addColorStop(0.5, rgba(hot.map((v) => Math.min(255, v + 60)), 1)); gc.addColorStop(1, rgba(hot, 1)); x.fillStyle = gc; x.fillRect(cx - cr, cy - cr, cr * 2, cr * 2);
  for (let i = 0; i < (t === 'rouge' ? 40 : 18); i++) soft(x, cx + (R() - 0.5) * cr * 2, cy + (R() - 0.5) * cr * 2, cr * (0.08 + R() * 0.15), R() < 0.5 ? [255, 255, 230] : [120, 30, 10], t === 'rouge' ? 0.35 : 0.18);
  x.restore();
  if (t === 'rouge') shade(x, cx, cy, cr, [255, 120, 80], 0.5);
}
function hole(x, cx, cy, r, g, R) {
  const col = g.rar >= 4 ? [255, 255, 255] : g.type === 'quasar' ? [255, 210, 130] : R() < 0.5 ? [255, 150, 60] : [190, 110, 255];
  x.save(); x.globalCompositeOperation = 'lighter';
  if (g.type === 'quasar') { soft(x, cx, cy, r * 1.25, col, 0.45); for (const s of [1, -1]) { const gg = x.createLinearGradient(cx, cy, cx, cy - s * r * 1.28); gg.addColorStop(0, 'rgba(200,230,255,.95)'); gg.addColorStop(1, 'rgba(120,160,255,0)'); x.fillStyle = gg; x.beginPath(); x.moveTo(cx - r * 0.05, cy); x.lineTo(cx - r * 0.12, cy - s * r * 1.28); x.lineTo(cx + r * 0.12, cy - s * r * 1.28); x.lineTo(cx + r * 0.05, cy); x.fill(); } }
  else soft(x, cx, cy, r * 1.2, col, 0.22);
  for (let i = 0; i < 70; i++) { const a = R() * TAU, k = 0.55 + R() * 0.7; x.strokeStyle = rgba(i % 3 ? col : [255, 245, 220], 0.12 + R() * 0.25); x.lineWidth = r * (0.02 + R() * 0.04); x.beginPath(); x.ellipse(cx, cy, r * k, r * k * 0.3, -0.25, a, a + 0.6 + R()); x.stroke(); }
  x.restore();
  if (g.type === 'trou') { x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy, r * 0.42, 0, TAU); x.fill(); x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = rgba(col, 0.9); x.lineWidth = r * 0.05; x.beginPath(); x.ellipse(cx, cy - r * 0.04, r * 0.5, r * 0.48, 0, Math.PI * 1.05, Math.PI * 1.95); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = r * 0.018; x.beginPath(); x.arc(cx, cy, r * 0.44, 0, TAU); x.stroke(); x.restore(); }
  else { x.save(); x.globalCompositeOperation = 'lighter'; soft(x, cx, cy, r * 0.35, [255, 255, 255], 1); x.restore(); }
}
function cloud(x, cx, cy, r, g, R) {
  x.save(); x.globalCompositeOperation = 'lighter';
  if (g.type === 'nebuleuse') { const h = R() * 360, cols = [[h, 90, 60], [h + 60 + R() * 80, 90, 55], [h + 200, 80, 65]];
    for (let i = 0; i < 46; i++) { const c = cols[i % 3], a = R() * TAU, d = Math.sqrt(R()) * r * 0.85, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.75, rr = r * (0.12 + R() * 0.3), gg = x.createRadialGradient(px, py, 0, px, py, rr); gg.addColorStop(0, hsl(c[0], c[1], c[2], 0.22)); gg.addColorStop(1, hsl(c[0], c[1], c[2], 0)); x.fillStyle = gg; x.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 14; i++) soft(x, cx + (R() - 0.5) * r * 1.5, cy + (R() - 0.5) * r * 1.2, r * 0.03, [255, 255, 255], 0.9);
  } else if (g.type === 'galaxie') { const arms = 2 + Math.floor(R() * 3), h = g.rar >= 4 ? -1 : 200 + R() * 60, tilt = 0.45 + R() * 0.5, rot = R() * TAU;
    soft(x, cx, cy, r * 0.55, [255, 235, 200], 0.95); soft(x, cx, cy, r * 1.0, [150, 170, 255], 0.18);
    for (let i = 0; i < 900; i++) { const arm = i % arms, t = R(), a = rot + arm * (TAU / arms) + t * 4.2 + (R() - 0.5) * 0.5, d = r * (0.08 + t * 0.92), px = d * Math.cos(a), py = d * Math.sin(a) * tilt;
      const c = h < 0 ? `hsla(${(i * 7) % 360},100%,70%,.5)` : t < 0.3 ? 'rgba(255,230,190,.55)' : R() < 0.15 ? 'rgba(255,120,200,.5)' : hsl(h, 80, 72, 0.5); x.fillStyle = c; const s = r * (0.01 + R() * 0.025); x.fillRect(cx + px - s, cy + py - s, s * 2, s * 2); }
  } else if (g.type === 'comete') { const a = -0.6 + R() * 0.4, gg = x.createLinearGradient(cx, cy, cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3); gg.addColorStop(0, 'rgba(180,240,255,.8)'); gg.addColorStop(1, 'rgba(120,200,255,0)'); x.fillStyle = gg;
    x.beginPath(); x.moveTo(cx + Math.cos(a + 1.57) * r * 0.12, cy + Math.sin(a + 1.57) * r * 0.12); x.lineTo(cx + Math.cos(a + 0.18) * r * 1.3, cy + Math.sin(a + 0.18) * r * 1.3); x.lineTo(cx + Math.cos(a - 0.18) * r * 1.3, cy + Math.sin(a - 0.18) * r * 1.3); x.lineTo(cx + Math.cos(a - 1.57) * r * 0.12, cy + Math.sin(a - 1.57) * r * 0.12); x.fill();
    soft(x, cx, cy, r * 0.35, [200, 245, 255], 0.9); soft(x, cx, cy, r * 0.1, [255, 255, 255], 1);
  } else if (g.type === 'systeme') { const sr = r * 0.2; soft(x, cx, cy, sr * 3, [255, 220, 150], 0.6); soft(x, cx, cy, sr, [255, 255, 230], 1); x.restore(); x.save();
    const n = 3 + Math.floor(R() * 3), ts = ['roche', 'ocean', 'gaz', 'lave', 'glace'];
    for (let i = 0; i < n; i++) { const k = 0.32 + (i / n) * 0.72, a = R() * TAU; x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = Math.max(0.6, r * 0.008); x.beginPath(); x.ellipse(cx, cy, r * k, r * k * 0.42, 0, 0, TAU); x.stroke();
      sphere(x, cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * 0.42, r * (0.08 + R() * 0.07), { type: ts[Math.floor(R() * ts.length)], rar: g.rar }, R); }
  }
  x.restore();
}
export function paint(x, cx, cy, r, g) {
  const R = rng(g.seed >>> 0), t = g.type;
  if (['lune', 'roche', 'ocean', 'lave', 'glace', 'gaz', 'brune'].includes(t)) sphere(x, cx, cy, r, g, R);
  else if (['etoile', 'rouge', 'pulsar'].includes(t)) star(x, cx, cy, r, g, R);
  else if (t === 'trou' || t === 'quasar') hole(x, cx, cy, r, g, R);
  else cloud(x, cx, cy, r, g, R);
  if (g.rar >= 3 && !['nebuleuse', 'galaxie', 'comete', 'systeme'].includes(t)) { // légendaire : halo doré · mythique : halo arc-en-ciel
    x.save(); x.globalCompositeOperation = 'lighter'; const k = t === 'trou' || t === 'quasar' ? 1.18 : 1.06;
    if (g.rar >= 4 && x.createConicGradient) { const cg = x.createConicGradient(0.4, cx, cy); for (let i = 0; i <= 6; i++) cg.addColorStop(i / 6, `hsla(${i * 60},100%,70%,.85)`); x.strokeStyle = cg; } else x.strokeStyle = 'rgba(255,200,90,.75)';
    x.lineWidth = Math.max(1, r * 0.05); x.shadowColor = g.rar >= 4 ? '#fff' : '#ffc247'; x.shadowBlur = r * 0.25; x.beginPath(); x.arc(cx, cy, r * k, 0, TAU); x.stroke(); x.restore(); }
}
// apparences équipées pour la vraie partie : rang → { id, paint(ctx, cx, cy, r) }
export function skinMap() { const m = {}; for (const t in st.eq) { const o = st.found.find((f) => f.id === st.eq[t]); if (o) m[t] = { id: o.id, rar: o.rar, paint: (x, cx, cy, r) => paint(x, cx, cy, r, o) }; } return m; }
