import test from 'node:test';
import assert from 'node:assert/strict';
import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { RING_TYPES, RING_SPECIES } from '@upclass/shared/data/moon-storm.ts';
import { RING_ITEMS, RING_GEAR, RING_SETS, RING_ROLES } from '@upclass/shared/data/moon-storm-gear.ts';
import { fieldDrops } from '@upclass/shared/rules/assassin-drops.ts';
import { PINE_GEAR } from '@upclass/shared/data/pine-gear.ts';
import { wildCrowdPlans } from '@upclass/shared/data/wild-crowd.ts';
import { sellPriceOf,lootPrice } from '@upclass/shared/data/shop.ts';
import { equipmentOf, activeEquipment, equipmentClassOf } from '@upclass/shared/data/equipment.ts';

import { gearSets } from '@upclass/shared/rules/gear-sets.ts';
import { rollForestQuality } from '@upclass/shared/data/meadow-quality.ts';
import { dropOdds,rollDrops } from '@upclass/shared/rules/combat.ts';
import { compileCollision } from '@upclass/shared/rules/collision.ts';
import { MEADOW_01 } from '@upclass/shared/data/maps.ts';
import { FIELD_TOTAL } from '@upclass/shared/data/farm-packs.ts';



for(const [prefix,map,min,max] of [['sw-','spirit-wreck-01',39,47],['iq-','ironwhorl-quarry-01',36,44],['mm-','moon-mirror-01',38,46],['tp-','thunder-plateau-01',39,48]]){
 test(map+' • live spawns, levels, shield breaks and exclusive loot',()=>{
  const sites=wildCrowdPlans(map);
  assert.equal(sites.length,FIELD_TOTAL[map]);
  assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
  assert.equal(new Set(sites.map(s=>s.def.codexKey)).size,6);
  const defs=RING_TYPES.filter(m=>m.codexKey.startsWith(prefix));
  assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(defs.map(m=>m.typeId)));
  assert.deepEqual(new Set(defs.map(m=>m.level)),new Set(Array.from({length:max-min+1},(_,i)=>min+i)));
  const found=new Set();
  for(const def of defs){
    assert.ok(def.maxHp>0&&def.exp>0&&def.shield.max>0&&def.shield.stunMs>0&&def.shield.bonusPct>0);
    const loot=fieldDrops(map,def), odds=dropOdds(loot,def.level);
    let base=0;
    for(const d of loot){
      const draws=[base+d.chance/2,0];
      assert.equal(rollDrops(loot,()=>draws.shift(),def.level)[0]?.itemTypeId,d.itemTypeId);
      assert.ok(odds.get(d.itemTypeId)>0,d.itemTypeId);
      if(d.itemTypeId.startsWith(prefix))found.add(d.itemTypeId);base+=d.chance;
    }
    assert.ok(base<=1.000001);
  }
  assert.deepEqual(found,new Set(RING_ITEMS.filter(i=>i.id.startsWith(prefix)&&!/^tp-stormseal-(mage|cleric|warrior)-/.test(i.id)).map(i=>i.id)));
 });
}
test('Gear • equip, roll, vendor prices, independent hands and cumulative tiers',()=>{
 for(const i of RING_ITEMS)assert.equal(sellPriceOf(i.id),lootPrice(i.id,i.pool,i.sell),i.id);
 for(const role of ['warrior','mage','archer','assassin','cleric']){
   for(const i of RING_GEAR){
     assert.equal(equipmentOf(i.id)?.minLevel,i.level,i.id);
     assert.equal(activeEquipment(i.slot,i.id,role),RING_ROLES[i.id].some(r=>r.toLowerCase()===role),role+' '+i.id);
     for(const [draw,n] of [[0,0],[.62,1],[.95,2]])assert.equal(rollForestQuality(i.id,'sample',()=>draw).options.length,n,i.id);
   }
   for(const [key,set] of Object.entries(RING_SETS)){
    if(key==='spiritguide'&&role!=='mage')continue;
    if(key==='coilguard'&&!['warrior','cleric'].includes(role))continue;
    const rows=RING_GEAR.filter(i=>i.id.includes(key==='spiritguide'?'sw-mage-':key==='coilguard'?'iq-'+role+'-':'-'+key+'-'+role+'-')).map(i=>({slot:i.slot,itemTypeId:i.id}));
    assert.equal(rows.length,5);
    // (G7.193) เริ่มที่ 3 ชิ้น
    assert.equal(gearSets(rows.slice(0,2),key,role).active,null);
    assert.deepEqual(gearSets(rows.slice(0,3),key,role).bonus,set.tiers[0].bonus);
    assert.deepEqual(gearSets(rows,key,role).bonus,Object.assign({},...set.tiers.map(t=>t.bonus)));
   }
 }
});
const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=RING_TYPES.find(m=>m.codexKey===key);
  const rt={state:{x:900+d,y:900,hp:1000,level:40},growth:{noviceProfile:true}};
  const hits=[],actions=[],trail=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,exits:{isFrozen:()=>false},cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'test',broadcastAction:e=>actions.push(e),
    evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    knotReady:new WeakMap(),prowPull:new WeakMap(),hookReady:new WeakMap(),monsterRoot:new WeakMap(),pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const m=new MonsterBrain('test',def,{x:900,y:900},host,null);
  if(key==='tp-wraith')m.counterStorm(host,'s',rt.state);
  for(let i=0;i<90;i++){
    host.now+=25;m.update(host,.025);trail.push({x:m.state.x,y:m.state.y})
    if(stepAside && actions.length)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {m,hits,actions,trail,rt,host,root:host.monsterRoot.get(rt),slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}


for(const spec of RING_SPECIES)test('Skill • '+spec.key,()=>{
 const d=Math.min(130,spec.range-8);
 const {hits,root,push}=simulate(spec.key,d);
 assert.deepEqual(hits.map(h=>h.hitIndex),spec.echo?[0,1]:[0]);
 if(spec.key==='iq-hook')assert.equal(push.hook,48);
 if(spec.key==='tp-jaw'||spec.key==='mm-moon-lotus')assert.ok(root>hits[0].time);
 assert.equal(simulate(spec.key,d,true).hits.length,0);
});

test('Quarry · shield guards are directional or timed and break interrupts windup',()=>{
 for(const [key,ms,factor] of [['sw-anchor',550,.8],['iq-bloom',550,.75],['iq-spiral',600,.8]]){
  const {m}=simulate(key);
  m.state.shield=m.state.shieldMax;
  m.attack={angle:0,startedAt:5000};
  assert.equal(m.shieldFactor(5000,{x:m.state.x+70,y:m.state.y}),factor);
  assert.equal(m.shieldFactor(5000,{x:m.state.x-70,y:m.state.y}),key==='iq-spiral'?factor:1);
  assert.equal(m.shieldFactor(5000+ms,{x:m.state.x+70,y:m.state.y}),1);
  m.shieldBroke(6500);
  assert.equal(m.attack,null);
  assert.equal(m.shieldFactor(5100,{x:m.state.x+70,y:m.state.y}),1);
 }
});

test("Ironwhorl · actual rates after global adjustment and independent hand slots",()=>{
 const rows=RING_TYPES.filter(d=>d.codexKey.startsWith("iq-"));
 assert.equal(rows.length,18);
 for(const def of rows){
  const table=fieldDrops("ironwhorl-quarry-01",def);
  const odds=dropOdds(table,def.level);
  for(const drop of table){
   assert.ok(Math.abs(odds.get(drop.itemTypeId)-drop.winnerChance)<1e-10,drop.itemTypeId);
  }
 }
 const hands=RING_GEAR.filter(g=>g.id.startsWith('iq-cleric-')&&g.kind)
   .map(g=>({slot:g.slot,itemTypeId:g.id}));
 assert.equal(hands.length,2);
 assert.equal(gearSets(hands,'coilguard','mage').counts.coilguard,1);
 assert.deepEqual(gearSets(hands,'coilguard','mage').bonus,{});
});
test("Spirit Wreck · actual rates after global adjustment and independent hand slots",()=>{
 const rows=RING_TYPES.filter(d=>d.codexKey.startsWith("sw-"));
 assert.equal(rows.length,18);
 for(const def of rows){
  const table=fieldDrops("spirit-wreck-01",def);
  const odds=dropOdds(table,def.level);
  for(const drop of table){
   assert.ok(Math.abs(odds.get(drop.itemTypeId)-drop.winnerChance)<1e-10,drop.itemTypeId);
  }
 }
 const hands=RING_GEAR.filter(g=>g.id.startsWith('sw-mage-')&&g.kind)
   .map(g=>({slot:g.slot,itemTypeId:g.id}));
 assert.equal(hands.length,2);
 assert.equal(gearSets(hands,'spiritguide','mage').counts.spiritguide,1);
 assert.deepEqual(gearSets(hands,'spiritguide','mage').bonus,{});
});

test("S-04 • knot cooldown, locked bell range, sideways veil and prow pull",()=>{
 const {slow,rt,host,m,hits}=simulate("sw-knot")
 assert.equal(slow.factor,.8)
 assert.equal(slow.until,hits[0].time+1200)
 assert.equal(host.knotReady.get(rt),hits[0].time+4000)
 for(const dist of [55,64,120])assert.equal(simulate("sw-bell",dist).hits.length,1)
 assert.equal(Math.max(...simulate("sw-veil",80).trail.map(p=>p.y)),952)
 const ship=simulate("sw-prow",175)
 assert.equal(ship.rt.state.x,1035)
 assert.equal(ship.hits.length,1)
 ship.host.pullToMaw('s',ship.m.state,10,'second')
 assert.equal(ship.rt.state.x,1035)
})
