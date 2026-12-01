// Critical — IA v2 : le COACH. Sur des décisions réelles de champions (situations prises dans leurs meilleures parties),
// on demande à l'IA ce qu'elle aurait joué, et on compare la valeur qu'elle prévoit pour son coup et pour celui du champion.
// Résultat (dans lab/ai.json › coach) : taux d'accord, gain estimé, différences par phase de partie, usage de la réserve,
// et les situations où l'IA pense que le champion aurait pu faire nettement mieux (à revoir dans le Labo).
// Usage : node tools/ai/coach.mjs [--net lab/ai/champion.json] [--n 240]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as NN from './nn.mjs';
import * as A from './agent.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const NETP = arg('net', existsSync('lab/ai/champion.json') ? 'lab/ai/champion.json' : 'lab/ai/cur.json'), PROG = arg('prog', 'lab/ai.json'), N = +arg('n', 240);
if (!existsSync(NETP) || !existsSync('lab/ai/coach.json.gz')) { console.log('coach : rien à analyser'); process.exit(0); }
const net = NN.load(readFileSync(NETP, 'utf8')), pts = JSON.parse(gunzipSync(readFileSync('lab/ai/coach.json.gz')).toString()).slice(0, N), t0 = Date.now();
const res = [];
for (const p of pts) {
  const G = p.state; G.log = []; G.ev = [];
  const d = A.decide(G, net, { depth: 1 }); // même profondeur pour les deux coups : comparaison équitable
  const m = A.tryMove(G, p.x, p.hold); if (!m) continue; const qe = m.dead ? -A.DEATH : m.r + A.GAMMA * A.value(net, m.c, false);
  res.push({ drops: p.drops, sector: p.sector, xE: +p.x.toFixed(2), hE: p.hold, xA: d.x, hA: d.hold, gain: +(d.q - qe).toFixed(2), agree: Math.abs(d.x - p.x) < 0.6 && d.hold === p.hold });
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const phase = (lo, hi) => { const r = res.filter((x) => x.drops >= lo && x.drops < hi); return { n: r.length, agree: +mean(r.map((x) => (x.agree ? 1 : 0))).toFixed(2), gain: +mean(r.map((x) => x.gain)).toFixed(2) }; };
const side = (arr) => mean(arr.map((x) => (x < 2.5 || x > 7.5 ? 1 : 0)));
const coach = {
  at: new Date().toISOString(), net: (net.meta && net.meta.iter) || null, n: res.length, sec: Math.round((Date.now() - t0) / 1000),
  agree: +mean(res.map((x) => (x.agree ? 1 : 0))).toFixed(3), gain: +mean(res.map((x) => x.gain)).toFixed(2),
  phases: [['début (< 300 lâchers)', phase(0, 300)], ['milieu (300–1 000)', phase(300, 1000)], ['fin (> 1 000)', phase(1000, 1e9)]],
  holdAI: +mean(res.map((x) => (x.hA ? 1 : 0))).toFixed(3), holdExp: +mean(res.map((x) => (x.hE ? 1 : 0))).toFixed(3),
  sideAI: +side(res.map((x) => x.xA)).toFixed(2), sideExp: +side(res.map((x) => x.xE)).toFixed(2),
  worst: res.slice().sort((a, b) => b.gain - a.gain).slice(0, 5),
};
const P = existsSync(PROG) ? JSON.parse(readFileSync(PROG, 'utf8')) : {};
P.coach = coach; writeFileSync(PROG, JSON.stringify(P));
console.log(`coach : ${res.length} décisions de champions · accord ${(coach.agree * 100).toFixed(0)} % · l'IA estime gagner ${coach.gain} k points par coup en moyenne · ${coach.sec} s`);
