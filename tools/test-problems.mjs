import assert from 'node:assert/strict';
import {board,shoot,STEPS,levels,chapters} from '../js/problems.js';
import {step} from '../js/fusion.js';
assert.equal(levels.length,4*chapters.length);
for (const level of levels) {
  const g=board(level);
  const mass=[...level.queue,...level.base.map(([t])=>t)].reduce((total,t)=>total+2**t,0);
  assert.equal(Math.floor(Math.log2(mass)),level.target,level.name);
  assert.equal(level.hint.length,level.queue.length);
  for (const lane of level.hint) {
    assert.ok(shoot(g,level,Number(lane)),level.name);
    for(let i=0;i<STEPS;i++) step(g);
    assert.ok(g.bodies.every(b=>Number.isFinite(b.x+b.y)));
  }
  assert.equal(g.maxTier,level.target,level.name);
  assert.ok(!shoot(g,level,1));
}
console.log(levels.length,'solutions vérifiées, toutes atteignent le rang maximal');
