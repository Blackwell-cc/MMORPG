// แมพล่าสุดไม่รอดิสก์ (13 ธ.ค. 2026) · เจ้าของไฟล์: ลูกทีม ข
// ปัญหาเดิม (ทีม ก วัดรอบ v68): เข้าห้องแล้วจดแมพล่าสุดด้วย SQLite synchronous FULL = รอ fsync บนเธรดเดียวกับรอบเกม
// node:sqlite ทำงานแบบ synchronous ทั้งหมด await ไม่ได้ปล่อยเธรดระหว่างรอดิสก์ ดิสก์ยุ่ง = ทุกห้องหยุด (เคยเห็น 130 ms และ 1,394 ms)
// แก้: แมพล่าสุดเขียนด้วย synchronous NORMAL เฉพาะรายการนี้ (WAL: เขียนลงแคชของระบบ ไม่ fsync ตอน COMMIT)
//      รายการอื่น (ตัวละครใหม่ EXP ของ ภารกิจ) ยังรอดิสก์ทุกครั้งเหมือนเดิม
// จำลองดิสก์ช้าด้วย onDiskFlush ของระบบบันทึก: ถูกเรียกตรงที่ SQLite รอดิสก์จริง (COMMIT ที่เขียนแถวในโหมด FULL)
// แล้วบล็อกเธรดจริง 200–1,500 ms (Atomics.wait เหมือน fsync ที่ค้าง ไม่ใช่ await)
// (รอบ 11) ตัดสินว่า "รอบเกมช้าเพราะดิสก์" รายรอบ: ดิสก์จำลองบล็อกในช่วงก่อนรอบนั้นกี่ ms (ไม่ใช่ "ช้าเกิน 10 ms" ตายตัว)
//   ดิสก์จำลองทำให้รอบช้าได้ทางเดียวคือค้างใน onDiskFlush และค้างอย่างน้อย 200 ms (> 4 รอบ) จึงไม่มีทางหลุด
//   ส่วนรอบที่ช้าโดยไม่มีดิสก์ค้าง = เครื่องยุ่ง (เดิมพังราวครึ่งหนึ่งตอนเครื่องมีงานอื่น: ช้า 19.4 ms ดิสก์ค้าง 0 ms) พิมพ์ไว้ดู ไม่ตัดสิน
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import { FIRST_MAP, ROOM_FIELD, S2C, type TransferEvent } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { MEADOW_01, TOWN_01 } from "@upclass/shared/data/maps.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { createServer } from "../../src/app.ts";
import { setServices } from "../../src/services.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { configureFieldRoom, resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { configureTownRoom, resetTownRoomConfig } from "../../src/town/config.ts";
import type { TownRoom } from "../../src/town/TownRoom.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { getPresence, resetPresence } from "../../src/world/presence.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-lastmap-"));

// ---------- ดิสก์จำลอง ----------

const sleeper = new Int32Array(new SharedArrayBuffer(4));
/** บล็อกเธรดจริง (ไม่ใช่ await) เหมือน fsync ที่รอดิสก์ */
function blockFor(ms: number): void {
  Atomics.wait(sleeper, 0, 0, ms);
}
let seed = 20261213;
const rand = () => (seed = (seed * 48271) % 0x7fffffff) / 0x7fffffff;
const disk = { slow: false, flushes: [] as string[], blockedMs: 0 };
/** ดิสก์ยุ่ง: ทุกรายการที่ต้องรอดิสก์ค้าง 200–1,500 ms */
function onDiskFlush(operation: string): void {
  disk.flushes.push(operation);
  if (!disk.slow) return;
  const ms = 200 + Math.round(rand() * 1300);
  disk.blockedMs += ms;
  blockFor(ms);
}

let services: DurableServices;
let colyseus: ColyseusTestServer;

before(async () => {
  services = createDurableServices(joinPath(dir, "save.sqlite"), { sqlite: { onDiskFlush } });
  setServices(services);
  colyseus = await bootFreePort(createServer(services));
});
after(async () => {
  disk.slow = false;
  await colyseus.shutdown();
  await services.save.close();
  rmSync(dir, { recursive: true, force: true });
});

test("SQLite: แมพล่าสุดไม่รอดิสก์ อ่านได้ทันที · ตัวละครใหม่ EXP เก็บของ ภารกิจ ยังรอดิสก์ทุกครั้ง (รวมรายการถัดจากแมพล่าสุด และหลังจดแมพล่าสุดล้ม) · อ่านอย่างเดียวไม่รอ", async () => {
  const s = createDurableServices(joinPath(dir, "unit.sqlite"), { sqlite: { onDiskFlush } });
  try {
    disk.flushes = [];
    const me = await s.save.loadOrCreatePlayer("unit-key", "Unit");
    assert.deepEqual(disk.flushes, ["loadOrCreatePlayer"], "ตัวละครใหม่รอดิสก์");
    disk.flushes = [];
    await s.save.loadOrCreatePlayer("unit-key", "Unit");
    await s.world.getLastMap(me.playerId);
    await s.world.getQuests(me.playerId);
    await s.save.getInventory(me.playerId);
    assert.deepEqual(disk.flushes, [], "อ่านอย่างเดียว (รวมโหลดตัวละครเดิม) ไม่รอดิสก์");

    await s.world.setLastMap(me.playerId, TOWN_MAP_ID);
    assert.deepEqual(disk.flushes, [], "แมพล่าสุดไม่รอดิสก์");
    assert.equal(await s.world.getLastMap(me.playerId), TOWN_MAP_ID, "อ่านค่าใหม่ได้ทันที");
    await s.save.applyKillReward({ rewardId: "unit:r1", playerId: me.playerId, expGained: 5, newLevel: 1, newExp: 5 });
    assert.deepEqual(disk.flushes, ["applyKillReward"], "รายการถัดจากแมพล่าสุดกลับมารอดิสก์");

    disk.flushes = [];
    // จดแมพล่าสุดล้ม (ไม่มีผู้เล่นนี้) แล้วรายการถัดไปทันทีต้องกลับมารอดิสก์
    await assert.rejects(s.world.setLastMap("no-such-player", TOWN_MAP_ID), /ไม่พบผู้เล่น/);
    const [drop] = s.loot.spawnDrops({
      monsterId: "slime-unit",
      x: 10,
      y: 10,
      topDamagePlayerId: me.playerId,
      drops: [{ itemTypeId: ITEM.coin, qty: 2 }],
      now: 1000,
    });
    const picked = await s.loot.pickup({ requestId: "unit:pick-1", playerId: me.playerId, playerX: 10, playerY: 10, dropId: drop!.dropId, now: 1001 });
    assert.equal(picked.ok, true);
    await s.world.advanceQuest({ playerId: me.playerId, questId: FIRST_STEPS_QUEST.id, eventId: "unit:talk-1", goal: FIRST_STEPS_QUEST.goal });
    assert.deepEqual(disk.flushes, ["commitPickup", "advanceQuest"], "หลังจดแมพล่าสุดล้ม ของและภารกิจยังรอดิสก์");
    await s.world.setLastMap(me.playerId, FIRST_MAP.id);
    assert.deepEqual(disk.flushes, ["commitPickup", "advanceQuest"]);
    assert.equal(await s.world.getLastMap(me.playerId), FIRST_MAP.id);
  } finally {
    await s.save.close();
  }
});

// ---------- ดิสก์ช้า + คนเข้าออกประตูต่อเนื่อง ----------

const TOWN_GATE = MEADOW_01.links!.find((l) => l.id === "town-gate")!;
const MEADOW_GATE = TOWN_01.links!.find((l) => l.id === "meadow-gate")!;
const HOPPERS = 6;
const WARMUP_TICKS = 80; // ไม่วัด ดิสก์ปกติ (โค้ดยังไม่อุ่นตอนย้ายห้องครั้งแรก)
const MEASURE_TICKS = 140; // 7 วินาทีตามนาฬิกาจริง ดิสก์ช้า

interface Hopper {
  key: string;
  id: string;
  sdk: SdkRoom;
  room: "field" | "town" | "moving";
  walkAt: number;
  hops: number;
}

/** รอจนถึงเวลาเป้าหมาย (วน setImmediate ให้งานเครือข่ายได้ทำ) · คืนว่าช้ากว่าเป้ากี่ ms (แบบเดียวกับ tick-load.bench ของทีม ก) */
async function waitUntil(target: number): Promise<number> {
  await new Promise((r) => setImmediate(r));
  while (performance.now() < target) await new Promise((r) => setImmediate(r));
  return performance.now() - target;
}

test("ดิสก์ช้า (ทุกรายการที่รอดิสก์ค้าง 200–1,500 ms): 6 คนเข้าออกประตูทุ่ง ↔ เมืองต่อเนื่อง · ไม่มีรอบเกมที่ช้าเพราะรอดิสก์ · เส้นทางเข้าห้องไม่รอดิสก์เลย · แมพล่าสุดถูกทุกคน ไม่มีตัวซ้ำ", async () => {
  const fieldClock = { t: 7_000_000 };
  const townClock = { t: 7_000_000 };
  configureFieldRoom({ manualClock: fieldClock, slimeSpawns: [] });
  configureTownRoom({ manualClock: townClock });
  resetTransferDesk();
  resetPresence();
  const field = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  const town = (await colyseus.createRoom(ROOM_TOWN, {})) as unknown as TownRoom;
  field.autoDispose = false;
  town.autoDispose = false;
  const runtimesOf = (r: FieldRoom | TownRoom) => (r as any).runtimes as Map<string, { move: { x: number; y: number } }>;
  try {
    let tick = 0;
    let measuring = false;
    let transfers = 0;
    const errors: unknown[] = [];
    const pending = new Set<Promise<void>>();
    const dwell = () => tick + 20 + Math.floor(rand() * 10);
    const listen = (h: Hopper) => {
      h.sdk.onMessage("*", () => {});
      h.sdk.onMessage(S2C.transfer, (m: TransferEvent) => {
        if (h.room === "moving") return;
        const from = h.room;
        h.room = "moving";
        const job = (async () => {
          await h.sdk.leave();
          const to = from === "field" ? town : field;
          h.sdk = (await colyseus.sdk.joinById(to.roomId, { playerKey: h.key, name: "Hop", transferTicket: m.ticket })) as SdkRoom;
          listen(h);
          await (h.sdk as any).waitForInitialState();
          h.room = from === "field" ? "town" : "field";
          h.walkAt = dwell();
          h.hops++;
          if (measuring) transfers++;
        })().catch((e: unknown) => {
          errors.push(e);
        });
        pending.add(job);
        void job.finally(() => pending.delete(job));
      });
    };
    const hoppers: Hopper[] = [];
    for (let i = 0; i < HOPPERS; i++) {
      const key = `lastmap-hop-${i}`;
      const sdk = (await colyseus.sdk.joinById(field.roomId, { playerKey: key, name: "Hop" })) as SdkRoom;
      await (sdk as any).waitForInitialState();
      const st = field.state.players.get(sdk.sessionId)!;
      // เหนือวงประตูเมือง กระจายซ้ายขวา เดินลงใต้ตรง ๆ เข้าวง
      st.x = TOWN_GATE.arrive.x - 25 + i * 10;
      st.y = TOWN_GATE.arrive.y;
      const h: Hopper = { key, id: st.id, sdk, room: "field", walkAt: 5 + i * 4, hops: 0 };
      listen(h);
      hoppers.push(h);
    }

    // ตัวจำลองทำงานจริง: รายการที่รอดิสก์ค้างตามที่ตั้ง
    disk.slow = true;
    const probeStart = performance.now();
    await services.save.applyKillReward({ rewardId: "lastmap:probe", playerId: hoppers[0]!.id, expGained: 1, newLevel: 1, newExp: 1 });
    assert.ok(performance.now() - probeStart >= 200, "ดิสก์จำลองช้าจริง");
    disk.slow = false;

    /** ต่อรอบที่วัด: เริ่มช้ากี่ ms และดิสก์จำลองบล็อกเธรดกี่ ms ตั้งแต่รอบก่อนหน้าเริ่มจนรอบนี้เริ่ม */
    const late: { ms: number; stalledMs: number }[] = [];
    let blockedAt = 0;
    const start = performance.now() + 20;
    for (tick = 0; tick < WARMUP_TICKS + MEASURE_TICKS; tick++) {
      if (tick === WARMUP_TICKS) {
        measuring = true;
        disk.slow = true;
        disk.flushes = [];
        disk.blockedMs = 0;
        blockedAt = 0;
      }
      const lateness = await waitUntil(start + tick * 50);
      if (measuring) late.push({ ms: lateness, stalledMs: disk.blockedMs - blockedAt });
      blockedAt = disk.blockedMs;
      for (const h of hoppers) {
        if (h.room === "moving" || tick !== h.walkAt) continue;
        const rt = runtimesOf(h.room === "field" ? field : town).get(h.sdk.sessionId);
        if (rt) rt.move = { x: 0, y: h.room === "field" ? 1 : -1 };
      }
      field.advance(50);
      (field as any).broadcastPatch();
      town.advance(50);
      (town as any).broadcastPatch();
    }
    disk.slow = false;
    // (รอบ 11) รอให้การย้ายห้องนิ่งจริงก่อนตรวจ: ตั๋วจากรอบท้าย ๆ ถึงเครื่องผู้เล่นหลังวงจบได้ (เครื่องช้ายิ่งบ่อย)
    //   ถ้ารอแค่งานที่เห็นตอนวงจบ คนที่เพิ่งเริ่มย้ายจะอยู่ระหว่างทางตอนตรวจ "อยู่ห้องเดียว" (แบบเดียวกับ 109/110 ใน tick-load.bench)
    for (const until = performance.now() + 10_000; ; ) {
      await Promise.all([...pending]);
      await new Promise((r) => setTimeout(r, 100));
      if (pending.size === 0) break;
      assert.ok(performance.now() < until, `ย้ายห้องยังค้าง ${pending.size} งาน`);
    }
    assert.deepEqual(errors, [], "ย้ายห้องไม่มีข้อผิดพลาด");

    const worst = Math.max(...late.map((t) => t.ms));
    const busy = late.filter((t) => t.ms > 10 && t.stalledMs === 0).length;
    const diskLate = late.filter((t) => t.stalledMs > 0);
    assert.ok(transfers >= 2 * HOPPERS, `ย้ายห้องระหว่างดิสก์ช้า ${transfers} ครั้ง`);
    assert.equal(
      diskLate.length,
      0,
      `รอบเกมช้าเพราะรอดิสก์ ${diskLate.length} รอบ (ช้าสุด ${Math.max(...diskLate.map((t) => t.ms)).toFixed(1)} ms · ดิสก์ค้างรวม ${disk.blockedMs} ms)`,
    );
    assert.deepEqual(disk.flushes, [], "เข้าออกห้อง (โหลดตัวละคร กระเป๋า ภารกิจ แมพล่าสุด) ไม่มีรายการที่รอดิสก์");

    // แมพล่าสุดตรงกับห้องที่อยู่จริง · ตัวละครอยู่ห้องเดียว
    for (const h of hoppers) {
      const inField = [...field.state.players.values()].filter((p) => p.id === h.id).length;
      const inTown = [...town.state.players.values()].filter((p) => p.id === h.id).length;
      assert.equal(inField + inTown, 1, `${h.key} อยู่ห้องเดียว`);
      const mapId = inField === 1 ? FIRST_MAP.id : TOWN_MAP_ID;
      assert.equal(await services.world.getLastMap(h.id), mapId, `${h.key} แมพล่าสุด = ${mapId}`);
      assert.equal(getPresence().where(h.id)?.roomId, inField === 1 ? field.roomId : town.roomId);
    }
    console.log(
      `[last-map-disk] ย้ายห้อง ${transfers} ครั้งใน ${MEASURE_TICKS} รอบ · รอบเริ่มช้าสุด ${worst.toFixed(2)} ms · ` +
        `p99 ${late.map((t) => t.ms).sort((a, b) => a - b)[Math.floor(late.length * 0.99)]!.toFixed(2)} ms · ดิสก์ค้างรวม ${disk.blockedMs} ms · ` +
        `ช้าเกิน 10 ms โดยดิสก์ไม่ค้าง (เครื่องยุ่ง) ${busy} รอบ`,
    );
    for (const h of hoppers) await h.sdk.leave().catch(() => {});
  } finally {
    disk.slow = false;
    await field.disconnect().catch(() => {});
    await town.disconnect().catch(() => {});
    await colyseus.cleanup();
    resetFieldRoomConfig();
    resetTownRoomConfig();
    resetTransferDesk();
    resetPresence();
  }
});
