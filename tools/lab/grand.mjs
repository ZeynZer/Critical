// Critical — Labo IA : GRAND EXAMEN. La championne actuelle joue des parties COMPLÈTES (jusqu'à la défaite, sans limite de lâchers ou presque),
// toujours sur les mêmes graines réservées : ses résultats se comparent d'une session à l'autre, et directement aux meilleurs joueurs.
// Une partie par cœur, en parallèle. Ajoute le résultat à lab/grand.json (fichier à part : pas de conflit avec l'entraînement). Usage : node tools/lab/grand.mjs [--games 4] [--max 6000]
import { Worker } from 'node:worker_threads';
import { cpus } from 'node:os';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const N = arg('games', 4), MAX = arg('max', 6000);
const DIR = new URL('../../lab/', import.meta.url), S = JSON.parse(readFileSync(new URL('state.json', DIR), 'utf8')), GF = new URL('grand.json', DIR);
export const GRAND = Array.from({ length: 8 }, (_, i) => 950003 + i * 104729); // graines du grand examen : jamais utilisées ailleurs
const t0 = Date.now();
const res = await Promise.all(GRAND.slice(0, N).map((seed) => new Promise((ok, ko) => {
  const w = new Worker(new URL('./worker.mjs', import.meta.url)); w.on('message', (m) => { ok(m.r); w.terminate(); }); w.on('error', ko);
  w.postMessage({ id: 0, P: S.theta, seed, maxDrops: MAX, keepLog: true });
})));
const mean = (a) => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length));
const best = res.slice().sort((a, b) => b.score - a.score)[0];
const entry = {
  gen: S.gen, at: new Date().toISOString(), min: Math.round((Date.now() - t0) / 60000), max: MAX,
  mean: mean(res.map((r) => r.score)), best: best.score, sector: +(res.reduce((a, r) => a + r.sector, 0) / res.length).toFixed(1), drops: mean(res.map((r) => r.drops)), ok: res.every((r) => r.ok),
  games: res.map((r) => ({ seed: r.seed, score: r.score, sector: r.sector, drops: r.drops, over: r.over, maxTier: r.maxTier, maxChain: r.maxChain, holdRate: +(r.st.holds / Math.max(1, r.drops)).toFixed(3), scoreAt: r.st.scoreAt, sectorAt: r.st.sectorAt })),
  replay: { seed: best.seed, score: best.score, sector: best.sector, drops: best.drops, steps: best.steps, log: best.log },
};
const all = (existsSync(GF) ? JSON.parse(readFileSync(GF, 'utf8')) : []).filter((g) => g.gen !== entry.gen); all.push(entry);
for (const g of all.slice(0, -1)) delete g.replay; // on ne garde la partie à revoir que pour le dernier grand examen (poids du fichier)
writeFileSync(GF, JSON.stringify(all));
console.log(`grand examen (génération ${S.gen}) : moyenne ${entry.mean} pts, meilleure ${entry.best}, secteur ${entry.sector}, ${entry.drops} lâchers en moyenne, ${res.filter((r) => r.over).length}/${res.length} perdues · ${entry.min} min · rejeux ${entry.ok ? 'identiques' : 'ÉCART !'}`);
