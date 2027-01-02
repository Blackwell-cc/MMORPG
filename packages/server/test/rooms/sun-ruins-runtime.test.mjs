import { MonsterBrain } from '../../src/rooms/monsters.ts';
import { BaseFieldRoom } from '../../src/rooms/FieldRoom.ts';
import { compileCollision } from '@upclass/shared/rules/collision.ts';
import { MEADOW_01 } from '@upclass/shared/data/maps.ts';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SUN_TYPES,SUN_SPECIES} from '@upclass/shared/data/sun-monsters.ts';
import {SUN_GEAR,SUN_ITEMS} from '@upclass/shared/data/sun-gear.ts';
import {wildCrowdPlans} from '@upclass/shared/data/wild-crowd.ts';
import {fieldDrops} from '@upclass/shared/rules/assassin-drops.ts';
import {dropOdds} from '@upclass/shared/rules/combat.ts';
import {allowsEquipment,activeEquipment,equipmentOf} from '@upclass/shared/data/equipment.ts';
import {gearSets} from '@upclass/shared/rules/gear-sets.ts';
import {rollForestQuality} from '@upclass/shared/data/meadow-quality.ts';

const plan=JSON.parse(fs.readFileSync(new URL('../../../../coord/sun-ruins-52/balance.json',import.meta.url),'utf8'));
const drops=JSON.parse(fs.readFileSync(new URL('../../../../coord/sun-ruins-52/drops/plan.json',import.meta.url),'utf8'));
const map='sun-ruins-01';

test('W-02 · roster and unique homes',()=>{
 const sites=wildCrowdPlans(map);
 assert.equal(sites.length,246);
 assert.equal(new Set(sites.map(s=>s.id)).size,246);
 assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(SUN_TYPES.map(t=>t.typeId)));
 assert.equal(SUN_SPECIES.length,6);
 assert.equal(SUN_TYPES.length,18);
});
test('W-02 · exact approved health shield hit EXP and final odds for all 18 levels',()=>{
 const found=new Set();
 for(const def of SUN_TYPES){
  const row=plan.rows.find(r=>'sr-'+r.key===def.codexKey&&r.level===def.level);
  assert.deepEqual([def.maxHp,def.shield.max,def.exp,def.shield.stunMs,def.shield.bonusPct],[row.hp,row.shield,row.exp,row.stunMs,row.bonusPct],def.typeId);
  assert.deepEqual(def.attackCycle[0].move.beats.map(b=>b.damage),row.beats);
  const expected=drops.profiles.find(p=>SUN_SPECIES[p.i].key===def.codexKey&&p.level===def.level).results;
  const odds=dropOdds(fieldDrops(map,def),def.level);
  assert.equal(odds.size,expected.length);
  for(const r of expected){const id=r.id.replace(/^draft-/,'');found.add(id);assert.ok(Math.abs(odds.get(id)-r.rate)<1e-10,id)}
 }
 assert.equal(found.size,35);assert.equal(SUN_ITEMS.length,34);
});


test('W-02 · set thresholds, classes, random options and grades',()=>{
 for(const [idx,role] of ['mage','lion-knight'].entries()){
  const gear=SUN_GEAR.filter(g=>g.level===45+5*idx),family=idx?'solarlion':'solarscribe';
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
   const count=worn.length-(!idx&&(mask&24)===24?1:0);
   const set=gearSets(worn,family,role);
   assert.equal(set.counts[family],count);
   assert.equal(set.active,count>=3?family:null);
   // (G7.225) the mage set counts the sun ring as its fifth piece
   if(mask===31)assert.deepEqual(gearSets(idx?worn:[...worn,{slot:'accessory-1',itemTypeId:'acc-sun-stone'}],family,role).bonus,drops.sets[idx].total);
  }
 }
});
test('W-02 · saved bag survives a SQLite reopen, exclusive equipment stays locked',async t=>{
 const {tempSaves}=await import('../persistence/temp-save.ts');
 const {rollDropQuality}=await import('@upclass/shared/data/meadow-quality.ts');
 const temp=tempSaves(t);
 let svc=temp.open({sqlite:{checkpointWorker:false}});
 const playerId=(await svc.save.loadOrCreatePlayer('sun-stone-save-probe','Probe')).playerId;
 const ids=['sr-50-head','sr-50-right-hand','sr-45-body','sr-45-left-hand','sr-vine-0','acc-sun-stone'];
 for(const id of ids){
  const quality=rollDropQuality(id,'wc-test:'+id,()=>.995);
  const [drop]=svc.loot.spawnDrops({monsterId:'save:'+id,x:10,y:10,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,...(quality?{quality}:{})}]});
  const got=await svc.loot.pickup({requestId:'pick:'+id,playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});
  assert.ok(got.ok&&got.stack,id);
  if(id.startsWith('sr-50-')||id.startsWith('sr-45-')){
   const denied=await svc.equipment.answer({requestId:'equip:'+id,playerId,kind:'equip',level:99,role:id.startsWith('sr-50-')?'warrior':'archer',stackId:got.stack.stackId,dead:false});
   assert.equal(denied.ok,false,id);
  }
 }
 const before=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.equal(before.length,ids.length);
 await svc.save.close();
 svc=temp.open({sqlite:{checkpointWorker:false}});
 const after=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.deepEqual(after,before);
 assert.ok(after.filter(s=>s.itemTypeId!=='sr-vine-0').every(s=>s.quality?.grade==='legendary'));
});

const collision=compileCollision({...MEADOW_01,props:[]});
function simulate(key,d=60,stepAside=false){
  const def=SUN_TYPES.find(m=>m.codexKey===key);
  const rt={state:{x:900+d,y:900,hp:1000,level:40},growth:{noviceProfile:true}};
  const hits=[],actions=[],trail=[];
  const host=Object.assign(Object.create(BaseFieldRoom.prototype),{
    now:1000,exits:{isFrozen:()=>false},cfg:{collision,sight:collision},rng:()=>.5,
    targetablePlayer:()=>rt.state,targetablePlayers:()=>[['s',rt.state]],sessionOfPlayer:()=>null,
    runtimes:new Map([['s',rt]]),isHittablePlayer:()=>true,newActionId:()=>'test',broadcastAction:e=>actions.push(e),
    evades:()=>false,defend:(_,amount)=>({amount,absorbed:0}),sendPlayerHit:(_,__,___,____,hit)=>hits.push({...hit,time:host.now}),
    emberSlowReady:new WeakMap(),emberPushReady:new WeakMap(),knotReady:new WeakMap(),prowPull:new WeakMap(),hookReady:new WeakMap(),monsterRoot:new WeakMap(),pinchedUntil:new WeakMap(),grovePush:new WeakMap(),monsterSlow:new WeakMap()
  });
  const m=new MonsterBrain('test',def,{x:900,y:900},host,null);
  for(let i=0;i<90;i++){
    host.now+=25;m.update(host,.025);trail.push({x:m.state.x,y:m.state.y})
    if(stepAside && actions.length)rt.state.y=1140;
  }
  assert.equal(actions.length,1,key);
  return {m,hits,actions,trail,rt,host,root:host.monsterRoot.get(rt),slow:host.monsterSlow.get(rt),pin:host.pinchedUntil.get(rt),push:host.grovePush.get(rt)};
}

test('W-02 · real server attacks, casts lock and dodge, separate hits',()=>{
 for(const m of SUN_SPECIES){
   const {hits,actions}=simulate(m.key,65);
   assert.deepEqual(hits.map(h=>h.hitIndex),m.profiles[0].parts.map((_,i)=>i),m.key);
   assert.equal(simulate(m.key,65,true).hits.length,0,m.key);
   if(m.key==='sr-column')assert.equal(actions[0].area.spread,100*Math.PI/180);
   if(m.key==='sr-dial'){
     assert.equal(actions[0].followup.resolvesAt-actions[0].resolvesAt,480);
     assert.equal(actions[0].area.angle-actions[0].followup.area.angle,70*Math.PI/180);
   }
 }
 const {rt,actions}=simulate('sr-codex',145);
 assert.equal(rt.state.x,1007);
 assert.equal(actions[0].followup.area.length,115);
 assert.equal(actions[0].followup.resolvesAt-actions[0].resolvesAt,520);
 const vine=simulate('sr-vine',132);
 assert.equal(vine.slow.factor,.82);
 assert.equal(vine.slow.until-vine.hits[0].time,1300);
 assert.equal(simulate('sr-vine',100).slow,undefined);
 const lotus=simulate('sr-lotus',73);
 assert.ok(Math.abs(lotus.trail[47].y-962)<.1);
 const rush=simulate('sr-seal',170);
 assert.ok(Math.abs(rush.trail[4].x-900-144*1.65*.1)<.01);
});
