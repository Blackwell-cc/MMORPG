import {wildCrowdPlans} from "@upclass/shared/data/wild-crowd.ts";
import {farmCrowdPlans} from "@upclass/shared/data/farm-crowd.ts";
import {test,type TestContext} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {randomUUID} from "node:crypto";
import {forgeStep,forgeStat,wornBonusTotals} from "@upclass/shared/data/forge.ts";
import {FORGE_L10_ORES,FORGE_L10_COMMON,forgeMaterialCount,forgeMaterialIds} from "@upclass/shared/data/forge-materials.ts";
import {FORGE_TUTORIAL_COMMON_TARGET,FORGE_TUTORIAL_ORE_TARGET,FORGE_TUTORIAL_ID as Q,FORGE_TUTORIAL_CREDIT as CREDIT,forgeTutorialEligible,forgeTutorialGear} from "@upclass/shared/data/forge-tutorial.ts";
import {ITEM,ITEM_TYPES} from "@upclass/shared/data/items.ts";
import {EXP_TO_NEXT} from "@upclass/shared/data/progression.ts";
import {gearBonusOf} from "@upclass/shared/data/training.ts";
import {mainQuestPoint,type MainQuestAction} from "@upclass/shared/data/main-quests.ts";
import {createMainQuestService} from "../../src/main-quest/main-quest-service.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {tempSaves} from "../persistence/temp-save.ts";
const jobs={warrior:"weapon.training-sword",mage:"weapon.training-staff",archer:"weapon.training-bow",assassin:"training-dagger",cleric:"weapon.training-staff"} as const;
const message=(action:MainQuestAction["action"],requestId=randomUUID()):MainQuestAction=>({requestId,questId:Q,action,objectiveKey:"forge-first"});
const service=(save:any,full=false)=>createMainQuestService(save,bagRulesOf(full?{maxBagStacks:0}:{}),{mapAvailable:()=>true});
const put=(db:DatabaseSync,id:string,stack:string,type:string,qty:number,locked=0)=>db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at,locked) VALUES(?,?,?,?,1,?)").run(stack,id,type,qty,locked);
async function seed(s:any,db:DatabaseSync,key:string,job:keyof typeof jobs){
 const id=(await s.save.loadOrCreatePlayer(key,key)).playerId;
 await s.save.applyKillReward({playerId:id,rewardId:key+"-level",expGained:EXP_TO_NEXT.slice(0,10).reduce((a,b)=>a+b,0),newLevel:10,newExp:0});
 const changed=await s.save.changeFirstClass({playerId:id,jobId:job,level:10});assert.equal(changed.ok,true);
 db.prepare("UPDATE players SET coins=1000 WHERE player_id=?").run(id);
 put(db,id,key+"-gear",jobs[job],1);return id;
}
function resources(db:DatabaseSync,id:string,key:string){put(db,id,key+"-ore",FORGE_L10_ORES[1],1);put(db,id,key+"-a",FORGE_L10_COMMON[0],3);put(db,id,key+"-b",FORGE_L10_COMMON[1],5);put(db,id,key+"-locked",FORGE_L10_COMMON[0],20,1);}
const smith=mainQuestPoint("smith");
function fixture(t:TestContext){let sql:DatabaseSync|undefined;t.after(()=>sql?.close());const saves=tempSaves(t),s=saves.open();sql=new DatabaseSync(saves.file);return {saves,s,db:sql};}
async function accept(quest:ReturnType<typeof service>,id:string){assert.equal((await quest.act(id,message("track"),"town-01",smith)).ok,true);assert.equal((await quest.act(id,message("accept"),"town-01",smith)).ok,true);}

test("G8.44 tiers, disjoint mixed pools and original risk/fee table; G8.45 the main blade adds ATK and the off-hand blade DEF (G7.140)",()=>{
 const a=forgeStep(0,jobs.warrior)!;assert.deepEqual(a.materials.map(m=>m.qty),[1,8]);
 assert.equal(forgeMaterialCount(a.materials[1]!,[{itemTypeId:FORGE_L10_COMMON[0],qty:3},{itemTypeId:FORGE_L10_COMMON[1],qty:5},{itemTypeId:FORGE_L10_COMMON[0],qty:99,locked:true}]),8);
 const seen=new Set<string>();for(const m of a.materials)for(const id of forgeMaterialIds(m)){assert.ok(ITEM_TYPES[id]);assert.equal(seen.has(id),false);seen.add(id);}
 for(let n=0;n<10;n++){const old=forgeStep(n)!,now=forgeStep(n,jobs.warrior)!;assert.deepEqual([now.chance,now.coins,now.failure,now.target],[old.chance,old.coins,old.failure,old.target]);}
 assert.deepEqual(forgeStep(0,ITEM.leatherCap),forgeStep(0),"outside Lv10–14 retains legacy materials");
 for(const [job,id]of Object.entries(jobs)){assert.equal(forgeTutorialEligible(10,job),true);assert.equal(forgeTutorialEligible(9,job),false);assert.equal(forgeTutorialGear(id,job),true);}
 assert.equal(forgeTutorialEligible(50,"novice"),false);assert.equal(forgeTutorialGear(jobs.warrior,"mage"),false);
 for(const [id,stat,other] of [["training-dagger","atk","def"],["training-dagger-off","def","atk"]] as const){assert.equal(forgeStat(id)!.stat,stat);const base=wornBonusTotals([{itemTypeId:id}]),plus=wornBonusTotals([{itemTypeId:id,forgeLevel:3}]);assert.equal(plus[stat]-base[stat],3);assert.equal(plus[other],base[other]);}
 for(const id of Object.keys(ITEM_TYPES)){const stat=forgeStat(id);if(stat)assert.equal(stat.base,gearBonusOf(id)?.[stat.stat]??0,id+" preview matches shared gear table");}
});

test("G10.80 all five classes: actual forge spends mixed unlocked materials, grants durable credit once and reward once",async t=>{
 const fixtureData=fixture(t),{saves,db}=fixtureData;let s=fixtureData.s;
 for(const job of Object.keys(jobs) as (keyof typeof jobs)[]){
  const id=await seed(s,db,job,job);resources(db,id,job);let quest=service(s.save);
  const before=await s.save.getInventory(id);await accept(quest,id);assert.deepEqual(await s.save.getInventory(id),before,"accept never gives starter supplies");
  assert.equal((await quest.view(id)).objective?.target.id,"smith");
  assert.equal(await quest.forging(id),true,"material counts are refreshed while the lesson is open");
  assert.equal((await quest.act(id,message("interact"),"town-01",smith)).reason,"use-forge","client confirmation cannot forge");
  assert.equal((await quest.act(id,message("submit"),"town-01",smith)).ok,false);
  const msg={requestId:job+"-paid",stackId:job+"-gear",level:0,npcId:"smith" as const};
  const [one,two]=await Promise.all([s.save.commitForge(id,msg),s.save.commitForge(id,msg)]);assert.deepEqual(one,two);assert.ok(one.ok&&one.success&&one.after===1);
  const bag=await s.save.getInventory(id);assert.equal(bag.find(x=>x.itemTypeId===ITEM.coin)?.qty,950);assert.equal(bag.find(x=>x.stackId===job+"-locked")?.qty,20);
  assert.equal(forgeMaterialCount(forgeStep(0,jobs[job])!.materials[0]!,bag),0);assert.equal(forgeMaterialCount(forgeStep(0,jobs[job])!.materials[1]!,bag),0);
  assert.equal((await quest.view(id)).status,"ready");await s.save.close();s=saves.open();quest=service(s.save);
  assert.deepEqual(await s.save.commitForge(id,msg),one);assert.deepEqual(await s.save.getInventory(id),bag);assert.equal((await quest.view(id)).status,"ready");
  const beforeGrowth=await s.save.tutorialProgress(id);
  assert.equal((await service(s.save,true).act(id,message("submit"),"town-01",smith)).reason,"bag-full");assert.equal((await quest.view(id)).status,"ready");assert.deepEqual(await s.save.getInventory(id),bag);
  const answers=await Promise.all([quest.act(id,message("submit"),"town-01",smith),quest.act(id,message("submit"),"town-01",smith)]);assert.ok(answers.every(a=>a.ok));assert.equal(answers.filter(a=>!a.repeated).length,1);
  const after=await s.save.getInventory(id);assert.equal(after.find(x=>x.itemTypeId===ITEM.coin)?.qty,1010);assert.ok((await quest.view(id)).completedQuestIds?.includes(Q));
  assert.equal((await s.save.tutorialProgress(id)).exp-beforeGrowth.exp,300);
  assert.equal(await quest.forging(id),false,"picking up items no longer resends the quest box after the lesson");
  assert.equal((await quest.act(id,message("submit"),"meadow-01",{x:0,y:0})).repeated,true);assert.deepEqual(await s.save.getInventory(id),after);
 }
});

test("G10.80 wrong class/level, far and missing resources cannot progress; credit failure rolls back paid forge and its receipt",async t=>{
 const {s,db}=fixture(t);
 const novice=(await s.save.loadOrCreatePlayer("novice","Novice")).playerId,quest=service(s.save);assert.equal((await quest.act(novice,message("track"),"town-01",smith)).ok,false);
 const id=await seed(s,db,"rollback","warrior");assert.equal((await quest.act(id,message("track"),"town-01",smith)).ok,true);
 assert.equal((await quest.act(id,message("accept"),"town-01",{x:0,y:0})).reason,"too-far");await accept(quest,id);
 const msg={requestId:"rolled-back",stackId:"rollback-gear",level:0,npcId:"smith" as const};const empty=await s.save.getInventory(id);
 assert.equal((await s.save.commitForge(id,msg)).ok,false);assert.deepEqual(await s.save.getInventory(id),empty);assert.equal((await quest.view(id)).status,"active");
 resources(db,id,"rollback");const before=await s.save.getInventory(id);
 db.exec("CREATE TRIGGER reject_forge_credit BEFORE INSERT ON quest_events WHEN NEW.quest_id='"+CREDIT+"' BEGIN SELECT RAISE(ABORT,'credit failure'); END");
 await assert.rejects(()=>s.save.commitForge(id,msg),/credit failure/);assert.deepEqual(await s.save.getInventory(id),before);
 assert.equal(db.prepare("SELECT 1 FROM forge_requests WHERE request_id=?").get(msg.requestId),undefined);assert.equal((await quest.view(id)).status,"active");
 db.exec("DROP TRIGGER reject_forge_credit");assert.ok((await s.save.commitForge(id,msg)).ok);assert.equal((await quest.view(id)).status,"ready");
});

test("G10.80 existing upgraded gear can be reviewed at Bron; removed or incompatible gear never counts",async t=>{
 const {s,db}=fixture(t);
 const id=await seed(s,db,"review","mage"),quest=service(s.save);db.prepare("INSERT INTO forge_levels(stack_id,level) VALUES(?,1)").run("review-gear");await accept(quest,id);
 assert.equal((await quest.view(id)).forgePreparation?.reviewExisting,true);
 assert.equal((await quest.act(id,message("interact"),"town-01",{x:0,y:0})).reason,"too-far");
 db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("review-gear");assert.equal(await s.save.reviewForgeTutorial?.(id),false);
 put(db,id,"wrong-sword",jobs.warrior,1);db.prepare("INSERT INTO forge_levels VALUES('wrong-sword',3)").run();assert.equal(await s.save.reviewForgeTutorial?.(id),false);
 put(db,id,"review-staff",jobs.mage,1);db.prepare("INSERT INTO forge_levels VALUES('review-staff',2)").run();const before=await s.save.getInventory(id);
 assert.equal((await quest.act(id,message("interact"),"town-01",smith)).ok,true);assert.deepEqual(await s.save.getInventory(id),before);assert.equal((await quest.view(id)).status,"ready");
});

test("G10.81 forge lesson guides to an existing solo Lv10 spawn without changing the main hunt",async t=>{
 const {s,db}=fixture(t),id=await seed(s,db,"solo-guide","warrior"),quest=service(s.save);
 put(db,id,"solo-guide-ore",FORGE_L10_ORES[0],1);await accept(quest,id);
 assert.deepEqual((await quest.view(id)).objective?.target,FORGE_TUTORIAL_COMMON_TARGET);
 const sites=farmCrowdPlans(FORGE_TUTORIAL_COMMON_TARGET.mapId),site=sites.find(p=>p.id==="hollow.thorn-chestnut.10-l122");
 assert.ok(site);assert.deepEqual(site.home,{x:FORGE_TUTORIAL_COMMON_TARGET.x,y:FORGE_TUTORIAL_COMMON_TARGET.y});
 assert.ok(sites.filter(p=>p.id!==site.id).every(p=>Math.hypot(p.home.x-site.home.x,p.home.y-site.home.y)>300),"no neighbouring pack within 300px");
 await s.save.close();
});

test("G10.82 ore guide names a real Lv10 solo source away from the cave entrance",async t=>{
 const {s,db}=fixture(t),id=await seed(s,db,"ore-guide","warrior"),quest=service(s.save);await accept(quest,id);
 assert.deepEqual((await quest.view(id)).objective?.target,FORGE_TUTORIAL_ORE_TARGET);
 const site=wildCrowdPlans(FORGE_TUTORIAL_ORE_TARGET.mapId).find(p=>p.id==="hollow.cave-moss-scarab.10-l12");assert.ok(site);
 assert.deepEqual(site.home,{x:FORGE_TUTORIAL_ORE_TARGET.x,y:FORGE_TUTORIAL_ORE_TARGET.y});assert.ok(Math.hypot(site.home.x-591,site.home.y-1581)>600);await s.save.close();
});
