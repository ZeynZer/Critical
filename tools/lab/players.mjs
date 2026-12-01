// Critical — Labo IA : analyse des parties des joueurs (meilleure partie de chaque joueur, rejouée avec le moteur).
// Entrée : un fichier JSON [{ seed, log, steps, score, sector }] (rediffusions publiques). Sortie : lab/players.json,
// des statistiques AGRÉGÉES et anonymes (aucun pseudo, aucun journal), comparables à celles de l'IA.
// Usage : node tools/lab/players.mjs chemin/vers/runs.json
import { readFileSync, writeFileSync } from 'node:fs';
import * as F from '../../js/fusion.js';

const runs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = [];
for (const run of runs) {
  // ancienne partie : Math.hypot du navigateur du joueur ; si ce n'était pas celui de Chrome, on essaie la formule exacte (navigateurs où elle coïncide)
  const legacy = F.replay(run.seed, run.log, run.steps).score === run.score;
  const G = F.newGame(run.seed, { legacy: true }), L = run.log; let deck = false; if (!legacy) G.ver = 2;
  const st = { holds: 0, jokers: 0, comets: 0, xs: new Array(10).fill(0), xsBig: new Array(10).fill(0), scoreAt: [], sectorAt: [], tierAt: [] };
  for (let i = 0; i < L.length && !G.over; i += 2) {
    while (G.n < L[i] && !G.over) F.step(G);
    if (G.ev.length > 200) G.ev.length = 0;
    const x = L[i + 1];
    if (x < 0) { if (x === -1) st.holds++; if (x <= -3e6 && x > -5e6) deck = true; F.act(G, x); continue; }
    const it = G.cur;
    if (F.drop(G, x / 1000)) { const b = Math.max(0, Math.min(9, Math.floor(x / 1000))); st.xs[b]++; if (it.k === 'c' && it.tier >= 3) st.xsBig[b]++; if (it.k === 'j') st.jokers++; if (it.k === 'b') st.comets++;
      if (G.drops % 25 === 0) { st.scoreAt.push(G.score); st.sectorAt.push(G.depth + 1); st.tierAt.push(G.maxTier); } }
  }
  while (G.n < run.steps && !G.over) { F.step(G); if (G.ev.length > 200) G.ev.length = 0; }
  let nd = 0; st.xs.fill(0); st.holds = 0; for (let i = 1; i < L.length; i += 2) { if (L[i] >= 0) { nd++; st.xs[Math.max(0, Math.min(9, Math.floor(L[i] / 1000)))]++; } else if (L[i] === -1) st.holds++; } // gestes lus dans le journal (toujours vrais)
  out.push({ real: run.score, realSector: run.sector, realDrops: nd, score: G.score, ok: G.score === run.score, sector: G.depth + 1, drops: G.drops, fusions: G.fusions, maxTier: G.maxTier, maxChain: G.maxChain, deck, st });
  process.stdout.write('.');
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1] || 0; };
const curve = (games, k) => { const L = Math.max(0, ...games.map((g) => g.st[k].length)); return Array.from({ length: L }, (_, i) => { const v = games.map((g) => g.st[k][i]).filter((x) => x != null); return v.length >= Math.min(3, games.length) ? +mean(v).toFixed(1) : null; }); };
// Les gestes (positions, échanges de réserve) viennent du journal : toujours vrais. Ce qui dépend du déroulé (courbes de score, astres tirés)
// n'est fiable que pour les parties qui se rejouent encore à l'identique avec le moteur actuel (les plus anciennes datent d'un moteur différent).
const okG = out.filter((g) => g.ok), V = okG.length ? okG : out;
const sum = (k, gs = out) => gs.reduce((a, g) => a + g.st[k], 0), drops = out.reduce((a, g) => a + g.drops, 0) || 1, hist = (k, gs = out) => gs.reduce((a, g) => a.map((v, i) => v + g.st[k][i]), new Array(10).fill(0));
const top = out.slice().sort((a, b) => b.real - a.real);
const res = {
  updated: new Date().toISOString(), n: out.length, verified: out.filter((g) => g.ok).length, scores: top.map((g) => g.real), sectors: top.map((g) => g.realSector), drops: top.map((g) => g.realDrops),
  best: top[0] ? top[0].real : 0, median: med(out.map((g) => g.real)), holdRate: +(sum('holds') / (out.reduce((a, g) => a + g.realDrops, 0) || 1)).toFixed(3), jokers: sum('jokers', V), comets: sum('comets', V), deckGames: out.filter((g) => g.deck).length,
  xs: hist('xs'), xsBig: hist('xsBig', V), fusionsPerDrop: +(V.reduce((a, g) => a + g.fusions, 0) / (V.reduce((a, g) => a + g.drops, 0) || 1)).toFixed(2), maxChain: Math.max(...V.map((g) => g.maxChain)),
  scoreAt: curve(V, 'scoreAt'), curveGames: V.length, topCurves: okG.slice().sort((a, b) => b.real - a.real).slice(0, 3).map((g) => ({ score: g.real, sector: g.realSector, drops: g.realDrops, scoreAt: g.st.scoreAt })), sectorAt: curve(V, 'sectorAt'), tierAt: curve(V, 'tierAt'),
};
writeFileSync(new URL('../../lab/players.json', import.meta.url), JSON.stringify(res));
console.log(`\n${res.n} parties rejouées (courbes : ${res.curveGames} parties fidèles), ${res.verified} identiques au score enregistré · médiane ${res.median} · réserve ${res.holdRate} par lâcher · ${res.deckGames} avec deck`);
