// Critical — IA v2 : la « réflexion ». Pour chaque lâcher possible (positions, avec ou sans échange de réserve), on joue le coup sur une
// copie EXACTE de la partie (vrai moteur), puis, pour les coups les plus prometteurs, on essaie aussi les lâchers de l'astre suivant
// (celui que le joueur voit). Chaque situation obtenue est jugée par l'« intuition » (le réseau de neurones). L'IA reste honnête :
// aux feuilles, l'astre d'après (que le joueur ne voit pas) est masqué.
// Valeur d'un coup = points gagnés (en milliers) + γ × valeur de la situation obtenue ; une défaite vaut −DEATH.
import * as F from '../../js/fusion.js';
import * as NN from './nn.mjs';
import * as E from './eyes.mjs';
import { fastClone, settle, ready } from '../lab/brain.mjs';

export const GAMMA = 0.99, NSTEP = 20, DEATH = 100, UNIT = 1000, VSCALE = 20; // le réseau apprend la valeur divisée par VSCALE (nombres proches de 1 : apprentissage stable)
const xb = new Float32Array(E.NIN);
export const value = (net, G, hide) => NN.forward(net, E.encode(G, xb, hide)) * VSCALE;
const rOf = (it) => (it.k === 'c' ? F.TIERS[it.tier].r : F.R_SPECIAL);
export function positions(G, it, n) {
  const r = rOf(it), lo = G.inset + r + 0.03, hi = F.W - G.inset - r - 0.03, xs = [], at = (x) => xs.push(Math.max(lo, Math.min(hi, x)));
  for (let i = 0; i < n; i++) xs.push(lo + (hi - lo) * (i / (n - 1)));
  for (const b of G.bodies.slice().sort((a, b2) => a.y - b2.y).slice(0, 6)) at(b.x);
  // coups des pros : au-dessus du pilier (matière exotique), des avaleurs (déchets), des astres identiques
  const A = anchorOf(G); if (A && it.k === 'j') { at(A.x); at(A.x - A.r * 0.4); at(A.x + A.r * 0.4); }
  if (it.k === 'c') for (const b of G.bodies) { const pw = F.absorbOf(b); if (pw && it.tier <= pw[0]) { at(b.x); at(b.x - b.r * 0.5); at(b.x + b.r * 0.5); } }
  if (it.k === 'c') for (const b of G.bodies.filter((o) => o.k === 'c' && o.tier === it.tier).slice(0, 4)) { at(b.x); at(b.x - b.r * 0.5); at(b.x + b.r * 0.5); }
  return [...new Set(xs.map((x) => Math.round(x * 100) / 100))];
}
// ---------- stratégie des meilleurs joueurs (expliquée par le créateur du jeu) ----------
// Un gros astre « pilier » contre un bord, jamais recouvert ; on fusionne du côté opposé ; les petits ne sont jamais enterrés ;
// la matière exotique est gardée en réserve, puis sert à faire monter le pilier (trou noir → quasar → galaxie) ; les déchets vont dans
// les avaleurs ; la dernière matière exotique sur la galaxie déclenche le Big Bang. Ces repères s'ajoutent à l'intuition (en milliers de points).
export const PRO = { side: 3, grow: 1.4, cover: 3.5, bury: 0.8, hold: 6, feed: 0.5, swap: 0.4 };
export function anchorOf(G) { let A = null; for (const b of G.bodies) if (b.k === 'c' && b.tier >= 5 && (!A || b.tier > A.tier || (b.tier === A.tier && Math.min(b.x, F.W - b.x) < Math.min(A.x, F.W - A.x)))) A = b; return A; }
export function strategy(G) {
  let s = 0; const A = anchorOf(G), B = G.bodies;
  if (A) {
    const wall = Math.min(A.x - A.r - G.inset, F.W - G.inset - A.x - A.r); s += PRO.side * Math.max(0, 1 - wall / 1.2) * (A.tier / 12); // collé au bord
    s += PRO.grow * A.tier; // un pilier plus gros vaut plus
    for (const b of B) { if (b === A || b.y >= A.y) continue; const dx = b.x - A.x; if (Math.abs(dx) < A.r + b.r * 0.5 && Math.hypot(dx, b.y - A.y) < A.r + b.r + 0.35) s -= PRO.cover * (0.6 + b.r); } // rien sur le pilier
  }
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) { const a = B[i], b = B[j]; if (a.k !== 'c' || b.k !== 'c') continue; const up = a.y < b.y ? a : b, dn = up === a ? b : a;
    if (up.tier > dn.tier && dn.tier <= 4 && Math.abs(up.x - dn.x) < (up.r + dn.r) * 0.85 && Math.hypot(up.x - dn.x, up.y - dn.y) < up.r + dn.r + 0.3) s -= PRO.bury * (up.tier - dn.tier); } // petits enterrés
  if (G.hold && G.hold.k === 'j') s += PRO.hold; // matière exotique gardée en réserve
  const eaters = B.filter((b) => F.absorbOf(b)); if (eaters.length) for (const o of B) { if (o.k !== 'c' || o.tier > 3) continue; for (const e of eaters) { const pw = F.absorbOf(e); if (o.tier <= pw[0] && Math.hypot(o.x - e.x, o.y - e.y) - e.r - o.r < pw[2] + 0.35) { s += PRO.feed; break; } } } // déchets à portée d'un avaleur
  return s;
}
// Joue un coup sur une copie : { c (situation obtenue), r (points gagnés, en milliers), dead }
export function tryMove(G, x, hold, steps = 70) {
  const c = fastClone(G); if (hold && !F.swapHold(c)) return null; c.cool = 0; const s0 = c.score; if (!F.drop(c, x)) return null; settle(c, steps);
  return { c, r: (c.score - s0) / UNIT, dead: c.over, x, hold };
}
// Décision. opt : { pos, pos2, top (coups approfondis), depth (1 ou 2), eps (exploration), rnd }
// Renvoie { x, hold, q, after (situation obtenue), cands: [{ x, hold, q }] } (cands : pour les « pensées » affichées dans le Labo)
// RÈGLE ABSOLUE (créateur du jeu) : une galaxie est là et on a une matière exotique (en main, ou en réserve si l'échange est permis)
// → on la lance sur la galaxie : Big Bang garanti (+100 000 points au moins). On essaie plusieurs points d'impact sur une copie de la
// partie et on garde celui qui fait vraiment disparaître la galaxie dans le Big Bang, avec le plus de points.
export function bigBang(G) {
  const gal = G.bodies.filter((b) => b.k === 'c' && b.tier === F.MAX_TIER); if (!gal.length || G.shared) return null;
  let best = null;
  for (const hold of [false, true]) {
    if (!hold && (!G.cur || G.cur.k !== 'j')) continue;
    if (hold && (G.swapped || !G.hold || G.hold.k !== 'j' || (G.cur && G.cur.k === 'j'))) continue;
    for (const g of gal) for (const f of [0, -0.25, 0.25, -0.5, 0.5, -0.75, 0.75]) {
      const m = tryMove(G, g.x + f * g.r, hold, 240); if (!m || m.dead) continue;
      if (gal.some((q) => !m.c.bodies.some((b) => b.id === q.id)) && m.c.bodies.length < G.bodies.length && (!best || m.r > best.r)) best = m;
    }
    if (best) break; // en main d'abord ; sinon depuis la réserve
  }
  return best;
}
export function decide(G, net, opt = {}) {
  const pos = opt.pos || 13, pos2 = opt.pos2 || 9, top = opt.top || 4, depth = opt.depth || 2;
  if (opt.bigbang !== false) { const bb = bigBang(G); if (bb) return { x: bb.x, hold: bb.hold, q: bb.r, v: 0, after: bb.c, bigbang: true, cands: [{ x: bb.x, hold: bb.hold, q: bb.r }] }; }
  const canHold = !G.swapped && !G.shared && !(G.hold && G.hold.k === G.cur.k && G.hold.tier === G.cur.tier);
  const cands = [];
  for (const hold of canHold ? [false, true] : [false]) {
    let base = G; if (hold) { base = fastClone(G); F.swapHold(base); }
    for (const x of positions(base, base.cur, pos)) { const m = tryMove(G, x, hold); if (!m) continue; m.v = m.dead ? -DEATH : value(net, m.c, false); m.q = m.dead ? -DEATH : m.r + GAMMA * (m.v + strategy(m.c)) - (hold ? PRO.swap : 0); cands.push(m); }
  }
  if (!cands.length) return { x: F.W / 2, hold: false, q: 0, after: null, cands: [] };
  cands.sort((a, b) => b.q - a.q);
  if (depth >= 2) for (const m of cands.slice(0, top)) { // un coup plus loin, avec l'astre suivant (connu du joueur)
    if (m.dead) continue; let best = -DEATH;
    for (const x of positions(m.c, m.c.cur, pos2)) { const m2 = tryMove(m.c, x, false); if (!m2) continue; const v = m2.dead ? -DEATH : m2.r + GAMMA * (value(net, m2.c, true) + strategy(m2.c)); if (v > best) best = v; }
    m.q2 = m.r + GAMMA * best - (m.hold ? PRO.swap : 0);
  }
  const ranked = depth >= 2 ? cands.slice(0, top).sort((a, b) => b.q2 - a.q2) : cands;
  let pick = ranked[0];
  if (opt.eps && opt.rnd && opt.rnd() < opt.eps) pick = ranked[Math.floor(opt.rnd() * Math.min(3, ranked.length))]; // exploration : parfois un autre bon coup
  return { x: pick.x, hold: pick.hold, q: depth >= 2 ? pick.q2 : pick.q, v: pick.v, after: pick.c, cands: cands.map((c) => ({ x: c.x, hold: c.hold, q: depth >= 2 && c.q2 != null ? c.q2 : c.q })) };
}
// Partie complète (ou depuis une situation de départ `start`) avec enregistrement des situations pour l'apprentissage.
// policy(G) → { x, hold } (l'IA v1 peut servir de politique au tout début) ; sinon l'intuition `net`.
// Renvoie la partie, ses statistiques, et les exemples { x: Uint8Array(NIN), y } prêts pour l'apprentissage.
export function play({ seed, start, net, policy, maxDrops = 6000, opt = {}, record = true, timeLimit = Infinity }) {
  const G = start ? fastClone(start) : F.newGame(seed); if (start) G.log = start.log.slice();
  let last = -9; const t0 = Date.now(), traj = [], xf = new Float32Array(E.NIN), d0 = G.drops;
  const st = { holds: 0, scoreAt: [], xs: new Array(10).fill(0), qs: [], th: opt.think ? [] : null };
  while (!G.over && G.drops - d0 < maxDrops && Date.now() - t0 < timeLimit) {
    if (ready(G, last)) {
      const d = policy ? policy(G) : decide(G, net, opt);
      if (record) { const after = d.after || (tryMove(G, d.x, d.hold) || {}).c; if (after && !after.over) { E.encode(after, xf, false); const q = new Uint8Array(E.NIN); for (let i = 0; i < E.NIN; i++) q[i] = Math.round(xf[i] * 255); let qh = null; if (traj.length % 3 === 0) { E.encode(after, xf, true); qh = new Uint8Array(E.NIN); for (let i = 0; i < E.NIN; i++) qh[i] = Math.round(xf[i] * 255); } traj.push({ x: q, xh: qh, s: after.score, v: d.v }); } }
      if (st.th && d.cands) st.th.push(thought(d)); // « pensées » : valeur prévue de chaque colonne de la cuve (rediffusion du Labo)
      if (d.bigbang) st.bigbangs = (st.bigbangs || 0) + 1;
      if (d.hold) { F.swapHold(G); st.holds++; }
      if (F.drop(G, d.x)) { last = G.t; st.xs[Math.max(0, Math.min(9, Math.floor(d.x)))]++; if ((G.drops - d0) % 25 === 0) st.scoreAt.push(G.score); if (d.q != null && (G.drops - d0) % 25 === 0) st.qs.push(+d.q.toFixed(2)); }
    }
    F.step(G); if (G.ev.length > 200) G.ev.length = 0;
  }
  G.ev.length = 0;
  // cibles : points gagnés pendant les NSTEP lâchers suivants (escomptés), puis l'estimation de l'intuition à ce moment-là
  // (apprentissage par différences temporelles : bien moins bruité que d'attendre la fin, dans un jeu aussi chaotique) ;
  // sans intuition (professeur) ou en fin de partie : on va jusqu'au bout. Défaite = −DEATH.
  const ex = [];
  if (record && traj.length) {
    const T = traj.length, tail = G.over ? -DEATH : net ? value(net, G, false) : 0, D = new Float64Array(T);
    for (let k = 0; k < T; k++) D[k] = ((k + 1 < T ? traj[k + 1].s : G.score) - traj[k].s) / UNIT;
    const mc = new Float64Array(T + 1); mc[T] = tail; for (let k = T - 1; k >= 0; k--) mc[k] = D[k] + GAMMA * mc[k + 1];
    for (let k = 0; k < T; k++) {
      let y; const j2 = k + NSTEP;
      if (net && j2 < T && traj[j2].v != null) { y = 0; let g = 1; for (let j = k; j < j2; j++) { y += g * D[j]; g *= GAMMA; } y += g * traj[j2].v; } else y = mc[k];
      ex.push({ x: traj[k].x, y }); if (traj[k].xh) ex.push({ x: traj[k].xh, y }); // (+ version « astre en main inconnu », pour juger honnêtement les feuilles de recherche)
    }
  }
  return { G, st, ex, sec: (Date.now() - t0) / 1000 };
}
// Pensée compacte d'une décision : [valeur choisie ×10, position ×100, réserve, puis meilleure valeur ×10 par dixième de cuve (null : rien essayé)]
export function thought(d) { const bins = new Array(10).fill(null); for (const c of d.cands) { const b = Math.max(0, Math.min(9, Math.floor(c.x))); if (bins[b] == null || c.q > bins[b]) bins[b] = c.q; } return [Math.round(d.q * 10), Math.round(d.x * 100), d.hold ? 1 : 0, ...bins.map((v) => (v == null ? null : Math.round(v * 10)))]; }
