import {test} from "node:test";
import assert from "node:assert/strict";
import {memorySaves,tempSaves} from "./temp-save.ts";
import {allocateNovice,noviceCombat,novicePlanCost,novicePointsEarned,novicePointsLeft} from "@upclass/shared/rules/novice.ts";

const ZERO={str:0,agi:0,vit:0,int:0,dex:0,luk:0};

test("SQLite checks its stored level and changes class handing every spent stat point back once (G4.42)",async t=>{
 const fixture=tempSaves(t),save=fixture.open().save;
 const p=await save.loadOrCreatePlayer("novice-sql-one","ทดลอง");
 assert.equal((await save.changeFirstClass!({playerId:p.playerId,jobId:"warrior",level:99})).reason,"not-ready");
 await save.applyKillReward({rewardId:"level10",playerId:p.playerId,expGained:4240,newLevel:10,newExp:0,newJobLevel:7,newJobExp:0,rewardJobId:"hunter-trainee"});
 await save.commitStats({playerId:p.playerId,requestId:"allocate",decide:r=>allocateNovice(10,"novice",r.statsAdded,{str:10,vit:8,dex:2})});
 const before=await save.loadGrowth(p.playerId);
 assert.equal(before.record.statsAdded.vit,8,"points really spent (G4.35 costs)");
 const result=await save.changeFirstClass!({playerId:p.playerId,jobId:"warrior",level:10});
 assert.equal(result.ok,true);assert.equal(result.repeated,false);assert.equal(result.growth.jobLevel,1);
 assert.deepEqual(result.growth.record.statsAdded,ZERO);
 assert.equal(result.statsRefunded,novicePlanCost(before.record.statsAdded));
 assert.equal(novicePointsLeft(10,result.growth.record.statsAdded),novicePointsEarned(10),"every point is free again");
 assert.equal(noviceCombat(10,"warrior",result.growth.record.statsAdded).maxHp,176);
 await save.commitStats({playerId:p.playerId,requestId:"allocate-warrior",decide:r=>allocateNovice(10,"warrior",r.statsAdded,{str:9})});
 const spent=(await save.loadGrowth(p.playerId)).record.statsAdded;assert.equal(spent.str,9);
 await save.applyKillReward({rewardId:"late-old-job",playerId:p.playerId,expGained:1,newLevel:10,newExp:0,newJobLevel:9,newJobExp:50,rewardJobId:"hunter-trainee"});
 assert.equal((await save.loadGrowth(p.playerId)).jobLevel,1,"old queued Job EXP cannot overwrite the new class");
 await save.applyKillReward({rewardId:"new-job",playerId:p.playerId,expGained:1,newLevel:10,newExp:0,newJobLevel:2,newJobExp:0,rewardJobId:"warrior"});
 assert.equal((await save.loadGrowth(p.playerId)).jobLevel,2);
 await save.close();
 const reopened=fixture.open().save;
 const repeated=await reopened.changeFirstClass!({playerId:p.playerId,jobId:"warrior",level:10});
 assert.equal(repeated.ok,true);assert.equal(repeated.repeated,true);assert.equal(repeated.growth.jobLevel,2);
 assert.deepEqual(repeated.growth.record.statsAdded,spent,"a repeat never refunds what was spent afterwards");
 assert.equal(repeated.statsRefunded,undefined);
 assert.equal((await reopened.changeFirstClass!({playerId:p.playerId,jobId:"mage",level:10})).reason,"not-next");
});
test("competing choices award only one permanent class",async t=>{
 const save=memorySaves(t).save,p=await save.loadOrCreatePlayer("novice-sql-race","เลือก");
 await save.applyKillReward({rewardId:"to10",playerId:p.playerId,expGained:4240,newLevel:10,newExp:0});
 const results=await Promise.all([save.changeFirstClass!({playerId:p.playerId,jobId:"mage",level:10}),save.changeFirstClass!({playerId:p.playerId,jobId:"archer",level:10})]);
 assert.equal(results.filter(r=>r.ok).length,1);
 const g=await save.loadGrowth(p.playerId);assert.equal(g.jobId,"mage");
 assert.equal(noviceCombat(10,"mage",g.record.statsAdded).maxMp,96);
});
