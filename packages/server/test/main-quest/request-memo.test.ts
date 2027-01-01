// (แชมป์ 17 ธ.ค. 2026 ตรวจ PR #5 ข้อ 3 ของ C) คำขอเควสหลักเดิม (requestId เดิม) ได้ผลเดิม
// หน้าจอส่งรับ/ส่งเควสที่ค้างซ้ำหลังต่อใหม่ (main-quest-control.ts reconnect) · ต้องไม่ขึ้นว่าล้มเหลว ไม่หายบทพูดจบ ไม่ได้รางวัลซ้ำ
// ผลไม่สำเร็จไม่จำ: แก้เหตุแล้ว (เดินเข้าใกล้) ส่ง requestId เดิมทำได้
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { MAIN_QUEST_ACTION, MAIN_QUEST_DATA, MAIN_QUEST_REACH, MAIN_QUEST_RESULT, type MainQuestResult } from "@upclass/shared/data/main-quests.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { bagRulesOf } from "../../src/shop/shop-service.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { until } from "../rooms/helpers.ts";

let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(":memory:");
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => resetTownRoomConfig());
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
});

const FIRST = MAIN_QUEST_DATA[0]!;

/** ผู้เล่นใหม่ที่จบบทสอนแล้ว (guild-journey 3) จึงเริ่มเควสหลักตอน 2 ได้ */
async function graduate(playerKey: string): Promise<string> {
  const { playerId } = await services.save.loadOrCreatePlayer(playerKey, "Novice");
  for (let i = 0; i < 3; i++) {
    await services.save.commitQuestStep({ playerId, questId: "guild-journey", goal: 3, expectProgress: i, eventId: `seed${i}`, bagRules: bagRulesOf() });
  }
  return playerId;
}

/** ทำเป้าทุกข้อของเควสที่รับแล้วตรงในบริการ (ล่าและสำรวจทดสอบแยกแล้วใน sequence.test.ts) */
async function finishObjectives(playerId: string) {
  const mq = services.mainQuest!;
  for (let guard = 0; guard < 20; guard++) {
    const v = await mq.view(playerId);
    if (v.status !== "active") return;
    const o = v.objective!;
    if (o.key === "hunt") {
      const def = (MAIN_QUEST_DATA.find((q) => q.id === v.questId) as any).objectives[0].target;
      for (let n = 0; n < o.goal; n++) await mq.kill(playerId, { key: `${v.questId}-memo-${n}`, typeId: def.typeId, level: def.minLevel, mapId: "meadow-01" });
    } else {
      const r = await mq.act(playerId, { requestId: `inspect-${o.key}`, questId: v.questId, action: "interact", objectiveKey: o.key }, o.target.mapId, o.target, true);
      assert.equal(r.ok, true, `สำรวจ ${o.key}`);
    }
  }
}

const coins = async (playerId: string) =>
  (await services.save.getInventory(playerId)).filter((s) => s.itemTypeId === "currency.coin").reduce((n, s) => n + s.qty, 0);

test("บริการ: รับแล้วส่ง requestId เดิมจากที่ไกลได้ ok เดิม · ส่งเควสแล้วส่งซ้ำได้ผลเดิมพร้อมบทพูดจบ รางวัลครั้งเดียว · ผลไม่สำเร็จไม่จำ", async () => {
  const mq = services.mainQuest!;
  const id = await graduate("memo-service");
  const npc = (await mq.view(id)).npc;
  const far = { x: npc.x + MAIN_QUEST_REACH + 200, y: npc.y };

  const accept = { requestId: "memo-accept", questId: FIRST.id, action: "accept" as const };
  const first = await mq.act(id, accept, npc.mapId, npc);
  assert.equal(first.ok, true);
  assert.deepEqual(await mq.act(id, accept, npc.mapId, far), { ...first, repeated: true }, "ส่งซ้ำหลังเดินออกไป: ได้ผลเดิม ไม่ขึ้นว่าไกลเกิน");
  assert.deepEqual(await mq.act(id, { ...accept, requestId: "memo-accept-new" }, npc.mapId, far), { ok: false, reason: "too-far" }, "คำขอใหม่ยังตรวจระยะตามเดิม");

  await finishObjectives(id);
  assert.equal((await mq.view(id)).status, "ready");

  // ไกลเกิน: ไม่สำเร็จและไม่จำ · เดินเข้าใกล้แล้วส่ง requestId เดิมส่งได้จริง
  const submit = { requestId: "memo-submit", questId: FIRST.id, action: "submit" as const };
  assert.deepEqual(await mq.act(id, submit, npc.mapId, far), { ok: false, reason: "too-far" });
  const before = await coins(id);
  const done = await mq.act(id, submit, npc.mapId, npc);
  assert.equal(done.ok, true);
  assert.ok((done.completedDialogue?.length ?? 0) > 0, "ส่งครั้งแรกได้บทพูดจบ");
  const paid = await coins(id);
  assert.equal(paid - before, FIRST.reward.coins);

  assert.deepEqual(await mq.act(id, submit, npc.mapId, far), { ...done, repeated: true }, "ส่งซ้ำ requestId เดิม: ผลเดิมพร้อมบทพูดจบ");
  assert.equal(await coins(id), paid, "ไม่ได้รางวัลซ้ำ");
});

interface Watch {
  sdk: SdkRoom;
  results: MainQuestResult[];
}
function watch(sdk: SdkRoom): Watch {
  const w: Watch = { sdk, results: [] };
  sdk.onMessage(MAIN_QUEST_RESULT, (m: MainQuestResult) => w.results.push(m));
  sdk.onMessage("*", () => {});
  return w;
}
async function ask(room: TownRoom, w: Watch, msg: { requestId: string; questId: string; action: string }): Promise<MainQuestResult> {
  const n = w.results.length;
  const handled = (room as any).waitForMessage(MAIN_QUEST_ACTION);
  w.sdk.send(MAIN_QUEST_ACTION, msg);
  await handled;
  await until(() => w.results.length > n, `ผล ${msg.action} ${msg.requestId}`);
  return w.results.at(-1)!;
}
function teleport(room: TownRoom, w: Watch, at: { x: number; y: number }) {
  const me = room.state.players.get(w.sdk.sessionId)!;
  me.x = at.x;
  me.y = at.y;
}

test("ห้องเมืองจริง: ส่งเควสแล้วหลุด ต่อใหม่ ส่ง requestId เดิมจากที่ไกล ได้ ok เดิมพร้อมบทพูดจบ ไม่ใช่ล้มเหลว", async () => {
  configureTownRoom({ manualClock: { t: 3_000_000 }, random: () => 0.5, playerSpawnJitter: 0 });
  const room = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  const KEY = "memo-room";
  const id = await graduate(KEY);
  await services.world.setLastMap(id, TOWN_MAP_ID);
  let w = watch((await colyseus.sdk.joinById(room.roomId, { playerKey: KEY, name: "Novice" })) as SdkRoom);
  await (w.sdk as any).waitForInitialState();

  const npc = (await services.mainQuest!.view(id)).npc;
  teleport(room, w, npc);
  assert.equal((await ask(room, w, { requestId: "room-accept", questId: FIRST.id, action: "accept" })).ok, true);
  await finishObjectives(id);
  const done = await ask(room, w, { requestId: "room-submit", questId: FIRST.id, action: "submit" });
  assert.equal(done.ok, true);
  assert.ok((done.completedDialogue?.length ?? 0) > 0);
  const paid = await coins(id);

  // หลุดแล้วต่อใหม่ (โทเค็นเดิม) · ตัวละครอยู่ไกลจุดเควส
  const token = w.sdk.reconnectionToken;
  (w.sdk as any).reconnection.enabled = false;
  await w.sdk.leave(false);
  await until(() => room.state.players.get(w.sdk.sessionId)?.disconnected === true, "หลุด");
  w = watch((await colyseus.sdk.reconnect(token)) as SdkRoom);
  teleport(room, w, { x: npc.x + MAIN_QUEST_REACH + 300, y: npc.y });

  assert.deepEqual(await ask(room, w, { requestId: "room-submit", questId: FIRST.id, action: "submit" }), { ...done, repeated: true }, "ผลเดิมหลังต่อใหม่");
  assert.equal(await coins(id), paid, "ไม่ได้รางวัลซ้ำ");
  (w.sdk as any).reconnection.enabled = false;
  await w.sdk.leave(true);
});
