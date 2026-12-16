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
assert.ok(e.parents.every(p => p.tier === 2 && Number.isFinite(p.ang + p.x + p.y + p.r)));
const original = JSON.stringify(g);
const fx = createMergeFX(), col = [205, 215, 230], r = F.TIERS[e.tier].r;
const captions = [], parents = [];
const ctx = {
  save() {}, restore() {}, translate() {}, strokeText() {},
  measureText: text => ({ width: text.length * 10 }),
  fillText: text => captions.push(text)
};
const box = { x: 10, y: 120, u: 30, w: 300, h: 435 };
fx.start(e, 0, col, r, {});
assert.equal(fx.scale(e.id), 0);
fx.converge(ctx, g.bodies[0], 160, 510, box.u, (a, x, y, k) => parents.push([a.tier, k]));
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
assert.equal(JSON.stringify(g), original);
console.log('Animations de fusion OK · contact, rebond, chaînes, réinitialisation, mouvement réduit et mode rapide');
