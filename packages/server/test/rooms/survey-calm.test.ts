// (G10.95 เจ้าของสั่ง 1 ม.ค. 2027) ห้องจริงของทุกแมพที่มีมอน: ยืนที่จุดสำรวจแล้วไม่โดนรุม
// เปิดสวิตช์ทุกแมพก่อนโหลดเกม (สวิตช์อ่านครั้งเดียวตอนโหลด) จึงใช้ import() หลังตั้งค่า
import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP_SWITCHES } from "../../../../tools/farm-crowd-plan.mts";

for (const name of MAP_SWITCHES) process.env[name] = "1";
const { SURVEY_POINTS } = await import("@upclass/shared/data/survey.ts");
const { SURVEY_PLACES } = await import("@upclass/shared/data/survey-places.ts");
const { roomForMap } = await import("@upclass/shared/data/world.ts");
const { createServer } = await import("../../src/app.ts");
const { configureFieldRoom, resetFieldRoomConfig } = await import("../../src/rooms/config.ts");
const { memorySaves } = await import("../persistence/temp-save.ts");
const { bootFreePort } = await import("./boot-free-port.ts");
const { join } = await import("./helpers.ts");

const far = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const spots = SURVEY_POINTS.filter((p) => SURVEY_PLACES[p.id]);
const maps = [...new Set(spots.map((p) => p.mapId))];

test("ทุกแมพที่ย้ายจุดสำรวจเปิดห้องได้", () => {
  assert.equal(maps.length, 22); // G6.228 ธารน้ำแข็งมงกุฎขาว
  for (const id of maps) assert.ok(roomForMap(id), id);
});

for (const mapId of maps) {
  test(`${mapId}: ยืนที่จุดสำรวจทุกจุด 6 วินาที ไม่มีมอนเล็งและไม่เสีย HP · นอกวงยังโดนเข้าตีก่อน`, async (t) => {
    const services = memorySaves(t);
    const server = await bootFreePort(createServer(services));
    t.after(async () => { resetFieldRoomConfig(); await server.shutdown(); });
    configureFieldRoom({ manualClock: { t: 1_000_000 }, arrivalGuardMs: 0 });
    const room = (await server.createRoom(roomForMap(mapId)!, {})) as any;
    room.autoDispose = false;
    const { playerId } = await services.save.loadOrCreatePlayer("survey-calm", "Scout");
    await services.world.setLastMap(playerId, mapId);
    const a = await join(server, room, "survey-calm", "Scout");
    const me = room.state.players.get(a.sessionId)!;
    const monsters: any[] = [...room.state.monsters.keys()].map((id) => room.monster(id));
    assert.ok(monsters.length > 50);
    const mine = spots.filter((p) => p.mapId === mapId);
    const aiming = () => monsters.filter((m) => m.targetSession === a.sessionId).map((m) => m.id);
    for (const p of mine) {
      Object.assign(me, { x: p.x, y: p.y, hp: me.maxHp });
      room.advance(6000);
      assert.deepEqual([aiming(), me.hp, me.x, me.y], [[], me.maxHp, p.x, p.y], p.id);
    }
    // มอนที่ใกล้สุดนอกวง: เดินเข้าไปแล้วโดนเข้าตีก่อนเหมือนเดิม · หนีกลับมาที่จุดแล้วมันเลิกไล่
    const at = mine[0]!, close = [...monsters].sort((x, y) => far(x.state, at) - far(y.state, at)).slice(0, 5);
    // มอนที่เพิ่งเดินกลับจุดเกิดยังไม่เล็งใคร จึงลองได้ถึง 5 ตัว
    for (const near of close) {
      Object.assign(me, { x: near.state.x + 30, y: near.state.y, hp: me.maxHp });
      room.advance(600);
      if (aiming().length) break;
    }
    assert.ok(aiming().length > 0, "นอกวงยังเข้าตีก่อน");
    Object.assign(me, { x: at.x, y: at.y, hp: me.maxHp });
    room.advance(400);
    me.hp = me.maxHp;
    room.advance(5000);
    assert.deepEqual([aiming(), me.hp], [[], me.maxHp], "ถึงจุดสำรวจแล้วมอนเลิกไล่");
  });
}
