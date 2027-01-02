// (แชมป์ 22 ธ.ค.) ทางจริงของ Archer: Novice Lv.10 เปลี่ยนอาชีพ (G5.1) แล้วเก็บ Job EXP จากการฆ่ามอนจนตัน
// ใช้แต้มสกิลครบ แล้วออกและเข้าใหม่ ระดับสกิลต้องเหมือนเดิม · คำขอซ้ำไม่หักแต้มสองรอบ
// และสกิลที่ AUTO ส่งมา (C2S.attack แบบเดียวกับกดเอง) เซิร์ฟเวอร์รับเฉพาะท่าโจมตีที่เรียนแล้ว
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import {C2S,S2C,FIRST_MAP,type AllocateStatsResult,type ChangeJobResult,type LearnSkillsResult} from "@upclass/shared";
import {ARCHER_SKILL_BOOK,BRAND,EMBER,PIERCE,RAIN,SEED,TEMPEST,THORNS,VOLLEY,WING} from "@upclass/shared/data/archer.ts";
import {GROWTH} from "@upclass/shared/data/growth.ts";
import {huntExpPct} from "@upclass/shared/data/progression.ts";
import {skillPointsEarned} from "@upclass/shared/rules/growth.ts";
import {noviceCombat} from "@upclass/shared/rules/novice.ts";
import {emptyCollisionWorld} from "@upclass/shared/rules/collision.ts";
import {createServer} from "../../src/app.ts";
import {createMemoryServices} from "../../src/testing/memory-services.ts";
import {wrapNoviceLab} from "../../src/testing/novice-lab.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {setClassTrial,setGearEffects} from "../../src/growth/combat-stats.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {getServices} from "../../src/services.ts";
import type {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {makeRoom,watch,until,newRequestId,sendAndWait,type TestPlayer,metTrainer,learnStarters} from "./helpers.ts";

let server:ColyseusTestServer;
before(async()=>{setNoviceMode(true);server=await bootFreePort(createServer(createMemoryServices(),{wrapRoom:wrapNoviceLab}));});
afterEach(async()=>{resetFieldRoomConfig();await server.cleanup();});
after(async()=>{await server.shutdown();setNoviceMode(false);});

/** สไลม์ 9 ตัวไว้ฆ่าเก็บ Job (ตัวละ 1 Job Lv) และอีก 1 ตัวเลือดเต็มไว้รับสกิล */
// (G4.34 G4.39) Job 10 ไม่ใช่สูงสุดของอาชีพแล้ว (50) เทสต์นี้ยังเก็บถึง Job 10 เท่าเดิม
const JOB_10=10,KILLS=JOB_10-1;
// (G3.14) ลูกธนูโดนตัวแรกที่ขวางทาง: วางเป็นวงรอบผู้เล่น ทุกตัวมีแนวยิงของตัวเอง ห่างกันเกินวงกระจายของสกิล (90 px)
const slimes=[...Array.from({length:KILLS},(_,i)=>{const a=(i+1)*Math.PI/5;return{x:Math.round(1000+260*Math.cos(a)),y:Math.round(800+260*Math.sin(a))};}),{x:1460,y:800}];
const target=`slime-${KILLS+1}`;

async function enter(room:FieldRoom,key:string){
  const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"นักธนู"});
  const p=watch(sdk),jobs:ChangeJobResult[]=[],learned:LearnSkillsResult[]=[];
  sdk.onMessage(S2C.changeJobResult,(m:ChangeJobResult)=>jobs.push(m));
  sdk.onMessage(S2C.learnSkillsResult,(m:LearnSkillsResult)=>learned.push(m));
  for(const type of [S2C.mageBolt,S2C.quest,S2C.nameRequired])sdk.onMessage(type,()=>{});
  await until(()=>p.growths.length>0,"growth แรก");
  return Object.assign(p,{jobs,learned});
}
const seat=(room:FieldRoom,p:TestPlayer)=>room["runtimes"].get(p.sessionId)!;
async function learn(room:FieldRoom,p:Awaited<ReturnType<typeof enter>>,ranks:Record<string,number>,requestId=newRequestId()){
  const i=p.learned.length;
  await sendAndWait(room,p,C2S.learnSkills,{requestId,ranks});
  await until(()=>p.learned.length>i,"ผลเรียนสกิล");
  return p.learned[i]!;
}

// (G5.108) 18 แต้ม = 9 ตอนเปลี่ยนอาชีพ + 9 จาก Job · ลงท่าแรก 3 แต้มก่อน แล้วใช้ 15 แต้มที่เหลือให้หมดในคำขอเดียว
// ข้ามสายลม (ต้องการ volley 2/3) และสายไฟ (ต้องการ brand 2/3)
// (G5.111) ทุกขั้นใช้เลเวล 5: 18 แต้มที่ Job 10 พอดีกับสายลมจนถึงศรพายุเวหา
const SPEND={[VOLLEY.id]:5,[PIERCE.id]:5,[WING.id]:5,[TEMPEST.id]:1};

test("Novice Lv10 becomes Archer with 9 points and nothing learned, earns Job 10 from real kills, spends all 18 points once and keeps them after relog",async()=>{
  const {room,clock}=await makeRoom(server,{slimes,spawn:{x:1000,y:800},sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)});
  const key="archer-path-"+newRequestId();
  const p=await enter(room,key);
  assert.equal(p.growths.at(-1)!.jobId,"novice");

  // 1) Novice Lv.10 แล้วเลือก Archer ผ่านข้อความเปลี่ยนอาชีพจริง
  p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
  await until(()=>room.state.players.get(p.sessionId)!.level===10,"Lv10");
  await metTrainer(room,p);p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"archer"});
  await until(()=>p.jobs.length===1,"ผลเปลี่ยนอาชีพ");
  const chosen=p.jobs[0]!;
  assert.equal(chosen.ok,true,JSON.stringify(chosen));
  assert.equal(chosen.growth.jobId,"archer");assert.equal(chosen.growth.jobLevel,1);
  assert.equal(chosen.growth.skillPoints,GROWTH.skillPoints.classStart,"(G5.108) 9 แต้มตอนเปลี่ยนอาชีพ");
  assert.equal(room.state.players.get(p.sessionId)!.archerTrial,true);
  assert.equal(Object.keys(chosen.growth.skillRanks).length,ARCHER_SKILL_BOOK.size,"หน้าต่างได้ตำรา Archer ครบ 15 ท่า");
  assert.equal(ARCHER_SKILL_BOOK.size,15);
  assert.deepEqual(Object.values(chosen.growth.skillRanks).filter(r=>r>0),[],"(G5.92) ไม่มีท่าไหนเรียนไว้ก่อน");
  assert.equal((await learn(room,p,{[PIERCE.id]:1})).reason,"needs-prerequisite","ลูกศรทะลุต้องเรียนห่าธนูก่อน");
  assert.equal((await learn(room,p,{[VOLLEY.id]:10})).reason,"not-enough-points","Job 1 มีแค่ 9 แต้ม");
  await learnStarters(room,p,"archer");
  assert.equal(p.growths.at(-1)!.skillPoints,6);
  assert.equal((await learn(room,p,{[VOLLEY.id]:7,[PIERCE.id]:1})).reason,"not-enough-points","เหลือ 6 แต้ม");

  // 2) เก็บ Job EXP จากการฆ่ามอนจริง (ทางรางวัล grantKillExp เดียวกับในเกม)
  //    สไลม์จริงให้ Job EXP 6 ต่อตัว ต้องฆ่า 1,850 ตัว (ตาราง Job ของคลาส) จึงตั้ง EXP ของแต่ละตัวให้พอดี 1 Job Lv ต่อการฆ่า
  //    และตั้งเลเวลมอนเท่าผู้เล่น ไม่ให้ติดกติกามอนเลเวลต่ำให้ EXP น้อยลง (G4.27)
  for(let i=1;i<=KILLS;i++){
    const brain=room.monster(`slime-${i}`)!;
    const need=GROWTH.job.classExpToNext[i-1]!;
    const level=room.state.players.get(p.sessionId)!.level;
    // (G4.43) ล่าตั้งแต่ Lv 10 ได้ 75%: ตั้ง EXP ของตัวให้เหลือพอดีหนึ่งขั้น Job
    (brain as unknown as {def:typeof brain.def}).def={...brain.def,exp:2*Math.ceil(need*100/huntExpPct(level)),level};
    brain.state.hp=1;
    clock.t+=3000;
    const before=p.rewards.length;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:brain.id,aimX:brain.state.x,aimY:brain.state.y});
    for(let step=0;step<20&&p.rewards.length===before;step++){room.advance(100);await new Promise(r=>setTimeout(r,5));}
    await until(()=>p.rewards.length>before,`รางวัลตัวที่ ${i} ${JSON.stringify(p.rejected.at(-1))}`);
    assert.equal(p.rewards.at(-1)!.jobLevel,i+1,`ฆ่าตัวที่ ${i} ได้ Job ${i+1}`);
  }
  await until(()=>p.growths.at(-1)?.jobLevel===JOB_10,"Job 10");
  const top=p.growths.at(-1)!;
  assert.deepEqual([top.jobMaxLevel,top.jobExpToNext],[50,GROWTH.job.classExpToNext[9]],"(G4.34) Job 10 ยังไปต่อได้");
  assert.equal(skillPointsEarned(JOB_10,"archer"),9,"แต้มจาก Job 9 แต้ม (G5.76)");
  assert.equal(top.skillPoints,9+GROWTH.skillPoints.classStart-3,"9 จาก Job + 9 ตอนเปลี่ยนอาชีพ − 3 ที่ลงแล้ว (G5.108)");

  // 3) ใช้แต้มที่เหลือหมด 15 แต้มในคำขอเดียว · ส่งรหัสเดิมซ้ำต้องไม่หักซ้ำ
  const id=newRequestId();
  const spent=await learn(room,p,SPEND,id);
  assert.equal(spent.ok,true,JSON.stringify(spent));
  assert.equal(spent.spent,15);assert.equal(spent.growth.skillPoints,0);
  const again=await learn(room,p,SPEND,id);
  assert.equal(again.repeated,true);assert.equal(again.growth.skillPoints,0);
  assert.deepEqual(again.growth.skillRanks,spent.growth.skillRanks);
  const more=await learn(room,p,{...SPEND,[SEED.id]:2});
  assert.equal(more.ok,false,"หมดแต้มแล้วเรียนเพิ่มไม่ได้");
  assert.equal(more.growth.skillPoints,0);assert.equal(more.growth.skillRanks[SEED.id],1);
  const ranks=spent.growth.skillRanks;
  for(const [skill,rank] of Object.entries(SPEND))assert.equal(ranks[skill],rank,skill);

  // 4) ท่าที่ AUTO ส่งมา: ท่าโจมตีที่เรียนแล้วต้องผ่าน ท่าที่ยังไม่เรียนและติดตัวต้องถูกปฏิเสธ
  const rt=seat(room,p),slime=room.monster(target)!;
  for(const skillId of [PIERCE.id,VOLLEY.id,TEMPEST.id,BRAND.id,SEED.id]){
    clock.t+=20_000;rt.growth.mp=rt.growth.maxMp;slime.state.hp=slime.state.maxHp;
    const rejected=p.rejected.length,acted=p.actions.length;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId,targetId:target,aimX:slime.state.x,aimY:slime.state.y});
    await until(()=>p.actions.length>acted||p.rejected.length>rejected,skillId);
    assert.equal(p.rejected.length,rejected,`${skillId} ${JSON.stringify(p.rejected.at(-1))}`);
    assert.ok(p.actions.slice(acted).some(a=>a.actorId===p.sessionId),skillId);
  }
  for(const [skillId,reason] of [[THORNS.id,"not-learned"],[RAIN.id,"not-learned"],[EMBER.id,"unknown-skill"]] as const){
    clock.t+=20_000;rt.growth.mp=rt.growth.maxMp;
    const rejected=p.rejected.length;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId,targetId:target,aimX:slime.state.x,aimY:slime.state.y});
    await until(()=>p.rejected.length>rejected,skillId);
    assert.equal(p.rejected.at(-1)!.reason,reason,skillId);
  }

  // 5) ออกจากเกมแล้วเข้าใหม่: อาชีพ Job และระดับสกิลเหมือนเดิม แต้มยังเป็น 0
  const playerId=rt.playerId;
  await p.sdk.leave();
  await until(()=>!room.state.players.has(p.sessionId),"ออกจากห้อง");
  const stored=await getServices().growth!.loadGrowth(playerId);
  assert.equal(stored.jobId,"archer");assert.equal(stored.jobLevel,JOB_10);
  // ห้องเดิมปิดเองเมื่อคนสุดท้ายออก: เข้าห้องใหม่เหมือนผู้เล่นล็อกอินกลับมา
  const next=(await makeRoom(server,{slimes:[],spawn:{x:1000,y:800}})).room;
  const back=await enter(next,key);
  const g=back.growths[0]!;
  assert.equal(g.jobId,"archer");assert.equal(g.jobLevel,JOB_10);assert.equal(g.skillPoints,0);
  assert.deepEqual(g.skillRanks,ranks);
  assert.equal(next.state.players.get(back.sessionId)!.archerTrial,true);
});

// (G1.26 แชมป์) index.ts เปิด gear effects เมื่อไม่ตั้ง UPCLASS_COMBAT_STATS · เดิม seatCombatStats เช็กสวิตช์นี้ก่อน Novice
// ตัว Novice จึงได้ค่าพลังแบบ progression ไม่มี profile novice ไคลเอนต์ไม่สร้างแผงเลือกอาชีพ · เปิดสมดุลคลาสด้วย
// (UPCLASS_CLASS_BALANCE) เพราะเดิมตัว Novice ได้คลาสตั้งต้นทดลองไปด้วย (MP ของ Mage ถูกทับตอนเข้าเกมใหม่)
for(const row of [
  {job:"assassin" as const,add:{agi:11,luk:6,vit:4},hp:154,mp:76},
  {job:"archer" as const,add:{dex:11,agi:6,vit:4},hp:154,mp:76},
  {job:"mage" as const,add:{int:11,dex:6,vit:4},hp:144,mp:96},
])test(`G1.26 with gear effects and class balance on, a Novice keeps the Novice formula and changes into ${row.job} at Lv10`,async()=>{
  const prior=setGearEffects(true);setClassTrial(true);
  try{
    const {room}=await makeRoom(server,{slimes:[],spawn:{x:1000,y:800}});
    const key=`g126-${row.job}-`+newRequestId();
    const p=await enter(room,key),rt=seat(room,p);
    const novice=noviceCombat(1,"novice",{},rt.growth.gearBonus);
    const start=p.growths.at(-1)!;
    assert.equal(start.combat?.profile,"novice","แผงเส้นทางอาชีพต้องได้ profile novice");
    assert.equal(start.jobId,"novice");assert.equal(start.combat!.maxHp,novice.maxHp);assert.equal(start.maxMp,novice.maxMp);
    assert.equal(room.state.players.get(p.sessionId)!.maxHp,novice.maxHp);
    p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
    await until(()=>room.state.players.get(p.sessionId)!.level===10&&p.growths.at(-1)?.statPoints===28,"Lv10 28 แต้ม");
    assert.equal(p.growths.at(-1)!.combat?.profile,"novice");
    const allocations:AllocateStatsResult[]=[];p.sdk.onMessage(S2C.allocateStatsResult,(m:AllocateStatsResult)=>allocations.push(m));
    p.sdk.send(C2S.allocateStats,{requestId:newRequestId(),add:row.add});
    await until(()=>allocations.length===1,"ลงแต้ม");assert.equal(allocations[0]!.ok,true);
    await metTrainer(room,p);p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:row.job});
    await until(()=>p.jobs.length===1,"เปลี่ยนอาชีพ");
    const after=p.jobs[0]!;
    assert.equal(after.ok,true,JSON.stringify(after));
    const want=noviceCombat(10,row.job,after.growth.statsAdded,rt.growth.gearBonus);
    assert.equal(after.growth.jobId,row.job);assert.equal(after.growth.combat?.profile,"novice");
    assert.equal(after.growth.combat!.maxHp,want.maxHp);assert.equal(after.growth.maxMp,want.maxMp);
    assert.equal(after.growth.combat!.atk,want.atk);assert.equal(after.growth.combat!.matk,want.matk);assert.equal(after.growth.combat!.def,want.def);
    assert.equal(after.growth.combat!.openingClass,undefined,"ไม่รับค่าตั้งต้นคลาสทดลอง");
    if(rt.growth.gearBonus.hp===0)assert.deepEqual([want.maxHp,want.maxMp],[row.hp,row.mp],"ตัวเลขเดียวกับตาราง novice.test.ts");
    const st=room.state.players.get(p.sessionId)!;
    assert.equal(st.assassinTrial,row.job==="assassin");
    assert.equal(st.maxHp,want.maxHp);assert.equal(st.archerTrial,row.job==="archer");assert.equal(st.mageTrial,row.job==="mage");
    await p.sdk.leave();
    await until(()=>!room.state.players.has(p.sessionId),"ออก");
    const next=(await makeRoom(server,{slimes:[],spawn:{x:1000,y:800}})).room;
    const back=await enter(next,key),g=back.growths[0]!;
    assert.equal(g.jobId,row.job);assert.equal(g.combat?.profile,"novice");
    assert.equal(g.combat!.maxHp,want.maxHp);assert.equal(g.maxMp,want.maxMp,"เข้าเกมใหม่ MP ไม่ถูกค่าคลาสทดลองทับ");
    assert.equal(next.state.players.get(back.sessionId)!.maxHp,want.maxHp);
    assert.equal(next.state.players.get(back.sessionId)!.assassinTrial,row.job==="assassin");
    if(row.job==="assassin")assert.equal(g.skillTree,"assassin");
  }finally{setGearEffects(prior);setClassTrial(false);}
});

// (แชมป์ 22 ธ.ค.) Archer ใหม่หลังเปลี่ยนอาชีพไม่มีธนู: เซิร์ฟเวอร์ยอมให้ยิงมือเปล่า (handsAllowCast ผ่านเมื่อมือว่าง)
// ของในมือที่ไม่ใช่ของ Archer (ดาบ โล่) ปิดการยิงทุกท่า · G7.105 จะสวมดาบและโล่เริ่มต้นให้ Novice และห้ามถอดให้ว่าง
test("a fresh Archer with empty hands shoots its basic arrow before spending a point and three skills once learned; a sword in hand blocks every shot until a bow replaces it",async()=>{
  const {room,clock}=await makeRoom(server,{slimes:[{x:1240,y:800}],spawn:{x:1000,y:800},sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)});
  const p=await enter(room,"archer-bare-"+newRequestId()),rt=seat(room,p),st=room.state.players.get(p.sessionId)!;
  p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
  await until(()=>st.level===10,"Lv10");
  await metTrainer(room,p);p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"archer"});
  await until(()=>p.jobs.length===1&&p.jobs[0]!.ok,"เป็น Archer");
  assert.equal(st.gear.get("right-hand"),undefined,"ยังไม่มีธนู");assert.equal(st.gear.get("left-hand"),undefined);
  const slime=room.monster("slime-1")!;
  const fire=async(kind:"basic"|"skill",skillId?:string)=>{
    clock.t+=20_000;rt.growth.mp=rt.growth.maxMp;slime.state.hp=slime.state.maxHp;
    const rejected=p.rejected.length,acted=p.actions.length;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind,skillId,targetId:slime.id,aimX:slime.state.x,aimY:slime.state.y});
    await until(()=>p.actions.length>acted||p.rejected.length>rejected,skillId??kind);
    return p.rejected.length>rejected ? p.rejected.at(-1)!.reason : "ok";
  };
  const shots:[ "basic"|"skill",string|undefined][]=[["basic",undefined],["skill",VOLLEY.id],["skill",BRAND.id],["skill",SEED.id]];
  // (G5.92) ยังไม่ลงแต้ม: ยิงธรรมดาได้ (AUTO ใช้ท่านี้) ท่าสกิลบอกว่ายังไม่เรียน · ลงแต้มแล้วใช้ได้ทุกท่า
  for(const [kind,id] of shots)assert.equal(await fire(kind,id),id?"not-learned":"ok",`ยังไม่ลงแต้ม ${id??kind}`);
  await learnStarters(room,p,"archer");
  for(const [kind,id] of shots)assert.equal(await fire(kind,id),"ok",`มือเปล่า ${id??kind}`);
  st.gear.set("right-hand","weapon.training-sword");
  for(const [kind,id] of shots)assert.equal(await fire(kind,id),"mage-no-target",`ถือดาบ ${id??kind}`);
  st.gear.set("right-hand","weapon.training-bow");
  for(const [kind,id] of shots)assert.equal(await fire(kind,id),"ok",`ถือธนู ${id??kind}`);
});
