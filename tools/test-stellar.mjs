import assert from 'node:assert/strict';
import {advance, milestones, trial} from '../js/stellar.js';
import {newGame} from '../js/fusion.js';

const day = n => new Date(Date.UTC(2026, 2, 24 + n)).toISOString().slice(0,10);
let state;
const gifts = [];
for (let n=1; n<=365; n++) {
  const change = advance(state,day(n));
  state = change.state;
  if (change.reward) gifts.push(change.reward);
  assert.equal(state.count,n);
  assert.equal(state.shield,n>=7);
  assert.equal(advance(state,day(n)),null);
  assert.equal(advance(state,day(n-1)),null);
}
assert.deepEqual(gifts,milestones);
assert.equal(state.recent.length,7);
const saved = advance(state,day(367));
assert.ok(saved.protectedDay);
assert.equal(saved.state.count,366);
assert.equal(saved.state.shield,false);
const restart = advance(saved.state,day(369));
assert.ok(restart.reset);
assert.equal(restart.state.record,366);
assert.equal(restart.state.count,1);
assert.ok(!restart.reward);
assert.ok(!advance(advance(restart.state,day(370)).state,day(371)).reward);
assert.equal(advance(state,day(368)).state.count,1);
const week = new Set();
for (let n=1;n<=7;n++) {
  const c = trial(day(n));
  week.add(c[5]);
  assert.deepEqual(trial(day(n+7)),c);
  assert.ok(c[2] >= 60 && c[2] <= 120);
  const options = {daily:true,rule:c[5]};
  const g = newGame(123, options);
  assert.deepEqual(g,newGame(123,options));
  if (c[5] === 'moon') assert.ok(g.mod.g < newGame(123).mod.g);
  if (c[5] === 'narrow') assert.ok(g.inset > newGame(123).inset);
}
assert.equal(week.size,7);
assert.deepEqual(newGame(10,{rule:'moon'}),newGame(10));
console.log('Série, protection, 8 paliers uniques et 7 défis OK');
