// Critical — Labo IA : un cœur de calcul. Reçoit (cerveau, graine), joue la partie sans affichage, vérifie qu'elle se rejoue à l'identique.
import { parentPort } from 'node:worker_threads';
import * as B from './brain.mjs';
parentPort.on('message', (m) => {
  const r = B.play(m.seed, Float64Array.from(m.P), { maxDrops: m.maxDrops });
  r.ok = B.verify(r);
  if (!m.keepLog) delete r.log;
  parentPort.postMessage({ id: m.id, r });
});
