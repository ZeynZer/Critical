// Critical — Labo IA (admin) : travailleur en arrière-plan. Charge la championne (réseau de neurones) et :
//  • « brain » : rejoue une partie et, tous les N lâchers, enregistre ce que voit le réseau et comment chaque couche s'allume
//    (+ ce qui pousse sa note vers le haut ou le bas : gradient × entrée, case par case) ;
//  • « live » : la championne joue une nouvelle partie en direct (vraie réflexion sur 2 coups), image par image.
// Volontairement absent de CORE (sw.js) : seuls les admins le téléchargent, à l'ouverture du Labo.
import * as F from './fusion.js';
import * as NN from '../tools/ai/nn.mjs';
import * as E from '../tools/ai/eyes.mjs';
import * as A from '../tools/ai/agent.mjs';
import { ready } from '../tools/lab/brain.mjs';

let net = null, live = null;
const PTS = A.VSCALE * A.UNIT; // sortie du réseau → points attendus
const bodies = (G) => { const a = new Float32Array(G.bodies.length * 5); G.bodies.forEach((b, i) => { a.set([b.x, b.y, b.r, b.k === 'c' ? b.tier : -1, b.k === 'j' ? 1 : b.k === 'b' ? 2 : b.k === 'c' ? 0 : 3], i * 5); }); return a; };
const item = (it) => (!it ? null : { k: it.k, tier: it.tier });

async function init(url) {
  const r = await fetch(url, { cache: 'no-store' }); if (!r.ok) throw new Error('championne introuvable');
  const o = await r.json(); net = NN.load(o);
  if (net.sizes[0] !== E.NIN) throw new Error('championne d\'une ancienne version');
  // importance de chaque entrée = somme des |poids| qui en partent ; liaisons les plus fortes entre couches (pour le dessin)
  const [L1, L2, L3] = net.L, imp = new Float32Array(L1.nin);
  for (let o2 = 0; o2 < L1.nout; o2++) for (let i = 0; i < L1.nin; i++) imp[i] += Math.abs(L1.W[o2 * L1.nin + i]);
  const top = (L, k) => { const all = []; for (let o2 = 0; o2 < L.nout; o2++) for (let i = 0; i < L.nin; i++) all.push([i, o2, L.W[o2 * L.nin + i]]); all.sort((a, b) => Math.abs(b[2]) - Math.abs(a[2])); return all.slice(0, k); };
  let nw = 0; for (const l of net.L) nw += l.W.length + l.b.length;
  postMessage({ type: 'ready', sizes: net.sizes, iter: o.iter, steps: net.steps, params: nw, imp, e12: top(L2, 260), e23: top(L3, 64), e01: top(L1, 220), GW: E.GW, GH: E.GH, CH: E.CH, NIN: E.NIN });
}
// activations + gradient de la sortie par rapport à chaque entrée (ReLU : le gradient passe seulement par les neurones allumés)
function look(G) {
  const x = E.encode(G, new Float32Array(E.NIN), false), acts = NN.trace(net, x), [L1, L2, L3] = net.L, h1 = acts[1], h2 = acts[2];
  const g2 = new Float32Array(L2.nout); for (let o = 0; o < L2.nout; o++) g2[o] = h2[o] > 0 ? L3.W[o] : 0;
  const g1 = new Float32Array(L1.nout); for (let o = 0; o < L2.nout; o++) { if (!g2[o]) continue; const off = o * L2.nin; for (let i = 0; i < L2.nin; i++) g1[i] += L2.W[off + i] * g2[o]; }
  for (let i = 0; i < L1.nout; i++) if (h1[i] <= 0) g1[i] = 0;
  const sal = new Float32Array(E.NIN); for (let o = 0; o < L1.nout; o++) { if (!g1[o]) continue; const off = o * L1.nin; for (let i = 0; i < L1.nin; i++) sal[i] += L1.W[off + i] * g1[o]; }
  for (let i = 0; i < E.NIN; i++) sal[i] *= x[i];
  return { x, h1, h2, out: acts[3][0] * PTS, sal };
}
function brain({ seed, log, steps, every = 25 }) {
  const G = F.newGame(seed, { legacy: true }); let lastDrop = -1, sent = 0;
  const snap = () => { if (G.drops === lastDrop) return; lastDrop = G.drops; const L = look(G); postMessage({ type: 'snap', drop: G.drops, score: G.score, sector: G.depth + 1, b: bodies(G), cur: item(G.cur), hold: item(G.hold), ht: G.ht || F.HT, ...L }, [L.x.buffer, L.sal.buffer]); sent++; };
  for (let i = 0; i < log.length && !G.over; i += 2) {
    while (G.n < log[i] && !G.over) F.step(G);
    if (log[i + 1] < 0) F.act(G, log[i + 1]); else { if (G.drops % every === 0) snap(); F.drop(G, log[i + 1] / 1000); }
    if (G.ev.length > 200) G.ev.length = 0;
  }
  while (G.n < steps && !G.over) { F.step(G); if (G.ev.length > 200) G.ev.length = 0; }
  lastDrop = -1; snap(); postMessage({ type: 'brainDone', n: sent, score: G.score });
}
// ---------- partie en direct ----------
function startLive({ seed, depth = 2, speed = 1 }) {
  stopLive(); const G = F.newGame(seed >>> 0); live = { G, depth, speed, last: -9, timer: 0, wait: 0, bb: 0 };
  const tick = () => {
    if (!live || live.G !== G) return;
    const t0 = performance.now(), n = Math.max(1, Math.round(4 * live.speed)); // 4 pas = 1/30 s de jeu par image à vitesse ×1
    for (let k = 0; k < n && !G.over; k++) {
      if (ready(G, live.last)) {
        const d = A.decide(G, net, { depth: live.depth }), th = A.thought(d);
        if (d.bigbang) live.bb++;
        postMessage({ type: 'think', th, x: d.x, hold: d.hold, q: d.q * A.UNIT, bigbang: !!d.bigbang, v: d.v != null ? d.v * A.UNIT : null, ms: Math.round(performance.now() - t0) });
        if (d.hold) F.swapHold(G); F.drop(G, d.x); live.last = G.t; break; // une image après chaque réflexion
      }
      F.step(G); if (G.ev.length > 200) G.ev.length = 0;
    }
    postMessage({ type: 'frame', b: bodies(G), cur: item(G.cur), hold: item(G.hold), score: G.score, drops: G.drops, sector: G.depth + 1, over: G.over, ht: G.ht || F.HT, danger: G.danger || 0, bb: live.bb });
    if (G.over) { postMessage({ type: 'over', score: G.score, drops: G.drops, sector: G.depth + 1, seed: G.seed, log: G.log, steps: G.n }); live = null; return; }
    live.timer = setTimeout(tick, Math.max(0, 33 - (performance.now() - t0)));
  };
  tick();
}
function stopLive() { if (live) clearTimeout(live.timer); live = null; }

onmessage = async (e) => {
  const m = e.data;
  try {
    if (m.cmd === 'init') await init(m.url);
    else if (m.cmd === 'brain') brain(m);
    else if (m.cmd === 'live') startLive(m);
    else if (m.cmd === 'speed' && live) live.speed = m.v;
    else if (m.cmd === 'depth' && live) live.depth = m.v;
    else if (m.cmd === 'stop') stopLive();
  } catch (err) { postMessage({ type: 'error', msg: String(err && err.message || err) }); }
};
