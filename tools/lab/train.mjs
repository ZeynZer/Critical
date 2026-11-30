// Critical — Labo IA : entraînement par évolution (stratégie d'évolution, comme une sélection naturelle guidée).
// À chaque génération : on crée une population de cerveaux « mutants » autour du cerveau courant, chacun joue les MÊMES parties
// (mêmes graines, sur tous les cœurs en parallèle), on classe les résultats et le cerveau courant se déplace vers les mutants
// qui ont le mieux joué. Le champion est ensuite noté sur des parties qu'il n'a JAMAIS vues (graines de test), pour mesurer
// ce qu'il a vraiment compris et pas ce qu'il a appris par cœur. Chaque partie est rejouée avec le moteur du jeu : un écart = alerte.
// Usage : node tools/lab/train.mjs [--gens 5] [--pop 24] [--seeds 2] [--cap 200] [--test 6] [--testcap 500] [--minutes 0]
// Reprend automatiquement là où il s'était arrêté (lab/state.json) ; écrit lab/progress.json (lu par la console admin).
import { Worker } from 'node:worker_threads';
import { cpus } from 'node:os';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import * as B from './brain.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
const GENS = arg('gens', 5), POP = arg('pop', 24) & ~1, SEEDS = arg('seeds', 2), CAP = arg('cap', 200), NTEST = arg('test', 6), TCAP = arg('testcap', 500), MIN = arg('minutes', 0), CORES = arg('cores', cpus().length);
const MAXCAP = arg('maxcap', 1500), SIGMA = 0.1, LR = 0.05, MOM = 0.8; // pas de mutation, vitesse d'apprentissage, élan
const DIR = new URL('../../lab/', import.meta.url), STATE = new URL('state.json', DIR), PROG = new URL('progress.json', DIR);
if (!existsSync(DIR)) mkdirSync(DIR);
const TEST = Array.from({ length: 12 }, (_, i) => 900001 + i * 7919); // graines de test : jamais utilisées pour l'entraînement
const trainSeed = (g, k) => ((((g + 1) * 2654435761) ^ (k * 40503)) >>> 0) % 800000;

// --- état (reprise) ---
let S = existsSync(STATE) ? JSON.parse(readFileSync(STATE, 'utf8')) : null;
if (!S || S.np !== B.NP) { let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; S = { np: B.NP, gen: 0, theta: Array.from(B.seedBrain(rnd)), mom: new Array(B.NP).fill(0), rng: 12345 }; }
if (!S.cap) { S.cap = CAP; S.surv = 0; } // longueur des parties d'entraînement : elle monte quand l'IA survit (voir plus bas)
let P = existsSync(PROG) ? JSON.parse(readFileSync(PROG, 'utf8')) : null;
if (!P || P.np !== B.NP) P = { np: B.NP, started: new Date().toISOString(), gens: [], games: 0, drops: 0, verified: 0, mismatches: 0, cpuSec: 0, champion: null, analysis: null, config: {} };
P.config = { pop: POP, seeds: SEEDS, cap: S.cap, test: NTEST, testcap: TCAP, params: B.NP, sigma: SIGMA, lr: LR };
let rs = S.rng; const gauss = () => { let u = 0, v = 0; while (!u) u = (rs = (rs * 1664525 + 1013904223) >>> 0) / 2 ** 32; v = (rs = (rs * 1664525 + 1013904223) >>> 0) / 2 ** 32; return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); };

// --- pool de cœurs ---
const pool = Array.from({ length: CORES }, () => new Worker(new URL('./worker.mjs', import.meta.url)));
let nextId = 0; const wait = new Map(), queue = [], idle = [...pool];
for (const w of pool) w.on('message', (m) => { wait.get(m.id)(m.r); wait.delete(m.id); idle.push(w); pump(); });
function pump() { while (idle.length && queue.length) { const w = idle.pop(), j = queue.shift(); w.postMessage(j.msg); } }
const game = (Pv, seed, maxDrops, keepLog) => new Promise((ok) => { const id = nextId++; wait.set(id, ok); queue.push({ msg: { id, P: Array.from(Pv), seed, maxDrops, keepLog } }); pump(); });

const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const book = (r) => { P.games++; P.drops += r.drops; if (r.ok) P.verified++; else P.mismatches++; };

async function generation() {
  const t0 = Date.now(), g = S.gen, th = Float64Array.from(S.theta), half = POP / 2, eps = [];
  for (let i = 0; i < half; i++) { const e = new Float64Array(B.NP); for (let j = 0; j < B.NP; j++) e[j] = gauss(); eps.push(e); }
  const seeds = Array.from({ length: SEEDS }, (_, k) => trainSeed(g, k));
  const members = []; for (let i = 0; i < half; i++) for (const sg of [1, -1]) { const p = new Float64Array(B.NP); for (let j = 0; j < B.NP; j++) p[j] = th[j] + sg * SIGMA * eps[i][j]; members.push({ i, sg, p }); }
  const cap = S.cap; let alive = 0, played = 0;
  const fit = await Promise.all(members.map(async (m) => { const rr = await Promise.all(seeds.map((s) => game(m.p, s, cap, false))); rr.forEach(book); for (const r of rr) { played++; if (!r.over) alive++; } return mean(rr.map((r) => r.score)); }));
  // parties qui s'allongent : quand 90 % des parties d'entraînement atteignent la limite deux générations de suite, la limite monte de 50 %
  const surv = alive / Math.max(1, played); S.surv = surv >= 0.9 ? (S.surv || 0) + 1 : 0; if (S.surv >= 2 && S.cap < MAXCAP) { S.cap = Math.min(MAXCAP, Math.round((S.cap * 1.5) / 50) * 50); S.surv = 0; console.log(`→ l'IA survit : les parties d'entraînement passent à ${S.cap} lâchers`); }
  // classement (rangs centrés) puis déplacement vers les meilleurs mutants
  const order = fit.map((f, i) => [f, i]).sort((a, b) => a[0] - b[0]), rank = new Array(fit.length); order.forEach(([, i], k) => { rank[i] = k / (fit.length - 1) - 0.5; });
  const grad = new Float64Array(B.NP); members.forEach((m, k) => { const w = rank[k] * m.sg; for (let j = 0; j < B.NP; j++) grad[j] += w * eps[m.i][j]; });
  for (let j = 0; j < B.NP; j++) { S.mom[j] = MOM * S.mom[j] + (LR / (POP * SIGMA)) * grad[j]; S.theta[j] += S.mom[j]; }
  // examen du champion sur des parties jamais vues
  const champ = Float64Array.from(S.theta), tests = await Promise.all(TEST.slice(0, NTEST).map((s) => game(champ, s, TCAP, true))); tests.forEach(book);
  const sec = (Date.now() - t0) / 1000; P.cpuSec += sec * CORES; S.gen++; S.rng = rs;
  const row = { gen: S.gen, at: new Date().toISOString(), best: Math.max(...fit), mean: Math.round(mean(fit)), median: med(fit), worst: Math.min(...fit), test: Math.round(mean(tests.map((r) => r.score))), testMax: Math.max(...tests.map((r) => r.score)), testSector: +mean(tests.map((r) => r.sector)).toFixed(1), testDrops: Math.round(mean(tests.map((r) => r.drops))), lost: tests.filter((r) => r.over).length, sec: Math.round(sec), cap, surv: +surv.toFixed(2) };
  P.gens.push(row);
  // analyse du jeu du champion (sur ses parties d'examen)
  const sum = (k) => tests.reduce((a, r) => a + r.st[k], 0), drops = tests.reduce((a, r) => a + r.drops, 0) || 1, hist = (k) => tests.reduce((a, r) => a.map((v, i) => v + r.st[k][i]), new Array(10).fill(0));
  const L = Math.max(...tests.map((r) => r.st.scoreAt.length)), curve = (k) => Array.from({ length: L }, (_, i) => { const v = tests.map((r) => r.st[k][i]).filter((x) => x != null); return v.length ? +mean(v).toFixed(1) : null; });
  P.analysis = { gen: S.gen, games: tests.length, holdRate: +(sum('holds') / drops).toFixed(3), jokers: sum('jokers'), comets: sum('comets'), xs: hist('xs'), xsBig: hist('xsBig'), scoreAt: curve('scoreAt'), sectorAt: curve('sectorAt'), tierAt: curve('tierAt'), maxTier: Math.max(...tests.map((r) => r.maxTier)), maxChain: Math.max(...tests.map((r) => r.maxChain)), fusionsPerDrop: +(tests.reduce((a, r) => a + r.fusions, 0) / drops).toFixed(2), sectors: tests.map((r) => r.sector), lost: tests.filter((r) => r.over).length };
  const top = tests.slice().sort((a, b) => b.score - a.score)[0]; if (!P.champion || top.score >= (P.champion.score || 0) || P.champion.gen < S.gen - 5) P.champion = { gen: S.gen, seed: top.seed, score: top.score, sector: top.sector, drops: top.drops, steps: top.steps, log: top.log };
  P.config.cap = S.cap; P.updated = new Date().toISOString();
  writeFileSync(STATE, JSON.stringify(S)); writeFileSync(PROG, JSON.stringify(P));
  console.log(`génération ${S.gen} · population ${row.mean} (meilleur ${row.best}) · examen ${row.test} pts, secteur ${row.testSector}, ${row.lost}/${tests.length} perdues · ${row.sec} s · rejeux ${P.verified}/${P.games} identiques`);
}
const tEnd = MIN ? Date.now() + MIN * 60000 : Infinity;
for (let k = 0; k < GENS && Date.now() < tEnd; k++) await generation();
for (const w of pool) w.terminate();
if (P.mismatches) { console.error(`ALERTE : ${P.mismatches} partie(s) ne se rejouent pas à l'identique`); process.exit(1); }
