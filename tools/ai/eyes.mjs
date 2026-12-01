// Critical — IA v2 : les « yeux ». La cuve devient une image en grille (12 × 16 cases, 5 calques) + quelques nombres.
// Aucune stratégie n'est écrite ici : on décrit seulement ce qu'il y a, où, et ce que le joueur a en main.
// Toutes les valeurs sont ramenées entre 0 et 1 (stockage compact sur un octet).
import * as F from '../../js/fusion.js';
import { features as v1features, NF as V1N } from '../lab/brain.mjs';

export const GW = 12, GH = 16, CH = 5, NG = 36 + V1N;
export const NIN = GW * GH * CH + NG; // 1 032 entrées : l'image de la cuve + des repères (marge, paires, astres enterrés… les mesures de l'IA v1)
const v1buf = new Float64Array(V1N);
const itemCode = (it) => (!it ? 15 : it.k === 'c' ? it.tier : it.k === 'j' ? 13 : it.k === 'b' ? 14 : 13);

// x : Float32Array(NIN) rempli ; hideCur : l'astre en main est inconnu (feuille de recherche : honnêteté)
export function encode(G, x, hideCur = false) {
  x.fill(0);
  const HT = G.ht || F.HT, cw = F.W / GW, chh = HT / GH, cur = G.cur, curT = cur && cur.k === 'c' ? cur.tier : -9;
  let top = HT, big = 0, eaters = 0, n = 0;
  for (const b of G.bodies) {
    n++; top = Math.min(top, b.y - b.r); const tier = b.k === 'c' ? b.tier : -1; if (tier > big) big = tier;
    const eat = F.absorbOf(b); if (eat) eaters++;
    const sp = Math.min(1, (Math.abs(b.vx) + Math.abs(b.vy)) / 5);
    const c0 = Math.max(0, Math.floor((b.x - b.r) / cw)), c1 = Math.min(GW - 1, Math.floor((b.x + b.r) / cw));
    const r0 = Math.max(0, Math.floor((b.y - b.r) / chh)), r1 = Math.min(GH - 1, Math.floor((b.y + b.r) / chh));
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
      const cx = (c + 0.5) * cw, cy = (r + 0.5) * chh, d = Math.hypot(cx - b.x, cy - b.y); if (d > b.r + 0.25 * cw) continue; // (Math.hypot ici : simple lecture, n'influe pas sur la partie)
      const k = (r * GW + c) * CH;
      x[k] = 1; const tv = (tier + 1) / 13; if (tv > x[k + 1]) x[k + 1] = tv;
      if (!hideCur && tier === curT) x[k + 2] = 1;
      if (eat || b.k !== 'c') x[k + 3] = eat ? Math.min(1, (eat[0] + 1) / 13) : 0.5;
      if (sp > x[k + 4]) x[k + 4] = sp;
    }
  }
  let i = GW * GH * CH;
  x[i + (hideCur ? 15 : itemCode(cur))] = 1; i += 16; // astre en main (ou inconnu)
  x[i + Math.min(15, itemCode(G.hold))] = 1; i += 16; // réserve (15 = vide)
  const margin = top - F.LINE;
  x[i++] = Math.max(0, Math.min(1, margin / HT)); x[i++] = Math.min(1, G.danger || 0); x[i++] = Math.min(1, G.depth / 40); x[i++] = Math.min(1, n / 50);
  v1features(G, G.score, v1buf); for (let k = 0; k < V1N; k++) x[i + k] = Math.max(0, Math.min(1, (v1buf[k] + 1) / 2));
  return x;
}
