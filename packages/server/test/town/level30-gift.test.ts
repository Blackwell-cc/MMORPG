// (แชมป์ G10.84 · 31 ธ.ค. 2026) เควส Lv 30 ไปหาพริม รับการ์ดฟรี 2 ใบ ผ่านห้องเมืองจริงกับไฟล์เซฟ SQLite:
// Lv 29 ไม่ได้ · ไกลไม่ได้ · ได้ครบสองใบครั้งเดียว (กดซ้ำ ส่งซ้ำ เข้าใหม่ เปิดเซิร์ฟเวอร์ใหม่) · ช่องเต็มไม่ได้สักใบ · ขายไม่ได้
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {DatabaseSync} from "node:sqlite";
import {C2S,S2C,type InteractionEvent,type RejectedEvent,type SellResult} from "@upclass/shared";
import {ROOM_TOWN,TOWN_MAP_ID} from "@upclass/shared/data/world.ts";
import {NPC_BY_ID,TALK_RANGE} from "@upclass/shared/data/npcs.ts";
import {ITEM} from "@upclass/shared/data/items.ts";
import {LEVEL30_GIFT,LEVEL30_GIFT_MESSAGE,LEVEL30_GIFT_TEXT,type Level30GiftView} from "@upclass/shared/data/level30-gift.ts";
import {configureEntry,resetEntry} from "../../src/world/entry.ts";
import {createServer} from "../../src/app.ts";
import {createDurableServices} from "../../src/persistence/index.ts";
import {createLevel30Gift} from "../../src/world/level30-gift.ts";
import {bagRulesOf} from "../../src/shop/shop-service.ts";
import type {TownRoom} from "../../src/town/TownRoom.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {until,newRequestId} from "../rooms/helpers.ts";

const PRIM=NPC_BY_ID.get(LEVEL30_GIFT.npcId)!;
const CARDS=[ITEM.statResetCardBound,ITEM.skillResetTicketBound]; // (G7.158) แบบติดตัวละคร

/** เซิร์ฟเวอร์หนึ่งตัวบนไฟล์เซฟนี้ ปิดแล้วเปิดใหม่ได้ */
async function boot(file:string,options:Parameters<typeof createDurableServices>[1]={}){
 configureEntry({newCharacterMap:TOWN_MAP_ID});
 const services=createDurableServices(file,options);
 const server=await bootFreePort(createServer(services));
 const enter=async(key:string)=>{
  const room=await server.createRoom(ROOM_TOWN,{}) as unknown as TownRoom;
  const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:"รับของขวัญ"});
  const talks:InteractionEvent[]=[],rejected:RejectedEvent[]=[],views:Level30GiftView[]=[],sold:SellResult[]=[];let bags=0;
  sdk.onMessage(S2C.interaction,m=>talks.push(m));sdk.onMessage(S2C.rejected,m=>rejected.push(m));
  sdk.onMessage(LEVEL30_GIFT_MESSAGE,m=>views.push(m));sdk.onMessage(S2C.sellResult,m=>sold.push(m));sdk.onMessage(S2C.inventory,()=>{bags++;});
  sdk.onMessage("*",()=>{});
  await until(()=>views.length>0&&bags>0,"level30Gift + กระเป๋าตอนเข้า");
  const rt=()=>(room as any).runtimes.get(sdk.sessionId)!;
  const stand=(away=60)=>{rt().state.x=PRIM.x;rt().state.y=PRIM.y+away;};
  stand();
  const talk=async(requestId=newRequestId())=>{const n=talks.length+rejected.length;sdk.send(C2S.interact,{requestId,targetId:PRIM.id});await until(()=>talks.length+rejected.length>n,"คำตอบ");return talks.at(-1);};
  const cards=async()=>{const bag=await services.save.getInventory(rt().playerId);return CARDS.map(id=>bag.filter(s=>s.itemTypeId===id).reduce((n,s)=>n+s.qty,0));};
  const leave=async()=>{await sdk.leave(true);await until(()=>(room as any).runtimes.size===0,"ออกจากห้อง");};
  return {sdk,rt,stand,talk,cards,leave,talks,rejected,views,sold,bags:()=>bags,level:(lv:number)=>{rt().state.level=lv;}};
 };
 return {services,server,enter,close:async()=>{await server.shutdown();await services.save.close();}};
}
async function withFile(run:(file:string)=>Promise<void>){
 const dir=mkdtempSync(join(tmpdir(),"level30-gift-"));
 try{await run(join(dir,"save.sqlite"));}finally{resetEntry();rmSync(dir,{recursive:true,force:true,maxRetries:5});}
}

test("G10.84 Lv 29 opens the shop as before, too far is refused, Lv 30 gets both cards once, then the shop opens",()=>withFile(async file=>{
 const s=await boot(file);
 try{
  const p=await s.enter("gift-"+newRequestId());
  assert.deepEqual(p.views,[{claimed:false}],"บอกทุกเลเวล ถึง 30 เมื่อไรเควสขึ้นเอง");
  p.level(29);
  const early=await p.talk();
  assert.equal(early?.level30Gift,undefined);assert.equal(early?.shop?.npcId,PRIM.id);assert.deepEqual(await p.cards(),[0,0]);
  p.level(30);p.stand(TALK_RANGE+30);
  await p.talk();
  assert.equal(p.rejected.at(-1)?.reason,"too-far");assert.deepEqual(await p.cards(),[0,0]);
  p.stand();
  const id=newRequestId(),before=p.bags();
  const got=await p.talk(id);
  assert.equal(got?.level30Gift,"given");assert.deepEqual(got?.lines,[LEVEL30_GIFT_TEXT.given]);assert.equal(got?.shop,undefined);
  assert.deepEqual(await p.cards(),[1,1]);
  await until(()=>p.bags()>before,"กระเป๋าใหม่ส่งถึงเครื่องผู้เล่น");
  // ส่งซ้ำรหัสเดิม = คำตอบเดิม ไม่ได้เพิ่ม
  assert.equal((await p.talk(id))?.level30Gift,"given");assert.deepEqual(await p.cards(),[1,1]);
  const shop=await p.talk();
  assert.equal(shop?.level30Gift,undefined);assert.equal(shop?.kind,"shop");assert.equal(shop?.shop?.npcId,PRIM.id);
  // การ์ดฟรีขายเป็นเงินไม่ได้
  for(const itemTypeId of CARDS){
   const n=p.sold.length;p.sdk.send(C2S.sell,{requestId:newRequestId(),npcId:PRIM.id,itemTypeId,qty:1});
   await until(()=>p.sold.length>n,"ผลขาย");assert.deepEqual([p.sold.at(-1)!.ok,p.sold.at(-1)!.reason],[false,"not-sellable"]);
  }
  assert.deepEqual(await p.cards(),[1,1]);
 }finally{await s.close();}
}));

test("G10.84 many requests at once, a rejoin and a server restart never give a second pair; a character past Lv 30 gets it too",()=>withFile(async file=>{
 const key="gift-"+newRequestId();let s=await boot(file);
 try{
  let p=await s.enter(key);
  p.level(47);
  for(let i=0;i<8;i++)p.sdk.send(C2S.interact,{requestId:newRequestId(),targetId:PRIM.id});
  await until(()=>p.talks.length===8,"8 คำตอบ");
  assert.equal(p.talks.filter(t=>t.level30Gift==="given").length,1);assert.deepEqual(await p.cards(),[1,1]);
  await p.leave();
  p=await s.enter(key);
  assert.deepEqual(p.views,[{claimed:true}]);p.level(47);
  assert.equal((await p.talk())?.shop?.npcId,PRIM.id);assert.deepEqual(await p.cards(),[1,1]);
  await s.close();s=await boot(file);
  p=await s.enter(key);
  assert.deepEqual(p.views,[{claimed:true}]);p.level(48);
  assert.equal((await p.talk())?.level30Gift,undefined);assert.deepEqual(await p.cards(),[1,1]);
  // ตัวละครอื่นในไฟล์เดียวกันยังได้ของตัวเอง
  const other=await s.enter("gift-"+newRequestId());
  assert.deepEqual(other.views,[{claimed:false}]);other.level(30);
  assert.equal((await other.talk())?.level30Gift,"given");assert.deepEqual(await other.cards(),[1,1]);
 }finally{await s.close();}
}));

test("G10.84 no free slot or only one: neither card, the reason is said, the shop is offered, the quest stays; weight does not count",()=>withFile(async file=>{
 const s=await boot(file,{loot:{maxBagStacks:3,maxBagWeight:1}});
 try{
  const p=await s.enter("gift-"+newRequestId());p.level(30);
  const db=new DatabaseSync(file),playerId=p.rt().playerId;
  const add=(id:string)=>db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)").run(id+playerId,playerId,ITEM.slimeJelly);
  db.prepare("DELETE FROM item_stacks WHERE player_id=?").run(playerId);
  try{
   add("a");add("b");add("c");
   for(const free of [0,1]){
    if(free)db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("c"+playerId);
    const full=await p.talk();
    assert.equal(full?.level30Gift,"bag-full",`ว่าง ${free}`);assert.deepEqual(full?.lines,[LEVEL30_GIFT_TEXT.full]);assert.equal(full?.shop?.npcId,PRIM.id);
    assert.deepEqual(await p.cards(),[0,0],`ว่าง ${free} ไม่ได้สักใบ`);assert.equal(await s.services.level30Gift!.claimed(playerId),false);
   }
   db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("b"+playerId);
  }finally{db.close();}
  assert.equal((await p.talk())?.level30Gift,"given","น้ำหนักเกินเพดานก็ยังรับได้");assert.deepEqual(await p.cards(),[1,1]);
 }finally{await s.close();}
}));

test("G10.84 the save itself refuses a second claim even if the check before it is raced",()=>withFile(async file=>{
 const s=createDurableServices(file);
 try{
  const {playerId}=await s.save.loadOrCreatePlayer("race","แข่งกันรับ");
  const blind=createLevel30Gift({getQuests:async()=>[],commitQuestStep:i=>(s.save as any).commitQuestStep(i)},bagRulesOf());
  assert.equal(await blind.claim(playerId,29),"none");
  assert.deepEqual((await Promise.all([blind.claim(playerId,30),blind.claim(playerId,30),blind.claim(playerId,30)])).sort(),["given","none","none"]);
  const bag=await s.save.getInventory(playerId);
  for(const id of CARDS)assert.equal(bag.filter(x=>x.itemTypeId===id).reduce((n,x)=>n+x.qty,0),1);
 }finally{await s.save.close();}
}));
