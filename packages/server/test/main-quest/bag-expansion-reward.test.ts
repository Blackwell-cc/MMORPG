import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {randomUUID} from "node:crypto";
import {MAIN_QUEST_DATA} from "@upclass/shared/data/main-quests.ts";
import {mainQuestReward} from "@upclass/shared/data/quest-pace.ts";
import {ITEM,isCharacterBound} from "@upclass/shared/data/items.ts";
import {createMainQuestService} from "../../src/main-quest/main-quest-service.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {tempSaves} from "../persistence/temp-save.ts";

test("G10.93 chapter 12 grants one bound bag expansion per character, including retries and restart",async t=>{
  const quest=MAIN_QUEST_DATA.find(q=>q.id==="main-return-12")!;
  assert.deepEqual(quest.recommendedLevel,[15,17]);
  assert.equal(quest.replayable,false);
  assert.ok(isCharacterBound(ITEM.bagExpansion));
  assert.deepEqual(mainQuestReward(quest).items.filter(i=>i.itemTypeId===ITEM.bagExpansion),[{itemTypeId:ITEM.bagExpansion,qty:1}]);
  assert.equal(MAIN_QUEST_DATA.filter(q=>mainQuestReward(q).items.some(i=>i.itemTypeId===ITEM.bagExpansion)).length,1);
  const fixture=tempSaves(t);
  let services=fixture.open({sqlite:{checkpointWorker:false}});
  let service=createMainQuestService(services.save,bagRulesOf(),{mapAvailable:()=>true});
  async function seed(name:string,completed=false){
    const id=(await services.save.loadOrCreatePlayer(name,name)).playerId;
    const db=new DatabaseSync(fixture.file);
    try{db.prepare("UPDATE players SET level=15,job_id='warrior' WHERE player_id=?").run(id);}finally{db.close();}
    for(const [questId,goal] of [["guild-journey",3],...MAIN_QUEST_DATA.filter(q=>q.episode<12&&!("lane" in q)).map(q=>[q.id,2]),...(completed?[[quest.id,2]]:[])] as [string,number][]){
      for(let n=0;n<goal;n++)await services.save.advanceQuest({playerId:id,questId,goal,eventId:"seed-"+n});
    }
    return id;
  }
  const quantity=async(id:string)=>(await services.save.getInventory(id)).filter(i=>i.itemTypeId===ITEM.bagExpansion).reduce((sum,i)=>sum+i.qty,0);
  const id=await seed("new-adventurer");
  const previous=await seed("old-adventurer",true);
  let view=await service.view(id);
  assert.equal(view.questId,quest.id);
  assert.equal(view.status,"available");
  assert.equal((await service.act(id,{requestId:randomUUID(),questId:quest.id,action:"accept"},view.npc.mapId,view.npc)).ok,true);
  view=await service.view(id);
  const hunt=quest.objectives.find(o=>o.kind==="kill")!;
  if(typeof hunt.target==="string")throw Error("Expected kill target");
  for(let n=0;n<view.objective!.goal;n++)await service.kill(id,{key:"hunt-"+n,typeId:hunt.target.typeId,level:hunt.target.minLevel,mapId:hunt.target.mapId});
  view=await service.view(id);
  const point=view.objective!.target;
  assert.equal((await service.act(id,{requestId:randomUUID(),questId:quest.id,action:"interact",objectiveKey:view.objective!.key},point.mapId,point,true)).ok,true);
  view=await service.view(id);
  assert.equal(view.status,"ready");
  const submit={requestId:randomUUID(),questId:quest.id,action:"submit" as const};
  const full=createMainQuestService(services.save,bagRulesOf({maxBagStacks:0}),{mapAvailable:()=>true});
  assert.equal((await full.act(id,submit,view.npc.mapId,view.npc)).reason,"bag-full");
  assert.equal(await quantity(id),0);
  const results=await Promise.all([service.act(id,submit,view.npc.mapId,view.npc),service.act(id,{...submit,requestId:randomUUID()},view.npc.mapId,view.npc)]);
  assert.ok(results.every(r=>r.ok));
  assert.equal(await quantity(id),1);
  assert.equal((await service.act(previous,{...submit,requestId:randomUUID()},view.npc.mapId,view.npc)).repeated,true);
  assert.equal(await quantity(previous),0);
  assert.equal(services.save.capacity!(id).bagSlots,150);
  const use={requestId:randomUUID(),playerId:id,itemTypeId:ITEM.bagExpansion,healed:0,hpAfter:100,readyAt:0};
  assert.equal(typeof await services.items.use(use),"object");
  assert.equal(services.save.capacity!(id).bagSlots,155);
  assert.equal(await quantity(id),0);
  await services.save.close();
  services=fixture.open({sqlite:{checkpointWorker:false}});
  service=createMainQuestService(services.save,bagRulesOf(),{mapAvailable:()=>true});
  assert.equal((await service.act(id,{...submit,requestId:randomUUID()},view.npc.mapId,view.npc)).repeated,true);
  assert.equal(await quantity(id),0);
  assert.equal(services.save.capacity!(id).bagSlots,155);
});
