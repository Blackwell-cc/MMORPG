import test from 'node:test';
import assert from 'node:assert/strict';
import {Meadow} from './room.mjs';
import {recipes,catalog,tables} from './loot.mjs';
import {ITEM} from '@upclass/shared/data/items.ts';

test('each species has three unique trade goods and one usable herb',()=>{
  const ids=new Set(),ingredients=new Set(recipes.flatMap(r=>r.ingredients.map(x=>x.key)));
  for(const rows of tables){
    const [base,herb,...others]=rows;
    assert(ingredients.has(herb.itemTypeId));
    const trade=others.slice(0,3);
    for(const [i,d] of trade.entries()){
      assert(!ids.has(d.itemTypeId));ids.add(d.itemTypeId);
      if(i)assert(d.sellPrice>trade[i-1].sellPrice&&d.chance<trade[i-1].chance);
    }
    assert(base.chance>herb.chance&&herb.chance>trade[0].chance);
  }
  assert.equal(ids.size,18);
});
for(const r of recipes)test('gather, brew once, use or sell '+r.output,()=>{
  const s=new Meadow(()=>{}),count=id=>s.inventory().reduce((n,x)=>n+(x.itemTypeId===id?x.qty:0),0);
  const before=count(r.output);
  assert(r.sell<=r.cost&&r.cost<r.buy);
  const i=tables.findIndex(rows=>r.ingredients.every(d=>rows.some(x=>x.itemTypeId===d.key)));
  const m=s.monsters.get('m'+(i+1));
  let seq=0;
  function gather(){
    s.drop(m,s.now(),()=>0);
    for(const [id,x] of s.drops){
      if(!r.ingredients.some(d=>d.key===x.itemTypeId))continue;
      Object.assign(s.player,{x:x.x,y:x.y});
      s.pickup({dropId:id,requestId:'pick'+(++seq)});
    }
  }
  gather();
  const inventory=s.inventory();
  s.brew({requestId:'no',output:r.output});
  s.brew({requestId:'bad',output:ITEM.coin});
  assert.deepEqual(s.inventory(),inventory);
  for(let n=1;n<10;n++)gather();
  const craft={requestId:'mix',output:r.output,quantity:9999};
  s.brew(craft);s.brew(craft);
  assert.equal(count(r.output),before+1);
  for(const x of r.ingredients)assert.equal(count(x.key),10-x.qty);
  const product=s.inventory().find(x=>x.stackId.startsWith('hunt-')&&x.itemTypeId===r.output);
  s.sell({requestId:'sale',stackId:product.stackId,qty:1});
  assert.equal(count(ITEM.coin),r.sell);
  s.brew({...craft,requestId:'again'});
  s.player.hp=1;s.mp=0;
  s.useItem({requestId:'consume',itemTypeId:r.output});
  assert.equal(count(r.output),before);
  assert(r.output===ITEM.mpPotionM?s.mp===40:s.player.hp>1);
});
test('split stacks consumed atomically including when a previously quoted stack was sold',()=>{
  const s=new Meadow(()=>{}),r=recipes[0];
  const seed=(id,n)=>{const stackId='hunt-test'+s.bag.size;s.bag.set(stackId,{stackId,itemTypeId:id,qty:n});return stackId};
  const a=seed(r.ingredients[0].key,1),b=seed(r.ingredients[0].key,1);
  const c=seed(r.ingredients[1].key,1);
  s.sell({requestId:'s',stackId:c,qty:1});
  const before=s.inventory();
  s.brew({requestId:'b1',output:r.output});assert.deepEqual(before,s.inventory());
  seed(r.ingredients[1].key,1);s.brew({requestId:'b2',output:r.output});
  assert(!s.bag.has(a)&&!s.bag.has(b));
});
