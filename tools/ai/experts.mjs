// Critical — IA v2 : leçons des champions. Rejoue les meilleures parties des joueurs qui se rejouent fidèlement et en tire :
//  • des exemples d'apprentissage « experts » : chaque situation après un lâcher du joueur, avec les points qu'il a réellement marqués ensuite
//    (lab/ai/expert.bin.gz, gardés en permanence dans la mémoire de l'IA) ;
//  • des positions de départ prises au milieu de ces parties (lab/ai/starts.json) : l'IA s'entraîne directement en fin de partie,
//    dans la vraie cuve d'un champion, sans devoir d'abord survivre 1 500 lâchers.
// Rien de personnel n'est gardé (ni pseudo, ni journal) : seulement des situations de cuve anonymes.
// Usage : node tools/ai/experts.mjs chemin/vers/runs.json   (runs.json : [{ seed, log, steps, score }])
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as F from '../../js/fusion.js';
import * as E from './eyes.mjs';
import { GAMMA, DEATH, UNIT } from './agent.mjs';
import { fastClone, settle } from '../lab/brain.mjs';

const runs = JSON.parse(readFileSync(process.argv[2], 'utf8')), xs = [], ys = [], starts = [], coach = [], xf = new Float32Array(E.NIN); let used = 0;
for (const run of runs) {
  // fidèle avec l'ancien calcul de distance (Chrome) ? sinon avec le nouveau (certains navigateurs coïncident) ? sinon on l'écarte
  let ver = 0; if (F.replay(run.seed, run.log, run.steps).score === run.score) ver = 1; else { const g = F.newGame(run.seed, { legacy: true }); g.ver = 2; const L = run.log; for (let i = 0; i < L.length && !g.over; i += 2) { while (g.n < L[i] && !g.over) F.step(g); if (L[i + 1] < 0) F.act(g, L[i + 1]); else F.drop(g, L[i + 1] / 1000); } while (g.n < run.steps && !g.over) F.step(g); if (g.score === run.score) ver = 2; }
  if (!ver) continue; used++;
  const G = F.newGame(run.seed, { legacy: true }); G.ver = ver; const L = run.log, traj = []; let drops = 0, pre = null; const every = Math.max(4, Math.round(run.log.length / 2 / 40)); // ~40 décisions par partie pour le coach
  for (let i = 0; i < L.length && !G.over; i += 2) {
    while (G.n < L[i] && !G.over) { F.step(G); if (G.ev.length > 200) G.ev.length = 0; }
    const x = L[i + 1]; if (x < 0) { if (x === -1 && drops % every === 0) pre = fastClone(G); F.act(G, x); continue; }
    if (drops % every === 0 && drops >= 10) { const s = pre || fastClone(G); s.ev = []; coach.push({ state: s, x: x / 1000, hold: !!pre, drops, sector: G.depth + 1, score: G.score }); } pre = null;
    // situation obtenue par le lâcher du champion (copie posée), puis le vrai lâcher
    const c = fastClone(G); c.cool = 0; if (F.drop(c, x / 1000)) { settle(c, 70); if (!c.over) { E.encode(c, xf, false); traj.push({ x: Uint8Array.from(xf, (v) => Math.round(v * 255)), s: c.score }); } }
    if (F.drop(G, x / 1000)) { drops++; if (drops >= 200 && drops % 150 === 0) { const s = fastClone(G); s.ev = []; starts.push({ score: G.score, drops, sector: G.depth + 1, state: s }); } }
  }
  while (G.n < run.steps && !G.over) F.step(G);
  let ret = G.over ? -DEATH : 0, prev = G.score; // fin de partie : défaite
  for (let k = traj.length - 1; k >= 0; k--) { ret = (prev - traj[k].s) / UNIT + GAMMA * ret; prev = traj[k].s; xs.push(traj[k].x); ys.push(ret); }
  console.log(`partie ${run.score} pts : ${traj.length} situations, ${starts.filter((s) => s.score <= G.score).length} départs (calcul ${ver === 1 ? 'ancien' : 'nouveau'})`);
}
if (!existsSync('lab/ai')) mkdirSync('lab/ai', { recursive: true });
const X = new Uint8Array(xs.length * E.NIN); xs.forEach((x, i) => X.set(x, i * E.NIN));
const h = Buffer.alloc(12); h.writeUInt32LE(0x49415243, 0); h.writeUInt32LE(E.NIN, 4); h.writeUInt32LE(ys.length, 8);
writeFileSync('lab/ai/expert.bin.gz', gzipSync(Buffer.concat([h, Buffer.from(X.buffer), Buffer.from(Float32Array.from(ys).buffer)]), { level: 9 }));
writeFileSync('lab/ai/starts.json', JSON.stringify(starts.map((s) => ({ score: s.score, drops: s.drops, sector: s.sector, state: s.state }))));
writeFileSync('lab/ai/coach.json.gz', gzipSync(JSON.stringify(coach), { level: 9 }));
console.log(`${coach.length} décisions de champions pour le coach · ${used} parties fidèles · ${ys.length} situations d'experts · ${starts.length} positions de départ`);
