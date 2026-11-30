// Critical — Labo IA : point de comparaison. Les robots à règles écrites (js/bot.js) jouent les MÊMES parties d'examen que l'IA,
// avec la même limite de lâchers. Écrit lab/baseline.json. Usage : node tools/lab/baseline.mjs [--test 6] [--testcap 500]
// --full : le robot Expert joue les parties COMPLÈTES du grand examen (mêmes graines que tools/lab/grand.mjs).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';

if (!isMainThread) {
  const F = await import('../../js/fusion.js'), BOT = await import('../../js/bot.js');
  const { seed, level, cap } = workerData, G = F.newGame(seed); let last = -9, s = (seed ^ 0x5bd1e995) >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32; const scoreAt = [];
  while (!G.over && G.drops < cap) { if (BOT.ready(G, last)) { const d = BOT.choose(G, level, rnd); if (d.hold) F.swapHold(G); if (F.drop(G, d.x)) { last = G.t; if (G.drops % 25 === 0) scoreAt.push(G.score); } } F.step(G); if (G.ev.length > 200) G.ev.length = 0; }
  parentPort.postMessage({ level, seed, score: G.score, sector: G.depth + 1, drops: G.drops, over: G.over, scoreAt, sectorAt: [] });
} else {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? +process.argv[i + 1] : d; };
  const FULL = process.argv.includes('--full'), NTEST = arg('test', 6), CAP = FULL ? 6000 : arg('testcap', 500), TEST = FULL ? Array.from({ length: 8 }, (_, i) => 950003 + i * 104729).slice(0, arg('games', 4)) : Array.from({ length: 12 }, (_, i) => 900001 + i * 7919).slice(0, NTEST);
  const jobs = []; for (const level of FULL ? ['expert'] : ['naif', 'viseur', 'expert']) for (const seed of TEST) jobs.push({ seed, level, cap: CAP });
  const res = []; let i = 0; const N = cpus().length;
  await new Promise((done) => { let live = 0; const next = () => { if (i >= jobs.length) { if (!live) done(); return; } const j = jobs[i++]; live++; const w = new Worker(new URL(import.meta.url), { workerData: j }); w.on('message', (r) => { res.push(r); process.stdout.write(r.level[0]); }); w.on('exit', () => { live--; next(); }); }; for (let k = 0; k < N; k++) next(); });
  const mean = (a) => Math.round(a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)), BF = new URL('../../lab/baseline.json', import.meta.url);
  if (FULL) { const out = JSON.parse(readFileSync(BF, 'utf8')); out.full = { updated: new Date().toISOString(), seeds: TEST, mean: mean(res.map((r) => r.score)), best: Math.max(...res.map((r) => r.score)), sector: +(res.reduce((a, r) => a + r.sector, 0) / res.length).toFixed(1), drops: mean(res.map((r) => r.drops)), games: res.map(({ level, ...r }) => r) }; writeFileSync(BF, JSON.stringify(out)); console.log('\nExpert, parties complètes :', out.full.mean, 'pts en moyenne, meilleure', out.full.best, ', secteur', out.full.sector, ',', out.full.drops, 'lâchers'); process.exit(0); }
  const out = { updated: new Date().toISOString(), cap: CAP, seeds: TEST, bots: {} };
  for (const level of ['naif', 'viseur', 'expert']) { const r = res.filter((x) => x.level === level); const L = Math.max(...r.map((x) => x.scoreAt.length)); out.bots[level] = { score: mean(r.map((x) => x.score)), sector: +(r.reduce((a, x) => a + x.sector, 0) / r.length).toFixed(1), lost: r.filter((x) => x.over).length, games: r.length, scoreAt: Array.from({ length: L }, (_, k) => { const v = r.map((x) => x.scoreAt[k]).filter((x) => x != null); return v.length ? mean(v) : null; }) }; }
  if (existsSync(BF)) { const old = JSON.parse(readFileSync(BF, 'utf8')); if (old.full) out.full = old.full; }
  writeFileSync(BF, JSON.stringify(out));
  console.log('\n', Object.entries(out.bots).map(([k, v]) => `${k} : ${v.score} pts, secteur ${v.sector}, ${v.lost}/${v.games} perdues`).join(' · '));
}
