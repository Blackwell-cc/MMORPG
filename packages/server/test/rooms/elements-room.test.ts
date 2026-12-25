// (G3.5 แชมป์ 25 ธ.ค.) ธาตุในห้องจริง: Archer ยิงสไลม์ใบไม้ (ธาตุน้ำ) ด้วยเมล็ด (พืช ×1.5) และตีตรา (ไฟ ×0.75)
// เทียบกับมอนตัวเดิมที่ตั้งธาตุเป็นธรรมดา (สุ่มคงที่ ดาเมจอื่นเท่ากันทุกครั้ง) · ลูกธนูปกติ = ไม่มีธาตุ · Novice/Warrior อยู่ใน shared/test/rules/elements.test.ts
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import {C2S,S2C,FIRST_MAP,type ChangeJobResult,type LearnSkillsResult} from "@upclass/shared";
import {BRAND,SEED} from "@upclass/shared/data/archer.ts";
import {emptyCollisionWorld} from "@upclass/shared/rules/collision.ts";
import {createServer} from "../../src/app.ts";
import {createMemoryServices} from "../../src/testing/memory-services.ts";
import {wrapNoviceLab} from "../../src/testing/novice-lab.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {resetFieldRoomConfig} from "../../src/rooms/config.ts";
import type {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {makeRoom,watch,until,newRequestId,sendAndWait,metTrainer,learnStarters} from "./helpers.ts";

let server:ColyseusTestServer;
before(async()=>{setNoviceMode(true);server=await bootFreePort(createServer(createMemoryServices(),{wrapRoom:wrapNoviceLab}));});
afterEach(async()=>{resetFieldRoomConfig();await server.cleanup();});
after(async()=>{await server.shutdown();setNoviceMode(false);});

test("Archer: plant skill ×1.5 and fire skill ×0.75 on a water slime, once per hit; basic arrow stays normal",async()=>{
  const {room,clock}=await makeRoom(server,{slimes:[{x:1240,y:800}],spawn:{x:1000,y:800},sight:emptyCollisionWorld(FIRST_MAP.width,FIRST_MAP.height)});
  const sdk=await server.sdk.joinById(room.roomId,{playerKey:"elements-"+newRequestId(),name:"ธาตุ"});
  const p=watch(sdk),jobs:ChangeJobResult[]=[],learned:LearnSkillsResult[]=[];
  sdk.onMessage(S2C.changeJobResult,(m:ChangeJobResult)=>jobs.push(m));
  sdk.onMessage(S2C.learnSkillsResult,(m:LearnSkillsResult)=>learned.push(m));
  for(const type of [S2C.mageBolt,S2C.quest,S2C.nameRequired])sdk.onMessage(type,()=>{});
  await until(()=>p.growths.length>0,"growth แรก");
  const rt=(room as FieldRoom)["runtimes"].get(p.sessionId)!,st=room.state.players.get(p.sessionId)!;
  const slime=room.monster("slime-1")!;
  assert.equal(slime.def.element,"water");
  /** ยิงหนึ่งครั้ง คืนฮิตแรกที่โดนสไลม์ */
  const shoot=async(kind:"basic"|"skill",skillId?:string)=>{
    clock.t+=20_000;rt.growth.mp=rt.growth.maxMp;slime.state.maxHp=50_000;slime.state.hp=50_000;
    const n=p.hits.length,acted=p.actions.length;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind,skillId,targetId:slime.id,aimX:slime.state.x,aimY:slime.state.y});
    const rejected=p.rejected.length;
    await until(()=>p.actions.length>acted||p.rejected.length>rejected,skillId??kind);
    assert.equal(p.rejected.length,rejected,`${skillId??kind} ปฏิเสธ: ${p.rejected.at(-1)?.reason}`);
    for(let i=0;i<30&&!p.hits.slice(n).some(h=>h.targetId===slime.id);i++){room.advance(100);await new Promise(r=>setTimeout(r,15));}
    return p.hits.slice(n).find(h=>h.targetId===slime.id)!;
  };
  p.sdk.send(C2S.noviceLab,{requestId:newRequestId(),action:"to10"});
  await until(()=>st.level===10,"Lv10");
  await metTrainer(room,p);p.sdk.send(C2S.changeJob,{requestId:newRequestId(),jobId:"archer"});
  await until(()=>jobs.length===1&&jobs[0]!.ok,"เป็น Archer");
  await learnStarters(room,p,"archer"); // (G5.92) เมล็ดและตีตราเริ่ม 0

  const basic=await shoot("basic");
  assert.equal(basic.element,undefined,"ลูกธนูปกติ = ธรรมดา");
  const seed=await shoot("skill",SEED.id),brand=await shoot("skill",BRAND.id);
  assert.deepEqual(seed.element,{edge:"strong",attack:"plant"});
  assert.deepEqual(brand.element,{edge:"weak",attack:"fire"});

  // มอนตัวเดิม ธาตุธรรมดา: ดาเมจก่อนคูณธาตุ
  Object.defineProperty(slime,"def",{value:{...slime.def,element:"normal"},configurable:true});
  const seed0=await shoot("skill",SEED.id),brand0=await shoot("skill",BRAND.id);
  assert.equal(seed0.element,undefined);assert.equal(brand0.element,undefined);
  assert.ok(Math.abs(seed.damage-Math.round(seed0.damage*1.5))<=1,`เมล็ด ${seed.damage} ≈ ${seed0.damage}×1.5`);
  assert.ok(Math.abs(brand.damage-Math.round(brand0.damage*0.75))<=1,`ตีตรา ${brand.damage} ≈ ${brand0.damage}×0.75`);
});
