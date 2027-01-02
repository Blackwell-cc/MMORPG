import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { BATTLE_PASS_DAYS,BATTLE_PASS_LEVELS,BP_DAY,PASS_MISSIONS,passSeason,passPeriods,passRewards } from "@upclass/shared/battle-pass.ts";
import { BattlePassLedger, configuredPassSeason } from "../../src/persistence/battle-pass-ledger.ts";

const start=Date.parse("2027-01-04T00:00:00+07:00");
function fixture(){const db=new DatabaseSync(":memory:");let now=start+1000;const deliveries:{id:string;level:number;items:unknown}[]=[];const atomic=<T>(fn:()=>T):T=>{db.exec("BEGIN");try{const value=fn();db.exec("COMMIT");return value;}catch(err){db.exec("ROLLBACK");throw err;}};
 const pass=new BattlePassLedger(db,atomic,id=>id.startsWith("alt")?"account":id,id=>id!=="locked",(id,_season,level,items)=>{deliveries.push({id,level,items});return "claimed";},passSeason(start),()=>now);
 const kill=(id:string,event:string,species:string,level=20,monsterLevel=20)=>atomic(()=>pass.recordKill(id,{eventId:event,species,monsterLevel},level));const loot=(id:string,qty:number)=>atomic(()=>pass.recordLoot(id,qty));
 return {db,pass,deliveries,kill,loot,clock:(value:number)=>{now=value;}};}

test("Battle Pass: 28 days, Monday Bangkok rollover, complete rules and shared free/premium levels",()=>{
 assert.deepEqual(configuredPassSeason(new Date(start).toISOString()),passSeason(start));assert.equal(configuredPassSeason(new Date(start+BP_DAY).toISOString()),undefined);
 const s=passSeason(start);assert.equal(s.endAt-start,BATTLE_PASS_DAYS*BP_DAY);assert.equal(passPeriods(s,start).weeklyEndsAt,start+7*BP_DAY);
 assert.equal(PASS_MISSIONS.filter(m=>m.period==="daily").reduce((n,m)=>n+m.xp,0),400);assert.equal(PASS_MISSIONS.filter(m=>m.period==="weekly").reduce((n,m)=>n+m.xp,0),4500);assert.equal(PASS_MISSIONS.filter(m=>m.period==="season").reduce((n,m)=>n+m.xp,0),8000);
 for(let n=1;n<=30;n++)assert.ok(passRewards(n,n===15?"skill":undefined)?.length);assert.equal(passRewards(15),undefined);
});
test("daily actual kill/loot facts deduplicate by account, block low-level and wrong monsters, reset without losing XP",()=>{const f=fixture();try{
 f.kill("alt1","one","slime");f.kill("alt2","one","slime");f.kill("alt1","too-low","slime",40,1);f.kill("locked","locked","wolf");assert.equal(f.pass.state("alt2").missions.find(m=>m.id==="daily-kill")!.progress,1);assert.equal(f.pass.state("locked").xp,0);
 for(let i=0;i<29;i++)f.kill("alt1",`d1-${i}`,`mob${i%3}`);f.loot("alt2",10);const done=f.pass.state("alt1");assert.equal(done.xp,400);assert.ok(done.missions.filter(m=>m.period==="daily").every(m=>m.done));f.loot("alt1",100);assert.equal(f.pass.state("alt1").missions.find(m=>m.id==="daily-loot")!.progress,10);
 const before=f.pass.state("alt1").xp;f.clock(start+BP_DAY+1);assert.equal(f.pass.state("alt2").missions.find(m=>m.id==="daily-kill")!.progress,0);assert.equal(f.pass.state("alt1").xp,before);assert.equal(f.pass.state("alt1").missions.find(m=>m.id==="weekly-kill")!.progress,30);
 f.clock(start+7*BP_DAY+1);assert.equal(f.pass.state("alt1").missions.find(m=>m.id==="weekly-kill")!.progress,0);assert.equal(f.pass.state("alt1").xp,before);
 }finally{f.db.close();}});

test("all 30 levels earned through daily/weekly/season objectives, actual claim every level and choice, Premium locked",()=>{const f=fixture();try{
 for(let week=0;week<4;week++)for(let day=0;day<7;day++){
  f.clock(start+(week*7+day)*BP_DAY+1000);
  for(let i=0;i<40;i++)f.kill("alt1",`${week}-${day}-${i}`,`species-${i%20}`);
  f.loot("alt2",15);
 }
 assert.equal(f.pass.state("alt2").level,BATTLE_PASS_LEVELS);assert.equal(f.pass.state("alt1").xp,30000);
 assert.equal(f.pass.act("alt1",{action:"premium"}).result?.status,"premium-locked");assert.equal(f.pass.act("locked",{action:"claim",level:1}).result?.status,"locked");
 const all=f.pass.act("alt1",{action:"claim-all"});assert.equal(all.result?.levels.length,29);assert.equal(f.deliveries.length,29);
 assert.equal(f.pass.act("alt2",{action:"claim",level:15}).result?.status,"choice-needed");const choice=f.pass.act("alt2",{action:"claim",level:15,choice:"skill"});assert.equal(choice.result?.status,"claimed");assert.deepEqual(choice.result?.levels,[15]);
 for(let n=1;n<=30;n++)assert.equal(f.pass.act("alt2",{action:"claim",level:n,choice:"stat"}).result?.status,"already-claimed");assert.equal(f.deliveries.length,30);assert.equal(f.pass.state("alt2").claimed.length,30);
 f.clock(start+28*BP_DAY);assert.equal(f.pass.state("alt2").availability,"ended");assert.equal(f.pass.act("alt2",{action:"claim",level:1}).result?.status,"locked");
 }finally{f.db.close();}});
