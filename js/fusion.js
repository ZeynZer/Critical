// Critical — « Genèse » : moteur de fusion (pur, déterministe, testé dans Node).
// On lâche des astres dans un puits de gravité. Deux astres de même rang qui se touchent fusionnent en un rang supérieur
// (orbe → astéroïde → lune → planète → … → trou noir). Chaque fusion charge la jauge de saut ; jauge pleine = saut
// vers le secteur suivant : l'onde vaporise les petits astres.
// Unités : largeur du puits = 10, y vers le bas, sol à y = HT.

import { kindOf, strength, SM } from './skills.js';

export const W = 10, HT = 14.5, LINE = 2.7, DROP_Y = 1.35, MAX_TIER = 12;
// Rangs : 0 poussière · 1 orbe · 2 astéroïde · 3 lune · 4 planète · 5 géante gazeuse · 6 naine orange · 7 soleil · 8 géante rouge · 9 étoile à neutrons · 10 trou noir · 11 quasar · 12 galaxie
export const NEUTRON = 9, HOLE = 10, GIANT = 8, SUN = 7;
// Variantes rares : chance, à chaque création d'un astre de ce rang, d'obtenir sa version rare
export const RARE = { 3: 1 / 120, 4: 1 / 150, 5: 1 / 150, 7: 1 / 120, 8: 1 / 110, 9: 1 / 90, 10: 1 / 40, 11: 1 / 25 };
// Pouvoirs d'absorption : [rang maximum avalé, secondes entre deux repas, portée au-delà du contact].
// L'étoile bleue (soleil rare) brûle les poussières et les orbes. Le trou noir avale les poussières et les orbes ; le quasar jusqu'aux astéroïdes ; la galaxie jusqu'aux lunes, de plus en plus loin, vite et gros selon sa rareté.
export const ABSORB = {
  7: [null, [1, 4.0, 0]],                                                                              // soleil (aucun pouvoir) · étoile bleue : brûle poussières et orbes au contact
  10: [[1, 3.0, 0], [2, 1.6, 0.12]],                                                                  // trou noir · trou blanc
  11: [[2, 2.0, 0.15], [3, 1.2, 0.3]],                                                                // quasar · blazar
  12: [[3, 1.6, 0.2], [3, 1.3, 0.35], [4, 1.1, 0.5], [4, 0.9, 0.65], [5, 0.7, 0.85], [6, 0.5, 1.1]], // galaxies, de la plus courante à la critique
};
export const PULSE = [[4, 2.7, 8], [2.6, 3.4, 15]]; // étoile à neutrons · magnétar : [secondes entre deux impulsions, portée en rayons, force]
export const absorbOf = (b) => { const t = b.k === 'c' && ABSORB[b.tier]; return t ? t[b.tier === MAX_TIER ? Math.min(b.v | 0, t.length - 1) : b.v === 1 ? 1 : 0] || null : null; }; // v = 1 : variante rare à pouvoir ; v ≥ 2 : simple style
// Une galaxie tire toujours sa rareté : spirale, barrée dorée, émeraude, annulaire, prismatique, critique
// Variantes de style (v = 2, 3…) : purement visuelles, assez fréquentes. Tirées dans un flux à part (graine + n° de fusion) : la partie,
// son score et son journal ne changent pas, les anciennes parties se rejouent donc à l'identique.
export const STYLES = { 3: [1 / 24], 4: [1 / 18, 1 / 36], 5: [1 / 18, 1 / 36], 6: [1 / 16], 7: [1 / 18], 8: [1 / 16], 9: [1 / 14], 10: [1 / 18], 11: [1 / 12] };
export const MYTHIC = 9; // v = 9 : astre prismatique, obtenu seulement par fusion dans la collection (jamais en partie)
const roll2 = (a, b) => { let t = (a ^ Math.imul(b + 0x9E3779B9, 0x85EBCA6B)) >>> 0; t = Math.imul(t ^ (t >>> 15), 0x2C1B3C6D); t = Math.imul(t ^ (t >>> 12), 0x297A2D39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
export const GALAXY = [0.62, 0.25, 0.09, 0.03, 0.009, 0.001];
const SLOP = 0.012; // chevauchement toléré : sans lui, la correction de position fait trembler et ramper les piles
const STEP = 1 / 120, GRAV = 34, REST = 0.12, CHAIN_WINDOW = 1.0, DANGER_TIME = 2.6, COOLDOWN = 0.3;
const RAD = [0.3, 0.42, 0.55, 0.68, 0.88, 1.08, 1.28, 1.5, 1.72, 1.94, 2.18, 2.42, 2.7];
export const TIERS = RAD.map((r, i) => ({ r, pts: (i + 1) * (i + 2) * 5 }));
export const R_SPECIAL = 0.6;
export const STRATA = ['Ceinture', 'Nébuleuse', 'Amas stellaire', 'Pulsar', 'Supergéante', 'Quasar', 'Grand Vide', 'Horizon', 'Origine']; // secteurs traversés
export const need = (depth) => Math.min(260, 30 + depth * 24);
// Chaque secteur change une règle : g = intensité de la chute, inset = parois resserrées. Aucun vent : un astre qui tombe tombe droit.
const MODS = [{}, { g: 0.8, n: 'Brume : chute ralentie' }, { inset: 0.4, n: 'Cuve étroite' }, { g: 1.15, n: 'Gravité accrue' }, { g: 1.3, n: 'Gravité forte' },
  { g: 0.7, n: 'Légèreté' }, { g: 0.6, n: 'Gravité faible' }, { inset: 0.8, n: 'Puits resserré' }, { g: 1.15, inset: 0.4, n: 'Chaos originel' }];
export const mod = (d) => ({ g: 1, inset: 0, n: '', ...MODS[d % MODS.length] });
// Blitz : cuve resserrée en permanence, chrono qui ne tourne qu'une fois le 1er astre lâché, tempo (lâchers rapprochés) qui multiplie les points.
export const BLITZ = { max: 10, inset: 1.2, ht: 11, start: 8, fast: 0.9, gainFast: 0.9, gainSlow: 0.5, drop: 25 }; // secondes ; inset en unités de cuve (W = 10)
// Cuve partagée (duel 1v1) : deux joueurs lâchent à tour de rôle dans la même cuve, en continu (aucune attente entre les lâchers) ;
// celui dont l'astre reste au-dessus de la ligne a perdu. Pas de secteurs ni de réserve. Le créateur du salon simule et envoie l'état, l'invité reçoit (voir mine.js).
export const SHARED = { inset: 1.0, ht: 11.5, cool: 0.2, turn: 8 };
const hh = (G) => G.ht || HT; // parties sauvegardées avant l'ajout de G.ht : sol d'origine
// Distance : Math.hypot n'est PAS calculé pareil selon les navigateurs (iPhone, Android, ordinateur…) : une différence infime suffit,
// dans ce jeu chaotique, pour qu'une partie ne se rejoue plus à l'identique ailleurs. Depuis la version 2 du moteur (G.ver ≥ 2),
// on utilise √(x² + y²), identique partout (opérations exigées exactes par la norme). Les anciennes parties gardent Math.hypot.
const hyp = (G, x, y) => (G.shared || G.ver >= 2 ? Math.sqrt(x * x + y * y) : Math.hypot(x, y));
export const ENGINE = 2;
const modOf = (G, d) => { const m = mod(d); if (G.blitz && m.inset < BLITZ.inset) m.inset = BLITZ.inset; if (G.shared && m.inset < SHARED.inset) m.inset = SHARED.inset; if (G.rule === 'moon') m.g *= .65;
  if (G.rule === 'narrow') m.inset = Math.max(1.1, m.inset);
  if (G.bowl && m.inset) { m.inset = 0; m.n = ''; }
  return m; };
export const radiusOf = (b) => (b.k === 'c' ? RAD[b.tier] : R_SPECIAL);

export function mulberry32(a) { return () => { let t = (a = (a + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// mulberry32 dont l'état vit dans G.rs : la partie entière tient dans un objet JSON (sauvegarde, reprise, rejeu)
function rnd(G) { let t = (G.rs = (G.rs + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), 1 | t); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function nextItem(G) {
  const w = G.rule === 'solar' ? [2,3,4,4,3] : G.depth < 3 ? [5, 5, 3, 2] : G.depth < 6 ? [4, 5, 4, 2, 1] : [3, 4, 4, 3, 2];
  let tot = 0; for (const v of w) tot += v;
  let x = rnd(G) * tot;
  for (let i = 0; i < w.length; i++) if ((x -= w[i]) < 0) return { k: 'c', tier: i };
  return { k: 'c', tier: 0 };
}

export function newGame(seed = (Math.random() * 2 ** 32) >>> 0, opt = {}) {
  const G = {
    seed, rs: seed | 0, n: 0, log: [], bodies: [], nid: 1, t: 0, acc: 0, score: 0, depth: 0, drill: 0,
    chain: 0, chainT: 0, maxChain: 0, maxTier: 0, fusions: 0, drops: 0, danger: 0, near: false, cool: 0, over: false,
    cur: null, queue: [], hold: null, swapped: false, ev: [], pend: [], mod: mod(0), inset: 0, eaten: 0, ht: opt.blitz ? BLITZ.ht : opt.shared ? SHARED.ht : HT, shared: opt.shared ? { turn: 0, last: 0, hot: -1, loser: -1, drops: [0, 0] } : null, powers: null, blitz: opt.blitz ? { left: BLITZ.start, started: false, combo: 0, mult: 1, maxMult: 1, last: -9 } : null, timeout: false, shaker: opt.shake ? { cool: 0, n: 0 } : null, sandbox: !!opt.sandbox, // bac à sable : jamais de défaite, pas de score, pas de tirage rare, l'astre choisi reste en main
  };
  if (opt.bowl) { G.bowl = true; G.ht = 11; }
  if (opt.daily) G.rule = opt.rule;
  G.mod = modOf(G, 0); G.inset = G.mod.inset; G.cur = nextItem(G); G.queue = [nextItem(G), nextItem(G)];
  // version du moteur, consignée en tête du journal (une rediffusion part en « ancien moteur » et lit cette entrée)
  if (opt.legacy || opt.rep) G.ver = 1; else { G.ver = ENGINE; G.log.push(0, -(7e6 + ENGINE)); }
  return G;
}

const itemR = (it) => (it.k === 'c' ? RAD[it.tier] : R_SPECIAL);
export const clampX = (it, x, inset = 0) => Math.max(inset + itemR(it) + 0.02, Math.min(W - inset - itemR(it) - 0.02, x));

function add(G, k, tier, x, y, vx = 0, vy = 0) {
  const b = { id: G.nid++, k, tier, x, y, vx, vy, r: 0, ang: 0, av: 0, age: 0, hit: false, dead: false };
  b.r = radiusOf(b); G.bodies.push(b); return b;
}

export function drop(G, x) {
  if (G.over || G.cool > 0) return false;
  const it = G.cur;
  const dx = Math.round(clampX(it, x, G.inset) * 1000) / 1000; // position arrondie au millième : c'est exactement ce que le journal enregistre
  const nb = add(G, it.k, it.tier, dx, DROP_Y); nb.fresh = true; if (it.v) nb.v = it.v;
  if (G.shared) { const S = G.shared; nb.o = S.turn; S.last = S.turn; S.drops[S.turn]++; S.turn ^= 1; } // à l'autre de jouer, tout de suite
  if (!G.sandbox) { G.cur = G.queue.shift(); G.queue.push(nextItem(G)); }
  if (G.blitz) { // tempo : un lâcher dans la seconde qui suit le précédent prolonge le combo (×1 à ×5) et rend plus de temps
    const B = G.blitz, gap = G.t - B.last, fast = gap < BLITZ.fast; B.started = true; B.combo = fast ? B.combo + 1 : 0; B.last = G.t; B.mult = 1 + Math.min(4, Math.floor(B.combo / 3)); B.maxMult = Math.max(B.maxMult, B.mult);
    const gain = fast ? BLITZ.gainFast : BLITZ.gainSlow; B.left = Math.min(BLITZ.max, B.left + gain); G.score += BLITZ.drop * B.mult; G.ev.push({ t: 'tgain', gain, mult: B.mult, x: dx, y: DROP_Y });
  }
  G.cool = G.shared ? SHARED.cool : COOLDOWN; G.swapped = false; G.drops++; G.log.push(G.n, Math.round(dx * 1000)); // journal (pas de calcul, position) : permet de rejouer la partie à l'identique
  return true;
}
// Pouvoirs équipés : une variante à pouvoir (v = 1) que le joueur a découverte peut être « équipée » ; elle est consignée en tête du journal (x <= -1e6 : masque de rangs)
// pour que le serveur, les rediffusions et les fantômes rejouent la partie à l'identique.
export const maskOf = (p) => Object.keys(p || {}).reduce((m, t) => (p[t] ? m | (1 << +t) : m), 0);
export const powersOf = (m) => { const p = {}; for (let t = 0; t <= MAX_TIER; t++) if ((m >> t) & 1) p[t] = 1; return p; };
// Entrées négatives du journal : ≤ -7e6 version du moteur · ≤ -5e6 secousse (mode Shaker) · ≤ -3e6 carte du deck (rang, variante, étoiles) · ≤ -1e6 ancien masque de pouvoirs · -1 échange de réserve
export function act(G, x) {
  if (x <= -7e6) { G.ver = -x - 7e6; return true; } // version du moteur (en tête du journal)
  if (x <= -5e6) { const c = -x - 5e6; shakeApply(G, (Math.floor(c / 1000) - 300) / 10, ((c % 1000) - 300) / 10); return true; }
  if (x <= -3e6) { const c = -x - 3e6; loadCard(G, Math.floor(c / 1000), Math.floor(c / 10) % 100, c % 10); return true; }
  if (x <= -1e6) { G.powers = powersOf(-1e6 - x); return true; }
  return swapHold(G);
}
// Deck : chaque carte est consignée en tête du journal (une entrée par carte) ; v = 1 : pouvoir rare (+ étoiles), v = 2 à 8 : apparence à capacité (voir skills.js)
function loadCard(G, t, v, st) {
  if (v === 1) { (G.powers = G.powers || {})[t] = 1; (G.star = G.star || {})[t] = st; return; }
  const k = kindOf(t, v); if (k) (G.load = G.load || {})[t] = { v, k, m: strength(t, v, st) };
}
export function equip(G, cards) { for (const c of cards || []) { const st = Math.max(1, Math.min(3, c.stars | 0 || 1)), code = 3e6 + c.tier * 1000 + c.v * 10 + st; G.log.push(G.n, -code); act(G, -code); } }
const skOf = (G, b) => (b.sk && G.load ? G.load[b.tier] || null : null);
const starOf = (G, b) => (b.v === 1 && b.eq && G.star ? SM[G.star[b.tier] | 0] || 1 : 1); // force d'un pouvoir rare équipé selon ses étoiles
// Mode Shaker : une secousse du téléphone bouscule tous les astres (les gros bougent moins). Consignée dans le journal : rediffusion identique.
export const SHAKE = { cool: 0.28, max: 22 };
function shakeApply(G, ax, ay) {
  for (const b of G.bodies) { if (b.dead) continue; const w = (0.75 + 0.5 * roll2(b.id, G.n)) / (0.55 + b.r * 0.45); b.vx += ax * w; b.vy += ay * w; b.hit = true; }
  if (G.shaker) { G.shaker.cool = SHAKE.cool; G.shaker.n++; }
  G.ev.push({ t: 'shake', ax, ay });
}
export function shake(G, ax, ay) {
  if (!G.shaker || G.over || G.shaker.cool > 0) return false;
  const m = Math.hypot(ax, ay); if (!(m >= 1)) return false; if (m > SHAKE.max) { ax *= SHAKE.max / m; ay *= SHAKE.max / m; }
  const qx = Math.max(-299, Math.min(299, Math.round(ax * 10))), qy = Math.max(-299, Math.min(299, Math.round(ay * 10)));
  G.log.push(G.n, -(5e6 + (qx + 300) * 1000 + (qy + 300))); shakeApply(G, qx / 10, qy / 10); return true;
}
export function swapHold(G) {
  if (G.over || G.swapped || G.shared) return false;
  if (G.hold) { const h = G.hold; G.hold = G.cur; G.cur = h; } else { G.hold = G.cur; G.cur = G.queue.shift(); G.queue.push(nextItem(G)); }
  G.swapped = true; G.log.push(G.n, -1); return true;
}

const gift = (G, k) => { if (G.shared) return; G.queue.unshift({ k, tier: -1 }); G.queue.length = 2; G.ev.push({ t: 'gift', k }); };

function kick(G, x, y, rad, force) {
  for (const b of G.bodies) {
    if (b.dead || !b.hit) continue; // un astre encore en chute n'est jamais poussé de côté
    const dx = b.x - x, dy = b.y - y, d = hyp(G, dx, dy) || 1e-6;
    if (d < rad) { const f = force * (1 - d / rad); b.vx += (dx / d) * f; b.vy += (dy / d) * f; }
  }
}
function charge(G, n) {
  if (G.shared) return;
  G.drill += n;
  if (G.drill >= need(G.depth) && !G.pend.some((p) => p.t === 'pierce')) G.pend.push({ t: 'pierce', at: G.t + 0.35 });
}

function fuse(G, a, b) {
  a.dead = b.dead = true;
  // une chaîne = la cascade déclenchée par UN lâcher : le noyau fraîchement lâché ouvre toujours une nouvelle chaîne
  G.chain = G.chainT > 0 && !a.fresh && !b.fresh ? G.chain + 1 : 1; G.chainT = CHAIN_WINDOW;
  if (G.chain > G.maxChain) G.maxChain = G.chain;
  G.fusions++; const bm = G.blitz ? G.blitz.mult : 1;
  if (G.blitz) G.blitz.left = Math.min(BLITZ.max, G.blitz.left + Math.min(1.2, 0.35 + 0.15 * G.chain)); // une fusion rend aussi du temps
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, tier = a.tier;
  if (tier >= MAX_TIER) { // deux galaxies : Big Bang. Tout disparaît (secteur vierge), puis le saut de secteur suit.
    const pts = 5000 * Math.min(G.chain, 8) * bm, gone = []; G.score += pts;
    for (const o of G.bodies) {
      if (!o.dead) { o.dead = true; if (o.k === 'c') G.score += TIERS[o.tier].pts; }
      gone.push({ x: o.x, y: o.y, k: o.k, tier: o.k === 'c' ? o.tier : -1, v: o.v | 0, r: o.r }); // pour l'animation : les astres sont aspirés vers le point d'impact
    }
    G.danger = 0; G.near = false;
    G.ev.push({ t: 'nova', x, y, chain: G.chain, pts, gone });
    if (!G.sandbox) charge(G, need(G.depth));
    return;
  }
  const n = add(G, 'c', tier + 1, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2);
  if (G.shared) n.o = a.fresh && a.o != null ? a.o : b.fresh && b.o != null ? b.o : G.shared.last; // le nouvel astre appartient à celui qui a lancé la fusion
  n.x = Math.max(n.r, Math.min(W - n.r, n.x)); n.y = Math.min(hh(G) - n.r, n.y); n.hit = true; n.age = 0.5;
  if (G.bowl) walls(G,n);
  if (G.sandbox) { /* aucun tirage : une variante rare ne se débloque pas ici */ }
  else if (tier + 1 === MAX_TIER) { let x0 = rnd(G), v = 0; while (v < GALAXY.length - 1 && (x0 -= GALAXY[v]) >= 0) v++; n.v = v; G.ev.push({ t: 'rare', x, y, tier: tier + 1, v, p: GALAXY[v] }); }
  else {
    if (RARE[tier + 1] && rnd(G) < RARE[tier + 1]) { n.v = 1; G.ev.push({ t: 'rare', x, y, tier: tier + 1, v: 1, p: RARE[tier + 1] }); }
    else if (G.powers && G.powers[tier + 1] && RARE[tier + 1]) { n.v = 1; n.eq = true; } // pouvoir équipé : la variante à pouvoir à chaque fusion de ce rang, sans le bonus de points d'un tirage rare
    else if (G.load && G.load[tier + 1]) { n.v = G.load[tier + 1].v; n.eq = true; n.sk = true; } // apparence à capacité du deck
    else if (STYLES[tier + 1]) { let u = roll2(G.seed | 0, G.fusions); STYLES[tier + 1].some((p, i) => { if (u < p) { n.v = 2 + i; G.ev.push({ t: 'rare', x, y, tier: tier + 1, v: n.v, p }); return true; } u -= p; return false; }); }
  }
  const L = skOf(G, n);
  if (L && L.k === 'compact') { n.cf = 1 - Math.min(0.24, 0.045 * L.m); n.r *= n.cf; }
  if (L && L.k === 'echo') G.chainT = CHAIN_WINDOW + 0.22 * L.m;
  if (L && L.k === 'souffle') { const reach = n.r * (1.3 + 0.3 * L.m); for (const o of G.bodies) if (!o.dead && o !== n && o.k === 'c' && o.tier <= 1 && hyp(G, o.x - n.x, o.y - n.y) < reach + o.r) { o.dead = true; G.score += TIERS[o.tier].pts; G.ev.push({ t: 'vapor', x: o.x, y: o.y, tier: o.tier }); } }
  const pts = Math.round(TIERS[tier + 1].pts * Math.min(G.chain, 8) * ((n.v === 1 && !n.eq) || (n.v && tier + 1 === MAX_TIER) ? 3 : 1) * bm * (L && L.k === 'eclat' ? 1 + 0.15 * L.m : 1)); G.score += pts; // multiplicateur de chaîne plafonné à ×8 ; une variante rare triple les points
  if (tier + 1 > G.maxTier) G.maxTier = tier + 1;
  if (!G.sandbox && tier === SUN && G.chain >= 3) { G.score += 2000; G.ev.push({ t: 'secret', id: 'binaire', x, y }); } // deux soleils réunis en pleine chaîne
  kick(G, x, y, n.r * 2.1, 2.2 + tier * 0.35);
  // Deux instantanés pour le raccord visuel. Aucun état de rendu dans la simulation ni dans le journal.
  G.ev.push({ t: 'merge', x, y, tier: tier + 1, chain: G.chain, pts, id: n.id,
    parents: [a, b].map(({ id, x, y, ang, r, v, ns }) => ({ id, k: 'c', tier, x, y, ang, r, v, ns })) });
  if (G.sandbox) return;
  charge(G, tier + 1 + (G.chain - 1) + (L && L.k === 'elan' ? Math.round(1.5 * L.m) : 0));
  if (G.chain === 5) gift(G, 'b'); // belle chaîne : une charge explosive offerte
}

function explode(G, b) {
  b.dead = true;
  for (const o of G.bodies) {
    if (o.dead || o === b) continue;
    const d = hyp(G, o.x - b.x, o.y - b.y);
    if (o.k === 'c' && o.tier <= 3 && d < 2.3 + o.r) { o.dead = true; G.score += TIERS[o.tier].pts; G.ev.push({ t: 'vapor', x: o.x, y: o.y, tier: o.tier }); }
  }
  kick(G, b.x, b.y, 5, 13);
  G.ev.push({ t: 'boom', x: b.x, y: b.y });
}

function pierce(G) {
  G.drill = 0; G.depth++; G.mod = modOf(G, G.depth);
  let n = 0;
  for (const b of G.bodies) {
    if (b.dead) continue;
    if (b.k === 'c' && b.tier <= 2) { b.dead = true; n++; G.score += TIERS[b.tier].pts * 2; G.ev.push({ t: 'vapor', x: b.x, y: b.y, tier: b.tier }); }
    else b.vy -= 7 + rnd(G) * 3; // le souffle soulève tout : nouvelles rencontres possibles
  }
  G.score += 500 * G.depth;
  G.ev.push({ t: 'pierce', depth: G.depth, cleared: n, pts: 500 * G.depth });
  gift(G, 'j');
}

function collide(G) {
  const B = G.bodies, n = B.length;
  let merge = null;
  for (let i = 0; i < n; i++) {
    const a = B[i]; if (a.dead) continue;
    for (let j = i + 1; j < n; j++) {
      const b = B[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
      if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
      const d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
      const d = Math.sqrt(d2) || 1e-6, nx = dx / d, ny = dy / d;
      if (!a.hit || !b.hit) { const v = hyp(G, a.vx - b.vx, a.vy - b.vy); if (v > 3) G.ev.push({ t: 'land', x: a.x + nx * a.r, y: a.y + ny * a.r, v }); a.hit = b.hit = true; }
      if (a.k === 'b' || b.k === 'b') { (a.k === 'b' ? a : b).fuse = true; }
      if (a.k === 'j' && b.k === 'c') { a.k = 'c'; a.tier = b.tier; a.r = b.r; G.ev.push({ t: 'morph', x: a.x, y: a.y, tier: b.tier }); }
      else if (b.k === 'j' && a.k === 'c') { b.k = 'c'; b.tier = a.tier; b.r = a.r; G.ev.push({ t: 'morph', x: b.x, y: b.y, tier: a.tier }); }
      if (!merge && a.k === 'c' && b.k === 'c' && a.tier === b.tier) { merge = [a, b]; continue; }
      const ma = a.r * a.r, mb = b.r * b.r, ia = mb / (ma + mb), ib = ma / (ma + mb), pen = Math.max(0, rr - d - SLOP) * 0.6; a.touch = b.touch = true;
      a.x -= nx * pen * ia; a.y -= ny * pen * ia; b.x += nx * pen * ib; b.y += ny * pen * ib;
      const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
      if (vn < 0) {
        const jn = -(1 + REST) * vn, tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, jt = -vt * 0.04;
        a.vx -= (nx * jn + tx * jt) * ia; a.vy -= (ny * jn + ty * jt) * ia; b.vx += (nx * jn + tx * jt) * ib; b.vy += (ny * jn + ty * jt) * ib;
        a.av += vt * 0.06 / a.r; b.av += vt * 0.06 / b.r;
      }
    }
  }
  return merge;
}

// Les absorbeurs (trou noir, quasar, galaxie) avalent le plus proche de leurs petits voisins, puis doivent attendre. Jamais un autre absorbeur.
function absorb(G) {
  for (const a of G.bodies) {
    if (a.dead || a.et > 0) continue; let pw = absorbOf(a); const L = skOf(G, a), sm = starOf(G, a);
    if (L && L.k === 'vorace' && pw) pw = [pw[0], pw[1] / (1 + 0.2 * L.m), pw[2] + 0.08 * L.m];
    else if (L && L.k === 'glouton') pw = pw ? [pw[0], pw[1] / (1 + 0.2 * L.m), pw[2]] : [1, 3.6 / (1 + 0.2 * L.m), 0.02];
    if (pw && sm > 1) pw = [pw[0], pw[1] / sm, pw[2] * sm];
    if (!pw) continue;
    let best = null, bd = 1e9;
    for (const o of G.bodies) {
      if (o === a || o.dead || o.k !== 'c' || o.tier > pw[0]) continue;
      const d = hyp(G, o.x - a.x, o.y - a.y) - a.r - o.r; // distance entre les bords (négative si ça se chevauche)
      if (d < pw[2] + 0.02 && d < bd) { bd = d; best = o; }
    }
    if (!best) continue;
    best.dead = true; a.et = pw[1]; G.score += Math.round(TIERS[best.tier].pts / 2); G.eaten++;
    G.ev.push({ t: 'swallow', x: best.x, y: best.y, hx: a.x, hy: a.y, tier: best.tier, by: a.tier, bv: a.v | 0 });
    if (G.eaten === 5) G.ev.push({ t: 'secret', id: 'festin', x: a.x, y: a.y });
  }
}
// Rails de verre du mode Problème : segment épaissi à extrémités rondes.
// La composante tangentielle est conservée pour laisser rouler les astres.
export const GLASS_RADIUS = .13;
function glassWall(b, [x,y,x2,y2]) {
  const dx=x2-x, dy=y2-y;
  const u=Math.max(0,Math.min(1,((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy)));
  const ax=b.x-x-u*dx, ay=b.y-y-u*dy, r=b.r+GLASS_RADIUS;
  if (ax*ax+ay*ay>=r*r) return;
  const d=Math.sqrt(ax*ax+ay*ay), nx=d?ax/d:0, ny=d?ay/d:-1;
  b.x+=nx*(r-d); b.y+=ny*(r-d);
  b.touch=b.hit=true;
  const speed=b.vx*nx+b.vy*ny;
  if (speed<0) {
    b.vx-=(1+REST)*speed*nx;
    b.vy-=(1+REST)*speed*ny;
  }
}
function walls(G, b) {
  if (G.glass) for (const rail of G.glass) glassWall(b,rail);
  const L = G.inset + b.r, R = W - G.inset - b.r;
  if (b.x < L) { b.x = L; if (b.vx < 0) b.vx *= -REST; }
  else if (b.x > R) { b.x = R; if (b.vx > 0) b.vx *= -REST; }
  // Un demi-cercle tangent aux parois. Seule la vitesse normale rebondit.
  if (G.bowl) {
    const dx = b.x - W/2, dy = b.y - (G.ht - W/2);
    const limit = W/2 - b.r;
    if (dy <= 0 || dx*dx + dy*dy <= limit*limit) return;
    const dist = Math.sqrt(dx*dx + dy*dy), nx = dx/dist, ny = dy/dist;
    b.x = W/2 + nx*limit;
    b.y = G.ht - W/2 + ny*limit;
    b.touch = true;
    const impact = nx*b.vx + ny*b.vy;
    if (!b.hit) {
      b.hit = true;
      if (impact > 3) G.ev.push({t:'land', x:b.x+nx*b.r, y:b.y+ny*b.r, v:impact});
      if (b.k === 'b') b.fuse = true;
    }
    if (impact > 0) {
      b.vx -= (1+REST)*impact*nx;
      b.vy -= (1+REST)*impact*ny;
    }
    return;
  }
  if (b.y > hh(G) - b.r) {
    b.y = hh(G) - b.r; b.touch = true;
    if (!b.hit) { b.hit = true; if (b.vy > 3) G.ev.push({ t: 'land', x: b.x, y: hh(G), v: b.vy }); if (b.k === 'b') b.fuse = true; }
    if (b.vy > 0) b.vy *= -REST;
  }
}

// Seule force : la pesanteur du secteur, verticale. Pas de vent, pas d'attraction entre astres.
const fall = (G) => GRAV * G.mod.g;
// Trajectoire prévue du prochain lâcher (pour la visée) : une verticale, jusqu'au premier contact. [x, y, x, y, …]
export function trace(G, x0) {
  const it = G.cur, r = itemR(it), x = clampX(it, x0, G.inset), pts = []; let y = DROP_Y, v = 0;
  const floor = G.bowl ? G.ht - W/2 + Math.sqrt(Math.max(0,(W/2-r)**2 - (x-W/2)**2)) : hh(G)-r;
  for (let i = 0; i < 150; i++) {
    v += fall(G) / 60; y += v / 60;
    if (G.bowl && y >= floor) { pts.push(x,floor); break; }
    if (i % 2 === 0) pts.push(x, y);
    if (y > floor) break;
    let hit = false; for (const b of G.bodies) if (hyp(G, b.x - x, b.y - y) < b.r + r) { hit = true; break; }
    if (hit) break;
  }
  return pts;
}

function sub(G) {
  const dt = STEP; G.t += dt; G.n++;
  if (G.cool > 0) G.cool -= dt;
  if (G.shaker && G.shaker.cool > 0) G.shaker.cool -= dt;
  if (G.blitz && G.blitz.started) { const B = G.blitz; if (B.combo && G.t - B.last > BLITZ.fast) { B.combo = 0; B.mult = 1; } B.left -= dt; if (B.left <= 0 && !G.over) { B.left = 0; G.over = true; G.timeout = true; G.ev.push({ t: 'over', timeout: true }); } } // le tempo retombe si on s'arrête ; temps écoulé = fin
  G.inset += (G.mod.inset - G.inset) * Math.min(1, dt * 1.5);
  if (G.chainT > 0) { G.chainT -= dt; if (G.chainT <= 0) { if (G.chain >= 3) G.ev.push({ t: 'chainEnd', chain: G.chain }); G.chain = 0; } }
  for (let i = G.pend.length - 1; i >= 0; i--) {
    const p = G.pend[i]; if (p.at > G.t) continue;
    G.pend.splice(i, 1);
    pierce(G);
  }
  const gy = fall(G);
  for (const b of G.bodies) {
    const L = skOf(G, b); b.px = b.x; b.py = b.y; b.age += dt; b.vy += gy * dt * (L && L.k === 'lest' ? 1 + 0.14 * L.m : 1);
    if (b.k === 'c') {
      if (b.tier === GIANT) { if (b.v !== 1) b.r = RAD[GIANT] * (1 + 0.22 * Math.min(1, b.age / 40)) * (b.cf || 1); } // la géante rouge enfle tant qu'on ne la fusionne pas ; la supergéante (rare) reste stable
      else if (b.tier === NEUTRON) { let pu = PULSE[b.v === 1 ? 1 : 0]; const sm = starOf(G, b); if (L && L.k === 'pulsar') pu = [pu[0] / (1 + 0.15 * L.m), pu[1] * (1 + 0.1 * L.m), pu[2] * (1 + 0.3 * L.m)]; if (sm > 1) pu = [pu[0] / Math.sqrt(sm), pu[1], pu[2] * sm]; b.pt = (b.pt || 0) + dt; if (b.pt >= pu[0]) { b.pt = 0; kick(G, b.x, b.y, b.r * pu[1], pu[2]); G.ev.push({ t: 'pulse', x: b.x, y: b.y, r: b.r, v: b.v | 0, reach: pu[1] }); } } // l'étoile à neutrons repousse par impulsions ; le magnétar plus souvent et plus fort
      else { if (b.et > 0) b.et -= dt; if (L && L.k === 'onde') { b.pt = (b.pt || 0) + dt; if (b.pt >= 4.6 / (0.7 + 0.3 * L.m)) { b.pt = 0; kick(G, b.x, b.y, b.r * 2.4, 5 + 4 * L.m); G.ev.push({ t: 'pulse', x: b.x, y: b.y, r: b.r, v: 0, reach: 2.4 }); } } }
    }
    const sp = hyp(G, b.vx, b.vy); if (sp > 40) { b.vx *= 40 / sp; b.vy *= 40 / sp; } // pas d'effet tunnel
    b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 0.9992; b.ang += b.av * dt; b.av *= 0.985;
  }
  if (G.load) for (const a of G.bodies) { const L = skOf(G, a); if (!L || L.k !== 'aimant' || a.dead) continue; // aimant : attire les astres du même rang
    const reach = a.r * (1.6 + 0.35 * L.m), f = (3 + 1.5 * L.m) * dt;
    for (const o of G.bodies) { if (o === a || o.dead || !o.hit || o.k !== 'c' || o.tier !== a.tier) continue; const dx = a.x - o.x, dy = a.y - o.y, d = hyp(G, dx, dy) || 1e-6; if (d < reach + a.r + o.r) { const k = f * (1 - d / (reach + a.r + o.r) * 0.5); o.vx += (dx / d) * k; o.vy += (dy / d) * k; } } }
  for (const b of G.bodies) { b.touch = false; }
  for (let it = 0; it < 6; it++) {
    const m = collide(G);
    for (const b of G.bodies) if (!b.dead) walls(G, b);
    if (m) fuse(G, m[0], m[1]);
  }
  // frottement de repos : un astre en contact et presque immobile s'arrête, au lieu de glisser lentement sous la pression
  // résistance de roulement au sol, UNE fois par pas (elle était appliquée à chaque passe de résolution, donc multipliée par 3 puis 6)
  if (G.bowl) {
    for (const b of G.bodies) {
      const dx = b.x-W/2, dy = b.y-G.ht+W/2;
      if (dy <= 0 || dx*dx+dy*dy < (W/2-b.r-1e-6)**2) continue;
      const speed = (b.vx*dy-b.vy*dx)/(W/2-b.r);
      b.vx *= .994; b.vy *= .994;
      b.av = b.av*.9 + speed/b.r*.1;
    }
  } else for (const b of G.bodies) if (b.y >= hh(G) - b.r - 1e-6) { b.vx *= 0.995; b.av = b.av * 0.9 + (b.vx / b.r) * 0.1; }
  // … et gel des micro-mouvements (< 0,008 unité/s) d'un astre en contact, sinon les piles rampent ; assez bas pour ne jamais retenir un astre qui veut rouler
  for (const b of G.bodies) if (b.touch) {
    b.av *= 0.96;
    const dx = b.x - b.px, dy = b.y - b.py;
    if (dx * dx + dy * dy < 4e-9) { b.x = b.px; b.y = b.py; b.vx = b.vy = 0; b.av *= 0.8; }
  }
  absorb(G);
  for (const b of G.bodies) if (b.fuse && !b.dead) explode(G, b);
  if (G.bodies.some((b) => b.dead)) G.bodies = G.bodies.filter((b) => !b.dead);
  // défaite : un astre posé ENTIÈREMENT au-dessus de la ligne (son bord bas compris) pendant DANGER_TIME ; un simple dépassement ne compte pas
  let hot = false, near = false, hotO = -1;
  if (!G.sandbox) for (const b of G.bodies) if (b.hit && b.age > 1) { if (b.y + b.r < LINE) { hot = true; hotO = b.o == null ? -1 : b.o; break; } if (b.y - b.r < LINE) near = true; }
  G.near = near || hot; // avertissement visuel seulement
  G.danger = hot ? G.danger + dt / DANGER_TIME : Math.max(0, G.danger - dt * 1.5);
  if (G.shared && hot && hotO >= 0) G.shared.hot = hotO;
  if (G.danger >= 1 && !G.noEnd && !G.pend.some((p) => p.t === 'pierce')) { G.over = true; if (G.shared) G.shared.loser = G.shared.hot >= 0 ? G.shared.hot : G.shared.last; G.ev.push({ t: 'over' }); }
}

export const step = sub; // un pas de simulation (utilisé par la rediffusion)
export function tick(G, dt) {
  if (G.over) return;
  G.acc += Math.min(dt, 0.05);
  while (G.acc >= STEP && !G.over) { G.acc -= STEP; sub(G); }
}

// Rejoue une partie depuis sa graine et son journal jusqu'au pas `end` : même moteur, même résultat.
// Sert à vérifier un score (côté serveur plus tard) : un score qui ne se rejoue pas à l'identique est faux.
export function replay(seed, log, end, opt) {
  const G = newGame(seed, { ...(opt || {}), legacy: true });
  for (let i = 0; i < log.length && !G.over; i += 2) {
    while (G.n < log[i] && !G.over) sub(G);
    if (log[i + 1] < 0) act(G, log[i + 1]); else drop(G, log[i + 1] / 1000);
  }
  while (G.n < end && !G.over) sub(G);
  return G;
}
