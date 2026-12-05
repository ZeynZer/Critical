// Critical — fil de calcul des astres réalistes : les cartes de surface (bruit sur la sphère, ≈ 0,1 à 0,5 s chacune) sont calculées ici,
// sans bloquer l'écran, puis renvoyées à js/real.js (craft.adopt). Aucune dépendance au DOM dans craft.js au chargement.
import { bake } from './craft.js';
self.onmessage = (e) => {
  const { id, layers, MW } = e.data, m = bake(layers, MW), tr = [];
  for (const k of ['alb', 'em', 'spec', 'gu', 'gn']) if (m[k]) tr.push(m[k].buffer);
  self.postMessage({ id, m: { MW: m.MW, MH: m.MH, alb: m.alb, em: m.em, spec: m.spec, gu: m.gu, gn: m.gn, dl: [] } }, tr);
};
