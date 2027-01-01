// (G6.104 แชมป์ ทีม H 31 ธ.ค. 2026) เควสล่า 3 งานของเนินเหมยชายสน หลังเปลี่ยนเป็นมอนประจำแมพของ Codex
// แยกจาก continuation.test.ts เพราะไฟล์นั้นหยุดที่เควสเนินรวงลมกับหุบสนก่อนถึงเนินเหมย (G10.78 G10.81)
import {test} from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {randomUUID} from "node:crypto";
import {MAIN_QUEST_CUES,MAIN_QUEST_DATA,MAIN_QUEST_GOALS,mainQuestPoint} from "@upclass/shared/data/main-quests.ts";
import {EXP_TO_NEXT,MAX_LEVEL} from "@upclass/shared/data/progression.ts";
import {PLUM_RIDGE} from "@upclass/shared/data/maps.ts";
import {wildCrowdPlans} from "@upclass/shared/data/wild-crowd.ts";
import {compileCollision,isBlocked} from "@upclass/shared/rules/collision.ts";
import {createMainQuestService} from "../../src/main-quest/main-quest-service.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import {tempSaves} from "../persistence/temp-save.ts";

const LANE="plum-ridge-01";
const data=MAIN_QUEST_DATA as readonly any[];
const plum=data.filter(q=>q.lane===LANE);
const read=(p:string)=>JSON.parse(fs.readFileSync(new URL("../../../../data/Quest/continuation/"+p,import.meta.url),"utf8"));
const request=(id:string,action:"accept"|"interact"|"submit"|"track",objectiveKey?:string)=>({requestId:randomUUID(),questId:id,action,objectiveKey});
const open=(save:any,plumOpen=true)=>createMainQuestService(save,bagRulesOf({}),{mapAvailable:id=>plumOpen||id!==LANE});
/** ผู้เล่นที่จบเรื่องหลักช่วงแรกแล้ว · level ที่ให้มาคือเลเวลตอนเริ่มเทสต์ */
async function seed(s:any,key:string,level:number){
  const id=(await s.save.loadOrCreatePlayer(key,"Tester")).playerId;
  for(const [questId,goal] of [["guild-journey",3],...data.filter(q=>q.episode<=6).map(q=>[q.id,2])] as [string,number][])
    for(let i=0;i<goal;i++)await s.save.advanceQuest({playerId:id,questId,goal,eventId:"fixture"+i});
  if(level>1)await s.save.applyKillReward({playerId:id,rewardId:key+"-level",expGained:EXP_TO_NEXT.slice(0,level-1).reduce((a,b)=>a+b,0),newLevel:level,newExp:0});
  return id as string;
}

test("เควสเนินเหมยในเกมตรงกับข้อมูลของ Codex และเควสหุบสนไม่ถูกย้อนกลับเป็นมอน Lv 11–15",()=>{
  const regions=read("regions.json");
  assert.deepEqual(plum,regions.quests.filter((q:any)=>q.lane===LANE));
  assert.equal(plum.length,3);
  for(const q of plum)assert.equal(MAIN_QUEST_GOALS[q.objectives[0].goalParameter],regions.parameters[q.objectives[0].goalParameter]);
  const cues=new Map(MAIN_QUEST_CUES.map(c=>[c.id,c.text]));
  for(const q of plum)for(const id of [...q.acceptCues,...q.readyCues,...q.completedCues])
    assert.equal(cues.get(id),regions.cues.find((c:any)=>c.id===id)?.text,id);
  // (G10.81) regions.json ยังเป็นเกาลัดหนาม Lv 11–12 แต่เกมใช้มอนประจำหุบสนแล้ว: การรวมต้องคงของเกมไว้
  const pines=data.filter(q=>q.lane==="bell-pines-01");
  assert.equal(pines.length,3);
  for(const q of pines){
    const t=q.objectives.find((o:any)=>o.kind==="kill").target;
    assert.ok(t.typeId.startsWith("hollow.bp-")&&t.minLevel>=36&&q.minPlayerLevel>=35,q.id+" "+t.typeId+" Lv "+t.minLevel);
  }
});

test("เส้นทางตรวจแนวล่าของเนินเหมยเดินได้จริง และชี้ไปที่มอนที่เกิดจริง",()=>{
  const world=compileCollision(PLUM_RIDGE),homes=wildCrowdPlans(LANE);
  const routes=read("regions-routes.json").routes.filter((r:any)=>r.mapId===LANE);
  assert.equal(routes.length,3);
  for(const r of routes){
    // (G6.167) monsters were re-placed: the species still lives there, and the guide goes to a real one (hunt-spot.ts)
    assert.ok(homes.some(h=>h.def.typeId===r.typeId&&Math.hypot(h.home.x-r.monsterHome.x,h.home.y-r.monsterHome.y)<900),r.questId);
    for(let i=1;i<r.path.length;i++){
      const a=r.path[i-1],b=r.path[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4));
      for(let k=0;k<=n;k++)assert.equal(isBlocked(world,a.x+(b.x-a.x)*k/n,a.y+(b.y-a.y)*k/n,18),false,r.questId);
    }
  }
});

test("รับ ฆ่า ตรวจแนว ส่ง ครบ 3 งานตามเลเวล · มอนผิดชนิดหรือผิดแมพไม่นับ · ส่งซ้ำได้รางวัลครั้งเดียว",async t=>{
  const db=tempSaves(t),s=db.open(),id=await seed(s,"plum",MAX_LEVEL),service=open(s.save);
  const homes=wildCrowdPlans(LANE);
  assert.equal((await service.act(id,request(plum[0].id,"track"),"anywhere",{x:0,y:0})).ok,true);
  for(const q of plum){
    let v=await service.view(id);
    assert.equal(v.questId,q.id);assert.equal(v.status,"available");
    assert.equal((await service.act(id,request(q.id,"accept"),v.npc.mapId,v.npc)).ok,true);
    const target=q.objectives[0].target;
    for(const [n,e] of [{typeId:"goblin.rookie",level:12,mapId:LANE},{typeId:target.typeId,level:target.minLevel,mapId:"hollowwood-01"},{typeId:target.typeId,level:target.minLevel-1,mapId:LANE}].entries())
      await service.kill(id,{key:"wrong-"+n,...e});
    assert.equal((await service.view(id)).objective!.progress,0,q.id);
    const goal=MAIN_QUEST_GOALS[q.objectives[0].goalParameter]!;
    for(let n=0;n<goal;n++){
      const typeId=target.typeIds[n%target.typeIds.length],home=homes.find(h=>h.def.typeId===typeId)!;
      const event={key:q.id+n,typeId,level:home.def.level!,mapId:LANE};
      await service.kill(id,event);
      if(n===0)await service.kill(id,event);
      if(n<goal-1)assert.equal((await service.view(id)).objective!.progress,n+1);
    }
    v=await service.view(id);
    assert.equal(v.objective!.key,q.objectives[1].key);
    assert.equal((await service.act(id,request(q.id,"interact",v.objective!.key),v.objective!.target.mapId,v.objective!.target,true)).ok,true);
    v=await service.view(id);assert.equal(v.status,"ready");
    const coins=async()=>(await s.save.getInventory(id)).find((i:any)=>i.itemTypeId==="currency.coin")?.qty??0,before=await coins();
    const sent=await Promise.all([1,2].map(()=>service.act(id,request(q.id,"submit"),v.npc.mapId,v.npc)));
    assert.ok(sent.every(r=>r.ok));assert.equal(sent.filter(r=>!r.repeated).length,1);
    assert.equal(await coins()-before,q.reward.coins);
  }
});

test("รับเควสไว้ตอนยังเป็นกอบลิน Lv 12: แมพปิดก็สลับไปทำเรื่องหลักได้ แมพเปิดนับต่อจากเดิมด้วยมอนใหม่จนส่งได้",async t=>{
  const db=tempSaves(t),s=db.open(),id=await seed(s,"old",12),q=plum[0];
  // สภาพเซฟเดิม: รับแล้ว (1) ฆ่ากอบลินได้ 12 จาก 20 และเลือกเส้นทางนี้อยู่
  await s.save.advanceQuest({playerId:id,questId:q.id,goal:2,eventId:"accept"});
  for(let n=0;n<12;n++)await s.save.advanceQuest({playerId:id,questId:q.id+"."+q.objectives[0].key,goal:20,eventId:"goblin"+n});
  await s.save.selectMainQuestLane!({playerId:id,lane:LANE,requestId:randomUUID()});
  const shut=open(s.save,false);
  // (G10.78) แมพปิด: เควสพักไว้ จอพาไปเรื่องหลักเองโดยไม่ต้องกดเลือก
  assert.deepEqual([(await shut.view(id)).lane,(await shut.view(id)).routes!.some(r=>r.lane===LANE)],["main",false]);
  const main=(await shut.view(id)).routes!.find(r=>r.lane==="main")!;
  assert.ok(main.trackable);
  assert.equal((await shut.act(id,request(main.questId,"track"),"town-01",{x:0,y:0})).ok,true);
  assert.notEqual((await shut.view(id)).questId,q.id);
  const service=open(s.save);
  assert.equal((await service.act(id,request(q.id,"track"),"town-01",{x:0,y:0})).ok,true);
  assert.equal((await service.view(id)).objective!.progress,12);
  await service.kill(id,{key:"late-goblin",typeId:"goblin.rookie",level:12,mapId:LANE});
  assert.equal((await service.view(id)).objective!.progress,12);
  for(let n=0;n<8;n++)await service.kill(id,{key:"seed"+n,typeId:"hollow.pr-seed.40",level:40,mapId:LANE});
  const v=await service.view(id);
  assert.equal(v.objective!.key,q.objectives[1].key);
  assert.deepEqual({x:v.objective!.target.x,y:v.objective!.target.y},{x:mainQuestPoint(q.objectives[1].target).x,y:mainQuestPoint(q.objectives[1].target).y});
  assert.equal((await service.act(id,request(q.id,"interact",v.objective!.key),LANE,v.objective!.target,true)).ok,true);
  assert.equal((await service.view(id)).status,"ready");
});
