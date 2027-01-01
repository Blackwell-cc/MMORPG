import {ITEM} from "@upclass/shared/data/items.ts";
import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {tempSaves} from "../persistence/temp-save.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {MAIN_QUEST_DATA,MAIN_QUEST_SITES,MAIN_QUEST_POINTS} from "@upclass/shared/data/main-quests.ts";
import {meadowVariants} from "@upclass/shared/data/meadow-levels.ts";
async function seed(s:any,key="one"){
 const id=(await s.save.loadOrCreatePlayer(key,"A")).playerId;
 for(let i=0;i<3;i++)await s.save.commitQuestStep({playerId:id,questId:"guild-journey",goal:3,expectProgress:i,eventId:"seed"+i,bagRules:bagRulesOf()});
 return id;
}
const request=(questId:string,action:"accept"|"interact"|"submit")=>({requestId:crypto.randomUUID(),questId,action});
async function finishObjectives(s:any,id:string){
 while(true){const v=await s.mainQuest.view(id);if(v.status!=="active")break;
 const o=v.objective;
 if(o.key==="hunt"){const def:any=MAIN_QUEST_DATA.find(q=>q.id===v.questId)!.objectives[0]!;
 for(let n=0;n<o.goal;n++)await s.mainQuest.kill(id,{key:v.questId+"-"+n,typeId:def.target.typeId,level:def.target.minLevel,mapId:"meadow-01"});
 }else assert.equal((await s.mainQuest.act(id,{...request(v.questId,"interact"),objectiveKey:o.key},o.target.mapId,o.target,true)).ok,true);
 }
}
test("episodes 2–6 persist ordered objectives, reject wrong credit and pay once across restart/two players",async t=>{
 const db=tempSaves(t);let s=db.open(),id=await seed(s);
 const other=(await s.save.loadOrCreatePlayer("other","B")).playerId;
 assert.equal((await s.mainQuest!.view(other)).status,"locked");
 for(const q of MAIN_QUEST_DATA.filter(q=>q.episode<=6)){
 let v=await s.mainQuest!.view(id);assert.equal(v.questId,q.id);assert.equal(v.status,"available");
 const target:any=q.objectives[0]!.target;
 await s.mainQuest!.kill(id,{key:"before",typeId:target.typeId,level:target.minLevel,mapId:"meadow-01"});
 assert.equal((await s.mainQuest!.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).ok,false);
 assert.equal((await s.mainQuest!.act(id,request(q.id,"accept"),"wrong",v.npc)).ok,false);
 assert.equal((await s.mainQuest!.act(id,request(q.id,"accept"),v.npc.mapId,v.npc)).ok,true);
 await s.save.close();s=db.open();v=await s.mainQuest!.view(id);assert.equal(v.objective!.progress,0);
 for(const e of [
 {typeId:"slime.leaf",level:target.minLevel,mapId:"meadow-01"},
 {typeId:target.typeId,level:target.minLevel-1,mapId:"meadow-01"},
 {typeId:target.typeId,level:target.maxLevel+1,mapId:"meadow-01"},
 {typeId:target.typeId,level:target.minLevel,mapId:"town-01"}]){
 await s.mainQuest!.kill(id,{key:JSON.stringify(e),...e});assert.equal((await s.mainQuest!.view(id)).objective!.progress,0);}
 await s.mainQuest!.kill(id,{key:q.id+"-0",typeId:target.typeId,level:target.minLevel,mapId:"meadow-01"});
 await s.mainQuest!.kill(id,{key:q.id+"-0",typeId:target.typeId,level:target.minLevel,mapId:"meadow-01"});
 assert.equal((await s.mainQuest!.view(id)).objective!.progress,1);
 await finishObjectives(s,id);v=await s.mainQuest!.view(id);assert.equal(v.status,"ready");
 const before=await s.save.getInventory(id);
 const results=await Promise.all([s.mainQuest!.act(id,request(q.id,"submit"),v.npc.mapId,v.npc),s.mainQuest!.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)]);
 assert.ok(results.every(r=>r.ok));assert.equal(results.filter(r=>!r.repeated).length,1);
 const after=await s.save.getInventory(id);assert.notDeepEqual(after,before);
 await s.save.close();s=db.open();assert.equal((await s.mainQuest!.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).ok,true);
 assert.deepEqual(await s.save.getInventory(id),after);
 }
 assert.equal((await s.mainQuest!.view(id)).status,"complete");
 const progress=await s.tutorial.progress(id);assert.equal(progress.level,8);assert.equal(progress.exp,160); // (G10.86) 3750 Base EXP without simulated kill rewards: 3590 to Lv 8, 160 left · the hunting between the chapters gives the rest of Lv 10
 const qty=(type:string)=>(s.save.getInventory(id)).then(b=>b.filter(x=>x.itemTypeId===type).reduce((n,x)=>n+x.qty,0));
 assert.equal(await qty(ITEM.coin),120);

 assert.equal(await qty("potion.hp-s"),10);assert.deepEqual([progress.jobLevel,progress.jobExp],[8,15]); // (G10.86) 1875 Job EXP: 1860 to Job 8, 15 left
 assert.equal((await s.mainQuest!.view(other)).status,"locked");
});
test("quest Job EXP of a class character counts on the class Job table (G4.27)",async t=>{
 const s=tempSaves(t).open(),id=await seed(s);
 await s.save.applyKillReward({rewardId:"to10",playerId:id,expGained:4240,newLevel:10,newExp:0});
 assert.equal((await s.save.changeFirstClass!({playerId:id,jobId:"warrior",level:10})).ok,true);
 for(const q of MAIN_QUEST_DATA.filter(q=>q.episode<=6)){
 let v=await s.mainQuest!.view(id);assert.equal((await s.mainQuest!.act(id,request(q.id,"accept"),v.npc.mapId,v.npc)).ok,true);
 await finishObjectives(s,id);v=await s.mainQuest!.view(id);
 assert.equal((await s.mainQuest!.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)).ok,true);
 }
 const g=await s.save.loadGrowth(id);
 // (G10.86) 1875 Job EXP in all: the class needs 175+310+485+625 for Job 5, 280 left. The trainee table would give a higher Job.
 assert.deepEqual([g.jobId,g.jobLevel,g.jobExp],["warrior",5,280]);
});
test("reward failure rolls back progress and all grants before retry",async t=>{
 const db=tempSaves(t),s=db.open(),id=await seed(s),v=await s.mainQuest!.view(id);
 await s.mainQuest!.act(id,request(v.questId,"accept"),v.npc.mapId,v.npc);await finishObjectives(s,id);
 const sql=new DatabaseSync(db.file);
 sql.exec("CREATE TRIGGER deny_main_reward BEFORE INSERT ON item_stacks WHEN NEW.item_type_id='potion.hp-s' BEGIN SELECT RAISE(ABORT,'injected main reward'); END");
 const bag=await s.save.getInventory(id),growth=await s.tutorial.progress(id);
 await assert.rejects(()=>s.mainQuest!.act(id,request(v.questId,"submit"),v.npc.mapId,v.npc),/injected main reward/);
 assert.equal((await s.mainQuest!.view(id)).status,"ready");assert.deepEqual(await s.save.getInventory(id),bag);assert.deepEqual(await s.tutorial.progress(id),growth);
 sql.exec("DROP TRIGGER deny_main_reward");sql.close();
 assert.equal((await s.mainQuest!.act(id,request(v.questId,"submit"),v.npc.mapId,v.npc)).ok,true);
});
test("runtime level band profiles cover all 32 sites without altering shared base definitions",()=>{
 const variants=meadowVariants();assert.equal(variants.length,32);
 for(const site of MAIN_QUEST_SITES){const m=variants.find(m=>m.id==="band-"+site.id)!;assert.equal(m.def.level,site.level);assert.equal(m.home.x,site.x);assert.ok(m.def.maxHp>0);assert.ok(m.def.shield!.max>0);}
 for(const p of Object.values(MAIN_QUEST_POINTS))assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));
});

test('full bag leaves reward and progress untouched; reopen with capacity then grant once',async t=>{
 const db=tempSaves(t);let s=db.open({loot:{maxBagStacks:0}});const id=await seed(s),v=await s.mainQuest!.view(id);
 await s.mainQuest!.act(id,request(v.questId,'accept'),v.npc.mapId,v.npc);await finishObjectives(s,id);
 const bag=await s.save.getInventory(id),growth=await s.tutorial.progress(id);
 assert.deepEqual(await s.mainQuest!.act(id,request(v.questId,'submit'),v.npc.mapId,v.npc),{ok:false,reason:'bag-full'});
 assert.equal((await s.mainQuest!.view(id)).status,'ready');assert.deepEqual(await s.save.getInventory(id),bag);assert.deepEqual(await s.tutorial.progress(id),growth);
 await s.save.close();s=db.open();
 assert.equal((await s.mainQuest!.act(id,request(v.questId,'submit'),v.npc.mapId,v.npc)).ok,true);
 const paid=await s.save.getInventory(id);await s.mainQuest!.act(id,request(v.questId,'submit'),v.npc.mapId,v.npc);assert.deepEqual(await s.save.getInventory(id),paid);
});

test('delayed inspect retry cannot complete the next point without another confirmation',async t=>{
 const db=tempSaves(t),s=db.open(),id=await seed(s);
 for(const q of MAIN_QUEST_DATA.slice(0,2)){const v=await s.mainQuest!.view(id);await s.mainQuest!.act(id,request(q.id,'accept'),v.npc.mapId,v.npc);await finishObjectives(s,id);await s.mainQuest!.act(id,request(q.id,'submit'),v.npc.mapId,v.npc);}
 let v=await s.mainQuest!.view(id);await s.mainQuest!.act(id,request(v.questId,'accept'),v.npc.mapId,v.npc);
 const q:any=MAIN_QUEST_DATA[2];for(let i=0;i<6;i++)await s.mainQuest!.kill(id,{key:'crab'+i,typeId:q.objectives[0].target.typeId,level:6,mapId:'meadow-01'});
 v=await s.mainQuest!.view(id);const o=v.objective!,r={...request(v.questId,'interact'),objectiveKey:o.key};
 assert.equal((await s.mainQuest!.act(id,r,o.target.mapId,o.target,true)).ok,true);
 const next=await s.mainQuest!.view(id);assert.notEqual(next.objective!.key,o.key);
 assert.equal((await s.mainQuest!.act(id,r,next.objective!.target.mapId,next.objective!.target)).repeated,true);
 assert.deepEqual(await s.mainQuest!.view(id),next);
});

test('accept and submit use their respective NPC points at range boundary',async t=>{
 const s=tempSaves(t).open(),id=await seed(s),v=await s.mainQuest!.view(id);assert.equal(v.npc.id,MAIN_QUEST_DATA[0]!.acceptor);
 const edge={x:v.npc.x-130,y:v.npc.y};assert.equal((await s.mainQuest!.act(id,request(v.questId,'accept'),v.npc.mapId,edge)).ok,true);
 await finishObjectives(s,id);const ready=await s.mainQuest!.view(id);assert.equal(ready.npc.id,MAIN_QUEST_DATA[0]!.submitTo);
 assert.equal((await s.mainQuest!.act(id,request(v.questId,'submit'),ready.npc.mapId,{x:ready.npc.x+130,y:ready.npc.y})).ok,true);
});

test('restart after every kill, inspection and milestone preserves all five episodes',async t=>{
 const db=tempSaves(t);let s=db.open();const id=await seed(s);
 async function restart(){const before=await s.mainQuest!.view(id);await s.save.close();s=db.open();assert.deepEqual(await s.mainQuest!.view(id),before);}
 for(const q of MAIN_QUEST_DATA.filter(q=>q.episode<=6)){
  const initial=await s.mainQuest!.view(id);await s.mainQuest!.act(id,request(q.id,'accept'),initial.npc.mapId,initial.npc);await restart();
  while(true){const v=await s.mainQuest!.view(id);if(v.status!=='active')break;const o=v.objective!;
   if(o.key==='hunt'){const target=q.objectives[0]!.target as any;await s.mainQuest!.kill(id,{key:q.id+'-restart-'+o.progress,typeId:target.typeId,level:target.minLevel,mapId:target.mapId});}
   else{assert.equal((await s.mainQuest!.act(id,{...request(q.id,'interact'),objectiveKey:o.key},o.target.mapId,{x:o.target.x+141,y:o.target.y})).ok,false);await s.mainQuest!.act(id,{...request(q.id,'interact'),objectiveKey:o.key},o.target.mapId,o.target,true);}
   await restart();
  }
  const ready=await s.mainQuest!.view(id);await s.mainQuest!.act(id,request(q.id,'submit'),ready.npc.mapId,ready.npc);await restart();
 }
 assert.equal((await s.mainQuest!.view(id)).status,'complete');
});
