import assert from 'node:assert/strict';
import {board,shoot,STEPS,levels,chapters} from '../js/problems.js';
import {step} from '../js/fusion.js';

assert.equal(levels.length,4*chapters.length);
const advance=(g,n=STEPS)=>{for(let i=0;i<n;i++) step(g);};
for (const level of levels) {
  const {name,base,queue,hint,target}=level;
  const mass=[...queue,...base.map(([t])=>t)].reduce((total,t)=>total+2**t,0);
  assert.equal(Math.floor(Math.log2(mass)),target,name);
  assert.equal(hint.length,queue.length);
  assert.ok(base.length>=14 && base.every(([t])=>t<target));
  const idle=board(level);
  advance(idle,3*STEPS);
  assert.equal(idle.fusions,0,name+' se résout sans tir');
  const g=board(level);
  for (const x of hint) {
    assert.ok(shoot(g,level,x),name);
    advance(g);
    assert.ok(g.bodies.every(b=>Number.isFinite(b.x+b.y)));
  }
  assert.equal(g.maxTier,target,name);
  assert.ok(!shoot(g,level,1));
  const merges=g.ev.filter(e=>e.t==='merge');
  const goal=merges.find(e=>e.tier===target);
  // Les deux parents étaient déjà présents, séparés par un espace visible.
  const [a,b]=goal.parents.map(p=>base[p.id-1]);
  assert.ok(a && b && Math.hypot(a[1]-b[1],a[2]-b[2])>2*goal.parents[0].r+.1,name);
  assert.ok(merges.length>=4,name);
  if(level===levels[0]) assert.deepEqual(merges.slice(0,3).map(e=>e.tier),[3,4,5]);
  console.log(name,merges.map(e=>e.tier).join(' → '));
}
const test=board(levels[4]);
assert.equal(shoot(test,levels[4],NaN),false);
assert.ok(shoot(test,levels[4],3.456,1));
assert.equal(test.bodies.at(-1).x,3.456);
assert.equal(test.bodies.at(-1).tier,levels[4].queue[1]);
assert.deepEqual(test.pool,[levels[4].queue[0]]);
