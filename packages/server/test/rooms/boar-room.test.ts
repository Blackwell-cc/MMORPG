import {test} from "node:test";
import assert from "node:assert/strict";
import {WATCHTOWER} from "@upclass/shared/data/maps.ts";
import {BOAR_ID} from "@upclass/shared/data/furnace-boar.ts";
import {ROOM_WATCHTOWER} from "@upclass/shared/data/world.ts";
import {WEST_OPEN} from "@upclass/shared/data/west-access.ts";
import {createDurableServices} from "../../src/persistence/index.ts";
import {createServer} from "../../src/app.ts";
import {configureFieldRoom,resetFieldRoomConfig} from "../../src/rooms/config.ts";
import {OakCalendar} from "../../src/rooms/oakheart.ts";
import type {FieldRoom} from "../../src/rooms/FieldRoom.ts";
import {bootFreePort} from "./boot-free-port.ts";
import {join} from "./helpers.ts";

test("Watchtower trial • a charge hits each fighter once and a separate ember pulse can be dodged", {skip:!WEST_OPEN}, async()=>{
  const services=createDurableServices(":memory:",{sqlite:{checkpointWorker:false}});
  const keys=["boar-striker","boar-dodger","boar-watcher"];
  const ids=[];
  for(const key of keys){
    const {playerId}=await services.save.loadOrCreatePlayer(key,"Hero");
    await services.world.setLastMap(playerId,WATCHTOWER.id);
    ids.push(playerId);
  }
  const server=await bootFreePort(createServer(services));
  try{
    const calendar=new OakCalendar(undefined,false,false,true);
    const clock={t:1000000};
    configureFieldRoom({manualClock:clock,random:()=>.5,farmCrowd:false,monsterPack:null,
      monsterBreak:true,arrivalGuardMs:0,watchtowerCalendar:calendar});
    const room=await server.createRoom(ROOM_WATCHTOWER,{}) as unknown as FieldRoom;
    const players=[];
    for(const [i,k] of keys.entries())players.push(await join(server,room,k,"Hero"+i));
    calendar.defeat(clock.t,room.roomId,()=>0);
    room.advance(60100);
    const b=room.monster(BOAR_ID)!;
    const party=players.map(v=>room.state.players.get(v.sessionId)!);
    for(const [i,v] of party.entries()){
      Object.assign(v,{x:b.home.x+325,y:b.home.y,hp:4000,maxHp:4000,level:27});
      if(i<2)b.onDamaged(ids[i]!,players[i]!.sessionId,10,v,0);
    }
    room.advance(50);
    const a=b.attack!;
    assert.equal(a.move.moveId,"boar.breach");
    room.advance(2150);
    const first=party.map(v=>4000-v.hp);
    assert.ok(first[0]!>0 && first[0]!<=288);
    assert.equal(first[1],first[0]);
    assert.equal(first[2],0);
    party[1]!.y+=195;
    room.advance(1150);
    const extra=party.map((v,i)=>4000-v.hp-first[i]!);
    assert.ok(extra[0]!>0 && extra[0]!<=88);
    assert.equal(extra[1],0);
    assert.equal(extra[2],0);
  }finally{resetFieldRoomConfig();await server.cleanup();await server.shutdown();}
});
