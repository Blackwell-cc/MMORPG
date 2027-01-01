import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { C2S } from "@upclass/shared";
import { FURNACE_LOOT, FURNACE_ITEMS, FURNACE_GEAR, FURNACE_RECIPES } from "@upclass/shared/data/furnace-gear.ts";
import { BOAR_ID } from "@upclass/shared/data/furnace-boar.ts";
import { rollAccessoryQuality, rollForestQuality } from "@upclass/shared/data/meadow-quality.ts";
import { WATCHTOWER } from "@upclass/shared/data/maps.ts";
import { ROOM_WATCHTOWER } from "@upclass/shared/data/world.ts";
import { WEST_OPEN } from "@upclass/shared/data/west-access.ts";
import { WORKSHOP, recipeKey } from "@upclass/shared/data/workshop.ts";
import { tradable } from "../../src/social/exchange.ts";
import { calendarFor, OakCalendar } from "../../src/rooms/oakheart.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { createServer } from "../../src/app.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join as enter, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Furnace • all 16 approved rolls, 11 exchanges, no ring recipe, bound shard and grades",()=>{
  const {items}=JSON.parse(readFileSync(new URL("../../../../previews/watchtower-loot/loot.json",import.meta.url),"utf8"));
  assert.equal(new Set(FURNACE_LOOT.map(i=>i.id)).size,16);
  assert.equal(FURNACE_RECIPES.length,11);
  for(const item of items){
    const {id,qty,chancePct,name,sell,exchangeCost}=item;
    assert.deepEqual(FURNACE_LOOT.find(i=>i.id===id),{id,qty,chancePct});
    const info=FURNACE_ITEMS.find(i=>i.id===id)!;
    assert.equal(info.name,name);
    assert.equal(info.sell,sell);
    const recipes=WORKSHOP.filter(i=>recipeKey(i)===id);
    assert.equal(recipes.length,exchangeCost?1:0);
    if(exchangeCost){
      assert.deepEqual(recipes[0]!.ingredients,[{itemTypeId:"wtfb-shard",qty:exchangeCost}]);
      assert.equal(recipes[0]!.fee,0);
    }
  }
  assert.equal(tradable("wtfb-shard"),false);
  for(const gear of FURNACE_GEAR.filter(g=>g.slot!=="accessory-1")){
    // แหวนทอย 5 เกรด ตรวจใน shared/test/rules/accessories.test.ts
    for(const [count,n] of [.59999,.6,.85].entries()){
      const q=rollForestQuality(gear.id,randomUUID(),()=>n)!;
      assert.equal(q.options.length,count);
      assert.equal(new Set(q.options.map(o=>o.id)).size,count);
    }
  }
});

test("Furnace • watchtower minute rolls, 180th miss, warning and cooldown",()=>{
  const w=new OakCalendar(undefined,false,false,true);
  for(let i=0;i<180;i++){
    assert(!w.defeat(i*60000,"r",()=>.00301));
    assert(!w.defeat(i*60000+1,"r2",()=>0));
  }
  assert(w.defeat(180*60000,"r2",()=>.00899));
  const v=w.data.visit!;
  assert.equal(v.arrives,181*60000);
  assert.equal(v.ends-v.arrives,420000);
  w.engage(v.arrives);
  assert.equal(v.ends-v.arrives,480000);
  w.finish(v.ends);
  assert(!w.defeat(v.ends+3599999,"r",()=>0));
  assert(w.defeat(v.ends+3600000,"r",()=>.00299));
});

test("Furnace • normal watchtower room, two personal rolls, no duplicate account or bystander loot",{skip:!WEST_OPEN},async()=>{
  const services=createDurableServices(":memory:",{sqlite:{checkpointWorker:false}});
  const keys=["account.one.a","account.two.a","account.one.b","furnace-watcher"];
  const ids:string[]=[];
  for(const key of keys){
    const {playerId}=await services.save.loadOrCreatePlayer(key,"Hero");
    await services.world.setLastMap(playerId,WATCHTOWER.id);
    ids.push(playerId);
  }
  const server=await bootFreePort(createServer(services));
  try{
    const clock={t:1000000};
    // Deterministic roll below even the ring threshold. Production uses the room RNG.
    configureFieldRoom({manualClock:clock,random:()=>.00045,monsterPack:null,farmCrowd:false,monsterBreak:true,arrivalGuardMs:0});
    const room=await server.createRoom(ROOM_WATCHTOWER,{}) as unknown as FieldRoom;
    const players:Awaited<ReturnType<typeof enter>>[]=[];
    for(const [i,k] of keys.entries())players.push(await enter(server,room,k,"Hero"+i));
    const w=calendarFor(services,false,false,true);
    assert(w.defeat(clock.t,room.roomId,()=>0));
    room.advance(60100);
    const boss=room.monster(BOAR_ID)!;
    for(const [i,c] of players.entries()){
      const p=room.state.players.get(c.sessionId)!;
      Object.assign(p,{x:boss.home.x+70,y:boss.home.y,level:27,hp:4000,maxHp:4000});
      if(i<3)boss.onDamaged(ids[i]!,c.sessionId,[500,350,150][i]!,p,0);
    }
    // Keep the real final hit, reward and pickup paths. Shorten only the encounter.
    boss.state.hp=1;boss.state.shield=0;
    const a=players[0]!;
    await sendAndWait(room,a,C2S.attack,{requestId:newRequestId(),kind:"basic",targetId:boss.id,aimX:boss.state.x,aimY:boss.state.y});
    room.advance(950);
    assert(!boss.alive);
    await until(()=>a.rewards.length===1 && players[1]!.rewards.length===1,"two rewards");
    const drops=[...room.state.drops.values()];
    assert.equal(drops.length,32);
    for(const id of ids.slice(0,2)){
      const mine=drops.filter(d=>d.priorityOwnerId===id);
      assert.deepEqual(mine.map(d=>d.itemTypeId).sort(),FURNACE_LOOT.map(d=>d.id).sort());
    }
    const ring=drops.find(d=>d.itemTypeId==="wtfb-ring" && d.priorityOwnerId===ids[0])!;
    for(const i of [3,1,0]){
      const c=players[i]!;
      Object.assign(room.state.players.get(c.sessionId)!,{x:ring.x,y:ring.y});
      await sendAndWait(room,c,C2S.pickup,{requestId:newRequestId(),dropId:ring.id});
      assert.equal((await services.save.getInventory(ids[i]!)).some(s=>s.itemTypeId==="wtfb-ring"),i===0);
    }
    room.advance(2000);
    assert(!room.monster(BOAR_ID));
    assert.equal(room.state.drops.size,31);
    assert.deepEqual(players.map(c=>c.rewards.length),[1,1,0,0]);
  }finally{
    resetFieldRoomConfig();await server.cleanup();await server.shutdown();await services.save.close();
  }
});

test("Furnace • restart preserves all four clocks, gear, grades and single-use workshop receipts",async()=>{
  const dir=mkdtempSync(join(tmpdir(),"upclass-furnace-"));
  const open=()=>createDurableServices(join(dir,"test.sqlite"),{sqlite:{checkpointWorker:false}});
  let s=open();
  try{
    const {playerId}=await s.save.loadOrCreatePlayer("account.forge.a","Smith");
    const alt=await s.save.loadOrCreatePlayer("account.forge.b","SmithAlt");
    assert.equal(s.oak!.account(playerId),s.oak!.account(alt.playerId));
    const tower=calendarFor(s,false,false,true);
    tower.defeat(0,"w",()=>0);
    tower.engage(60001);
    calendarFor(s,false,true).finish(700);
    calendarFor(s,true).finish(500);
    calendarFor(s).finish(300);
    const take=async(itemTypeId:string,qty=1)=>{
      const quality=rollAccessoryQuality(itemTypeId,randomUUID(),()=>.94)??rollForestQuality(itemTypeId,randomUUID(),()=>.94);
      const [drop]=s.loot.spawnDrops({monsterId:BOAR_ID,topDamagePlayerId:playerId,x:1,y:1,now:1,
        drops:[{itemTypeId,qty,ownerId:playerId,personal:true,ownerForLife:true,...(quality&&{quality})}]});
      const pickup=()=>s.loot.pickup({playerId,playerX:1,playerY:1,requestId:randomUUID(),dropId:drop!.dropId,now:2});
      const res=await pickup();
      assert.ok(res.ok&&res.stack);
      assert.equal((await pickup()).ok,false);
      return res.stack.stackId;
    };
    for(const item of FURNACE_GEAR.filter(i=>!i.kind || i.kind==="sword" || i.kind==="shield")){
      const stackId=await take(item.id);
      const equip=(level:number)=>s.equipment.answer({requestId:randomUUID(),playerId,kind:"equip",level,role:"warrior",stackId,dead:false});
      assert(!(await equip(34)).ok);
      assert((await equip(35)).ok);
    }
    const cost=FURNACE_RECIPES.reduce((n,r)=>n+r.ingredients[0].qty,0);
    await take("wtfb-shard",cost);
    await take("wtfb-leaf",1);
    await take("wtfb-dew",1);
    const requests=[...FURNACE_RECIPES.map(i=>i.output),"wtfb-hp","wtfb-mp"].map(itemTypeId=>
      ({itemTypeId,playerId,npcId:"potion-seller",requestId:randomUUID(),qty:1}));
    for(const input of requests){
      const receipt=await s.items.brew(input);
      assert.equal(typeof receipt,"object",input.itemTypeId);
      assert.deepEqual(await s.items.brew(input),receipt);
    }
    const before=await s.save.getInventory(playerId);
    assert(!before.some(i=>["wtfb-shard","wtfb-leaf","wtfb-dew"].includes(i.itemTypeId)));
    for(const {output} of FURNACE_RECIPES){
      const parts=before.filter(i=>i.itemTypeId===output);
      assert.equal(parts.length,1,output);
      assert(parts[0]!.quality);
    }
    for(const id of ["potion.hp-m","potion.mp-m"])assert(before.some(i=>i.itemTypeId===id));
    const worn=await s.equipment.getEquipped(playerId);
    assert.equal(worn.length,6);
    assert(worn.every(i=>i.quality?.options.length===2));
    await s.save.close();s=open();
    assert.deepEqual(calendarFor(s,false,false,true).data,tower.data);
    calendarFor(s,false,false,true).finish(60002);
    assert.equal(new OakCalendar(s.oak,false,false,true).data.next,3660002);
    assert.equal(calendarFor(s).data.next,3600300);
    assert.equal(calendarFor(s,true).data.next,3600500);
    assert.equal(calendarFor(s,false,true).data.next,3600700);
    assert.equal(typeof await s.items.brew(requests[0]!),"object");
    assert.deepEqual(await s.save.getInventory(playerId),before);
    assert.deepEqual(await s.equipment.getEquipped(playerId),worn);
  }finally{
    await s.save.close();
    rmSync(dir,{recursive:true,force:true});
  }
});
