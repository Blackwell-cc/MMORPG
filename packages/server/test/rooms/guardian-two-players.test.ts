// (G6.112 · แชมป์ 30 ธ.ค. 2026) บอสผู้พิทักษ์วงปีกับผู้เล่นสองคน: ช่วยกันตี ได้ EXP ครั้งเดียวทั้งคู่ ของใครของมัน เก็บของเพื่อนไม่ได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as pathJoin } from "node:path";
import { C2S } from "@upclass/shared";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_HOLLOWWOOD } from "@upclass/shared/data/world.ts";
import { HOLLOWWOOD_01 } from "@upclass/shared/data/maps.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { calendarFor } from "../../src/rooms/oakheart.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { join, newRequestId, sendAndWait, until } from "./helpers.ts";

test("Guardian • two fighters share the kill, each collects only their own drops, a watcher gets nothing", { skip: !HOLLOWWOOD_OPEN }, async () => {
  const dir = mkdtempSync(pathJoin(tmpdir(), "guardian-two-"));
  const services = createDurableServices(pathJoin(dir, "room.sqlite"), { sqlite: { checkpointWorker: false } });
  const keys = ["guardian-two-1", "guardian-two-2", "guardian-two-3"];
  const ids: string[] = [];
  for (const [i, key] of keys.entries()) {
    const { playerId } = await services.save.loadOrCreatePlayer(key, `Two${i}`);
    await services.world.setLastMap(playerId, HOLLOWWOOD_01.id);
    ids.push(playerId);
  }
  const server = await bootFreePort(createServer(services));
  try {
    const clock = { t: 1_000_000 };
    configureFieldRoom({ manualClock: clock, random: () => 0.00045, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
    const room = (await server.createRoom(ROOM_HOLLOWWOOD, {})) as unknown as FieldRoom;
    const [a, b, watcher] = [await join(server, room, keys[0]!, "Two0"), await join(server, room, keys[1]!, "Two1"), await join(server, room, keys[2]!, "Two2")];
    const calendar = calendarFor(services, true);
    assert.ok(calendar.defeat(clock.t, room.roomId, () => 0));
    room.advance(60_010);
    const boss = room.monster("guardian-hollowwood")!;
    const swing = async (who: typeof a, side: number) => {
      const p = room.state.players.get(who.sessionId)!;
      p.level = 25;
      p.hp = p.maxHp;
      p.x = boss.state.x + side * 75;
      p.y = boss.state.y;
      await sendAndWait(room, who, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
      // เลือดเต็มทุกคนตลอดการสู้: ทดสอบการแบ่งรางวัล ไม่ใช่การรอดจากบอส
      for (let i = 0; i < 36; i++) {
        for (const other of room.state.players.values()) other.hp = other.maxHp;
        room.advance(25);
      }
    };
    // ต้องตีอย่างน้อย 3% ของดาเมจทั้งหมดถึงได้รางวัล: ทั้งสองคนตีจริงคนละครั้งก่อน
    await swing(a, 1);
    await swing(b, -1);
    boss.state.shield = 0;
    boss.state.hp = 1;
    await swing(b, -1);
    assert.equal(boss.alive, false);
    await until(() => a.rewards.length === 1 && b.rewards.length === 1, "both fighters are rewarded");
    assert.equal(watcher.rewards.length, 0);

    const drops = [...room.state.drops.values()].filter((d) => d.itemTypeId.startsWith("guardian-"));
    const owners = new Set(drops.map((d) => d.priorityOwnerId));
    assert.equal(owners.size, 2, "ของแยกเป็นสองเจ้าของ");
    const mine = (owner: string) => drops.find((d) => d.priorityOwnerId === owner && d.itemTypeId === "guardian-crown")!;
    const amountOf = async (playerId: string) => (await services.save.getInventory(playerId)).filter((i) => i.itemTypeId === "guardian-crown").length;
    const grab = async (who: typeof a, dropId: string) => {
      const d = room.state.drops.get(dropId)!;
      const p = room.state.players.get(who.sessionId)!;
      p.x = d.x;
      p.y = d.y;
      await sendAndWait(room, who, C2S.pickup, { requestId: newRequestId(), dropId });
    };
    const [dropA, dropB] = [mine(ids[0]!), mine(ids[1]!)];
    assert.ok(dropA && dropB && dropA.id !== dropB.id);
    // คนดูและเพื่อนหยิบของคนอื่นไม่ได้
    await grab(watcher, dropA.id);
    await grab(b, dropA.id);
    assert.deepEqual([await amountOf(ids[0]!), await amountOf(ids[1]!), await amountOf(ids[2]!)], [0, 0, 0]);
    await grab(a, dropA.id);
    await grab(b, dropB.id);
    assert.deepEqual([await amountOf(ids[0]!), await amountOf(ids[1]!), await amountOf(ids[2]!)], [1, 1, 0]);
    // ตายแล้วไม่จ่ายซ้ำ
    room.advance(2500);
    assert.deepEqual([a.rewards.length, b.rewards.length], [1, 1]);
  } finally {
    resetFieldRoomConfig();
    await server.cleanup();
    await server.shutdown();
    await services.save.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
