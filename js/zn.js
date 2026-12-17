// ZN — la monnaie rare de Critical : matière toxique cristallisée. Sert à acheter les astres de la Boutique (créés à l'Atelier).
// État : critical.zn.v1 = { zn, own: { id: { def, at, price } }, eq: { rang: id }, hist: [[date, ±n, motif]] } (sauvegarde cloud).
// Catalogue public : RPC shop_list (supabase/schema.sql), gardé en cache local (critical.shop.cache) pour le hors-ligne.
import * as C from './craft.js';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const KEY = 'critical.zn.v1', CACHE = 'critical.shop.cache';
let S = load();
function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') return { zn: Math.max(0, s.zn | 0), own: s.own && typeof s.own === 'object' ? s.own : {}, eq: s.eq && typeof s.eq === 'object' ? s.eq : {}, hist: Array.isArray(s.hist) ? s.hist.slice(-40) : [] }; } catch (e) { /* ignore */ } return { zn: 0, own: {}, eq: {}, hist: [] }; }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } fire(); }
const subs = new Set();
function fire() { for (const f of subs) { try { f(); } catch (e) { /* ignore */ } } }
export const onChange = (f) => { subs.add(f); return () => subs.delete(f); };
export const reload = () => { S = load(); fire(); };

export const balance = () => S.zn;
export function add(n, why = '') { n = Math.floor(n); if (!(n > 0)) return; S.zn += n; S.hist.push([Date.now(), n, String(why).slice(0, 40)]); S.hist = S.hist.slice(-40); save(); }
export function spend(n, why = '') { n = Math.floor(n); if (!(n > 0) || S.zn < n) return false; S.zn -= n; S.hist.push([Date.now(), -n, String(why).slice(0, 40)]); S.hist = S.hist.slice(-40); save(); return true; }
export const history = () => S.hist.slice().reverse();
export const owns = (id) => !!S.own[id];
export function gift(item, why = 'Cadeau') { // astre offert (Pass astral) : rejoint la collection sans rien payer
  if (!item || !item.id || !item.def || S.own[item.id]) return false; S.own[item.id] = { def: item.def, at: Date.now(), price: 0, pack: String(why).slice(0, 40) }; save(); return true;
}
export const owned = () => Object.entries(S.own).map(([id, o]) => ({ id, ...o }));
export function buy(item) {
  if (!item || !item.id) return 'none'; if (S.own[item.id]) return 'owned';
  if (!spend(item.price, 'Achat ' + ((item.def && item.def.name) || ''))) return 'poor';
  S.own[item.id] = { def: item.def, at: Date.now(), price: item.price }; save(); return 'ok';
}
export function buyMany(list, price, why = 'Pack') { // pack d'astres : un seul paiement, chaque astre manquant devient à toi
  const L = (list || []).filter((it) => it && it.id && !S.own[it.id]); if (!L.length) return 'owned';
  if (!spend(price, why)) return 'poor'; const at = Date.now(); for (const it of L) S.own[it.id] = { def: it.def, at, price: 0, pack: String(why).slice(0, 40) }; save(); return 'ok';
}
export const equippedOn = (tier) => S.eq[tier] || null;
export function revoke(id) { if (!S.own[id]) return; for (const t of Object.keys(S.eq)) if (S.eq[t] === id) delete S.eq[t]; delete S.own[id]; save(); } // admin : rejouer le tutoriel
export const tierOf = (id) => { const o = S.own[id]; return o ? Math.max(0, Math.min(12, (o.def && o.def.tier) | 0)) : -1; };
export function equip(id, on = true) { const t = tierOf(id); if (t < 0) return false; if (on) S.eq[t] = id; else if (S.eq[t] === id) delete S.eq[t]; save(); return true; }
export function unequipTier(t) { if (S.eq[t]) { delete S.eq[t]; save(); return true; } return false; }
function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
export function skinMap() { // rang → apparence pour mine.js (même forme que craft.skinMap)
  const out = {};
  for (const [t, id] of Object.entries(S.eq)) {
    const o = S.own[id]; if (!o || !o.def) continue; const d = C.norm(o.def), an = C.animated(d);
    out[t] = { id: 'zn:' + id + ':' + strHash(JSON.stringify(d)), rar: 0, anim: an, ext: C.extent(d), paint: (x, cx, cy, r, tm) => C.draw(x, d, cx, cy, r, an ? tm || 0 : 0, { max: 150, q: 'game' }) };
  }
  return out;
}

// ---------- catalogue (astres + réglages de la boutique, modifiables par l'admin) ----------
const CONF = 'critical.shop.conf';
export function cached() { try { const c = JSON.parse(localStorage.getItem(CACHE)); if (Array.isArray(c)) return c; } catch (e) { /* ignore */ } return []; }
export function cachedConf() { try { const c = JSON.parse(localStorage.getItem(CONF)); if (c && typeof c === 'object') return c; } catch (e) { /* ignore */ } return {}; }
const clean = (x) => ({ id: String(x.id), def: C.norm(x.def), price: x.price | 0, was: x.was > x.price ? x.was | 0 : 0, tag: String(x.tag || ''), featured: !!x.featured });
async function rpc(fn) { const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json' }, body: '{}' }); if (!r.ok) throw new Error('net'); return r.json(); }
export async function load2() { // → { items, conf } (repli : la dernière copie locale, pour le hors-ligne)
  if (!SUPABASE_URL || !SUPABASE_KEY) return { items: cached(), conf: cachedConf() };
  try {
    const j = await rpc('shop_get'); if (!j || !Array.isArray(j.items)) throw new Error('bad');
    const L = j.items.filter((x) => x && x.id && x.def && x.price > 0).map(clean), cf = j.conf && typeof j.conf === 'object' ? j.conf : {};
    try { localStorage.setItem(CACHE, JSON.stringify(L)); localStorage.setItem(CONF, JSON.stringify(cf)); } catch (e) { /* ignore */ }
    return { items: L, conf: cf };
  } catch (e) { return { items: cached(), conf: cachedConf() }; }
}
export async function catalog() { return (await load2()).items; }

// ---------- offres en argent réel (simulées : paiement pas encore ouvert ; l'admin peut les remplacer dans shop_conf) ----------
// Chaque palier rapporte plus de ZN par euro que le précédent (100 → 140 ZN/€) : la valeur est vérifiable, pas une astuce.
export const OFFERS = [
  { id: 'p1', zn: 100, eur: 0.99, n: 'Fiole' },
  { id: 'p2', zn: 550, eur: 4.99, n: 'Flacon', bonus: 10 },
  { id: 'p3', zn: 1200, eur: 9.99, n: 'Bidon', bonus: 20, hot: 'Populaire' },
  { id: 'p4', zn: 2600, eur: 19.99, n: 'Baril', bonus: 30 },
  { id: 'p5', zn: 4200, eur: 29.99, n: 'Réacteur', bonus: 40, hot: 'Meilleure valeur' },
];
export const STARTER = { id: 'st', zn: 500, eur: 1.99, was: 4.99, n: 'Offre de bienvenue', sub: 'Une seule fois par joueur' };
export const MAX_EUR = 29.99;
export const eur = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',') + ' €';

// ---------- l'icône ZN : une goutte de matière toxique, rendue par craft.js puis animée par la carte graphique ----------
export const ZN_DEF = (() => {
  const d = C.base(); d.name = 'ZN'; d.shape.form = 'bosse'; d.shape.amp = 0.07; d.shape.seed = 11; d.shape.incl = 20; d.shape.roll = -12;
  d.layers = [C.layer('fbm', [[0, '#031a06'], [0.45, '#1fae2a'], [0.8, '#9dff3a'], [1, '#f4ffb8']], { scale: 2.6, warp: 1.1, emit: 0.9, contrast: 1.3, seed: 4242 }),
    C.layer('swirl', [[0, '#b6ff2a'], [1, '#ffffff']], { cover: 0.22, soft: 0.1, scale: 3.2, warp: 0.8, emit: 1.4, mode: 'add', op: 0.8, drift: 112.5, seed: 77 })];
  d.glass = { ...d.glass, on: true, alpha: 0.55, refr: 0.5, caustic: 1, core: 0.9, coreCol: '#7dff2a', streak: 0.35, tint: '#d4ffc0' };
  d.light = { ...d.light, az: 130, el: 40, spec: 1.1, shin: 70, rim: 0.9, rimCol: '#7dff4a', rimPow: 2.4, amb: 0.3, ambCol: '#2a6a20', night: 0 };
  d.atmo = { ...d.atmo, glow: 0.5, glowCol: '#6dff3a', halo: 0.55, haloCol: '#38ff4a', haloSize: 0.45 };
  d.anim = { ...d.anim, spin: 112.5 }; d.post = { ...d.post, bloom: 0.45, bloomCol: '#5aff2a', sat: 1.15 };
  return C.norm(d);
})();
const N = 48, P = 3.2; // 48 images sur 3,2 s : la rotation (112,5 °/s) et la dérive bouclent exactement
// Rien de lourd au moment où une page s'ouvre : chaque image est dessinée par petits morceaux pendant les temps morts
// (requestIdleCallback), puis encodée hors du fil principal (toBlob). D'abord une image fixe, puis la bande animée.
const frames = new Map(), strips = new Map(); // clé (taille en pixels réels) → { url, wait: [] }
const jobs = []; let jobOn = false;
const idle = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 400 }) : (f) => setTimeout(() => f({ timeRemaining: () => 8 }), 16);
function pump(dl) {
  const t0 = performance.now();
  while (jobs.length && (performance.now() - t0 < 6) && (!dl || dl.timeRemaining() > 2 || performance.now() - t0 < 1)) { if (jobs[0]()) jobs.shift(); }
  if (jobs.length) idle(pump); else jobOn = false;
}
function job(f) { jobs.push(f); if (!jobOn) { jobOn = true; idle(pump); } }
const sizeOf = (px) => Math.ceil(px * Math.min(2, window.devicePixelRatio || 1) * 1.5);
function done(e, c) { const fin = (u) => { e.url = u; for (const f of e.wait.splice(0)) f(u); };
  if (c.toBlob) c.toBlob((b) => fin(b ? URL.createObjectURL(b) : c.toDataURL('image/png')), 'image/png'); else fin(c.toDataURL('image/png')); }
function want(map, s, n, cb) { // n = 1 (image fixe) ou N (bande)
  let e = map.get(s); if (e) { if (e.url) cb(e.url); else e.wait.push(cb); return; }
  e = { url: null, wait: [cb] }; map.set(s, e);
  const c = document.createElement('canvas'); c.width = s * n; c.height = s; const x = c.getContext('2d'); let i = 0;
  C.baked(ZN_DEF.layers, 128, () => job(() => { C.draw(x, ZN_DEF, s * i + s / 2, s / 2, s / 2 / 1.5, (i / N) * P, { max: Math.min(220, s), q: 'lo' }); if (++i < n) return false; done(e, c); return true; }));
}
export function warm(px) { const s = sizeOf(px); want(frames, s, 1, () => {}); if (px >= 40) want(strips, s, N, () => {}); }
setTimeout(() => { for (const p of [22, 18, 26, 16, 20, 30, 64, 54]) warm(p); }, 2500); // tailles courantes préparées en avance
let cssOn = false;
function css() {
  if (cssOn) return; cssOn = true; const st = document.createElement('style');
  st.textContent = `.zn-i{position:relative;display:inline-block;flex:none;vertical-align:middle;overflow:visible}
.zn-i>span{position:absolute;inset:-25%;overflow:hidden;animation:zn-jel 2.6s ease-in-out infinite;will-change:transform}
.zn-i img{display:block;height:100%;width:${N * 100}%;max-width:none;animation:zn-run ${P}s steps(${N}) infinite;will-change:transform}
@keyframes zn-run{to{transform:translate3d(-100%,0,0)}}
@keyframes zn-jel{0%,100%{transform:scale(1,1)}25%{transform:scale(1.05,.95)}50%{transform:scale(.97,1.04)}75%{transform:scale(1.03,.98)}}
.zn-n{font-family:var(--disp);font-weight:900;background:linear-gradient(180deg,#f4ffb8 0%,#9dff3a 45%,#28c43a 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(110,255,60,.55))}
.zn-i.st>span,.zn-i.st img,.zn-i.one img{animation:none;will-change:auto}.zn-i.one img{width:100%}.zn-i.one>span{animation:none}
@media (prefers-reduced-motion:reduce){.zn-i>span,.zn-i img{animation:none}}`;
  document.head.append(st);
}
// élément animé (aucun dessin par le processeur après la création). Les petites pièces (< 40 px : prix des cartes, listes) restent figées :
// chacune animée coûtait 2 calques graphiques (dont une bande de 48 images) et la Boutique en affichait des dizaines.
export function icon(px = 22, live = px >= 40) {
  css(); const w = document.createElement('i'); w.className = 'zn-i' + (live ? '' : ' st'); w.style.width = w.style.height = px + 'px'; w.setAttribute('aria-hidden', 'true');
  const box = document.createElement('span'), img = document.createElement('img'); img.alt = ''; img.decoding = 'async'; box.append(img); w.append(box);
  const s = sizeOf(px); w.classList.add('one');
  want(frames, s, 1, (u) => { if (w.classList.contains('one')) img.src = u; });
  if (live) want(strips, s, N, (u) => { img.src = u; w.classList.remove('one'); });
  return w;
}
export function amount(n, px = 18) { // « [goutte] 1 250 ZN »
  css(); const s = document.createElement('span'); s.style.cssText = 'display:inline-flex;align-items:center;gap:6px;white-space:nowrap';
  const b = document.createElement('b'); b.className = 'zn-n'; b.textContent = Math.round(n).toLocaleString('fr-FR') + ' ZN'; if (px) s.append(icon(px)); s.append(b); return s;
}
