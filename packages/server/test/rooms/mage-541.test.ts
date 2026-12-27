import assert from "node:assert/strict";
import {test} from "node:test";
import {C2S,S2C,FIRST_MAP,type MageBoltEvent,type LearnSkillsResult} from "@upclass/shared";
import {emptyCollisionWorld} from "@upclass/shared/rules/collision.ts";
import {decideLearn} from "@upclass/shared/rules/growth.ts";
import {MAGE_COMMON_PASSIVES,mageBonus} from "@upclass/shared/data/mage-541.ts";
import {MAGE_SKILL_BOOK,MAGE_ELEMENTS,MAGE_SKILLS} from "@upclass/shared/data/mage-skills.ts";
import {trialMageAttack,trialMageTargets} from "@upclass/shared/data/mage-541.ts";
import {mageLearned} from "../../src/growth/room-growth.ts";
import {createServer} from "../../src/app.ts";
import {setPlaytest} from "../../src/playtest.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {playtestIdentity} from "../../src/rooms/mage.ts";
import {createDurableServices} from "../../src/persistence/index.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {makeRoom,newRequestId,sendAndWait,until,watch} from "./helpers.ts";

test("trial catalog covers all attack stages and applies line and chain geometry",()=>{
  for (const element of ["fire","ice","lightning","earth"]) {
    for (const stage of [1,2]) assert.ok(trialMageAttack(`mage541.${element}.${stage}`));
    assert.ok(trialMageAttack(`mage541.${element}.advanced`));
    assert.equal(trialMageAttack(`mage541.${element}.passive`),undefined);
  }
  const source={x:0,y:0}, focus={x:100,y:0}, second={x:170,y:0}, third={x:240,y:0}, off={x:240,y:80};
  const candidates=[off,third,second,focus];
  assert.deepEqual(trialMageTargets(trialMageAttack("mage541.ice.1")!,source,focus,candidates),[third,second,focus]);
  assert.deepEqual(trialMageTargets(trialMageAttack("mage541.lightning.1")!,source,focus,candidates),[focus,second,third,off]);
  const fifth={x:240,y:155},sixth={x:240,y:225};
  assert.deepEqual(trialMageTargets(trialMageAttack("mage541.lightning.1")!,source,focus,[...candidates,sixth,fifth]),
    [focus,second,third,off,fifth]);
});

test("elemental cast times, max ranks and old skill points",()=>{
  const ice=trialMageAttack("mage541.ice.1",5)!;
  assert.equal(ice.status,"chill");
  assert.equal(trialMageAttack("mage541.ice.1",4)!.status,undefined);
  const nova=trialMageAttack("mage541.ice.2",3)!;
  assert.equal(nova.move.targeting,"self");
  assert.equal(nova.status,"freeze");
  const chain=trialMageAttack("mage541.lightning.1",5)!;
  const spear=trialMageAttack("mage541.lightning.2",3)!;
  assert.deepEqual([ice,nova,chain,spear].map(s=>[s.mp,s.move.cooldownMs,s.move.beats[0]!.atMs]),
    [[11,1800,600],[18,5000,300],[10,1500,400],[17,3500,600]]);
  assert.deepEqual(spear.move.beats.map(b=>b.damage),[17.5,6]);
  const old={"mage541.ice.2":4,"mage541.lightning.2":4};
  assert.deepEqual(mageLearned(old),old);
});

test("old second spell ranks are kept and retired spells are refunded without writing the save",()=>{
  const old={"mage541.fire.1":5,"mage541.fire.2":4,"mage541.fire.3":1};
  assert.deepEqual(mageLearned(old),{"mage541.fire.1":5,"mage541.fire.2":4});
  assert.equal(old["mage541.fire.2"],4);
});

test("Fire Ball unlocks burn at 5 and Flame Pillar scales all three pulses",()=>{
  const first=trialMageAttack("mage541.fire.1",1)!;
  assert.equal(first.mp,13);
  assert.equal(first.move.cooldownMs,2000);
  assert.equal(first.move.beats[0]!.atMs,800);
  assert.equal(first.status,undefined);
  assert.equal(trialMageAttack("mage541.fire.1",5)!.status,"burn");
  for(const rank of [1,2,3,4,5]){
    const next=trialMageAttack("mage541.fire.2",rank)!;
    assert.deepEqual(next.move.beats.map(b=>b.atMs),[900,1280,1660]);
    assert.ok(next.move.beats.every(b=>Math.abs(b.damage-(9.5+.8*(rank-1)))<1e-9),String(next.move.beats[0]!.damage));
    assert.equal(next.status,undefined);
    assert.equal(next.mp,19);
    assert.equal(next.move.cooldownMs,4000);
    assert.equal(next.size,96);
  }
  assert.equal(trialMageAttack("mage541.fire.3",1),undefined);
  const pack=[0,40,61,72,73].map(x=>({x,y:0}));
  assert.deepEqual(trialMageTargets(first,{x:-230,y:0},pack[0]!,pack),pack.slice(0,4));
});

for (const stage of [1,2]) test("Mage learns and casts "+(stage===1?"Fire Ball":"Flame Pillar")+" through FieldRoom",async()=>{
  const id="mage541.fire."+stage;
  const services=createDurableServices(":memory:");
  const server=await bootFreePort(createServer(services));
  setPlaytest(true);
  process.env.UPCLASS_MAGE_TEST_POINTS="1";
  try {
    const {room}=await makeRoom(server,{spawn:{x:1000,y:800},slimes:[{x:1200,y:800},{x:1230,y:800},{x:1450,y:800}],
      sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:false});
    const playerKey=newRequestId("mage541");
    const identity=playtestIdentity(playerKey,{mageTrial:true});
    const progress=await services.save.loadOrCreatePlayer(identity.playerKey,"Test");
    await services.save.applyKillReward({rewardId:"mage-job",playerId:progress.playerId,expGained:0,newLevel:1,newExp:0,newJobLevel:10,newJobExp:0});
    const sdk=await server.sdk.joinById(room.roomId,{playerKey,name:"Test",mageTrial:true});
    const mage=watch(sdk);
    const bolts:MageBoltEvent[]=[];
    sdk.onMessage(S2C.mageBolt,(event:MageBoltEvent)=>bolts.push(event));
    const learns:LearnSkillsResult[]=[];
    sdk.onMessage(S2C.learnSkillsResult,(event:LearnSkillsResult)=>learns.push(event));
    await (sdk as any).waitForInitialState();
    const cast=(skillId:string,targetId?:string)=>sendAndWait(room,mage,C2S.attack,{
      kind:"skill",skillId,requestId:newRequestId(),aimX:1200,aimY:800,targetId,
    });
    await cast("mage541.ice.1","slime-1");
    await until(()=>mage.rejected.some(r=>r.reason==="not-learned"));
    const learn=(ranks:Record<string,number>)=>sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks});
    await learn({"mage541.fire.2":1});
    await until(()=>learns.some(e=>!e.ok && e.reason==="needs-prerequisite"));
    await learn({"mage541.fire.1":5,...(stage===2?{"mage541.fire.2":3}:{})});
    await until(()=>learns.some(e=>e.ok));
    assert.equal(learns.at(-1)?.growth?.skillRanks?.["mage541.fire.1"],5);
    if (stage===2) {
      for (const key of ["slime-1","slime-2","slime-3"]) {
        const monster=room.state.monsters.get(key)!;
        monster.hp=monster.maxHp=5000;
      }
    }
    await cast(id,"slime-1");
    room.advance(750);
    assert.equal(bolts.length,0);
    if (stage===2) {
      room.advance(100);
      assert.equal(mage.hits.length,0);
      room.advance(100);
      await until(()=>mage.hits.length>=2);
      assert.equal(bolts.length,0);
      const action=mage.actions.find(a=>a.moveId===id)!;
      assert.equal(action.resolvesAt-action.startedAt,900);
      assert.deepEqual(mage.hits.map(h=>h.targetId).sort(),["slime-1","slime-2"]);
      assert.ok(mage.hits.every(h=>h.hitIndex===0 && h.pillarCenter && !h.mageStatus));
      const center=mage.hits[0]!.pillarCenter!;
      const escaped=room.state.monsters.get("slime-1")!;
      const entered=room.state.monsters.get("slime-3")!;
      escaped.x=center.x+250;
      entered.x=center.x+8;
      room.advance(800);
      await until(()=>mage.hits.some(h=>h.hitIndex===2));
      assert.ok(mage.hits.every(h=>h.pillarCenter?.x===center.x && h.pillarCenter.y===center.y));
      for (const index of [1,2]) {
        assert.deepEqual(mage.hits.filter(h=>h.hitIndex===index).map(h=>h.targetId).sort(),["slime-2","slime-3"]);
      }
      await cast(id,"slime-3");
      await until(()=>mage.rejected.some(r=>r.reason==="cooldown"));
      return;
    }
    room.advance(50);
    await until(()=>bolts.length===1);
    const shot=bolts[0]!;
    assert.equal(shot.fireBall,true);
    assert.equal(mage.hits.length,0);
    room.advance(250);
    await until(()=>mage.hits.length>=2);
    const fire=mage.actions.find(a=>a.moveId===id)!;
    assert.equal(fire.mageAffinity,undefined);
    assert.equal(shot.launchedAt-fire.startedAt,800);
    assert.equal(shot.actionId,fire.actionId);
    assert.deepEqual(mage.hits.filter(h=>h.actionId===fire.actionId && h.damage>0).map(h=>h.targetId).sort(),["slime-1","slime-2"]);
    room.advance(650);
    // (21 ธ.ค. ปรับสมดุล) สกิลแรงขึ้นจนฆ่าสไลม์สองตัวแรกในครั้งเดียว: ลองซ้ำกับตัวที่สามที่อยู่นอกวงระเบิด
    await cast(id,"slime-3");
    await until(()=>mage.rejected.some(r=>r.reason==="cooldown"));
    const full=Object.fromEntries(MAGE_SKILLS.map(skill=>[skill.id,skill.maxRank]));
    await learn(full);
    await until(()=>learns.some(e=>e.ok && e.growth?.skillPoints===0));
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{},resetMage:true});
    await until(()=>learns.some(e=>e.ok && e.spent===0));
    const reset=learns.at(-1)?.growth;
    assert.equal(reset?.skillPoints,MAGE_SKILLS.reduce((n,skill)=>n+skill.maxRank-skill.startRank,0));
    assert.equal(reset?.skillRanks["mage541.fire.1"],0); // (G5.92) ไม่มีระดับฟรี
    assert.equal(reset?.skillRanks["mage541.fire.advanced"],0);
  } finally {
    delete process.env.UPCLASS_MAGE_TEST_POINTS;
    setPlaytest(false);
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
  }
});

test("elemental field casts hit the locked line, self radius, and five distinct chain victims",async()=>{
  const services=createDurableServices(":memory:");
  const server=await bootFreePort(createServer(services));
  setPlaytest(true);
  process.env.UPCLASS_MAGE_TEST_POINTS="1";
  try {
    const spawn={x:1000,y:800};
    const pack=[{x:1120,y:800},{x:1230,y:800},{x:1340,y:800},{x:1140,y:893},{x:1260,y:901},{x:1450,y:905}];
    const {room}=await makeRoom(server,{spawn,slimes:pack,sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:false});
    const playerKey=newRequestId("elements");
    const sdk=await server.sdk.joinById(room.roomId,{playerKey,name:"Test",mageTrial:true});
    const mage=watch(sdk);
    const learns:LearnSkillsResult[]=[];
    sdk.onMessage(S2C.learnSkillsResult,(event:LearnSkillsResult)=>learns.push(event));
    await (sdk as any).waitForInitialState();
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{
      "mage541.ice.1":5,"mage541.ice.2":3,"mage541.lightning.1":5,"mage541.lightning.2":3,
    }});
    await until(()=>learns.some(e=>e.ok));
    const cast=async (skillId:string,n:number)=>{
      for (const [i,pos] of pack.entries()) {
        const monster=room.state.monsters.get("slime-"+(i+1))!;
        monster.hp=monster.maxHp=5000;
        monster.stunUntil=100000;
        monster.x=pos.x; monster.y=pos.y;
      }
      await sendAndWait(room,mage,C2S.attack,{kind:"skill",skillId,requestId:newRequestId(),
        aimX:1120,aimY:800,...(skillId==="mage541.ice.2" ? {} : {targetId:"slime-1"})});
      room.advance(1200);
      await until(()=>mage.actions.some(a=>a.moveId===skillId));
      const action=mage.actions.find(a=>a.moveId===skillId)!;
      assert.equal(action.mageAffinity,undefined);
      const hits=()=>mage.hits.filter(h=>h.actionId===action.actionId);
      await until(()=>hits().length>=n);
      assert.equal(hits().length,n);
      return hits();
    };
    const chain=await cast("mage541.lightning.1",5);
    assert.deepEqual(chain.map(h=>h.targetId),["slime-1","slime-4","slime-5","slime-2","slime-3"]);
    for (let i=1;i<chain.length;i++) assert.deepEqual(chain[i]!.magePath!.from,chain[i-1]!.magePath!.to);
    const spear=await cast("mage541.lightning.2",6);
    assert.deepEqual(spear.map(h=>h.hitIndex),[0,0,0,1,1,1]);
    const axis=spear[0]!.magePath!;
    assert.ok(axis.to.x>axis.from.x);
    for (const h of spear) assert.deepEqual(h.magePath,axis);
    const lance=await cast("mage541.ice.1",3);
    assert.ok(lance.every(h=>h.mageStatus?.kind==="chill" && h.mageStatus.durationMs===3000));
    const nova=await cast("mage541.ice.2",2);
    assert.ok(nova.every(h=>h.mageStatus?.kind==="freeze" && h.mageStatus.durationMs===1500));
  } finally {
    delete process.env.UPCLASS_MAGE_TEST_POINTS;
    setPlaytest(false);
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
  }
});

test("Earth casts share one impact position and hit only nearby monsters on the release beat",async()=>{
  const services=createDurableServices(":memory:");
  const server=await bootFreePort(createServer(services));
  setPlaytest(true);
  process.env.UPCLASS_MAGE_TEST_POINTS="1";
  try {
    const spawn={x:1000,y:800},focus={x:1200,y:800};
    const pack=[focus,{x:1260,y:800},{x:1200,y:883}];
    const {room}=await makeRoom(server,{spawn,slimes:pack,sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:false});
    const sdk=await server.sdk.joinById(room.roomId,{playerKey:newRequestId("earth"),name:"Earth",mageTrial:true});
    const mage=watch(sdk);
    const learns:LearnSkillsResult[]=[];
    sdk.onMessage(S2C.learnSkillsResult,(event:LearnSkillsResult)=>learns.push(event));
    await (sdk as any).waitForInitialState();
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{"mage541.earth.1":5,"mage541.earth.2":4,"mage541.earth.passive":4}});
    await until(()=>learns.some(e=>e.ok));
    for (const skillId of ["mage541.earth.1","mage541.earth.2"]) {
      for(const [i,pos] of pack.entries()){
        const m=room.state.monsters.get("slime-"+(i+1))!;
        m.hp=m.maxHp=5000;
        m.stunUntil=room.now+5000;
        m.x=pos.x;m.y=pos.y;
      }
      await sendAndWait(room,mage,C2S.attack,{kind:"skill",skillId,requestId:newRequestId(),aimX:1200,aimY:800,targetId:"slime-1"});
      room.advance(350);
      assert.equal(room.state.monsters.get("slime-1")!.hp,5000);
      room.advance(850);
      await until(()=>mage.actions.some(a=>a.moveId===skillId));
      const action=mage.actions.find(a=>a.moveId===skillId)!;
      const hits=()=>mage.hits.filter(h=>h.actionId===action.actionId);
      assert.equal(action.mageAffinity,4);
      await until(()=>hits().length>=2);
      assert.deepEqual(hits().map(h=>h.targetId).sort(),["slime-1","slime-2"]);
      for(const hit of hits())assert.deepEqual(hit.magePath?.to,focus);
    }
  } finally {
    delete process.env.UPCLASS_MAGE_TEST_POINTS;
    setPlaytest(false);
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});

test("Mage needs 20 points of that element before spending one on the active finisher",()=>{
  assert.equal(MAGE_SKILLS.length,19);
  assert.equal(new Set(MAGE_SKILLS.map(s=>s.cell)).size,19);
  for(const element of MAGE_ELEMENTS){
    const key="mage541."+element+".", end=key+"advanced";
    const plan={[key+"1"]:9,[key+"2"]:5,[key+"passive"]:5,[end]:1};
    const learn=(ranks:Record<string,number>)=>decideLearn(10,{},ranks,MAGE_SKILL_BOOK,14);
    assert.equal(learn({...plan,"mage541.mana":1}).ok,false);
    const other=element==="fire"?"ice":"fire";
    assert.equal(learn({...plan,["mage541."+other+".1"]:1}).ok,false);
    assert.equal(learn({...plan,[key+"1"]:10}).ok,true);
    assert.equal(learn({[key+"1"]:4,[key+"passive"]:1}).ok,false);
    assert.equal(learn({[key+"1"]:5,[key+"2"]:6}).ok,false);
    assert.equal(MAGE_SKILL_BOOK.get(end)?.kind,"active");
    assert.equal(trialMageAttack(end)?.move.beats.length,3);
    assert.equal(trialMageAttack(key+"passive"),undefined);
    assert.deepEqual(mageLearned({[end]:1,[key+"1"]:5}),{[key+"1"]:5});
  }
  for(const id of MAGE_COMMON_PASSIVES){
    assert.equal(MAGE_SKILL_BOOK.get(id)?.maxRank,10);
    assert.equal(MAGE_SKILL_BOOK.get(id)?.kind,"passive");
    assert.equal(MAGE_SKILL_BOOK.get(id)?.mpCost,0);
    assert.equal(trialMageAttack(id,10),undefined);
    for(let i=1;i<=10;i++)assert.ok(mageBonus(id,i)>mageBonus(id,i-1));
    assert.ok(mageBonus(id,10)-mageBonus(id,9)>mageBonus(id,2)-mageBonus(id,1));
  }
});

test("Common passives apply without casting, persist after 30s and stop on reset",async()=>{
  const server=await bootFreePort(createServer(createDurableServices(":memory:")));
  setPlaytest(true);
  process.env.UPCLASS_MAGE_TEST_POINTS="1";
  try {
    const {room}=await makeRoom(server,{spawn:{x:1000,y:800},slimes:[{x:1200,y:800}],
      sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height),monsterBreak:false});
    const sdk=await server.sdk.joinById(room.roomId,{playerKey:newRequestId("timing"),name:"Timing",mageTrial:true});
    const mage=watch(sdk);
    const learns:LearnSkillsResult[]=[];
    sdk.onMessage(S2C.learnSkillsResult,(event:LearnSkillsResult)=>learns.push(event));
    await (sdk as any).waitForInitialState();
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{
      "mage541.ice.1":5,"mage541.ice.2":1,"mage541.haste":10,"mage541.cooldown":10,"mage541.mana":10}});
    await until(()=>learns.some(e=>e.ok));
    const monster=room.state.monsters.get("slime-1")!;
    monster.stunUntil=room.now+60000;
    const use=async (skillId:string)=>{
      const before=mage.actions.length;
      await sendAndWait(room,mage,C2S.attack,{kind:"skill",skillId,requestId:newRequestId(),aimX:1200,aimY:800});
      room.advance(1100);
      await until(()=>mage.actions.length>before);
      const e=mage.actions[before]!;
      assert.equal(e.moveId,skillId);
      return [Math.round(e.resolvesAt-e.startedAt),Math.round(e.mageCooldownMs!)];
    };
    for(const id of MAGE_COMMON_PASSIVES){
      const before=mage.rejected.length;
      await sendAndWait(room,mage,C2S.attack,{kind:"skill",skillId:id,requestId:newRequestId(),aimX:1200,aimY:800});
      await until(()=>mage.rejected.length>before);
    }
    assert.equal(mage.actions.length,0);
    assert.deepEqual(await use("mage541.ice.2"),[234,4100]);
    await until(()=>mage.growths.some(g=>g.mp<g.maxMp));
    const after=mage.growths.at(-1)!.mp;
    room.advance(1000);
    await until(()=>mage.growths.at(-1)!.mp>=after+3);
    room.advance(30000);
    assert.deepEqual(await use("mage541.ice.2"),[234,4100]);
    room.advance(5000);
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{},resetMage:true});
    await until(()=>learns.some(e=>e.ok && e.spent===0));
    await sendAndWait(room,mage,C2S.learnSkills,{requestId:newRequestId(),ranks:{"mage541.ice.1":5,"mage541.ice.2":1}});
    await until(()=>learns.at(-1)?.growth?.skillRanks?.["mage541.ice.2"]===1 && !learns.at(-1)?.growth?.skillRanks?.["mage541.haste"]);
    assert.deepEqual(await use("mage541.ice.2"),[300,5000]);
  } finally {
    delete process.env.UPCLASS_MAGE_TEST_POINTS;
    setPlaytest(false);
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
  }
});
