import test from 'node:test';
import assert from 'node:assert/strict';
import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { PINE_TYPES } from '@upclass/shared/data/pine-monsters.ts';
import { PINE_GEAR } from '@upclass/shared/data/pine-gear.ts';
import { wildCrowdPlans } from '@upclass/shared/data/wild-crowd.ts';
import { sellPriceOf } from '@upclass/shared/data/shop.ts';
import { equipmentOf, activeEquipment, equipmentClassOf } from '@upclass/shared/data/equipment.ts';
import { activeGearTotals } from '@upclass/shared/rules/gear-stats.ts';
import { gearSets } from '@upclass/shared/rules/gear-sets.ts';
import { rollForestQuality } from '@upclass/shared/data/meadow-quality.ts';
import { dropOdds,rollDrops } from '@upclass/shared/rules/combat.ts';
import { compileCollision } from '@upclass/shared/rules/collision.ts';
import { MEADOW_01 } from '@upclass/shared/data/maps.ts';
import { FIELD_TOTAL } from '@upclass/shared/data/farm-packs.ts';
import { readFileSync } from 'node:fs';

const plan=JSON.parse(readFileSync(new URL('../../../../coord/bell-pines-43/drops.json',import.meta.url)));
test('Pines · every profile, drop row and NPC sale price',()=>{
 const sites=wildCrowdPlans('bell-pines-01');
 // (G6.167) denser map: the total is FIELD_TOTAL, six species still share it evenly
 const total=FIELD_TOTAL['bell-pines-01'];
 assert.equal(sites.length,total);
 assert.equal(PINE_TYPES.length,13);
 for(const m of PINE_TYPES){
   assert.ok(Math.abs(sites.filter(s=>s.def.codexKey===m.codexKey).length-total/6)<=5,m.codexKey);
   assert.ok(sites.some(s=>s.def.typeId===m.typeId));
   const odds=dropOdds(m.drops,m.level);
   let base=0;
   for(const row of plan.recipes.find(a=>a.name===m.name).rows){
     const draws=[base+row.chance/2,0];
     assert.deepEqual(rollDrops(m.drops,()=>draws.shift(),m.level),[{itemTypeId:row.itemTypeId,qty:1}]);
     assert.ok(Math.abs(odds.get(row.itemTypeId)-row.net)<1e-9,row.itemTypeId);
     base+=row.chance;
   }
   assert.ok(base<=1);
 }
 for(const d of [...plan.goods,...plan.gear])assert.equal(sellPriceOf(d.id),d.sell,d.id);
});
test('Pines • class locks, interchangeable hands, instances and cumulative tiers',()=>{
  assert.equal(equipmentClassOf({mageTrial:true,clericTrial:true}),'cleric');
  assert.equal(PINE_GEAR.length,25);
  for(const role of ['Warrior','Cleric','Mage','Assassin','Archer']){
    const allowed=plan.gear.filter(g=>g.roles.includes(role));
    const job=role.toLowerCase();
    for(const g of plan.gear){
      assert.equal(equipmentOf(g.id).minLevel,40,g.id);
      assert.equal(activeEquipment(g.slot,g.id,job),allowed.includes(g),job+' '+g.id);
      for(const [value,n] of [[0,0],[.62,1],[.95,2]])assert.equal(rollForestQuality(g.id,'sample',()=>value).options.length,n);
    }
    for(const main of allowed.filter(g=>g.slot==='right-hand'))for(const off of allowed.filter(g=>g.slot==='left-hand')){
      const rows=[main,off,...allowed.filter(g=>!g.slot.endsWith('hand'))].map(g=>({slot:g.slot,itemTypeId:g.id,quality:rollForestQuality(g.id,g.id,()=>0)}));
      assert.equal(gearSets(rows.slice(0,2),'pine',job).active,null);
      const three=rows.filter(r=>r.slot!=='left-hand').slice(0,3); // มือนับครั้งเดียว
      assert.deepEqual(gearSets(three,'pine',job).bonus,{hp:32,mp:10});
      assert.equal(gearSets(rows,'pine',job).counts.pine,4);
      assert.deepEqual(gearSets(rows,'pine',job).bonus,{hp:32,mp:10,break:200,guard:100});
      const t=activeGearTotals(rows,job);
      assert.ok(t.def>=27,job+JSON.stringify(t));
      if(main.roles.length===2)assert.ok(t.matk>=50);
    }
  }
});
const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=PINE_TYPES.find(m=>m.codexKey===key);
  const rt={state:{x:900+d,y:900,hp:1000,level:40},growth:{noviceProfile:true}};
  const hits=[],actions=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'test',broadcastAction:e=>actions.push(e),
    evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const m=new MonsterBrain('test',def,{x:900,y:900},host,null);
  for(let i=0;i<90;i++){
    host.now+=25;m.update(host,.025);
    if(stepAside && actions.length)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {m,hits,actions,slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}

test('Pines · shell once, retreat, knockback, slow, stun, locked pounce',()=>{
 const {m}=simulate('bp-pine-snail');
 assert.equal(m.absorbShell(0),0);
 assert.equal(m.absorbShell(161),81);
 assert.equal(m.absorbShell(161),161);
 assert.ok(simulate('bp-crest-pecker',175).m.state.x<990);
 assert.equal(simulate('bp-needle-fin',140).push.fin,true);
 const spider=simulate('bp-resin-spider');
 assert.equal(spider.slow.factor,.6);
 assert.equal(spider.slow.until-spider.hits[0].time,2000);
 const turtle=simulate('bp-bell-tortoise');
 assert.equal(turtle.pin-turtle.hits[0].time,760);
 assert.equal(simulate('bp-root-lynx',205).hits.length,1);
 assert.equal(simulate('bp-root-lynx',205,true).hits.length,0);
});
