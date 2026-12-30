// (G6.131 แชมป์ 30 ธ.ค. 2026) ตรวจรวมบอสราชินี: ปฏิทินบอสสามตัวแยกกัน และรางวัลไม่ซ้ำเมื่อหลุดหรือเปิดเซิร์ฟเวอร์ใหม่
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { C2S } from "@upclass/shared";
import { FOREST_STAIRS } from "@upclass/shared/data/maps.ts";
import { QUEEN_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_STAIRS } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { calendarFor, OakBrain } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join as enter, newRequestId, sendAndWait, until } from "./helpers.ts";

const open = (file: string) => createDurableServices(file, { sqlite: { checkpointWorker: false } });
const KEY = "fsq-restart-1";

test("three bosses keep their own calendars while all are out at once", async () => {
  const dir = mkdtempSync(join(tmpdir(), "fsq-cal-"));
  let s = open(join(dir, "a.sqlite"));
  try {
    const all = () => [calendarFor(s), calendarFor(s, true), calendarFor(s, false, true)];
    const [oak, guardian, queen] = all();
    for (const c of [oak!, guardian!, queen!]) assert.ok(c.defeat(0, "room", () => 0), "แต่ละตัวสุ่มเกิดได้แม้อีกสองตัวออกอยู่");
    const ids = all().map((c) => c.data.visit!.id);
    assert.equal(new Set(ids).size, 3);
    queen!.engage(60_000);
    await s.save.close();
    s = open(join(dir, "a.sqlite"));
    assert.deepEqual(all().map((c) => c.data.visit?.id), ids, "ทั้งสามรอบกลับมาหลังเปิดใหม่");
    assert.deepEqual(all().map((c) => c.data.visit?.engaged), [false, false, true]);
    // จบทีละตัว สลับลำดับ: อีกสองตัวไม่ถูกแตะ
    calendarFor(s, false, true).finish(1_000);
    await s.save.close();
    s = open(join(dir, "a.sqlite"));
    assert.deepEqual(all().map((c) => c.data.visit?.id), [ids[0], ids[1], undefined]);
    calendarFor(s).finish(2_000);
    await s.save.close();
    s = open(join(dir, "a.sqlite"));
    assert.deepEqual(all().map((c) => c.data.visit?.id), [undefined, ids[1], undefined]);
    assert.deepEqual([calendarFor(s).data.next, calendarFor(s, false, true).data.next], [3_602_000, 3_601_000]);
  } finally {
    await s.save.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a kill pays once: restart mid-fight, reconnect before the kill, restart after it", { skip: !QUEEN_OPEN }, async () => {
  const dir = mkdtempSync(join(tmpdir(), "fsq-restart-")), file = join(dir, "room.sqlite");
  const clock = { t: 1_000_000 };
  let services = open(file);
  const { playerId } = await services.save.loadOrCreatePlayer(KEY, "Again");
  await services.world.setLastMap(playerId, FOREST_STAIRS.id);
  let server = await bootFreePort(createServer(services));
  const boot = async () => {
    configureFieldRoom({ manualClock: clock, random: () => 0.00045, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
    return (await server.createRoom(ROOM_STAIRS, {})) as unknown as FieldRoom;
  };
  const restart = async () => {
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
    services = open(file);
    server = await bootFreePort(createServer(services));
    return boot();
  };
  const exp = async () => { const p = await services.save.loadOrCreatePlayer(KEY, "Again"); return `${p.level}:${p.exp}`; };
  const swing = async (room: FieldRoom, who: Awaited<ReturnType<typeof enter>>) => {
    const boss = room.monster("queen-maple")!, p = room.state.players.get(who.sessionId)!;
    p.hp = 9_999; // ทดสอบรางวัล ไม่ใช่การรอดจากบอส
    p.x = boss.state.x + 75;
    p.y = boss.state.y;
    await sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
    for (let i = 0; i < 36; i++) { p.hp = 9_999; room.advance(25); }
  };
  try {
    let room = await boot();
    let me = await enter(server, room, KEY, "Again");
    assert.ok(calendarFor(services, false, true).defeat(clock.t, room.roomId, () => 0));
    room.advance(60_010);
    const visit = calendarFor(services, false, true).data.visit!.id;
    await swing(room, me);
    const first = room.monster("queen-maple")!;
    assert.ok(first instanceof OakBrain && first.damageBy.size === 1);
    const before = await exp();

    // เซิร์ฟเวอร์เปิดใหม่กลางการสู้: รอบเดิม เลือดเต็ม ยังไม่จ่าย
    room = await restart();
    me = await enter(server, room, KEY, "Again");
    room.advance(50);
    let boss = room.monster("queen-maple") as OakBrain;
    assert.equal(boss.visit.id, visit);
    assert.equal(boss.state.hp, 280_000);
    assert.equal(await exp(), before);
    await swing(room, me);

    // หลุดแล้วกลับมาก่อนบอสล้ม: ส่วนที่ตีไว้ยังนับ
    await services.save.loadOrCreatePlayer("fsq-restart-2", "Keeper").then((k) => services.world.setLastMap(k.playerId, FOREST_STAIRS.id));
    await enter(server, room, "fsq-restart-2", "Keeper"); // มีคนอยู่ในห้อง ห้องจึงไม่ปิด
    const dealt = boss.damageBy.get(playerId)!;
    await me.sdk.leave(true);
    await until(() => !room.state.players.has(me.sessionId), "left");
    me = await enter(server, room, KEY, "Again");
    assert.equal(boss.damageBy.get(playerId), dealt);
    boss.state.shield = 0;
    boss.state.hp = 1;
    await swing(room, me);
    assert.equal(boss.alive, false);
    await until(() => me.rewards.length === 1, "paid");
    const after = await exp();
    assert.notEqual(after, before);
    const shards = () => [...room.state.drops.values()].filter((d) => d.itemTypeId === "fsq-shard");
    assert.equal(shards().length, 1);
    const drop = shards()[0]!, p = room.state.players.get(me.sessionId)!;
    p.x = drop.x;
    p.y = drop.y;
    await sendAndWait(room, me, C2S.pickup, { requestId: newRequestId(), dropId: drop.id });
    const owned = async () => (await services.save.getInventory(playerId)).filter((i) => i.itemTypeId === "fsq-shard").reduce((n, i) => n + i.qty, 0);
    assert.equal(await owned(), 1);

    // เปิดใหม่หลังบอสล้ม: ไม่มีบอส ไม่มีของซ้ำ EXP เท่าเดิม
    room = await restart();
    me = await enter(server, room, KEY, "Again");
    room.advance(2_000);
    assert.equal(calendarFor(services, false, true).data.visit, undefined);
    assert.equal(room.monster("queen-maple"), undefined);
    assert.equal(shards().length, 0);
    assert.equal(await owned(), 1);
    assert.equal(await exp(), after);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
