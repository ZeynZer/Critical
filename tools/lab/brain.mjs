// Critical — Labo IA : le « cerveau » d'une IA joueuse. Aucune règle de jeu écrite à la main :
// pour chaque lâcher possible (positions + échange de réserve), on simule le coup sur une COPIE de la partie avec le VRAI moteur,
// on décrit la situation obtenue par des mesures neutres (hauteurs, paires, rangs, réserve…), et un petit réseau de neurones
// donne une note. Les poids du réseau ne sont pas réglés à la main : ils sont trouvés par évolution (train.mjs).
// L'IA est « honnête » : elle ne voit que ce qu'un joueur voit (astre en main, réserve, astre suivant).
import * as F from '../../js/fusion.js';

export const NF = 36, NH = 12; // mesures, neurones cachés
export const NP = NF + NH * NF + NH; // nombre de paramètres

// Copie rapide d'une partie (sans le journal ni les événements, inutiles pour essayer un coup) — 5 à 10 fois plus rapide que structuredClone.
const cl = (v) => { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = cl(v[i]); return a; } const o = {}; for (const k in v) o[k] = cl(v[k]); return o; };
export function fastClone(G) { const o = {}; for (const k in G) o[k] = k === 'log' || k === 'ev' ? [] : cl(G[k]); return o; }

// Simule jusqu'à ce que la pile soit immobile (ou `steps` pas au maximum)
export function settle(G, steps) {
  for (let i = 0; i < steps && !G.over; i++) {
    F.step(G);
    if (i >= 24 && i % 8 === 0 && !G.pend.length && G.chainT <= 0) { let mv = 0; for (const b of G.bodies) mv = Math.max(mv, Math.abs(b.vx) + Math.abs(b.vy)); if (mv < 0.25) break; }
  }
  G.ev.length = 0;
}

// Mesures neutres d'une situation (toutes ramenées autour de [-1, 1])
export function features(G, s0, out = new Float64Array(NF)) {
  const B = G.bodies, HT = G.ht || F.HT; let top = HT, big = null, cnt = 0, hsum = 0, touch = 0, group = 0, bury = 0, smooth = 0, fed = 0, unfed = 0, eat = 0;
  const col = [0, 0, 0, 0, 0], tg = [0, 0, 0, 0, 0];
  const eaters = []; for (const b of B) { const pw = F.absorbOf(b); if (pw) eaters.push([b, pw]); }
  for (const a of B) {
    top = Math.min(top, a.y - a.r); cnt++; hsum += (HT - a.y) * a.r;
    const ci = Math.max(0, Math.min(4, Math.floor(a.x / (F.W / 5)))); col[ci] = Math.max(col[ci], HT - (a.y - a.r));
    if (a.k !== 'c') continue; if (!big || a.tier > big.tier) big = a;
    tg[a.tier <= 1 ? 0 : a.tier <= 3 ? 1 : a.tier <= 5 ? 2 : a.tier <= 7 ? 3 : 4]++;
    if (a.tier <= 3) { let f = false, can = false; for (const [e, pw] of eaters) { if (a.tier > pw[0]) continue; can = true; if (Math.hypot(a.x - e.x, a.y - e.y) - e.r - a.r < pw[2] + 0.35) { f = true; break; } } if (f) fed++; else if (can || a.tier <= 1) unfed++; }
  }
  eat = eaters.length;
  for (let i = 0; i < B.length; i++) { const a = B[i]; if (a.k !== 'c') continue;
    for (let j = i + 1; j < B.length; j++) { const b = B[j]; if (b.k !== 'c') continue; const dx = b.x - a.x, dy = b.y - a.y, gap = Math.hypot(dx, dy) - a.r - b.r;
      if (a.tier === b.tier) { if (gap < 0.35) touch += 1 + a.tier * 0.3; else group += (1 + a.tier * 0.3) / (1 + gap); }
      else if (gap < 0.3) smooth += Math.abs(a.tier - b.tier);
      const up = a.y < b.y ? a : b, dn = up === a ? b : a; if (Math.abs(dx) < (up.r + dn.r) * 0.9 && up.tier > dn.tier) bury += (up.tier - dn.tier) * (dn.tier < 3 ? 0.5 : 1); } }
  const margin = top - F.LINE, wall = big ? Math.max(0, Math.min(big.x - big.r - G.inset, F.W - G.inset - big.x - big.r)) : 0;
  let bump = 0; for (let i = 0; i < 4; i++) bump += Math.abs(col[i] - col[i + 1]);
  const h = G.hold, nx = G.cur; let i = 0;
  out[i++] = 1; out[i++] = Math.max(-1, Math.min(1, margin / HT)); out[i++] = Math.max(0, 3 - margin) ** 2 / 9; out[i++] = G.danger;
  out[i++] = Math.log1p(Math.max(0, G.score - s0)) / 8; out[i++] = cnt / 40; out[i++] = hsum / 60; out[i++] = (big ? big.tier : 0) / 12;
  out[i++] = touch / 5; out[i++] = group / 5; out[i++] = bury / 10; out[i++] = smooth / 20; out[i++] = wall / 5; out[i++] = fed / 5; out[i++] = unfed / 10;
  out[i++] = h && h.k === 'j' ? 1 : 0; out[i++] = h && h.k === 'b' ? 1 : 0; out[i++] = h && h.k === 'c' ? (h.tier + 1) / 12 : 0; out[i++] = h ? 0 : 1;
  for (let c = 0; c < 5; c++) out[i++] = col[c] / HT;
  out[i++] = bump / HT; out[i++] = eat / 3; out[i++] = nx && nx.k === 'c' ? (nx.tier + 1) / 12 : 0.5; out[i++] = G.depth / 20;
  for (let c = 0; c < 5; c++) out[i++] = tg[c] / 10;
  out[i++] = G.chainT > 0 ? 1 : 0; out[i++] = Math.min(1, G.fusions / 400);
  return out;
}

// Réseau : note = w·f + v·tanh(H f)
export function value(P, f) {
  let s = 0; for (let i = 0; i < NF; i++) s += P[i] * f[i];
  let o = NF; for (let h = 0; h < NH; h++) { let a = 0; for (let i = 0; i < NF; i++) a += P[o + i] * f[i]; o += NF; s += P[NF + NH * NF + h] * Math.tanh(a); }
  return s;
}

// Cerveau de départ : intuition grossière (survivre, marquer, rapprocher les identiques) + bruit. L'évolution fait le reste.
export function seedBrain(rnd = Math.random) {
  const P = new Float64Array(NP); const w = [0, 2, -6, -10, 1.5, -0.5, -1, 0.5, 1, 0.6, -1, -0.3, -0.3, 0.5, -0.1, 0.5, 0.2, 0, 0];
  for (let i = 0; i < w.length; i++) P[i] = w[i];
  for (let i = NF; i < NP; i++) P[i] = (rnd() - 0.5) * 0.2;
  return P;
}

const rOf = (it) => (it.k === 'c' ? F.TIERS[it.tier].r : F.R_SPECIAL);
function positions(G, it, n) { // grille régulière + aplomb de chaque astre (l'IA décide elle-même lesquels valent le coup)
  const r = rOf(it), lo = G.inset + r + 0.03, hi = F.W - G.inset - r - 0.03, xs = [];
  for (let i = 0; i < n; i++) xs.push(lo + (hi - lo) * (i / (n - 1)));
  const top = G.bodies.slice().sort((a, b) => a.y - b.y).slice(0, 6); for (const b of top) xs.push(Math.max(lo, Math.min(hi, b.x)));
  return [...new Set(xs.map((x) => Math.round(x * 100) / 100))];
}
const fbuf = new Float64Array(NF);
// Décision : { x, hold } (hold = échanger avec la réserve avant de lâcher)
export function decide(G, P, opt = {}) {
  const n = opt.pos || 11, steps = opt.steps || 70, s0 = G.score; let best = null, bv = -Infinity;
  const canHold = !G.swapped && !G.shared && !(G.hold && G.hold.k === G.cur.k && G.hold.tier === G.cur.tier);
  for (const hold of canHold ? [false, true] : [false]) {
    let base = G; if (hold) { base = fastClone(G); F.swapHold(base); }
    for (const x of positions(base, base.cur, n)) {
      const c = fastClone(base); c.cool = 0; if (!F.drop(c, x)) continue; settle(c, steps);
      const v = c.over ? -1e9 : value(P, features(c, s0, fbuf));
      if (v > bv) { bv = v; best = { x, hold }; }
    }
  }
  return best || { x: F.W / 2, hold: false };
}
// Même rythme que le robot : lâche quand la pile est posée (ou au bout d'1,2 s)
export function ready(G, last) {
  if (G.over || G.cool > 0) return false; if (G.t - last >= 1.2) return true;
  for (const b of G.bodies) if (Math.abs(b.vx) + Math.abs(b.vy) > 1.2) return false; return G.t - last >= 0.35;
}
// Partie complète, sans affichage, avec statistiques de jeu (pour l'analyse)
export function play(seed, P, opt = {}) {
  const G = F.newGame(seed); let last = -9; const max = opt.maxDrops || 5000;
  const st = { holds: 0, jokers: 0, comets: 0, xs: new Array(10).fill(0), xsBig: new Array(10).fill(0), sectorAt: [], tierAt: [], scoreAt: [] };
  while (!G.over && G.drops < max) {
    if (ready(G, last)) {
      const d = decide(G, P, opt);
      if (d.hold) { F.swapHold(G); st.holds++; }
      const it = G.cur; if (F.drop(G, d.x)) { last = G.t; const b = Math.max(0, Math.min(9, Math.floor(d.x))); st.xs[b]++; if (it.k === 'c' && it.tier >= 3) st.xsBig[b]++; if (it.k === 'j') st.jokers++; if (it.k === 'b') st.comets++;
        if (G.drops % 25 === 0) { st.sectorAt.push(G.depth + 1); st.scoreAt.push(G.score); st.tierAt.push(G.maxTier); } }
    }
    F.step(G); if (G.ev.length > 200) G.ev.length = 0;
  }
  G.ev.length = 0;
  return { seed, score: G.score, sector: G.depth + 1, drops: G.drops, maxTier: G.maxTier, fusions: G.fusions, maxChain: G.maxChain, over: G.over, steps: G.n, log: G.log, st };
}
// Vérification : la partie se rejoue-t-elle à l'identique avec le moteur du jeu ?
export function verify(r) { const g = F.replay(r.seed, r.log, r.steps); return g.score === r.score && g.drops === r.drops; }
