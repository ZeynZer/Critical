// Critical — IA v2 : apprentissage. Rassemble les situations jouées par les machines, les ajoute à la mémoire (les dernières
// centaines de milliers de situations), mesure à quel point l'intuition actuelle prévoyait bien ces nouvelles parties, puis
// l'entraîne. Tient aussi le tournoi : la version qui a le mieux réussi l'examen devient la championne ; si l'intuition
// actuelle régresse nettement deux fois de suite, on repart de la championne.
// Usage : node tools/ai/learn.mjs --in lab/ai/out --iter N [--keep 250000] [--epochs 1]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as NN from './nn.mjs';
import * as E from './eyes.mjs';
import { VSCALE } from './agent.mjs';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const IN = arg('in', 'lab/ai/out'), IT = +arg('iter', 0), KEEP = +arg('keep', 250000), EPOCHS = +arg('epochs', 1), DIR = arg('dir', 'lab/ai'), BUF = `${DIR}/buf`, CUR = `${DIR}/cur.json`, CHAMP = `${DIR}/champion.json`, PROG = arg('prog', 'lab/ai.json');
const t0 = Date.now(); if (!existsSync(BUF)) mkdirSync(BUF, { recursive: true });
const readBin = (f) => { const b = f.endsWith('.gz') ? gunzipSync(readFileSync(f)) : readFileSync(f), n = b.readUInt32LE(8), nin = b.readUInt32LE(4); if (nin !== E.NIN) throw new Error('format de situations différent'); return { n, X: new Uint8Array(b.buffer, b.byteOffset + 12, n * nin), Y: new Float32Array(b.buffer.slice(b.byteOffset + 12 + n * nin, b.byteOffset + 12 + n * nin + n * 4)) }; };
const writeBin = (f, X, Y) => { const h = Buffer.alloc(12); h.writeUInt32LE(0x49415243, 0); h.writeUInt32LE(E.NIN, 4); h.writeUInt32LE(Y.length, 8); writeFileSync(f, Buffer.concat([h, Buffer.from(X.buffer, X.byteOffset, X.byteLength), Buffer.from(Y.buffer)])); };
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

// 1) nouvelles situations
const shards = readdirSync(IN).filter((f) => /^shard-\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(`${IN}/${f}`, 'utf8')));
const bins = readdirSync(IN).filter((f) => /^shard-\d+\.bin$/.test(f)).map((f) => readBin(`${IN}/${f}`));
const nNew = bins.reduce((a, b) => a + b.n, 0), Xn = new Uint8Array(nNew * E.NIN), Yn = new Float32Array(nNew); { let o = 0; for (const b of bins) { Xn.set(b.X, o * E.NIN); Yn.set(b.Y, o); o += b.n; } }
writeBin(`${BUF}/it-${String(IT).padStart(5, '0')}.bin`, Xn, Yn);
// 2) mémoire : les plus récentes d'abord, jusqu'à KEEP situations
const files = readdirSync(BUF).filter((f) => /^it-\d+\.bin$/.test(f)).sort().reverse(); let have = 0; const parts = [];
for (const f of files.slice()) { const b = readFileSync(`${BUF}/${f}`); if (b.readUInt32LE(4) !== E.NIN) { unlinkSync(`${BUF}/${f}`); files.splice(files.indexOf(f), 1); } } // mémoire d'une ancienne version des « yeux » : effacée
for (const f of files) { if (have >= KEEP) { unlinkSync(`${BUF}/${f}`); continue; } const b = readBin(`${BUF}/${f}`); parts.push(b); have += b.n; }
const N = Math.min(have, KEEP), X = new Float32Array(N * E.NIN), Y = new Float32Array(N); { let o = 0; for (const b of parts) { const m = Math.min(b.n, N - o); for (let i = 0; i < m * E.NIN; i++) X[o * E.NIN + i] = b.X[i] / 255; for (let i = 0; i < m; i++) Y[o + i] = b.Y[i] / VSCALE; o += m; if (o >= N) break; } }
// 2b) leçons des champions : toujours présentes (×2), jamais oubliées
let Xt = X, Yt = Y; if (existsSync(`${DIR}/expert.bin.gz`)) { const xb2 = readBin(`${DIR}/expert.bin.gz`), m = xb2.n, rep = 2; Xt = new Float32Array((N + m * rep) * E.NIN); Yt = new Float32Array(N + m * rep); Xt.set(X); Yt.set(Y); for (let r = 0; r < rep; r++) { const o = N + r * m; for (let i = 0; i < m * E.NIN; i++) Xt[o * E.NIN + i] = xb2.X[i] / 255; for (let i = 0; i < m; i++) Yt[o + i] = xb2.Y[i] / VSCALE; } }
// 3) précision de l'intuition AVANT apprentissage, sur des parties qu'elle n'a jamais vues (les nouvelles)
let net = existsSync(CUR) ? NN.load(readFileSync(CUR, 'utf8')) : existsSync(CHAMP) ? NN.load(readFileSync(CHAMP, 'utf8')) : null;
if (net && net.sizes[0] !== E.NIN) net = null; // ancienne version des « yeux » : on repart de zéro
const played = net ? NN.save(net) : null; // la version qui a joué cette itération (candidate championne)
const sub = Math.min(nNew, 4000), Xv = X.subarray(0, sub * E.NIN), Yv = Y.subarray(0, sub);
const maeBefore = net ? NN.mae(net, Xv, Yv) * VSCALE : null;
const yMean = mean(Array.from(Yv)), baseMae = mean(Array.from(Yv, (y) => Math.abs(y - yMean))) * VSCALE; // erreur si on prédisait toujours la moyenne
// 4) apprentissage
if (!net) net = NN.create([E.NIN, 128, 64, 1], 12345);
const lr = IT < 3 ? 2e-3 : 1e-3, loss = NN.train(net, Xt, Yt, { epochs: EPOCHS, lr, seed: IT + 1 });
const maeAfter = NN.mae(net, Xv, Yv) * VSCALE;
// 5) examen de la version qui a joué, tournoi
const P = existsSync(PROG) ? JSON.parse(readFileSync(PROG, 'utf8')) : { started: new Date().toISOString(), iters: [], totals: { games: 0, samples: 0, verified: 0, cpuSec: 0 }, champion: null };
if (P.strategy !== 1) { P.strategy = 1; P.strategyFrom = IT; if (P.champion) P.oldChampion = { iter: P.champion.iter, exam: P.champion.exam }; P.champion = null; } // stratégie des pros + examen sur 16 parties : nouveau tournoi
const exams = shards.flatMap((s) => s.exams || [s.exam]).filter(Boolean), games = shards.flatMap((s) => s.games), teacher = shards.some((s) => s.teacher);
const ex = { mean: Math.round(mean(exams.map((e) => e.score))), best: Math.max(0, ...exams.map((e) => e.score)), drops: Math.round(mean(exams.map((e) => e.drops))), sector: +mean(exams.map((e) => e.sector)).toFixed(1), lost: exams.filter((e) => e.over).length, n: exams.length, bigbangs: exams.reduce((a, e) => a + (e.bigbangs || 0), 0) };
const fromStart = games.filter((g) => g.start);
const row = { iter: IT, starts: fromStart.length, startGain: fromStart.length ? Math.round(mean(fromStart.map((g) => g.score))) : null, at: new Date().toISOString(), teacher, samples: nNew, memory: N, games: games.length, selfMean: Math.round(mean(games.map((g) => g.score))), selfDrops: Math.round(mean(games.map((g) => g.drops))), maeBefore: maeBefore == null ? null : +maeBefore.toFixed(2), maeAfter: +maeAfter.toFixed(2), baseMae: +baseMae.toFixed(2), loss: +loss.toFixed(3), exam: ex, ctrl: (() => { try { const c = JSON.parse(process.env.AI_CTRL || '{}'); return c && Object.keys(c).length ? c : undefined; } catch (e) { return undefined; } })(), minutes: +(arg('minutes', 25)), sec: Math.round((Date.now() - t0) / 1000) };
P.iters.push(row);
P.totals.games += games.length + exams.length; P.totals.samples += nNew; P.totals.verified += games.filter((g) => g.ok === true).length + exams.filter((e) => e.ok).length; P.totals.checked = (P.totals.checked || 0) + games.filter((g) => g.ok != null).length + exams.length; P.totals.mismatches = (P.totals.mismatches || 0) + games.filter((g) => g.ok === false).length + exams.filter((e) => !e.ok).length;
P.totals.cpuSec += 8 * 4 * 60 * +(arg('minutes', 25));
const top = exams.slice().sort((a, b) => b.score - a.score)[0];
P.lastExam = { iter: IT, teacher, games: exams.map((e) => ({ seed: e.seed, score: e.score, drops: e.drops, sector: e.sector, over: e.over, holds: e.holds, bigbangs: e.bigbangs || 0, scoreAt: e.scoreAt, qs: e.qs })) };
let note = '';
if (!teacher && played && (!P.champion || ex.mean > P.champion.exam.mean)) { writeFileSync(CHAMP, played); P.champion = { iter: IT, exam: ex, at: row.at, replay: top && { seed: top.seed, score: top.score, sector: top.sector, drops: top.drops, steps: top.steps, log: top.log, thoughts: top.th || null } }; note = 'nouvelle championne'; }
else if (!teacher && P.champion) { const recent = P.iters.filter((r) => !r.teacher).slice(-2); if (recent.length === 2 && recent.every((r) => r.exam.mean < 0.8 * P.champion.exam.mean) && existsSync(CHAMP)) { net = NN.load(readFileSync(CHAMP, 'utf8')); note = 'régression : retour à la championne'; } }
if (teacher && !P.teacherExam) P.teacherExam = ex;
row.note = note;
writeFileSync(CUR, NN.save(net, { iter: IT + 1 }));
P.updated = new Date().toISOString(); writeFileSync(PROG, JSON.stringify(P));
console.log(`itération ${IT} · ${nNew} nouvelles situations (mémoire ${N}) · intuition : erreur ${maeBefore == null ? '–' : maeBefore.toFixed(2)} → ${maeAfter.toFixed(2)} (au hasard : ${baseMae.toFixed(2)}) · examen ${ex.mean} pts (meilleure ${ex.best}, ${ex.drops} lâchers, ${ex.lost}/${ex.n} perdues)${note ? ' · ' + note : ''} · ${row.sec} s`);
