import test from 'node:test';
import assert from 'node:assert/strict';
import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { WIND_TYPES } from '@upclass/shared/data/windward-monsters.ts';
import { WIND_GEAR } from '@upclass/shared/data/windward-gear.ts';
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

const plan=JSON.parse(readFileSync(new URL('../../../../coord/windward-drops/plan.json',import.meta.url)));
test('Wind Rise • native 6 x 3 profiles share the map evenly and one winning drop',()=>{
  const sites=wildCrowdPlans('wind-rise-01');
  // (G6.167) denser map: the total is FIELD_TOTAL, 18 profiles still share it evenly
  const total=FIELD_TOTAL['wind-rise-01'];
  assert.equal(sites.length,total);
  for(const [i,m] of WIND_TYPES.entries()){
    const pool=m.drops;
    assert.ok(Math.abs(sites.filter(s=>s.def.typeId===m.typeId).length-total/18)<=2,m.typeId);
    const odds=dropOdds(pool,m.level);
    let eq=0,base=0;
    for(const d of pool){
      const draws=[base+d.chance/2,0];
      assert.deepEqual(rollDrops(pool,()=>draws.shift(),m.level),[{itemTypeId:d.itemTypeId,qty:1}]);
      base+=d.chance;
      if(d.pool==='equipment')eq+=odds.get(d.itemTypeId);
    }
    assert.ok(base<=1);
    assert.ok(Math.abs(eq-[.0022,.003,.0028,.0022,.0022,.0024][Math.floor(i/3)])<1e-9,String(eq));
    for(const d of plan.monsters[Math.floor(i/3)].loot)assert.equal(sellPriceOf(d.itemTypeId),d.sell,d.itemTypeId);
  }
});
test('Windward • class locks, interchangeable hands, instances and cumulative tiers',()=>{
  assert.equal(equipmentClassOf({mageTrial:true,clericTrial:true}),'cleric');
  assert.equal(WIND_GEAR.length,23);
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
      assert.equal(gearSets(rows.slice(0,2),'windward',job).active,null);
      const three=rows.filter(r=>r.slot!=='left-hand').slice(0,3); // มือนับครั้งเดียว
      assert.deepEqual(gearSets(three,'windward',job).bonus,{hp:26,mp:15});
      assert.equal(gearSets(rows,'windward',job).counts.windward,4);
      assert.deepEqual(gearSets(rows,'windward',job).bonus,{hp:26,mp:15,crit:150,guard:100});
      const t=activeGearTotals(rows,job);
      assert.ok(t.def>=27,job+JSON.stringify(t));
      if(main.roles.length===2)assert.ok(t.matk>=50);
    }
  }
});
const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=WIND_TYPES.find(m=>m.codexKey===key);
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
  for(let i=0;i<100;i++){
    host.now+=25;m.update(host,.025);
    if(stepAside && hits.length)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {hits,actions,slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}
test('Wind Rise • sight rush, bite, central pincer and horn shove',()=>{
  const rush=simulate('wr-oat',330);
  assert.ok(rush.hits[0].time<1850);
  assert.equal(simulate('wr-silk').slow.factor,.85);
  const crab=simulate('wr-crab');
  assert.equal(crab.pin-crab.hits[0].time,650);
  assert.ok(simulate('wr-ram').push.ram);
});
test('Wind Rise • both waves and out-and-back are independently avoidable',()=>{
  for(const [key,delay] of [['wr-whale',550],['wr-wyrm',650]]){
    const {hits}=simulate(key,140);
    assert.deepEqual(hits.map(h=>h.hitIndex),[0,1]);
    assert.ok(Math.abs(hits[1].time-hits[0].time-delay)<=25);
    assert.equal(simulate(key,140,true).hits.length,1);
  }
});
