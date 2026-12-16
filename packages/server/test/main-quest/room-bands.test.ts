import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "../../src/app.ts";
import {memorySaves} from "../persistence/temp-save.ts";
import {bootFreePort} from "../rooms/boot-free-port.ts";
import {configureFieldRoom,resetFieldRoomConfig,currentFieldRoomConfig} from "../../src/rooms/config.ts";
import {currentTownRoomConfig} from "../../src/town/config.ts";
import {ROOM_FIELD} from "@upclass/shared";
import {isBlocked} from "@upclass/shared/rules/collision.ts";
import {MAIN_QUEST_SITES,MAIN_QUEST_POINTS} from "@upclass/shared/data/main-quests.ts";
test("real FieldRoom creates 32 authoritative level variants at collision-safe homes",async t=>{
 const services=memorySaves(t),server=await bootFreePort(createServer(services));t.after(()=>server.shutdown());
 configureFieldRoom({questLevelBands:true,manualClock:{t:1000000}});t.after(resetFieldRoomConfig);
 const room:any=await server.createRoom(ROOM_FIELD,{});
 assert.equal(room.state.monsters.size,32);
 for(const site of MAIN_QUEST_SITES){
 const m=room.state.monsters.get("band-"+site.id);assert.ok(m);assert.equal(m.level,site.level);
 assert.ok(!isBlocked(currentFieldRoomConfig().collision,m.x,m.y,12),site.id);
 }
});
test("prototype quest points are not inside world collision",()=>{
 for(const p of Object.values(MAIN_QUEST_POINTS)){
 const world=p.mapId==="town-01"?currentTownRoomConfig().collision:currentFieldRoomConfig().collision;
 assert.ok(!isBlocked(world,p.x,p.y,18),p.id);
 }
});
