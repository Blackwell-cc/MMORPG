import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { compileCollision } from '@upclass/shared/rules/collision.ts';
import { MEADOW_01 } from '@upclass/shared/data/maps.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {PB40_TYPES,PB40_SPECIES} from '@upclass/shared/data/pb40-monsters.ts';
import {PB40_GEAR,PB40_ITEMS} from '@upclass/shared/data/pb40-gear.ts';
import {wildCrowdPlans} from '@upclass/shared/data/wild-crowd.ts';
import {fieldDrops} from '@upclass/shared/rules/assassin-drops.ts';
import {dropOdds} from '@upclass/shared/rules/combat.ts';
import {allowsEquipment,activeEquipment,equipmentOf} from '@upclass/shared/data/equipment.ts';
import {gearSets} from '@upclass/shared/rules/gear-sets.ts';
import {rollForestQuality} from '@upclass/shared/data/meadow-quality.ts';

const plan=JSON.parse(fs.readFileSync(new URL('../../../../coord/pollen-bells-44/balance.json',import.meta.url),'utf8'));
const drops=JSON.parse(fs.readFileSync(new URL('../../../../coord/pollen-bells-44/drops/plan.json',import.meta.url),'utf8'));
const map='pollen-bells-01';

test('W-05 · roster and unique homes',()=>{
 const sites=wildCrowdPlans(map);
 assert.equal(sites.length,243);
 assert.equal(new Set(sites.map(s=>s.id)).size,243);
 assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(PB40_TYPES.map(t=>t.typeId)));
 assert.equal(PB40_SPECIES.length,6);
 assert.equal(PB40_TYPES.length,15);
});
test('W-05 · exact approved health shield hit EXP and final odds for all 15 levels',()=>{
 const found=new Set();
 for(const def of PB40_TYPES){
  const row=plan.rows.find(r=>'pb40-'+r.key===def.codexKey&&r.level===def.level);
  assert.deepEqual([def.maxHp,def.shield.max,def.exp,def.shield.stunMs,def.shield.bonusPct],[row.hp,row.shield,row.exp,row.stunMs,row.bonusPct],def.typeId);
  assert.deepEqual(def.attackCycle[0].move.beats.map(b=>b.damage),row.beats);
  const expected=drops.profiles.find(p=>PB40_SPECIES[p.i].key===def.codexKey&&p.level===def.level).results;
  const table=fieldDrops(map,def);
  assert.equal(table.filter(d=>d.itemTypeId==="acc-pollen-bell").length,def.level>=40?1:0);
  const odds=dropOdds(table,def.level);
  assert.equal(odds.size,expected.length);
  for(const r of expected){const id=r.id.replace(/^draft-/,'').replace('Mage-40','mage').replace('Archer-40','archer');found.add(id);assert.ok(Math.abs(odds.get(id)-r.rate)<1e-10,id)}
 }
 assert.equal(found.size,35);assert.equal(PB40_ITEMS.length,34);
});


test('W-05 · set thresholds, classes, random options and grades',()=>{
 for(const [idx,role] of ['mage','archer'].entries()){
  const gear=PB40_GEAR.filter(g=>g.id.startsWith('pb40-'+role+'-')),family=idx?'amberspear':'mistbell';
  assert.equal(gear.length,5);
  for(const g of gear){
   assert.equal(equipmentOf(g.id).minLevel,g.level);
   for(const who of ['mage','cleric','warrior','archer','assassin','lion-knight','berserker','novice']){
    assert.equal(!!activeEquipment(g.slot,g.id,who),who===role || (who==='cleric'&&!idx&&g.slot.endsWith('hand')),who+' '+g.id);
   }
   const counts={};
   for(let i=0;i<100;i++){
    const q=rollForestQuality(g.id,'test',()=>(i+.5)/100);
    counts[q.grade]=(counts[q.grade]??0)+1;
    assert.equal(q.options.length,new Set(q.options.map(o=>o.id)).size);
   }
   assert.deepEqual(counts,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
  }
  for(let mask=0;mask<32;mask++){
   const worn=gear.filter((_,j)=>mask&(1<<j)).map(g=>({slot:g.slot,itemTypeId:g.id}));
   const count=worn.length-((mask&24)===24?1:0);
   const set=gearSets(worn,family,role);
   assert.equal(set.counts[family],count);
   assert.equal(set.active,count>=2?family:null);
   if(mask===31)assert.deepEqual(set.bonus,drops.sets[idx].total);
  }
 }
});
test('W-05 · saved bag survives a SQLite reopen, exclusive equipment stays locked',async t=>{
 const {tempSaves}=await import('../persistence/temp-save.ts');
 const {rollDropQuality}=await import('@upclass/shared/data/meadow-quality.ts');
 const temp=tempSaves(t);
 let svc=temp.open({sqlite:{checkpointWorker:false}});
 const playerId=(await svc.save.loadOrCreatePlayer('sun-stone-save-probe','Probe')).playerId;
 const ids=['pb40-archer-head','pb40-archer-right-hand','pb40-mage-body','pb40-mage-left-hand','pb40-root-0','acc-pollen-bell'];
 for(const id of ids){
  const quality=rollDropQuality(id,'wc-test:'+id,()=>.995);
  const [drop]=svc.loot.spawnDrops({monsterId:'save:'+id,x:10,y:10,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,...(quality?{quality}:{})}]});
  const got=await svc.loot.pickup({requestId:'pick:'+id,playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});
  assert.ok(got.ok&&got.stack,id);
  if(id.startsWith('pb40-archer-')||id.startsWith('pb40-mage-')){
   const denied=await svc.equipment.answer({requestId:'equip:'+id,playerId,kind:'equip',level:99,role:id.startsWith('pb40-archer-')?'warrior':'archer',stackId:got.stack.stackId,dead:false});
   assert.equal(denied.ok,false,id);
  }
 }
 const before=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.equal(before.length,ids.length);
 await svc.save.close();
 svc=temp.open({sqlite:{checkpointWorker:false}});
 const after=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.deepEqual(after,before);
 assert.ok(after.filter(s=>s.itemTypeId!=='pb40-root-0').every(s=>s.quality?.grade==='legendary'));
});

const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=PB40_TYPES.find(m=>m.codexKey===key);
  const rt={state:{x:900+d,y:900,hp:1000,level:40},growth:{noviceProfile:true}};
  const hits=[],actions=[],trail=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,exits:{isFrozen:()=>false},cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'test',broadcastAction:e=>actions.push(e),
    evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    pollenReady:{clapper:new WeakMap(),lotus:new WeakMap(),horn:new WeakMap()},emberSlowReady:new WeakMap(),emberPushReady:new WeakMap(),knotReady:new WeakMap(),prowPull:new WeakMap(),hookReady:new WeakMap(),monsterRoot:new WeakMap(),pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const m=new MonsterBrain('test',def,{x:900,y:900},host,null);
  for(let i=0;i<90;i++){
    host.now+=25;m.update(host,.025);trail.push({x:m.state.x,y:m.state.y})
    if(stepAside && actions.length && host.now>=actions[0].startedAt+275)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {m,hits,actions,trail,rt,host,root:host.monsterRoot.get(rt),slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}

test('W-05 · real server attacks, casts lock and dodge, separate hits',()=>{
 for(const m of PB40_SPECIES){
   const {hits,actions}=simulate(m.key,65);
   assert.deepEqual(hits.map(h=>h.hitIndex),m.profiles[0].parts.map((_,i)=>i),m.key);
   assert.equal(simulate(m.key,65,true).hits.length,0,m.key);
 }
 const horn=simulate('pb40-horn',145);
 assert.equal(horn.rt.state.x,1013);
 assert.equal(horn.actions[0].followup.area.radius,118);
 assert.equal(horn.actions[0].followup.resolvesAt-horn.actions[0].resolvesAt,600);
 assert.equal(simulate('pb40-shears').actions[0].followup.resolvesAt-simulate('pb40-shears').actions[0].resolvesAt,420);
 assert.equal(simulate('pb40-clapper',90).rt.state.x,1014);
 assert.equal(simulate('pb40-clapper',60).rt.state.x,960);
 const lotus=simulate('pb40-lotus',120);
 assert.equal(lotus.slow.factor,.8);
 assert.equal(lotus.slow.until-lotus.hits[0].time,1200);
 assert.equal(simulate('pb40-lotus',70).slow,undefined);
});
