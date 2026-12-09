import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,learn,required,bind,skills} from './rules.mjs';
test('16 class skills, prerequisites consume no points on failure',()=>{
 const s=fresh();
 assert.equal(Object.keys(skills).length,16);
 assert.equal(learn(s,'cleave'),false);
 assert.equal(s.points,12);
 assert.ok(learn(s,'sweep'));
 assert.equal(required(s,'cleave'),'');
 assert.ok(learn(s,'cleave'));
 assert.equal(s.points,10);
});
test('rank cap and empty budget',()=>{
 const s=fresh();
 for(let i=0;i<9;i++)assert.ok(learn(s,'bash'));
 assert.equal(learn(s,'bash'),false);
 for(let i=0;i<3;i++)assert.ok(learn(s,'thrust'));
 assert.equal(learn(s,'thrust'),false);
 assert.equal(s.points,0);
});
test('reject passives and unlearned skills, swap instead of duplicating',()=>{
 const s=fresh();
 assert.equal(bind(s,'steadfast',5),false);
 assert.equal(bind(s,'guard',5),false);
 assert.ok(learn(s,'guard'));
 assert.ok(bind(s,'guard',5));
 assert.ok(bind(s,'guard',2));
 assert.equal(s.slots[5],'sweep');
 assert.equal(new Set(s.slots).size,8);
});
test('keep shared actions and potions accessible',()=>{
 const s=fresh();learn(s,'guard');
 assert.ok(bind(s,'guard',0));
 assert.equal(s.slots[5],'dash');
 learn(s,'rally');
 assert.equal(bind(s,'rally',7),false);
 assert.equal(s.slots[7],'mp');
 assert.ok(bind(s,'rally',0));
 assert.deepEqual(fresh().slots,['dash','basic','sweep','thrust','bash',null,'hp','mp']);
});

test('shield branches and recovery path unlock independently',()=>{
 const s=fresh();
 for(const id of ['riposte','pace','rally','hunt'])assert.ok(required(s,id));
 assert.ok(learn(s,'guard'));
 for(const id of ['pace','rally'])assert.equal(required(s,id),'');
 assert.ok(required(s,'riposte'));
 assert.ok(learn(s,'bash'));
 assert.equal(required(s,'riposte'),'');
 assert.ok(learn(s,'breather'));
 assert.ok(required(s,'hunt'));
 assert.ok(learn(s,'breather'));
 assert.equal(required(s,'hunt'),'');
});
test('all paths terminate and all prerequisites are achievable',()=>{
 for(const skill of Object.values(skills)){
   const seen=new Set();
   for(let s=skill;s.need;s=skills[s.need[0]]){
     assert.ok(!seen.has(s.id));seen.add(s.id);
     const [parent,level]=s.need;
     assert.ok(level>0&&level<=skills[parent].max);
   }
 }
});

import {atlasOrder,milestones,description,paths} from './progression.mjs';
test('all skills have distinct art and two milestone states',()=>{
 assert.deepEqual([...atlasOrder].sort(),Object.keys(skills).sort());
 assert.equal(paths.length,2);
 for(const s of Object.values(skills)){
   assert.equal(s.max,10);
   for(const lv of [5,10]){
     const before=milestones(s.id,lv-1).find(m=>m.lv===lv);
     assert.ok(before.text&&before.next&&!before.active);
     assert.ok(milestones(s.id,lv).find(m=>m.lv===lv).active);
   }
 }
 assert.match(description(skills.sweep,4),/120°/);
 assert.match(description(skills.sweep,5),/160°/);
});
