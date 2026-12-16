// Exécutable sans navigateur avec node tools/test-mergefx.mjs
import assert from 'node:assert/strict';
import * as F from '../js/fusion.js';
import { createMergeFX } from '../js/mergefx.js';

const g = F.newGame(135);
for (let i = 0; i < 2; i++) {
  g.cur = { k: 'c', tier: 2 };
  assert.ok(F.drop(g, 5));
  for (let j = 0; j < 140; j++) F.step(g);
}
const e = g.ev.find(ev => ev.t === 'merge');
assert.equal(e.tier, 3);
assert.equal(e.parents.length, 2);
assert.equal(new Set([...e.parents, e].map(a => a.id)).size, 3);
assert.ok(e.parents.every(p => p.tier === 2 && Number.isFinite(p.ang + p.x + p.y + p.r)));
const original = JSON.stringify(g);
const fx = createMergeFX(), col = [205, 215, 230], r = F.TIERS[e.tier].r;
const captions = [], parents = [];
const ctx = {
  save() {}, restore() {}, translate() {}, strokeText() {}, scale() {}, rotate() {},
  beginPath() {}, rect() {}, clip() {}, fillRect() {}, moveTo() {}, lineTo() {},
  quadraticCurveTo() {}, arc() {}, ellipse() {}, stroke() {}, fill() {},
  createRadialGradient() { return { addColorStop() {} }; },
  measureText: text => ({ width: text.length * 10 }),
  fillText: text => captions.push(text)
};
const box = { x: 10, y: 120, u: 30, w: 300, h: 435 };
fx.start(e, 0, col, r, {});
assert.equal(fx.scale(e.id), 0);
fx.draw(ctx, box, (a, x, y, k) => parents.push([a.tier, k]));
assert.deepEqual(parents, [[2, 1], [2, 1]]);
fx.tick(0.18);
assert.ok(fx.scale(e.id) > 1);
fx.tick(0.95);
assert.equal(fx.scale(e.id), 1);
// Une chaîne longue garde son total même après la disparition du premier libellé.
fx.start({ ...e, id: 8, chain: 2, pts: 200 }, 0.96, col, r, {});
fx.start({ ...e, id: 9, chain: 3, pts: 300 }, 0.96, col, r, {});
fx.tick(1.1);
fx.drawScore(ctx, box, 201);
assert.deepEqual(captions.splice(0), ['+' + (e.pts + 500), '×3']);
fx.start(e, 1.2, col, r, { reduced: true });
assert.equal(fx.scale(e.id), 1);
fx.drawScore(ctx, box, 201);
assert.deepEqual(captions.splice(0), ['+' + e.pts]);
fx.clear();
fx.drawScore(ctx, box, 201);
assert.deepEqual(captions, []);
fx.start(e, 2, col, r, { fast: true });
assert.ok(fx.scale(e.id) > 0);
fx.tick(3);
assert.equal(fx.scale(e.id), 1);
fx.drawScore(ctx, box, 201);
assert.deepEqual(captions, []);
// Trois fusions au même pas. Les quatre astres initiaux sont tous visibles,
// puis les deux rangs intermédiaires se forment successivement.
const events = [e];
for (let i = 1; i < 3; i++) {
  const previous = events[i - 1];
  const prior = { ...previous, r: F.TIERS[previous.tier].r, ang: 0 };
  events.push({ ...e, id: e.id + i, tier: e.tier + i, chain: i + 1,
    parents: [prior, { ...prior, id: 100 + i, x: prior.x + 1 }] });
}
function visibleParents(now, width = 300) {
  const ids = [];
  fx.tick(now);
  fx.draw(ctx, { ...box, w: width, u: width / 10 }, (a, x, y, k, ang) => {
    assert.ok(Number.isFinite(x + y + k + ang) && k > 0);
    ids.push(a.id);
  });
  return ids;
}
for (const ev of events) fx.start(ev, 4, col, r, {});
assert.deepEqual(visibleParents(4), [...e.parents.map(a => a.id), 101, 102]);
assert.deepEqual(visibleParents(4.14, 380), [e.id, 101, 102]);
assert.deepEqual(visibleParents(4.195), [e.id + 1, 102]);
assert.deepEqual(visibleParents(4.24), []);
assert.ok(fx.scale(e.id + 2) > 0);
fx.drawScore(ctx, box, 201);
assert.deepEqual(captions.splice(0), ['+' + (3 * e.pts), '×3']);

// Deux chocs indépendants et proches restent simultanés.
fx.clear();
fx.start(e, 5, col, r, {});
fx.start({ ...e, id: 90 }, 5, col, r, {});
fx.tick(5.14);
assert.ok(fx.scale(90) > 0 && fx.scale(90) === fx.scale(e.id));
fx.clear();
// Le point d'impact suit l'astre repoussé jusqu'à son apparition, puis reste fixe.
const centers = [];
const probe = { ...ctx, translate: (x, y) => centers.push([x, y]) };
fx.start(e, 5, col, r, {});
for (const [time, actualX, expectedX] of [[5.07, 3, 3], [5.14, 4, 4], [5.2, 6, 4]]) {
  fx.tick(time, [{ id: e.id, x: actualX, y: 7 }]);
  fx.draw(probe, box, () => {});
  assert.deepEqual(centers[0], [box.x + expectedX * box.u, box.y + 7 * box.u]);
  centers.length = 0;
}
fx.clear();
// Les modes rapides et mouvement réduit n'attendent aucun rang intermédiaire.
for (const mode of [{ light: true }, { fast: true }, { reduced: true }]) {
  for (const ev of events) fx.start(ev, 6, col, r, mode);
  if (!mode.light) assert.deepEqual(visibleParents(6), []);
  for (let i = 0; i < 60; i++) visibleParents(6 + i / 60);
  assert.equal(fx.scale(e.id + 2), 1);
  fx.clear();
}
// Au contact, la lumière est un dégradé diffus. Aucune étoile dessinée
// au centre. Les reflets restent réservés aux chocs proches d'une paroi.
let gradients = 0, curves = 0;
const lightProbe = {
  ...ctx,
  createRadialGradient() { gradients++; return { addColorStop() {} }; },
  quadraticCurveTo() { curves++; }
};
fx.start(e, 8, col, r, {});
fx.tick(8.15);
fx.draw(lightProbe, box, () => {});
assert.ok(gradients > 0);
assert.equal(curves, 0);
for (const [mode, x, y, expected] of [
  [{}, 1, 7, 1], [{}, 9, 7, 1], [{}, 5, 13, 1], [{}, 5, 7, 0],
  [{ light: true }, 1, 7, 0], [{ reduced: true }, 1, 7, 0], [{ fast: true }, 1, 7, 0]
]) {
  fx.clear();
  gradients = 0;
  fx.start({ ...e, x, y }, 9, col, r, mode);
  fx.reflect(lightProbe, box);
  assert.equal(gradients, 0);
  fx.tick(9.18);
  fx.reflect(lightProbe, box);
  assert.equal(gradients, expected);
  fx.tick(9.5);
  fx.reflect(lightProbe, box);
  assert.equal(gradients, expected);
}
assert.equal(JSON.stringify(g), original);
console.log('Animations de fusion OK · contact, rebond, cascades, point d’impact, halos, reflets, réinitialisation, mouvement réduit et mode rapide');
