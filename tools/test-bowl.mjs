import assert from 'node:assert/strict';
import * as F from '../js/fusion.js';

for (const x of [0,1.5,5,8.5,10]) {
  const g = F.newGame(44,{bowl:true});
  const aim = F.trace(g,x).slice(-2);
  assert.ok(F.drop(g,x));
  const b = g.bodies[0], radius = F.W/2;
  const distance = (x,y) => Math.hypot(x-radius,y-g.ht+radius);
  assert.ok(Math.abs(distance(...aim)+b.r-radius)<1e-6);
  let nearest = Infinity;
  for (let i=0;i<720;i++) {
    F.step(g);
    if (b.y >= g.ht-radius) {
      assert.ok(distance(b.x,b.y)+b.r<=radius+1e-5);
      nearest = Math.min(nearest,Math.abs(b.x-radius));
    }
  }
  assert.ok(nearest<.1,'roulement vers le milieu');
}
const a = F.newGame(16,{bowl:true});
for (const x of [1,9,2,7,3,6,8,2,2,5]) {
  F.drop(a,x);
  for (let t=0;t<100;t++) F.step(a);
}
assert.ok(a.fusions>0);
const b = JSON.parse(JSON.stringify(a));
for (let t=0;t<160;t++) { F.step(a); F.step(b); }
assert.equal(JSON.stringify(a),JSON.stringify(b));
console.log('Soupe astrale OK · paroi, visée, roulement, fusions et reprise');
