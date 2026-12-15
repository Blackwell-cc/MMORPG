import assert from 'node:assert/strict';
import {training,draft,changes,commit,discard,charges,thrustFactor,burstTimes,rotations,valorSecs,edgeHits,guardSecs,stormRadius,SKILLS,byKey,total,book,value,demoDamage} from './training.mjs';
import {SKILLS as original} from '@upclass/shared/data/growth.ts';
import {atlasOrder} from '../skills/progression.mjs';
import {activeKeys} from '../warrior-play-v103/moves.mjs';

assert.equal(SKILLS.length,16);
assert.equal(SKILLS.filter(s=>s.extra).length,5);
assert.deepEqual(SKILLS.map(d=>d.codexId).sort(),[...atlasOrder].sort());
assert.deepEqual(['active','buff','passive'].map(kind=>SKILLS.filter(s=>s.kind===kind).length),[7,2,7]);
assert.equal(total,105);
for(const d of SKILLS){
  assert.equal(!!activeKeys[d.codexId],d.kind!=='passive');
  if(!d.extra)assert.notEqual(d,original.find(s=>s.id===d.id));
  const b=training();
  assert.equal(b.spent(),0);
  for(let i=d.startRank+1;i<=d.maxRank;i++){
    const before=b.spent(),n=b.plan(d.id,i);
    assert.equal(b.spent(),before);
    assert.equal(b.raise(d.id,i),n.cost);
    assert.equal(b.spent()-before,n.cost);
    assert.equal(b.rank(d.codexId),i);
    if(i>1)assert.equal(n.cost,1);
    if(d.needs)assert(b.ranks[d.needs.skillId]>=d.needs.rank);
    for(const other of SKILLS)assert(b.ranks[other.id]<=other.maxRank);
  }
  assert.throws(()=>b.raise(d.id,d.maxRank+1));
  const copy=training();assert(copy.restore(b.pack()));assert.deepEqual(copy.ranks,b.ranks);
  while(b.lower(d.id))assert(b.ranks[d.id]>=d.startRank);
  assert.equal(b.rank(d.codexId),d.startRank);
}
const trial=training();
assert(!trial.restore('a'.repeat(15)));assert(!trial.restore('0'.repeat(16)));
assert.equal(trial.quote('learn'),20);
assert.equal(trial.raise(byKey.storm.id,1),5);
assert.equal(trial.rank('sweep'),3);
assert.equal(trial.rank('cleave'),3);
assert(!trial.lower(byKey.cleave.id));
assert.equal(trial.quote('max'),100);
for(let i=0;i<10;i++){
  trial.preset('reset');assert.equal(trial.spent(),0);
  trial.preset('learn');assert.equal(trial.spent(),20);
  trial.preset('max');assert.equal(trial.spent(),total);
  assert.equal(trial.quote('max'),0);
}
assert.equal(SKILLS.filter(d=>d.maxRank===5).length,10);
assert.equal(SKILLS.filter(d=>d.maxRank===10).length,6);
assert.equal(value('heart'),0);
draft.raise(byKey.thrust.id,5);
draft.raise(byKey.valor.id,5);
assert.equal(book.spent(),0);
assert.equal(charges('thrust'),1);
assert.equal(thrustFactor(),1);
assert.equal(changes().reduce((sum,d)=>sum+d.delta,0),draft.spent());
assert(commit());
assert.equal(thrustFactor(),1.3);
assert.equal(charges('thrust'),1);
assert.equal(valorSecs(),15);
const saved=book.pack();
draft.preset('reset');assert.equal(book.pack(),saved);discard();assert.equal(draft.pack(),saved);
draft.preset('max');assert(commit());
assert.equal(charges('thrust'),2);
assert.equal(burstTimes().length,rotations());assert.equal(rotations(),4);
assert.equal(guardSecs(),6);assert.equal(stormRadius(),1.15);assert.equal(edgeHits(),2);
draft.ranks[byKey.valor.id]=9;assert(!commit());assert.equal(book.rank('valor'),5);
discard();assert.equal(changes().length,0);
book.preset('max');assert(value('heart')>0);
assert(demoDamage('trial-storm-2',false)>1);
assert.equal(demoDamage('a1',false),1);
book.preset('reset');
assert.equal(original.filter(s=>s.id.startsWith('trial.')).length,0);
console.log('PASS 16 Warrior paths / every rank / free starts / prerequisites / no cap / reset / data isolation');
