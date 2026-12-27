// (G9.107 เจ้าของสั่ง 27 ธ.ค. 2026) ห้องบอกเครื่องผู้เล่นว่าเคยไปแมพไหนแล้ว ตอนเข้าห้องทุกครั้ง
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, FIRST_MAP, S2C, type MapsSeenEvent } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { TOWN_01 } from "@upclass/shared/data/maps.ts";
import type { WarpResult } from "@upclass/shared/data/warp.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import { configureEntry, resetEntry } from "../../src/world/entry.ts";
import { getTransferDesk } from "../../src/world/transfer-desk.ts";
import { getServices } from "../../src/services.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { makeRoom, until } from "../rooms/helpers.ts";

let server: ColyseusTestServer;
before(async () => { server = await bootFreePort(createServer({ ...createMemoryServices(), warp: { chargeCoins: async () => true } })); });
afterEach(async () => { resetFieldRoomConfig(); resetTownRoomConfig(); resetEntry(); await server.cleanup(); });
after(async () => { await server.shutdown(); });

async function join(roomId: string, playerKey: string, extra: Record<string, unknown> = {}) {
  const sdk = await server.sdk.joinById(roomId, { playerKey, name: "Walker", ...extra });
  const seen: MapsSeenEvent[] = [], warps: WarpResult[] = [];
  sdk.onMessage(S2C.mapsSeen, (m: MapsSeenEvent) => seen.push(m));
  sdk.onMessage(S2C.warpResult, (m: WarpResult) => warps.push(m));
  sdk.onMessage("*", () => {});
  await until(() => seen.length > 0, "แมพที่เคยไป");
  return { sdk, seen, warps };
}

test("G9.107 เข้าเมืองครั้งแรก = มีแค่เมือง วาร์ปไปทุ่งไม่ได้ · เดินถึงทุ่ง = บอกว่าเพิ่งเปิด · เข้าใหม่ไม่บอกซ้ำ", async () => {
  configureEntry({ newCharacterMap: TOWN_MAP_ID });
  configureTownRoom({ playerSpawnJitter: 0 });
  const town = await server.createRoom(ROOM_TOWN, {});
  town.autoDispose = false;
  const a = await join(town.roomId, "seen-walker");
  assert.deepEqual(a.seen, [{ maps: [TOWN_MAP_ID] }], "เมืองไม่ต้องประกาศว่าเพิ่งเปิด");
  a.sdk.send(C2S.warp, { requestId: "w1", toMapId: FIRST_MAP.id });
  await until(() => a.warps.length > 0, "ผลวาร์ป");
  assert.equal(a.warps[0]!.reason, "not-visited");
  assert.equal(a.warps[0]!.cost, 0);
  await a.sdk.leave();

  const { room } = await makeRoom(server, { slimes: [], spawn: { x: 2000, y: 2000 } });
  room.autoDispose = false;
  const { playerId } = await getServices().save.loadOrCreatePlayer("seen-walker", "Walker");
  const gate = TOWN_01.links!.find((l) => l.to === FIRST_MAP.id)!;
  const ticket = getTransferDesk().issue({ playerId, fromMapId: TOWN_MAP_ID, toMapId: FIRST_MAP.id, linkId: gate.id, arrive: gate.arrive, now: Date.now() }).id;
  const b = await join(room.roomId, "seen-walker", { transferTicket: ticket });
  assert.deepEqual(b.seen, [{ maps: [TOWN_MAP_ID, FIRST_MAP.id], opened: FIRST_MAP.id }]);
  await b.sdk.leave();
  const c = await join(room.roomId, "seen-walker");
  assert.deepEqual(c.seen, [{ maps: [TOWN_MAP_ID, FIRST_MAP.id] }]);
  await c.sdk.leave();

  const other = await join(town.roomId, "seen-other");
  assert.deepEqual(other.seen[0]!.maps, [TOWN_MAP_ID], "ของใครของมัน");
  await other.sdk.leave();
});
