// Critical — IA v2 : une machine joue (auto-apprentissage). Tous ses cœurs jouent des parties avec l'intuition actuelle
// (ou, tout au début, avec l'IA v1 comme professeur), et enregistrent chaque situation avec ce qui s'est passé ensuite.
// Un cœur joue en plus la partie d'EXAMEN de cette machine (graine réservée, sans exploration) pour mesurer le niveau.
// Usage : node tools/ai/selfplay.mjs --shard i --iter N --minutes 25 [--net lab/ai/cur.json] [--out lab/ai/out]
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

export const EXAM = Array.from({ length: 16 }, (_, i) => 950003 + i * 104729); // 16 parties d'examen (2 par machine) ; les 8 premières = le grand examen de l'IA v1
export const EXAM_CAP = 1500;

if (!isMainThread) {
  const A = await import('./agent.mjs'), NN = await import('./nn.mjs'), E = await import('./eyes.mjs'), V1 = await import('../lab/brain.mjs'), F = await import('../../js/fusion.js');
  const { task } = workerData; const C = task.ctrl || {}; if (C.pro) for (const k in C.pro) if (k in A.PRO) A.PRO[k] = +C.pro[k]; // réglages du poste de contrôle
  const DEPTH = C.depth === 1 ? 1 : 2, EPS = C.eps != null ? +C.eps : 0.08;
  const net = task.net ? NN.load(task.net) : null, th = task.teacher ? Float64Array.from(task.teacher) : null;
  const policy = net ? null : (G) => V1.decide(G, th);
  if (task.mode === 'exam') {
    const r = A.play({ seed: task.seed, net, policy, maxDrops: EXAM_CAP, opt: { depth: DEPTH, think: !!net }, record: false, timeLimit: task.ms });
    const G = r.G, ok = F.replay(G.seed, G.log, G.n).score === G.score;
    parentPort.postMessage({ mode: 'exam', seed: task.seed, score: G.score, sector: G.depth + 1, drops: G.drops, over: G.over, ok, scoreAt: r.st.scoreAt, holds: r.st.holds, bigbangs: r.st.bigbangs || 0, qs: r.st.qs, th: r.st.th, log: G.log, steps: G.n, sec: r.sec });
  } else {
    const end = Date.now() + task.ms; let k = 0; const xs = [], ys = [], games = [], starts = task.starts || [];
    let s = task.seed >>> 0; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    while (Date.now() < end - 20000) {
      // une partie sur deux démarre au milieu d'une partie de champion (fin de partie, vraie cuve d'expert)
      const st = starts.length && (k + (task.seed & 1)) % 2 === 1 ? starts[Math.floor(rnd() * starts.length)] : null;
      const r = A.play({ seed: (task.seed * 31 + k++) >>> 0, start: st && st.state, net, policy, maxDrops: st ? 500 : 3000, opt: { depth: DEPTH, eps: EPS, rnd }, timeLimit: end - Date.now() });
      let ex = r.ex; if (!r.G.over && !net) ex = ex.slice(0, Math.max(0, ex.length - 200)); // partie coupée sans intuition : la fin n'a pas de cible fiable
      for (const e of ex) { xs.push(e.x); ys.push(e.y); }
      games.push({ score: r.G.score, drops: r.G.drops, over: r.G.over, sector: r.G.depth + 1, start: st ? st.drops : 0, ok: st ? null : F.replay(r.G.seed, r.G.log, r.G.n).score === r.G.score });
    }
    const X = new Uint8Array(xs.length * E.NIN); xs.forEach((x, i) => X.set(x, i * E.NIN)); const Y = Float32Array.from(ys);
    parentPort.postMessage({ mode: 'self', games, X, Y }, [X.buffer, Y.buffer]);
  }
} else {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const SH = +arg('shard', 0), IT = +arg('iter', 0), MIN = +arg('minutes', 25), NETP = arg('net', 'lab/ai/cur.json'), OUT = arg('out', 'lab/ai/out'), CORES = +arg('cores', cpus().length);
  const E = await import('./eyes.mjs');
  const fits = (txt) => { try { return JSON.parse(txt).sizes[0] === E.NIN ? txt : null; } catch (e) { return null; } }; // une intuition d'une ancienne version des « yeux » est ignorée
  const net = (existsSync(NETP) && fits(readFileSync(NETP, 'utf8'))) || (existsSync('lab/ai/champion.json') && fits(readFileSync('lab/ai/champion.json', 'utf8'))) || null; // sinon la championne publiée, sinon le professeur
  const teacher = net ? null : JSON.parse(readFileSync('lab/state.json', 'utf8')).theta; // pas encore d'intuition : l'IA v1 sert de professeur
  let ctrl = {}; try { ctrl = JSON.parse(process.env.AI_CTRL || '{}') || {}; } catch (e) { ctrl = {}; } // poste de contrôle du Labo
  const ms = MIN * 60000, tasks = [{ mode: 'exam', seed: EXAM[SH % 8], ms, net, teacher, ctrl }, { mode: 'exam', seed: EXAM[8 + (SH % 8)], ms, net, teacher, ctrl }];
  const starts = existsSync('lab/ai/starts.json') ? JSON.parse(readFileSync('lab/ai/starts.json', 'utf8')) : [];
  for (let c = 2; c < CORES; c++) tasks.push({ mode: 'self', seed: ((IT + 1) * 7919 + SH * 104723 + c * 15485863) >>> 0, ms, net, teacher, starts, ctrl });
  const res = await Promise.all(tasks.map((task) => new Promise((ok, ko) => { const w = new Worker(new URL(import.meta.url), { workerData: { task } }); w.on('message', ok); w.on('error', ko); })));
  const self = res.filter((r) => r.mode === 'self'), exams = res.filter((r) => r.mode === 'exam'), exam = exams[0];
  const n = self.reduce((a, r) => a + r.Y.length, 0), X = new Uint8Array(n * E.NIN), Y = new Float32Array(n); let o = 0;
  for (const r of self) { X.set(r.X, o * E.NIN); Y.set(r.Y, o); o += r.Y.length; }
  if (!existsSync(OUT)) mkdirSync(OUT, { recursive: true });
  const head = Buffer.alloc(12); head.writeUInt32LE(0x49415243, 0); head.writeUInt32LE(E.NIN, 4); head.writeUInt32LE(n, 8);
  writeFileSync(`${OUT}/shard-${SH}.bin`, Buffer.concat([head, Buffer.from(X.buffer), Buffer.from(Y.buffer)]));
  const games = self.flatMap((r) => r.games);
  writeFileSync(`${OUT}/shard-${SH}.json`, JSON.stringify({ shard: SH, iter: IT, teacher: !net, samples: n, games, exam, exams }));
  console.log(`machine ${SH} · itération ${IT} · ${games.length} parties (${n} situations) · examen ${exam.score} pts en ${exam.drops} lâchers${exam.over ? '' : ' (limite)'} · rejeux ${games.filter((g) => g.ok).length + (exam.ok ? 1 : 0)}/${games.filter((g) => g.ok != null).length + 1} · ${games.filter((g) => g.start).length} parties depuis une position de champion`);
}
