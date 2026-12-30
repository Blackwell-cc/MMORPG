// (G6.153 แชมป์ 31 ธ.ค. 2026) เปลี่ยนรุ่นขณะบอสกำลังเกิดอยู่: อ่านแถว oakheart_world ที่รุ่นก่อนเขียนไว้ แล้วรอบนั้นต้องเดินต่อจนจบ ไม่ค้าง
import { afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import { C2S } from "@upclass/shared";
import { HOLLOWWOOD_01, MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { HOLLOWWOOD_OPEN } from "@upclass/shared/data/west-access.ts";
import { ROOM_FIELD, ROOM_HOLLOWWOOD } from "@upclass/shared/data/world.ts";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { calendarFor } from "../../src/rooms/oakheart.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join as enter, newRequestId, sendAndWait, until } from "./helpers.ts";

afterEach(() => resetFieldRoomConfig());
const NOW = 5_000_000, MIN = 60_000;
const BOSS = {
  oak: { id: "oakheart-slime", room: ROOM_FIELD, map: MEADOW_01, hp: 165_000, shield: 27_000, open: true, site: 1 },
  guardian: { id: "guardian-hollowwood", room: ROOM_HOLLOWWOOD, map: HOLLOWWOOD_01, hp: 210_000, shield: 32_000, open: HOLLOWWOOD_OPEN, site: 0 },
} as const;
const raw = (file: string) => {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return JSON.parse(String(db.prepare("SELECT value FROM oakheart_world WHERE id=1").get()!.value)); } finally { db.close(); }
};

for (const kind of ["oak", "guardian"] as const) {
  const b = BOSS[kind];
  type Upgraded = { room: FieldRoom; clock: { t: number }; calendar: ReturnType<typeof calendarFor>; file: string; client: Awaited<ReturnType<typeof enter>>; notices: string[] };
  /** เซฟที่รุ่นก่อนทิ้งไว้ (ไม่มี stairs) เปิดด้วยรุ่นนี้ */
  async function upgraded(visit: object, run: (a: Upgraded) => Promise<void>) {
    const dir = mkdtempSync(path(tmpdir(), "boss-upgrade-")), file = path(dir, "a.sqlite");
    const first = createDurableServices(file, { sqlite: { checkpointWorker: false } });
    const { playerId } = await first.save.loadOrCreatePlayer("boss-upgrade-key", "Upgrade");
    await first.world.setLastMap(playerId, b.map.id);
    await first.save.close();
    const mine = { next: 0, rolls: 7, visit }, idle = { next: 0, rolls: 3 };
    const db = new DatabaseSync(file);
    db.prepare("INSERT OR REPLACE INTO oakheart_world VALUES(1,?)").run(JSON.stringify(kind === "oak" ? { ...mine, hollowwood: idle } : { ...idle, hollowwood: mine }));
    db.close();
    const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
    const server = await bootFreePort(createServer(services));
    try {
      const clock = { t: NOW };
      configureFieldRoom({ manualClock: clock, random: () => 0.5, monsterBreak: true, monsterPack: null, arrivalGuardMs: 0 });
      const room = (await server.createRoom(b.room, {})) as unknown as FieldRoom;
      const notices: string[] = [];
      const cast = (room as any).broadcast.bind(room);
      (room as any).broadcast = (type: string, body: unknown, ...rest: unknown[]) => {
        if (typeof body === "string") notices.push(body);
        return cast(type, body, ...rest);
      };
      const client = await enter(server, room, "boss-upgrade-key", "Upgrade");
      await run({ room, clock, calendar: calendarFor(services, kind === "guardian"), file, client, notices });
    } finally {
      await server.cleanup();
      await server.shutdown();
      await services.save.close();
      rmSync(dir, { recursive: true, force: true });
    }
  }
  const visit = { id: "old-visit", site: b.site, arrives: NOW - MIN, ends: NOW + 5 * MIN, engaged: false };

  test(`${kind}: a boss standing in the field at the update is back with V4 numbers, can be killed and pays once`, { skip: !b.open }, async () => {
    await upgraded({ ...visit, engaged: true }, async ({ room, clock, calendar, file, client }) => {
      room.advance(50);
      const boss = room.monster(b.id)!;
      assert.deepEqual([boss.state.hp, boss.state.maxHp, boss.state.shield], [b.hp, b.hp, b.shield]);
      const p = room.state.players.get(client.sessionId)!;
      boss.state.shield = 0;
      boss.state.hp = 1;
      p.x = boss.state.x + boss.def.bodyRadius + 22;
      p.y = boss.state.y;
      await sendAndWait(room, client, C2S.attack, { requestId: newRequestId(), kind: "basic", targetId: boss.id, aimX: boss.state.x, aimY: boss.state.y });
      for (let i = 0; i < 40 && boss.alive; i++) room.advance(25);
      assert.equal(boss.alive, false);
      await until(() => client.rewards.length === 1, "paid");
      room.advance(3_000);
      assert.equal(room.monster(b.id), undefined);
      assert.equal(calendar.data.visit, undefined);
      const row = raw(file), mine = kind === "oak" ? row : row.hollowwood, other = kind === "oak" ? row.hollowwood : row;
      assert.ok(mine.next > clock.t && !mine.visit);
      assert.deepEqual([other.next, other.rolls, other.visit], [0, 3, undefined], "ปฏิทินอีกตัวไม่ถูกแตะ");
      assert.ok(!("stairs" in row), "ไม่มีราชินีในเซฟนี้");
    });
  });

  test(`${kind}: warning, waiting and overdue visits all finish by themselves`, { skip: !b.open }, async () => {
    // กำลังเตือนว่าจะเกิด: เกิดตรงเวลา แล้วกลับเองเมื่อไม่มีใครตี
    await upgraded({ ...visit, arrives: NOW + 30_000, ends: NOW + 30_000 + 7 * MIN }, async ({ room, calendar, notices }) => {
      room.advance(29_000);
      assert.equal(room.monster(b.id), undefined);
      room.advance(1_100);
      assert.ok(room.monster(b.id)?.alive);
      room.advance(7 * MIN);
      assert.equal(room.monster(b.id), undefined);
      assert.equal(calendar.data.visit, undefined);
      assert.equal(notices.length, 2);
    });
    // หมดเวลาไปแล้วระหว่างปิดเซิร์ฟเวอร์: ไม่เกิดซ้ำ และรอบหน้าเปิดได้
    await upgraded({ ...visit, ends: NOW - 1_000 }, async ({ room, calendar }) => {
      room.advance(50);
      assert.equal(room.monster(b.id), undefined);
      assert.equal(calendar.data.visit, undefined);
      assert.equal(calendar.data.next, NOW - 1_000 + 60 * MIN);
      assert.ok(calendar.defeat(calendar.data.next, room.roomId, () => 0));
    });
  });
}
