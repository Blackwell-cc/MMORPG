import test from "node:test";
import assert from "node:assert/strict";
import { MonsterBrain } from "../../src/rooms/monsters.ts";
import { BaseFieldRoom } from "../../src/rooms/FieldRoom.ts";
import { PLUM_ITEMS, PLUM_SPECIES, PLUM_TYPES } from "@upclass/shared/data/plum-ridge-monsters.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { FIELD_TOTAL } from "@upclass/shared/data/farm-packs.ts";
import { MEADOW_01, PLUM_RIDGE } from "@upclass/shared/data/maps.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { MAIN_QUEST_DATA } from "@upclass/shared/data/main-quests.ts";
import { dropOdds, rollDrops } from "@upclass/shared/rules/combat.ts";
import { compileCollision, isBlocked } from "@upclass/shared/rules/collision.ts";
import { gearCapOf } from "@upclass/shared/data/drop-rate.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";

test("Plum Ridge has every native home, 18 profiles and the approved level band",()=>{
  const population=wildCrowdPlans("plum-ridge-01");
  const world=compileCollision(PLUM_RIDGE);
  // (G6.167 เจ้าของสั่ง 1 ม.ค. 2027) แน่นเท่าทุ่งใบอ่อน: ตารางเดิม 220 ตัวครบ ตัวที่เพิ่มเป็นชนิดของถิ่นเดียวกัน
  const total=FIELD_TOTAL["plum-ridge-01"];
  assert.equal(population.length,total);
  assert.equal(PLUM_TYPES.length,18);
  assert.equal(PLUM_ITEMS.length,25);
  assert.equal(new Set(population.map(p=>p.id)).size,total);
  assert.deepEqual([...new Set(population.map(p=>p.def.level))].sort((a,b)=>a-b),[40,41,42,43,44,45,46,47,48,49]);
  for(const species of PLUM_SPECIES){
    const own=population.filter(p=>p.def.codexKey===species.key);
    assert.ok(own.length>=species.population&&own.length<=species.population*2,`${species.key} ${own.length}`);
    assert.equal(new Set(own.map(p=>p.def.level)).size,3);
  }
  for(const p of population){
    assert.equal(isBlocked(world,p.home.x,p.home.y,p.def.bodyRadius),false,p.id);
    assert.ok(MONSTER_TYPES[p.def.typeId]);
  }
  for(const q of MAIN_QUEST_DATA.filter(q=>q.lane==="plum-ridge-01")){
    const target=q.objectives.find(o=>o.kind==="kill").target;
    assert.ok(target.typeIds.every(id=>population.some(p=>p.def.typeId===id)),q.id);
  }
});

test("native drops are registered, exclusive and obey the existing equipment cap",()=>{
  for(const item of PLUM_ITEMS){
    assert.ok(ITEM_TYPES[item.id],item.id);
    assert.ok(sellPriceOf(item.id)>0,item.id);
    assert.ok(PLUM_TYPES.some(m=>m.drops.some(row=>row.itemTypeId===item.id)),item.id);
  }
  for(const m of PLUM_TYPES){
    const odds=dropOdds(m.drops,m.level);
    const equipment=m.drops.filter(d=>d.pool==="equipment").reduce((sum,d)=>sum+odds.get(d.itemTypeId),0);
    assert.ok(equipment<=gearCapOf(m.level));
    assert.equal(odds.get("pr-nine-season-pendant"),.0001);
    assert.ok(Math.abs([...odds.values()].reduce((sum,p)=>sum+p,0)-.3881)<1e-9);
    let cumulative=0;
    for(const row of m.drops){
      assert.ok(ITEM_TYPES[row.itemTypeId]);
      const draws=[cumulative+row.chance/2,0];
      assert.deepEqual(rollDrops(m.drops,()=>draws.shift(),m.level),[{itemTypeId:row.itemTypeId,qty:1}],row.itemTypeId);
      cumulative+=row.chance;
    }
    assert.ok(cumulative<=1);
  }
});

const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(def,evade){
  const target={state:{x:960,y:900,hp:1000,level:45},growth:{noviceProfile:true}};
  const hits=[],actions=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>target.state,targetablePlayers:()=>[["player",target.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([["player",target]]),isHittablePlayer:()=>true,newActionId:()=>"test",
    broadcastAction:e=>actions.push(e),evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),
    sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const brain=new MonsterBrain("test",def,{x:900,y:900},host,null);
  for(let i=0;i<55;i++){
    host.now+=25;
    brain.update(host,.025);
    if(evade&&actions.length)target.state.y=1300;
  }
  return {hits,actions};
}
test("each native species executes a telegraphed attack and the target can evade it",()=>{
  for(const s of PLUM_SPECIES){
    const def=PLUM_TYPES.find(m=>m.codexKey===s.key);
    const {hits,actions}=simulate(def,false);
    assert.equal(actions.length,1,s.key);
    assert.equal(hits.length,1,s.key);
    assert.ok(hits[0].damage>0,s.key);
    assert.equal(simulate(def,true).hits.length,0,s.key);
  }
});
