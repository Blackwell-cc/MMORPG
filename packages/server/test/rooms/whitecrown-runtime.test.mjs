import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WHITECROWN_TYPES,WHITECROWN_SPECIES} from '@upclass/shared/data/whitecrown-monsters.ts';
import {WHITECROWN_GEAR,WHITECROWN_ITEMS} from '@upclass/shared/data/whitecrown-gear.ts';
import {WHITE_CROWN_BASE} from '@upclass/shared/data/whitecrown-glacier.generated.ts';
import {WHITECROWN_GROUPS,WHITECROWN_ROADS} from '@upclass/shared/data/whitecrown-groups.generated.ts';
import {WHITECROWN_CROWD_RULES} from '@upclass/shared/data/whitecrown-population.ts';
import {wildCrowdPlans} from '@upclass/shared/data/wild-crowd.ts';
import {compileCollision,isBlocked} from '@upclass/shared/rules/collision.ts';
import {openGround} from '@upclass/shared/data/field-crowd.ts';
import {roadGapOf} from '@upclass/shared/data/field-packs.ts';
import {fieldDrops} from '@upclass/shared/rules/assassin-drops.ts';
import {dropOdds} from '@upclass/shared/rules/combat.ts';
import {allowsEquipment,activeEquipment,equipmentOf} from '@upclass/shared/data/equipment.ts';
import {gearSets} from '@upclass/shared/rules/gear-sets.ts';
import {rollForestQuality} from '@upclass/shared/data/meadow-quality.ts';
import {whitecrownContact} from '@upclass/shared/rules/whitecrown.ts';
const plan=JSON.parse(fs.readFileSync(new URL('../../../../coord/whitecrown-monsters/balance.json',import.meta.url),'utf8'));
const drops=JSON.parse(fs.readFileSync(new URL('../../../../coord/whitecrown-monsters/drops.json',import.meta.url),'utf8'));
const map='whitecrown-glacier-01';

test('N-03 · 336 native spawns, roads, safe entrances, reserve and every level profile',()=>{
 const sites=wildCrowdPlans(map),world=compileCollision(WHITE_CROWN_BASE);
 const open=openGround(WHITE_CROWN_BASE,world,WHITECROWN_CROWD_RULES,WHITE_CROWN_BASE.spawn);
 const gap=roadGapOf(WHITECROWN_ROADS);
 assert.equal(sites.length,336);assert.equal(new Set(sites.map(s=>s.id)).size,336);
 assert.equal(WHITECROWN_TYPES.length,23);assert.equal(WHITECROWN_SPECIES.length,6);
 assert.deepEqual(new Set(sites.map(s=>s.def.typeId)),new Set(WHITECROWN_TYPES.map(d=>d.typeId)));
 const pack=WHITECROWN_GROUPS.filter(g=>g.kind==='pack'),pair=WHITECROWN_GROUPS.filter(g=>g.kind==='pair'),solo=WHITECROWN_GROUPS.filter(g=>g.kind==='solo');
 assert.deepEqual([pack.length,pair.length,solo.length],[38,36,115]);
 for(const s of sites){
  assert.equal(s.def.respawnMs,20000);assert.ok(open(s.home),s.id);assert.ok(!isBlocked(world,s.home.x,s.home.y,s.def.bodyRadius),s.id);
  assert.ok(((s.home.x-9789)/1537)**2+((s.home.y-5427)/960)**2>1,s.id);
  assert.ok(gap(s.home)>=0,s.id+' road');
 }
 const first=wildCrowdPlans(map);first[0].home.x+=5000;assert.deepEqual(wildCrowdPlans(map),sites);
});

test('N-03 · exact approved health shield hit EXP and final odds for all 23 levels',()=>{
 const found=new Set();
 for(const def of WHITECROWN_TYPES){
  const row=plan.rows.find(r=>'wc-'+r.key===def.codexKey&&r.level===def.level);
  assert.deepEqual([def.maxHp,def.shield.max,def.exp,def.shield.stunMs,def.shield.bonusPct],[row.hp,row.shield,row.exp,row.stunMs,row.bonusPct],def.typeId);
  assert.deepEqual(def.attackCycle[0].move.beats.map(b=>b.damage),row.parts);
  const expected=drops.profiles.find(p=>p.name===def.name&&p.level===def.level).results;
  const odds=dropOdds(fieldDrops(map,def),def.level);
  assert.equal(odds.size,expected.length);
  for(const r of expected){const id=r.id.replace(/^draft-/,'');found.add(id);assert.ok(Math.abs(odds.get(id)-r.rate)<1e-10,id)}
 }
 assert.equal(found.size,35);assert.equal(WHITECROWN_ITEMS.length,34);
});

test('N-03 · class-II-only slots, 64 mixes per class, all five grades',()=>{
 for(const role of ['lion-knight','drake-ranger']){
  const prefix=role==='lion-knight'?'wc-lion-':'wc-drake-';
  const gear=WHITECROWN_GEAR.filter(g=>g.id.startsWith(prefix)),family=role==='lion-knight'?'whitecrownlion':'whitecrowndrake';
  for(const g of gear){
   const d=equipmentOf(g.id);
   assert.ok(allowsEquipment(d,role));assert.equal(d.minLevel,g.level);
   for(const other of ['novice','warrior','mage','archer','assassin','cleric','berserker',role==='lion-knight'?'drake-ranger':'lion-knight'])assert.ok(!activeEquipment(g.slot,g.id,other),other+' '+g.id);
   const counts={};for(let i=0;i<100;i++){const q=rollForestQuality(g.id,'test',()=>(i+.5)/100);counts[q.grade]=(counts[q.grade]??0)+1;}
   assert.deepEqual(counts,{common:59,uncommon:25,rare:11,epic:3,legendary:2});
  }
  const parts=[...gear.map(g=>({slot:g.slot,itemTypeId:g.id})),{slot:'accessory-1',itemTypeId:'acc-whitecrown'}];
  for(let mask=0;mask<64;mask++){
   const worn=parts.filter((_,i)=>mask&(1<<i)),count=worn.filter(p=>p.slot!=='accessory-1').length;
   const set=gearSets(worn,family,role);assert.equal(set.counts[family],count);assert.equal(set.active,count>=3?family:null);
   assert.deepEqual(gearSets(worn,family,role==='lion-knight'?'warrior':'archer').bonus,{});
  }
 }
 const area={shape:'rect',x:0,y:0,angle:0,length:214,width:62};
 assert.equal(whitecrownContact('wc-reaper',area,{x:148,y:0},100),85);
 assert.equal(whitecrownContact('wc-reaper',area,{x:149,y:0},100),115);
 assert.equal(whitecrownContact('wc-reaper',area,{x:215,y:0},100),undefined);
});

test('N-03 · saved bag survives a SQLite reopen, exclusive equipment stays locked',async t=>{
 const {tempSaves}=await import('../persistence/temp-save.ts');
 const {rollDropQuality}=await import('@upclass/shared/data/meadow-quality.ts');
 const temp=tempSaves(t);
 let svc=temp.open({sqlite:{checkpointWorker:false}});
 const playerId=(await svc.save.loadOrCreatePlayer('whitecrown-save-probe','Probe')).playerId;
 const ids=['wc-lion-head','wc-lion-right-hand','wc-drake-body','wc-drake-left-hand','wc-loot-13','acc-whitecrown'];
 for(const id of ids){
  const quality=rollDropQuality(id,'wc-test:'+id,()=>.995);
  const [drop]=svc.loot.spawnDrops({monsterId:'save:'+id,x:10,y:10,topDamagePlayerId:playerId,now:0,drops:[{itemTypeId:id,qty:1,...(quality?{quality}:{})}]});
  const got=await svc.loot.pickup({requestId:'pick:'+id,playerId,playerX:10,playerY:10,dropId:drop.dropId,now:1});
  assert.ok(got.ok&&got.stack,id);
  if(id.startsWith('wc-lion-')||id.startsWith('wc-drake-')){
   const denied=await svc.equipment.answer({requestId:'equip:'+id,playerId,kind:'equip',level:99,role:id.startsWith('wc-lion-')?'warrior':'archer',stackId:got.stack.stackId,dead:false});
   assert.equal(denied.ok,false,id);
  }
 }
 const before=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.equal(before.length,ids.length);
 await svc.save.close();
 svc=temp.open({sqlite:{checkpointWorker:false}});
 const after=(await svc.save.getInventory(playerId)).filter(s=>ids.includes(s.itemTypeId));
 assert.deepEqual(after,before);
 assert.ok(after.filter(s=>s.itemTypeId!=='wc-loot-13').every(s=>s.quality?.grade==='legendary'));
});
