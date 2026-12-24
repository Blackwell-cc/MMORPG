// (แชมป์ G10.65 · 25 ธ.ค. 2026) เควสเลือกเส้นทางอาชีพผ่านห้องเมืองจริง: Novice Lv 10 คุยกับครูนาเดีย → เซิร์ฟเวอร์บันทึก (quest_progress เดิม)
// ปลดล็อกการเปลี่ยนอาชีพ · ยังไม่คุย = เซิร์ฟเวอร์ปฏิเสธ "trainer" · คุยซ้ำนับครั้งเดียว · เปลี่ยนอาชีพแล้วครูพูดบทหลังเปลี่ยน ไม่ล็อก
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import {C2S,S2C,type ChangeJobResult,type GrowthSnapshot,type InteractionEvent,type RejectedEvent} from "@upclass/shared";
import {ROOM_TOWN,TOWN_MAP_ID} from "@upclass/shared/data/world.ts";
import {configureEntry,resetEntry} from "../../src/world/entry.ts";
import {NPC_BY_ID} from "@upclass/shared/data/npcs.ts";
import {CLASS_PATH_MESSAGE,CLASS_PATH_QUEST_ID,CLASS_TRAINER_ID,TRAINER_LINES,type ClassPathView} from "@upclass/shared/data/class-path-quest.ts";
import {createServer} from "../../src/app.ts";
import {createMemoryServices} from "../../src/testing/memory-services.ts";
import {wrapNoviceLab} from "../../src/testing/novice-lab.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {worldStore} from "../../src/world/world-services.ts";
import type {TownRoom} from "../../src/town/TownRoom.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {until,newRequestId} from "../rooms/helpers.ts";

let server:ColyseusTestServer;
before(async()=>{setNoviceMode(true);configureEntry({newCharacterMap:TOWN_MAP_ID});server=await bootFreePort(createServer(createMemoryServices(),{wrapRoom:wrapNoviceLab}));});
afterEach(async()=>{await server.cleanup();});
after(async()=>{await server.shutdown();setNoviceMode(false);resetEntry();});

const TRAINER=NPC_BY_ID.get(CLASS_TRAINER_ID)!;

async function enter(room:TownRoom,key:string){
 const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"ศิษย์ครู"});
 const growths:GrowthSnapshot[]=[],jobs:ChangeJobResult[]=[],talks:InteractionEvent[]=[],rejected:RejectedEvent[]=[],paths:ClassPathView[]=[];
 sdk.onMessage(S2C.growth,m=>growths.push(m));sdk.onMessage(S2C.changeJobResult,m=>jobs.push(m));
 sdk.onMessage(S2C.interaction,m=>talks.push(m));sdk.onMessage(S2C.rejected,m=>rejected.push(m));
 sdk.onMessage(CLASS_PATH_MESSAGE,m=>paths.push(m));
 sdk.onMessage("*",()=>{});
 await until(()=>growths.length>0&&paths.length>0,"growth + classPath ตอนเข้า");
 const rt=()=>(room as any).runtimes.get(sdk.sessionId)!;
 const standAt=(x:number,y:number)=>{rt().state.x=x;rt().state.y=y;};
 const talk=async()=>{const n=talks.length,r=rejected.length;sdk.send(C2S.interact,{requestId:newRequestId(),targetId:CLASS_TRAINER_ID});await until(()=>talks.length>n||rejected.length>r,"คำตอบคุยกับครู");return talks.length>n?talks.at(-1)!:undefined;};
 const change=async(jobId:string)=>{const n=jobs.length;sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId});await until(()=>jobs.length>n,"ผลเปลี่ยนอาชีพ");return jobs.at(-1)!;};
 const to10=async()=>{sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});await until(()=>rt().state.level===10,"Lv10");};
 return {sdk,rt,standAt,talk,change,to10,paths,rejected};
}

test("G10.65 Novice below Lv 10 hears T01 and nothing unlocks; at Lv 10 the class change is refused until Nadia is talked to",async()=>{
 const room=await server.createRoom(ROOM_TOWN,{}) as unknown as TownRoom;
 const p=await enter(room,"class-path-"+newRequestId());
 assert.deepEqual(p.paths.at(-1),{talked:false},"ตัวใหม่ยังไม่ได้คุย");
 p.standAt(TRAINER.x,TRAINER.y+60);
 const early=await p.talk();
 assert.deepEqual(early?.lines,[TRAINER_LINES.early]);assert.equal(early?.classPath,undefined);
 await p.to10();
 const refused=await p.change("warrior");
 assert.equal(refused.ok,false);assert.equal(refused.reason,"trainer");assert.equal(refused.growth.jobId,"novice");
});

test("G10.65 Lv 10 talk is saved once, unlocks the change, survives a rejoin, and after the change Nadia says C16 with no lock",async()=>{
 const key="class-path-"+newRequestId();
 const room=await server.createRoom(ROOM_TOWN,{}) as unknown as TownRoom;
 const p=await enter(room,key);
 await p.to10();
 p.standAt(TRAINER.x+5000,TRAINER.y);
 assert.equal(await p.talk(),undefined,"ไกลเกินคุยไม่ได้");
 assert.equal(p.rejected.at(-1)?.reason,"too-far");
 p.standAt(TRAINER.x,TRAINER.y+60);
 const met=await p.talk();
 assert.deepEqual(met?.lines,[TRAINER_LINES.quest]);assert.equal(met?.classPath,true);
 const again=await p.talk();
 assert.equal(again?.classPath,true,"คุยซ้ำก่อนเลือกอาชีพยังเปิดหน้าเลือกได้");
 const rows=(await worldStore().getQuests(p.rt().playerId)).filter(r=>r.questId===CLASS_PATH_QUEST_ID);
 assert.deepEqual(rows.map(r=>[r.progress,r.goal]),[[1,1]],"นับครั้งเดียว");
 // เข้าใหม่: เซิร์ฟเวอร์บอกว่าคุยแล้ว (ตัวที่ถึง Lv 10 แล้วเห็นเควสหรือไม่เห็นตามที่บันทึก)
 await p.sdk.leave(true);
 await until(()=>(room as any).runtimes.size===0,"ออกจากห้อง").catch(()=>{});
 const room2=await server.createRoom(ROOM_TOWN,{}) as unknown as TownRoom;
 const back=await enter(room2,key);
 assert.deepEqual(back.paths.at(-1),{talked:true});
 const changed=await back.change("mage");
 assert.equal(changed.ok,true,JSON.stringify(changed));assert.equal(changed.growth.jobId,"mage");
 back.standAt(TRAINER.x,TRAINER.y+60);
 const after=await back.talk();
 assert.deepEqual(after?.lines,[TRAINER_LINES.after]);assert.equal(after?.classPath,undefined);
});
