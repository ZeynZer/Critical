// Critical — fil de calcul des astres réalistes : les cartes de surface (bruit sur la sphère, ≈ 0,1 à 0,5 s chacune) sont calculées ici,
// sans bloquer l'écran, puis renvoyées à js/real.js (craft.adopt). Aucune dépendance au DOM dans craft.js au chargement.
import { bake } from './craft.js';
self.onmessage = (e) => {
  const { id, layers, MW } = e.data, m = bake(layers, MW), tr = [];
  // copies : le fil garde ses cartes en cache (une carte déjà transférée serait vide à la demande suivante)
  const o = {}; for (const k of ['alb', 'em', 'spec', 'gu', 'gn']) if (m[k]) { o[k] = m[k].slice(); tr.push(o[k].buffer); }
  self.postMessage({ id, m: { MW: m.MW, MH: m.MH, alb: o.alb, em: o.em, spec: o.spec, gu: o.gu, gn: o.gn, dl: [] } }, tr);
};
