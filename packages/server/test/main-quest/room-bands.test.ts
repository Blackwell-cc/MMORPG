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
// (G6.76 G6.100) ทุ่งใบอ่อนมีจุดเพิ่มและตัวเดี่ยวนอก 32 จุดเควสหลัก (meadow-crowd.ts) · 32 จุดเดิมยังอยู่ครบด้วยรหัสและเลเวลเดิม
import {MEADOW_CROWD_SITES,MEADOW_LOOSE_SITES} from "@upclass/shared/data/meadow-crowd.ts";
test("real FieldRoom creates 32 authoritative level variants at collision-safe homes",async t=>{
 const services=memorySaves(t),server=await bootFreePort(createServer(services));t.after(()=>server.shutdown());
 configureFieldRoom({questLevelBands:true,manualClock:{t:1000000}});t.after(resetFieldRoomConfig);
 const room:any=await server.createRoom(ROOM_FIELD,{});
 assert.equal(room.state.monsters.size,MAIN_QUEST_SITES.length+MEADOW_CROWD_SITES.length+MEADOW_LOOSE_SITES.length);
 for(const site of MAIN_QUEST_SITES){
 const m=room.state.monsters.get("band-"+site.id);assert.ok(m);assert.equal(m.level,site.level);
 assert.ok(!isBlocked(currentFieldRoomConfig().collision,m.x,m.y,room.monster("band-"+site.id).def.bodyRadius),site.id);
 }
});
test("prototype quest points are not inside world collision",()=>{
 for(const p of Object.values(MAIN_QUEST_POINTS).filter(p=>p.mapId==="town-01"||p.mapId==="meadow-01")){
 const world=p.mapId==="town-01"?currentTownRoomConfig().collision:currentFieldRoomConfig().collision;
 assert.ok(!isBlocked(world,p.x,p.y,18),p.id);
 }
});

test('normal FieldRoom with real clock uses the 32 level-band sites (plus the G6.76 crowd) by default',async t=>{
 resetFieldRoomConfig();const services=memorySaves(t),server=await bootFreePort(createServer(services));t.after(()=>server.shutdown());t.after(resetFieldRoomConfig);
 const room:any=await server.createRoom(ROOM_FIELD,{});assert.equal(room.state.monsters.size,MAIN_QUEST_SITES.length+MEADOW_CROWD_SITES.length+MEADOW_LOOSE_SITES.length);
 for(const site of MAIN_QUEST_SITES)assert.equal(room.state.monsters.get('band-'+site.id)?.level,site.level);
});
