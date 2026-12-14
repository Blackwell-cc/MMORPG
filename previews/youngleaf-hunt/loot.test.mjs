import test from 'node:test';
import assert from 'node:assert/strict';
import {Meadow} from './room.mjs';
import {ITEM} from '@upclass/shared/data/items.ts';
import {summary,atLeastOne,rollLoot,tables} from './loot.mjs';

test('all six use exactly one 0.05% roll each, no cash, price model matches',()=>{
  assert.equal(tables.length,6);
  assert.deepEqual(summary.map(s=>+s.per100.toFixed(2)),[355.5,375.5,410.2,556,602,730.5]);
  assert.equal(+(summary.reduce((n,x)=>n+x.per100,0)/6).toFixed(2),504.95);
  assert(atLeastOne(1385)<.5&&atLeastOne(1386)>.5);
  assert.equal(atLeastOne(2000).toFixed(4),'0.6322');
  for(const [i,rows] of tables.entries()){
    const all=rollLoot(i,()=>0);
    assert.equal(all.length,7);assert(!all.some(d=>d.itemTypeId.startsWith('potion.')));assert.equal(all.filter(d=>d.itemTypeId==='แหวนอำพัน').length,1);
    assert(!all.some(d=>d.itemTypeId===ITEM.coin));
    assert.equal(rollLoot(i,()=>.999999).length,0);
    for(const row of rows){
      const has=p=>rollLoot(i,()=>p).some(x=>x.itemTypeId===row.itemTypeId);
      assert(has(row.chance-1e-9));assert(!has(row.chance));
    }
  }
  const draws=[0,.999999,1,1,1];
  assert.equal(rollLoot(0,()=>draws.shift())[0].qty,2);
});
test('death rolls exactly once, never on break or repeated damage',()=>{
  const s=new Meadow(()=>{}),m=s.monsters.get('m1');
  let calls=0;
  s.drop=()=>calls++;
  const hit=(id,n)=>s.damageMonster(m,n,false,'a',id,0);
  hit(1,42);assert.equal(calls,0);
  hit(2,120);hit(2,120);hit(3,120);assert.equal(calls,1);assert.equal(s.kills[0],1);
});
test('pickup distance, ownership, timeout, stack limits and replay-safe sales',()=>{
  const s=new Meadow(()=>{}),m=s.monsters.get('m1');
  let now=s.now();s.now=()=>now;
  s.drop(m,now,()=>0);
  const d=[...s.drops.values()][0],pick=(dropId,requestId)=>s.pickup({dropId,requestId});
  pick(d.id,'far');assert.equal(s.drops.size,7);
  Object.assign(s.player,{x:d.x,y:d.y});
  d.priorityOwnerId='someone';pick(d.id,'other');assert.equal(s.drops.size,7);
  d.priorityOwnerId=s.player.id;
  pick(d.id,'take');pick(d.id,'take');pick(d.id,'again');
  assert.equal(s.drops.size,6);
  const stack=s.inventory().find(x=>x.itemTypeId===ITEM.slimeJelly);
  assert.equal(stack.qty,1);
  s.sell({requestId:'over',stackId:stack.stackId,qty:2});
  s.sell({requestId:'starter',stackId:'s-'+ITEM.hpPotionS,qty:1});
  assert(!s.bag.has('earned'));
  const sale={requestId:'a',stackId:stack.stackId,qty:1,price:9999};
  s.sell(sale);s.sell(sale);
  assert.equal(s.bag.get('earned').qty,2);assert(!s.bag.has(stack.stackId));
  s.drop(m,now,()=>0);
  for(const [id,x] of s.drops)if(x.itemTypeId==='แหวนอำพัน'){
    Object.assign(s.player,{x:x.x,y:x.y});pick(id,id);
  }
  assert.equal(s.inventory().filter(x=>x.itemTypeId==='แหวนอำพัน'&&x.qty===1).length,2);
  now+=60001;s.tick(33);assert.equal(s.drops.size,0);
});
