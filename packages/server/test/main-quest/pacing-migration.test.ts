import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {tempSaves} from "../persistence/temp-save.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {MAIN_QUEST_DATA} from "@upclass/shared/data/main-quests.ts";
const q=MAIN_QUEST_DATA[0]!,town='town-01',field='meadow-01';
const req=(questId:string,action:'accept'|'submit')=>({requestId:crypto.randomUUID(),questId,action});
async function legacy(s:any,n:number,first=false,milestone=1){const id=(await s.save.loadOrCreatePlayer(crypto.randomUUID(),'A')).playerId;
 const quest=first?'guild-journey':q.id;
 for(let i=0;i<(first?milestone:3);i++)await s.save.advanceQuest({playerId:id,questId:'guild-journey',goal:3,eventId:'seed'+i});
 if(!first)await s.save.commitQuestStep({playerId:id,questId:quest,expectProgress:0,goal:2,eventId:'accept',bagRules:bagRulesOf()});
 for(let i=0;i<n;i++)await s.save.advanceQuest({playerId:id,questId:first?'guild-journey.defeats':q.id+'.hunt',goal:first?3:5,eventId:first?'kill:old'+i+'#0':'old'+i});return id;}
const kill={typeId:(q.objectives[0].target as any).typeId,level:3,mapId:field};
test('old unfinished main hunting keeps credits and expands persisted cap across restart; old passed hunting stays passed',async t=>{
 const db=tempSaves(t);let s=db.open();const unfinished=await legacy(s,4),passed=await legacy(s,5);
 let v=await s.mainQuest!.view(unfinished);assert.deepEqual([v.objective!.key,v.objective!.progress,v.objective!.goal],['hunt',4,10]);
 assert.notEqual((await s.mainQuest!.view(passed)).objective!.key,'hunt');
 await s.save.close();s=db.open();await s.mainQuest!.kill(unfinished,{...kill,key:'old0'});assert.equal((await s.mainQuest!.view(unfinished)).objective!.progress,4);
 for(let i=4;i<10;i++)await s.mainQuest!.kill(unfinished,{...kill,key:'new'+i});
 assert.notEqual((await s.mainQuest!.view(unfinished)).objective!.key,'hunt');
 assert.equal((await s.save.getQuests(unfinished)).find(r=>r.questId===q.id+'.hunt')!.progress,10);
 assert.equal((await s.save.getQuests(passed)).find(r=>r.questId===q.id+'.hunt')!.goal,5);
});
test('legacy tutorial 3/3 keeps hunting done while sell and report remain required; unfinished 2/3 grows to 5 with credits',async t=>{
 const db=tempSaves(t);let s=db.open();const passed=await legacy(s,3,true,2),unfinished=await legacy(s,2,true,2);
 let v=await s.tutorial.view(passed,field);assert.deepEqual([v.step,v.huntGoal],['collect-loot',3]);
 assert.equal((await s.tutorial.apply(passed,{kind:'confirm',step:'report-guild'},town)).kind,'none');
 v=await s.tutorial.view(unfinished,field);assert.deepEqual([v.step,v.progress,v.goal,v.huntGoal],['hunt-slime',2,5,5]);
 await s.save.close();s=db.open();await s.tutorial.apply(unfinished,{kind:'kill',typeId:'slime.leaf',key:'old0'},field);assert.equal((await s.tutorial.view(unfinished,field)).progress,2);
 for(let i=2;i<5;i++)await s.tutorial.apply(unfinished,{kind:'kill',typeId:'slime.leaf',key:'new'+i},field);
 assert.equal((await s.tutorial.view(unfinished,field)).step,'collect-loot');assert.equal((await s.tutorial.view(passed,field)).huntGoal,3);
 assert.equal((await s.save.getQuests(unfinished)).find(r=>r.questId==='guild-journey.defeats')!.goal,5);
});
for(const tutorial of [false,true])test((tutorial?'tutorial':'main')+' accept failure before/after pacing marker cannot turn new acceptance into a grandfathered hunt',async t=>{
 const db=tempSaves(t);let s=db.open();const id=(await s.save.loadOrCreatePlayer('new','A')).playerId;
 if(!tutorial)for(let i=0;i<3;i++)await s.save.advanceQuest({playerId:id,questId:'guild-journey',goal:3,eventId:'seed'+i});
 const quest=tutorial?'guild-journey':q.id,sql=new DatabaseSync(db.file);
 const accept=async()=>{if(tutorial)return s.tutorial.apply(id,{kind:'confirm',step:'join-guild'},town);const v=await s.mainQuest!.view(id);return s.mainQuest!.act(id,req(q.id,'accept'),v.npc.mapId,v.npc);};
 for(const event of ['accept-pacing',tutorial?'step:join-guild':'accept']){
 sql.exec(`CREATE TRIGGER fail_accept BEFORE INSERT ON quest_events WHEN NEW.quest_id='${event==='accept-pacing'?quest+'.pacing-v2':quest}' AND NEW.event_id='${event}' BEGIN SELECT RAISE(ABORT,'injected accept failure'); END`);
 await assert.rejects(accept,/injected accept failure/);assert.equal((await s.save.getQuests(id)).find(r=>r.questId===quest)?.progress??0,0);
 sql.exec('DROP TRIGGER fail_accept');await s.save.close();s=db.open();
 }
 sql.close();
 if(tutorial){await s.tutorial.apply(id,{kind:'kill',key:'before',typeId:'slime.leaf'},field);await accept();for(let i=0;i<3;i++)await s.tutorial.apply(id,{kind:'kill',key:'new'+i,typeId:'slime.leaf'},field);const v=await s.tutorial.view(id,field);assert.deepEqual([v.step,v.progress,v.goal],['hunt-slime',3,5]);}
 else{await s.mainQuest!.kill(id,{...kill,key:'before'});await accept();for(let i=0;i<5;i++)await s.mainQuest!.kill(id,{...kill,key:'new'+i});const v=await s.mainQuest!.view(id);assert.deepEqual([v.objective!.key,v.objective!.progress,v.objective!.goal],['hunt',5,10]);}
});
test('pacing marker persisted before failed counter rebase repairs safely after restart',async t=>{
 const db=tempSaves(t);let s=db.open();const id=await legacy(s,4),sql=new DatabaseSync(db.file);
 sql.exec(`CREATE TRIGGER fail_rebase BEFORE UPDATE ON quest_progress WHEN NEW.quest_id='${q.id}.hunt' AND NEW.goal>OLD.goal BEGIN SELECT RAISE(ABORT,'injected rebase failure'); END`);
 await assert.rejects(()=>s.mainQuest!.view(id),/injected rebase failure/);
 assert.equal((await s.save.getQuests(id)).find(r=>r.questId===q.id+'.pacing-v2')?.progress,1);
 sql.exec('DROP TRIGGER fail_rebase');sql.close();await s.save.close();s=db.open();const v=await s.mainQuest!.view(id);assert.deepEqual([v.objective!.progress,v.objective!.goal],[4,10]);
 await s.mainQuest!.kill(id,{...kill,key:'new'});assert.equal((await s.mainQuest!.view(id)).objective!.progress,5);
});
