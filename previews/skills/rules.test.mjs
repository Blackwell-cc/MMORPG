import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,learn,required,bind,skills} from './rules.mjs';
test('11 class skills, prerequisites consume no points on failure',()=>{
 const s=fresh();
 assert.equal(Object.keys(skills).length,11);
 assert.equal(learn(s,'cleave'),false);
 assert.equal(s.points,8);
 assert.ok(learn(s,'sweep'));
 assert.equal(required(s,'cleave'),'');
 assert.ok(learn(s,'cleave'));
 assert.equal(s.points,6);
});
test('rank cap and empty budget',()=>{
 const s=fresh();
 for(let i=0;i<4;i++)assert.ok(learn(s,'bash'));
 assert.equal(learn(s,'bash'),false);
 for(let i=0;i<4;i++)assert.ok(learn(s,'thrust'));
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
