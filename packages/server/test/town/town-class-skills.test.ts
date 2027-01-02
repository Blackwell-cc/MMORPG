// (แชมป์ G5.92 · 26 ธ.ค. 2026) ลงแต้มสกิลในเมืองหลังเปลี่ยนอาชีพ ผ่านห้องเมืองจริง + SQLite จริง
// เดิมห้องเมืองปฏิเสธคำขอลงสกิลของ Mage ทุกคำขอ · ตอนนี้ Mage ลงได้เหมือนอาชีพอื่น และเซิร์ฟเวอร์ยังตัดสินเอง:
// เฉพาะสกิลในผังอาชีพตัวเอง แต้มพอ เรียนท่าก่อนหน้าแล้ว ไม่เกินระดับสูงสุด · รีเซ็ตแต้มและลงสเตตัสในเมืองใช้ได้ด้วย
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import type {ColyseusTestServer} from "@colyseus/testing";
import {C2S,S2C,type AllocateStatsResult,type ChangeJobResult,type GrowthSnapshot,type InventorySnapshot,type LearnSkillsResult,type RejectedEvent,type ResetSkillsResult} from "@upclass/shared";
import {ROOM_TOWN,TOWN_MAP_ID} from "@upclass/shared/data/world.ts";
import {CLASS_KIT_HATS,CLASS_KITS,ITEM} from "@upclass/shared/data/items.ts";
import {CLASS_SKILLS,castableSkills} from "@upclass/shared/data/class-books.ts";
import {FIRST_CLASSES,type NoviceClass} from "@upclass/shared/data/novice.ts";
import {NOVICE_SKILLS} from "@upclass/shared/data/novice-skills.ts";
import {CLASS_TRAINER_ID} from "@upclass/shared/data/class-path-quest.ts";
import {NPC_BY_ID,TALK_RANGE} from "@upclass/shared/data/npcs.ts";
import {configureEntry,resetEntry} from "../../src/world/entry.ts";
import {createServer} from "../../src/app.ts";
import {createDurableServices,type DurableServices} from "../../src/persistence/index.ts";
import {wrapNoviceLab} from "../../src/testing/novice-lab.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import type {TownRoom} from "../../src/town/TownRoom.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {metTrainer,until,newRequestId} from "../rooms/helpers.ts";

const dir=mkdtempSync(join(tmpdir(),"upclass-town-skills-"));
let server:ColyseusTestServer,services:DurableServices;
before(async()=>{setNoviceMode(true);configureEntry({newCharacterMap:TOWN_MAP_ID});services=createDurableServices(join(dir,"save.sqlite"));server=await bootFreePort(createServer(services,{wrapRoom:wrapNoviceLab}));});
afterEach(async()=>{await server.cleanup();});
after(async()=>{await server.shutdown();await services.save.close();setNoviceMode(false);resetEntry();rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:50});});

type Answer={ok:boolean;reason?:string;skillId?:string;growth?:GrowthSnapshot;refunded?:number};
const town=async()=>await server.createRoom(ROOM_TOWN,{}) as unknown as TownRoom;

async function enter(room:TownRoom,key:string){
 const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"ลงแต้มในเมือง"});
 const growths:GrowthSnapshot[]=[],answers:Answer[]=[],bags:InventorySnapshot[]=[],bagAtChange:(InventorySnapshot|undefined)[]=[];
 sdk.onMessage(S2C.inventory,(m:InventorySnapshot)=>bags.push(m));
 sdk.onMessage(S2C.growth,m=>growths.push(m));
 for(const type of [S2C.changeJobResult,S2C.learnSkillsResult,S2C.allocateStatsResult,S2C.resetSkillsResult])
  sdk.onMessage(type,(m:ChangeJobResult|LearnSkillsResult|AllocateStatsResult|ResetSkillsResult)=>{if(type===S2C.changeJobResult)bagAtChange.push(bags.at(-1));answers.push(m as Answer);});
 sdk.onMessage(S2C.rejected,(m:RejectedEvent)=>answers.push({ok:false,reason:m.reason}));
 sdk.onMessage("*",()=>{});
 await until(()=>growths.length>0,"growth ตอนเข้า");
 const rt=()=>(room as any).runtimes.get(sdk.sessionId)!;
 const ask=async(type:string,payload:object)=>{const n=answers.length;sdk.send(type,{requestId:newRequestId(),...payload});await until(()=>answers.length>n,type);return answers.at(-1)!;};
 const learn=(ranks:Record<string,number>)=>ask(C2S.learnSkills,{ranks});
 const become=async(jobId:string)=>{
  sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});await until(()=>rt().state.level===10,"Lv 10");
  await metTrainer(room,sdk);
  const done=await ask(C2S.changeJob,{jobId});assert.equal(done.ok,true,JSON.stringify(done));return done;
 };
 return {sdk,rt,ask,learn,become,bagAtChange};
}

test("G5.92 a new Mage beside the trainer learns Mage skills in town, and the town room saves them",async()=>{
 const key="town-mage-"+newRequestId(),room=await town(),p=await enter(room,key);
 const changed=await p.become("mage");
 assert.equal(changed.growth!.skillPoints,9);assert.equal(changed.growth!.skillRanks["mage541.fire.1"]??0,0);
 const first=await p.learn({"mage541.fire.1":2,"mage541.mana":1});
 assert.equal(first.ok,true,JSON.stringify(first));
 assert.equal(first.growth!.skillRanks["mage541.fire.1"],2);assert.equal(first.growth!.skillPoints,6);
 await p.sdk.leave(true);await until(()=>(room as any).runtimes.size===0,"ออกจากห้อง");
 const back=await enter(await town(),key);
 const saved=back.rt().growth.snapshot(back.rt().state.level) as GrowthSnapshot;
 assert.equal(saved.jobId,"mage");assert.equal(saved.skillRanks["mage541.fire.1"],2);assert.equal(saved.skillRanks["mage541.mana"],1);assert.equal(saved.skillPoints,6);
});

test("G7.120 the class kit is worn in town at once: every player sees it, and the bag arrives before the answer",async()=>{
 const room=await town();
 for(const job of ["warrior","archer","mage","assassin"] as const){
  const p=await enter(room,`town-kit-${job}-`+newRequestId());
  await p.become(job);
  const gear=(room.state as any).players.get(p.sdk.sessionId).gear as Map<string,string>;
  for(const [slot,id] of CLASS_KITS[job]!)assert.equal(gear.get(slot),id,`${job} ${slot}`);
  assert.equal(gear.get("head"),undefined,job+": the class hat is not put on");
  const bag=p.bagAtChange[0]!;
  assert.ok(bag,job+": S2C.inventory before changeJobResult");
  assert.deepEqual((bag.equipped??[]).map(e=>[e.slot,e.itemTypeId]).sort(),CLASS_KITS[job]!.map(row=>[...row]).sort(),job);
  assert.equal(bag.stacks.filter(x=>x.itemTypeId===CLASS_KIT_HATS[job]).length,1,job+": the class hat waits in the bag");
 }
});

test("G5.92 the town still refuses a Mage: unknown ids, Warrior and Archer skills, a missing earlier skill, too high a rank, no points left",async()=>{
 const p=await enter(await town(),"town-mage-no-"+newRequestId());
 await p.become("mage");
 for(const id of ["mage541.nothing","warrior.thrust","archer.pierce","novice.slash"])
  assert.equal((await p.learn({[id]:1})).reason,"unknown-skill",id);
 assert.equal((await p.learn({"mage541.fire.1":1,"warrior.thrust":1})).reason,"unknown-skill","ปนกันก็ไม่ลงให้ทั้งชุด");
 assert.equal((await p.learn({"mage541.fire.2":1})).reason,"needs-prerequisite","ยังไม่ได้เรียนท่าก่อนหน้า");
 assert.equal((await p.learn({"mage541.fire.1":999})).reason,"over-cap","เกินระดับสูงสุด");
 assert.equal((await p.learn({"mage541.mana":10})).reason,"not-enough-points","มี 9 แต้ม");
 assert.deepEqual(p.rt().growth.record.skillsLearned,{},"ที่ถูกปฏิเสธต้องไม่ลงให้เลย");
 assert.equal((await p.learn({"mage541.mana":9})).ok,true);
 const none=await p.learn({"mage541.fire.1":1});
 assert.equal(none.ok,false);assert.equal(none.reason,"not-enough-points");
});

const giveTicket=(playerId:string)=>{const db=new DatabaseSync(join(dir,"save.sqlite"));try{db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)").run("ticket-"+playerId,playerId,ITEM.skillResetTicket);}finally{db.close();}};
const TRAINER=NPC_BY_ID.get(CLASS_TRAINER_ID)!;
const beside=(p:{rt:()=>any},away=0)=>{Object.assign(p.rt().state,{x:TRAINER.x+away,y:TRAINER.y});};

test("G4.41 skills are reset only beside Nadia, a resend after walking away gives the same answer, and Lv 31 pays one ticket",async()=>{
 const p=await enter(await town(),"town-reset-place-"+newRequestId());
 await p.become("assassin");
 assert.equal((await p.learn({"assassin.gust":5,"assassin.spin":1})).ok,true);
 const learned={...p.rt().growth.record.skillsLearned};
 beside(p,TALK_RANGE+30);
 const far=await p.ask(C2S.resetSkills,{});
 assert.deepEqual([far.ok,far.reason,far.refunded],[false,"not-at-trainer",0]);
 assert.deepEqual(p.rt().growth.record.skillsLearned,learned,"nothing changed");
 beside(p,TALK_RANGE-10);
 const id=newRequestId(),done=await p.ask(C2S.resetSkills,{requestId:id});
 assert.deepEqual([done.ok,done.refunded,done.growth!.skillPoints],[true,6,9]);
 beside(p,900);
 const again=await p.ask(C2S.resetSkills,{requestId:id});
 assert.deepEqual([again.ok,again.refunded],[true,6]);
 assert.equal((await p.learn({"assassin.gust":2})).ok,true);
 beside(p);p.rt().state.level=31;
 assert.equal((await p.ask(C2S.resetSkills,{})).reason,"no-ticket");
 const playerId=p.rt().playerId;
 giveTicket(playerId);
 const paid=await p.ask(C2S.resetSkills,{}) as Answer&{ticketUsed?:boolean};
 assert.deepEqual([paid.ok,paid.refunded,paid.ticketUsed],[true,2,true]);
 assert.equal((await p.ask(C2S.resetSkills,{})).reason,"nothing-to-reset");
});

// (G4.48 เจ้าของสั่ง 31 ธ.ค. 2026) ทุกอาชีพที่เปิดเล่นรีเซ็ตได้เหมือนกัน · อาชีพใหม่ใน FIRST_CLASSES เข้าลูปนี้เอง
for(const job of ["novice",...FIRST_CLASSES] as NoviceClass[])
 test(`G4.48 ${job}: reset at Nadia gives every point back, a resend changes nothing, Lv 31 pays one ticket, and skills can be learned again`,async()=>{
  const p=await enter(await town(),`town-reset-${job}-`+newRequestId());
  if(job==="novice"){p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});await until(()=>p.rt().state.level===10,"Lv 10");}
  else await p.become(job);
  const book=job==="novice"?NOVICE_SKILLS:[...CLASS_SKILLS[job].book.values()];
  const start=(id:string)=>job==="novice"?NOVICE_SKILLS.find(s=>s.id===id)!.startRank:0;
  const id=job==="novice"?NOVICE_SKILLS.find(s=>s.startRank===0&&s.kind!=="passive")!.id:castableSkills(job).find(s=>!s.needs)!.id;
  const snapshot=()=>p.rt().growth.snapshot(p.rt().state.level) as GrowthSnapshot,all=snapshot().skillPoints;
  beside(p);
  assert.equal((await p.ask(C2S.resetSkills,{})).reason,"nothing-to-reset");
  const got=await p.learn({[id]:2});
  assert.equal(got.ok,true,JSON.stringify(got));assert.equal(got.growth!.skillPoints,all-2);
  beside(p,TALK_RANGE+30);
  assert.equal((await p.ask(C2S.resetSkills,{})).reason,"not-at-trainer");
  assert.equal(snapshot().skillRanks[id],2,"อยู่ไกล: ไม่มีอะไรเปลี่ยน");
  beside(p);
  const requestId=newRequestId(),done=await p.ask(C2S.resetSkills,{requestId});
  assert.deepEqual([done.ok,done.refunded,done.growth!.skillPoints],[true,2,all]);
  // แถบลัดและ AUTO เอาสกิลออกเมื่อเซิร์ฟเวอร์บอกระดับ 0 มาตรง ๆ (HotbarItems.forget): ทุกสกิลต้องมีเลขมา
  for(const s of book)assert.equal(done.growth!.skillRanks[s.id],start(s.id),s.id);
  assert.equal((await p.learn({[id]:1})).ok,true,"เรียนใหม่ได้ทันที");
  const again=await p.ask(C2S.resetSkills,{requestId});
  assert.deepEqual([again.ok,again.refunded],[true,2],"คำขอเดิมส่งซ้ำ: คำตอบเดิม");
  assert.deepEqual([snapshot().skillRanks[id],snapshot().skillPoints],[1,all-1],"ไม่คืนแต้มซ้ำ");
  p.rt().state.level=31;
  assert.equal(snapshot().skillResetNeedsTicket,true);
  assert.equal((await p.ask(C2S.resetSkills,{})).reason,"no-ticket");
  giveTicket(p.rt().playerId);
  const paid=await p.ask(C2S.resetSkills,{}) as Answer&{ticketUsed?:boolean};
  assert.deepEqual([paid.ok,paid.refunded,paid.ticketUsed],[true,1,true]);
  assert.equal(snapshot().skillRanks[id],0);
 });

test("G5.92 point reset and stat points work for a Mage in town",async()=>{
 const p=await enter(await town(),"town-mage-reset-"+newRequestId());
 await p.become("mage");
 assert.equal((await p.learn({"mage541.fire.1":3})).ok,true);
 beside(p);
 const reset=await p.ask(C2S.resetSkills,{});
 assert.equal(reset.ok,true,JSON.stringify(reset));assert.equal(reset.refunded,3);
 assert.equal(reset.growth!.skillPoints,9);assert.equal(reset.growth!.skillRanks["mage541.fire.1"]??0,0);
 assert.equal((await p.ask(C2S.allocateStats,{add:{int:1}})).ok,true);
});

test("G5.92 Warrior, Archer and Novice in town behave as before",async()=>{
 const room=await town();
 for(const [job,own,other] of [["warrior","warrior.thrust","mage541.fire.1"],["archer","archer.volley","mage541.fire.1"]] as const){
  const p=await enter(room,`town-${job}-`+newRequestId());await p.become(job);
  assert.equal((await p.learn({[other]:1})).reason,"unknown-skill",job);
  const ok=await p.learn({[own]:1});assert.equal(ok.ok,true,`${job} ${JSON.stringify(ok)}`);assert.equal(ok.growth!.skillPoints,8);
 }
 const novice=await enter(room,"town-novice-"+newRequestId());
 assert.equal((await novice.learn({"mage541.fire.1":1})).reason,"class-locked");
});

test("Assassin job comes from the saved choice, spends real points and survives re-entry",async()=>{
 const key="town-knife-"+newRequestId(),room=await town(),p=await enter(room,key);
 const first=await p.become("assassin");
 assert.equal(first.growth!.skillTree,"assassin");
 assert.equal(first.growth!.skillPoints,9);
 assert.equal(p.rt().state.assassinTrial,true);
 assert.equal((await p.learn({"assassin.gust":10})).ok,false);
 assert.equal((await p.learn({"assassin.spin":1})).ok,false);
 assert.equal((await p.learn({"archer.volley":1})).ok,false);
 const got=await p.learn({"assassin.gust":5,"assassin.spin":1});
 assert.equal(got.ok,true);
 assert.equal(got.growth!.skillPoints,3);
 await p.sdk.leave(true);await until(()=>(room as any).runtimes.size===0,"leave");
 const back=await enter(await town(),key);
 const saved=back.rt().growth.snapshot(back.rt().state.level) as GrowthSnapshot;
 assert.equal(saved.jobId,"assassin");
 assert.equal(saved.skillRanks["assassin.gust"],5);
 assert.equal(saved.skillRanks["assassin.spin"],1);
 assert.equal(saved.skillPoints,3);
 assert.equal(back.rt().state.assassinTrial,true);
});

test("G7.155 stat card resets allocated stats only, respects exact unlocked stack and cannot be charged twice", async () => {
 const p=await enter(await town(),"stat-card-"+newRequestId());
 await p.become("mage");
 assert.equal((await p.learn({"mage541.fire.1":2})).ok,true);
 assert.equal((await p.ask(C2S.allocateStats,{add:{int:2,vit:1}})).ok,true);
 p.rt().state.level=31; // (G4.66) ถึงเลเวล 30 ฟรี ไม่ใช้การ์ด
 const previous=p.rt().growth.snapshot(p.rt().state.level) as GrowthSnapshot;
 const playerId=p.rt().playerId;
 const db=new DatabaseSync(join(dir,"save.sqlite"));
 try {
   const stackId="stat-card-"+playerId;
   const ticketId="skill-card-"+playerId;
   const add=db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked) VALUES (?, ?, ?, ?, 1, ?)");
   add.run(stackId,playerId,ITEM.statResetCard,2,1);
   add.run(ticketId,playerId,ITEM.skillResetTicket,1,0);
   assert.equal((await p.ask(C2S.resetSkills,{statStackId:ticketId})).reason,"no-ticket");
   assert.equal((await p.ask(C2S.resetSkills,{statStackId:stackId})).reason,"no-ticket");
   db.prepare("UPDATE item_stacks SET locked=0 WHERE stack_id=?").run(stackId);
   const requestId=newRequestId();
   const paid=await p.ask(C2S.resetSkills,{requestId,statStackId:stackId}) as Answer & {statReset?:true;ticketUsed?:boolean};
   assert.equal(paid.ok,true,JSON.stringify(paid));
   assert.equal(paid.statReset,true);
   assert.equal(paid.ticketUsed,true);
   assert.ok(paid.refunded!>0);
   assert.equal(paid.growth!.statPoints,previous.statPoints+paid.refunded!);
   assert.deepEqual(paid.growth!.skillRanks,previous.skillRanks);
   assert.equal(db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(stackId)!.qty,1);
   assert.equal((await p.ask(C2S.allocateStats,{add:{int:1}})).ok,true);
   const after=p.rt().growth.snapshot(p.rt().state.level).statPoints;
   const repeated=await p.ask(C2S.resetSkills,{requestId,statStackId:stackId});
   assert.equal(repeated.ok,true);
   assert.equal(repeated.growth!.statPoints,after);
   assert.equal(db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(stackId)!.qty,1);
   assert.equal(db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(ticketId)!.qty,1);
 } finally { db.close(); }
});

// (G4.66 เจ้าของสั่ง 2 ม.ค. 2027) "ก่อนเลเวล 30 ต้องรีสเตตัสฟรี ไม่ต้องใช้การ์ด กดได้ที่หน้าโปรไฟล์"
test("G4.66 stats reset free up to level 30 away from the trainer, keeps the card and the skills, never pays twice; level 31 needs a card", async () => {
 const p=await enter(await town(),"free-stats-"+newRequestId());
 await p.become("mage");
 assert.equal((await p.learn({"mage541.fire.1":2})).ok,true);
 const playerId=p.rt().playerId;
 const db=new DatabaseSync(join(dir,"save.sqlite"));
 try {
   const stackId="free-card-"+playerId,cards=()=>db.prepare("SELECT qty FROM item_stacks WHERE stack_id=?").get(stackId)!.qty;
   db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked) VALUES (?, ?, ?, ?, 1, 0)").run(stackId,playerId,ITEM.statResetCard,2);
   const st=p.rt().state;st.level=30;st.x=60;st.y=60; // ไกลครูนาเดีย
   assert.equal((await p.ask(C2S.resetSkills,{})).reason,"not-at-trainer","แต้มสกิลยังต้องไปหาครู");
   const ranks=()=>p.rt().growth.snapshot(st.level).skillRanks;
   const before=ranks();
   assert.equal((await p.ask(C2S.allocateStats,{add:{int:2,vit:1}})).ok,true);
   const left=p.rt().growth.snapshot(30).statPoints,requestId=newRequestId();
   const free=await p.ask(C2S.resetSkills,{requestId,stats:true}) as Answer & {statReset?:true;ticketUsed?:boolean};
   assert.deepEqual([free.ok,free.statReset,free.ticketUsed,cards()],[true,true,false,2],JSON.stringify(free));
   assert.ok(free.refunded!>0);
   assert.equal(free.growth!.statPoints,left+free.refunded!);
   assert.deepEqual(ranks(),before);
   const again=await p.ask(C2S.resetSkills,{requestId,stats:true});
   assert.deepEqual([again.ok,again.growth!.statPoints],[true,left+free.refunded!]);
   assert.equal((await p.ask(C2S.resetSkills,{stats:true})).reason,"nothing-to-reset");
   // กดจากการ์ดในกระเป๋าตอนยังฟรี: ไม่เสียการ์ด
   assert.equal((await p.ask(C2S.allocateStats,{add:{int:1}})).ok,true);
   assert.equal((await p.ask(C2S.resetSkills,{statStackId:stackId})).ok,true);
   assert.equal(cards(),2);
   // เลยเลเวล 30: ไม่มีการ์ดที่เลือก = ไม่คืน · มีการ์ด = หัก 1 ใบเหมือนเดิม
   st.level=31;
   assert.equal((await p.ask(C2S.allocateStats,{add:{int:1}})).ok,true);
   assert.equal((await p.ask(C2S.resetSkills,{stats:true})).reason,"no-ticket");
   assert.equal((await p.ask(C2S.resetSkills,{statStackId:stackId})).ok,true);
   assert.equal(cards(),1);
 } finally { db.close(); }
});
