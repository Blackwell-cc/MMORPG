// (G4.35 แชมป์ ทีม H 27 ธ.ค. 2026 · เจ้าของสั่งปรับสมดุลสเตตัสทุกอาชีพ) ตัวละครที่ลงแต้มไว้เกินแต้มของเลเวลตามราคาใหม่
// ไฟล์บันทึก SQLite จริง · ห้องทุ่งและเมืองจริง · ไม่มีเสียง ไม่มีเบราว์เซอร์
// - เข้าเกมครั้งแรก: ได้แต้มคืนทั้งหมด บันทึกลงฐานข้อมูล บอกผู้เล่นครั้งเดียว เลือดและมานาไม่เกินค่าสูงสุดใหม่
// - ออกแล้วเข้าใหม่ ย้ายห้อง เปิดหน้าที่สอง หรือเข้าพร้อมกันสองทาง: ไม่คืนซ้ำ แต้มที่ลงใหม่ไม่หาย
// - ตัวละครที่ลงแต้มไม่เกิน และตัวละครแบบเดิม (ไม่ใช่ทาง Novice): ไม่ถูกแตะ
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as joinPath } from "node:path";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type AllocateStatsResult, type GrowthSnapshot, type StatBlock, FIRST_MAP } from "@upclass/shared";
import { ROOM_TOWN, TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { zeroStats } from "@upclass/shared/rules/growth.ts";
import { noviceCombat, noviceOverspent, novicePlanCost, novicePointsEarned } from "@upclass/shared/rules/novice.ts";
import { createServer } from "../../src/app.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { ASSASSIN_STAT_REFUND, loadEntryGrowth } from "../../src/growth/room-growth.ts";
import { createDurableServices, type DurableServices } from "../../src/persistence/index.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { resetPresence } from "../../src/world/presence.ts";
import { resetTransferDesk } from "../../src/world/transfer-desk.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, newRequestId, until } from "./helpers.ts";

const dir = mkdtempSync(joinPath(tmpdir(), "upclass-stat-refund-"));
let colyseus: ColyseusTestServer;
let services: DurableServices;

before(async () => {
  setNoviceMode(true);
  resetTransferDesk();
  resetPresence();
  services = createDurableServices(joinPath(dir, "save.sqlite"));
  colyseus = await bootFreePort(createServer(services));
});
afterEach(() => { setNoviceMode(true); resetFieldRoomConfig(); });
after(async () => {
  resetTransferDesk();
  await colyseus.shutdown();
  await services.save.close();
  setNoviceMode(false);
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
});

/** ตัวเต็มของ Lv 10 ตามราคาเดิม (34 แต้ม) · ราคาใหม่คิด 52 ส่วน Lv 10 ได้ 28 */
const OLD_BUILD: StatBlock = { ...zeroStats(), str: 17, vit: 11, dex: 4 };
const EARNED = novicePointsEarned(10);

async function saved(key: string, build: StatBlock) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "แต้มเก่า");
  await services.save.applyKillReward({ rewardId: `${key}-to10`, playerId, expGained: 4240, newLevel: 10, newExp: 0 });
  // เขียนตรงแบบที่เซิร์ฟเวอร์รุ่นก่อนบันทึกไว้
  const out = await services.growth.commitStats({ playerId, requestId: `${key}-old`, decide: () => ({ ok: true, statsAdded: build, added: build, spent: 34 }) });
  assert.deepEqual(out.record.statsAdded, build);
  return playerId;
}
const stored = async (playerId: string) => (await services.growth.loadGrowth(playerId)).record.statsAdded;

async function enter(key: string, where: { room: any } | "town" | undefined = undefined) {
  const { playerId } = await services.save.loadOrCreatePlayer(key, "แต้มเก่า");
  await services.world.setLastMap(playerId, where === "town" ? TOWN_MAP_ID : FIRST_MAP.id);
  const room: any = where === "town" ? await colyseus.createRoom(ROOM_TOWN, {}) : where?.room ?? (await makeRoom(colyseus, { slimes: [], spawn: { x: 600, y: 600 } })).room;
  const sdk = await colyseus.sdk.joinById(room.roomId, { playerKey: key, name: "แต้มเก่า" });
  const growths: GrowthSnapshot[] = [], spends: AllocateStatsResult[] = [];
  sdk.onMessage(S2C.growth, (g: GrowthSnapshot) => growths.push(g));
  sdk.onMessage(S2C.allocateStatsResult, (r: AllocateStatsResult) => spends.push(r));
  sdk.onMessage("*", () => {});
  await (sdk as any).waitForInitialState();
  await until(() => growths.length > 0, "growth on entry");
  return {
    room, sdk, growths,
    player: () => [...room.state.players.values()].find((p: any) => p.name === "แต้มเก่า") as any,
    spend: async (add: Partial<StatBlock>, requestId = newRequestId()) => {
      const n = spends.length;
      sdk.send(C2S.allocateStats, { requestId, add });
      await until(() => spends.length > n, "allocate");
      return spends[n]!;
    },
    leave: async () => {
      (sdk as any).reconnection.enabled = false;
      await sdk.leave(true);
      await until(() => room.state.players.size === 0, "left");
    },
  };
}

test("G4.35 an overspent build gets every point back on entry, saved, told once, HP inside the new maximum", async () => {
  assert.ok(noviceOverspent(10, OLD_BUILD));
  const playerId = await saved("refund-field", OLD_BUILD);
  const a = await enter("refund-field");
  const g = a.growths[0]!;
  assert.equal(g.statsRefunded, EARNED, "the first message says how many came back");
  assert.equal(g.statPoints, EARNED);
  assert.deepEqual(g.statsAdded, zeroStats());
  assert.deepEqual(await stored(playerId), zeroStats(), "saved before the player is in the room");
  const p = a.player();
  assert.equal(p.maxHp, noviceCombat(10, "novice", {}).maxHp);
  assert.ok(p.hp <= p.maxHp && g.mp <= g.maxMp);

  // ลงใหม่ได้เท่าแต้มของเลเวลพอดี แล้วลงเพิ่มไม่ได้ · ส่งคำขอเดิมซ้ำไม่หักซ้ำ
  const again = { str: 11, vit: 6, dex: 4 };
  assert.equal(novicePlanCost(again), EARNED);
  const id = newRequestId(), done = await a.spend(again, id);
  assert.equal(done.ok, true, JSON.stringify(done));
  assert.equal(done.growth.statPoints, 0);
  assert.equal((await a.spend(again, id)).repeated, true);
  assert.equal((await a.spend({ luk: 1 })).reason, "not-enough-points");
  assert.ok(a.growths.slice(1).every((x) => x.statsRefunded === undefined), "told once");
  await a.leave();

  // เข้าใหม่ และเข้าทางเมือง: แต้มที่ลงใหม่อยู่ครบ ไม่คืนซ้ำ ไม่บอกซ้ำ
  for (const where of [undefined, "town"] as const) {
    const b = await enter("refund-field", where);
    assert.equal(b.growths[0]!.statsRefunded, undefined);
    assert.equal(b.growths[0]!.statPoints, 0);
    assert.deepEqual(b.growths[0]!.statsAdded, { ...zeroStats(), ...again });
    await b.leave();
  }
  assert.deepEqual(await stored(playerId), { ...zeroStats(), ...again });
});

test("G4.35 the town gives the points back too, and leaving before spending keeps them", async () => {
  const playerId = await saved("refund-town", OLD_BUILD);
  const a = await enter("refund-town", "town");
  assert.equal(a.growths[0]!.statsRefunded, EARNED);
  await a.leave();
  const b = await enter("refund-town");
  assert.equal(b.growths[0]!.statsRefunded, undefined, "no second notice");
  assert.equal(b.growths[0]!.statPoints, EARNED, "all points still there");
  assert.deepEqual(await stored(playerId), zeroStats());
  await b.leave();
});

test("G4.35 a second tab in the same room neither refunds again nor loses the new build", async () => {
  const playerId = await saved("refund-tab", OLD_BUILD);
  const a = await enter("refund-tab");
  assert.equal(a.growths[0]!.statsRefunded, EARNED);
  assert.equal((await a.spend({ str: 3 })).ok, true);
  const b = await enter("refund-tab", { room: a.room });
  assert.equal(b.growths[0]!.statsRefunded, undefined);
  assert.equal(b.growths[0]!.stats.str, 8);
  assert.equal(b.growths[0]!.statPoints, EARNED - 3);
  assert.equal(a.room.state.players.size, 1, "one character");
  assert.deepEqual(await stored(playerId), { ...zeroStats(), str: 3 });
  await b.leave();
});

test("G4.35 two loads at the same moment give the points back once", async () => {
  const playerId = await saved("refund-race", OLD_BUILD);
  const both = await Promise.all([loadEntryGrowth(playerId, 10, "test"), loadEntryGrowth(playerId, 10, "test")]);
  assert.equal(both.filter((x) => x.statsRefunded !== undefined).length, 1);
  for (const x of both) assert.deepEqual(x.record.statsAdded, zeroStats());
  assert.equal((await loadEntryGrowth(playerId, 10, "test")).statsRefunded, undefined);
});

test("G4.35 a build within the points, and a character on the older path, are left alone", async () => {
  const fits: StatBlock = { ...zeroStats(), str: 11, vit: 6, dex: 4 };
  const a = await saved("refund-fits", fits);
  const kept = await loadEntryGrowth(a, 10, "test");
  assert.equal(kept.statsRefunded, undefined);
  assert.deepEqual(kept.record.statsAdded, fits);
  const b = await saved("refund-legacy", OLD_BUILD);
  setNoviceMode(false);
  assert.deepEqual((await loadEntryGrowth(b, 10, "test")).record.statsAdded, OLD_BUILD);
});

test("G4.35 a save error never locks the player out: the build stays, 0 points, and the next entry tries again", async (t) => {
  const playerId = await saved("refund-error", OLD_BUILD);
  const real = services.growth.commitStats;
  t.mock.method(console, "error", () => {});
  services.growth.commitStats = () => Promise.reject(new Error("disk"));
  try {
    const load = await loadEntryGrowth(playerId, 10, "test");
    assert.equal(load.statsRefunded, undefined);
    assert.deepEqual(load.record.statsAdded, OLD_BUILD);
  } finally { services.growth.commitStats = real; }
  assert.equal((await loadEntryGrowth(playerId, 10, "test")).statsRefunded, EARNED);
});

/** (G4.40) ตัวละครทางเมืองที่เป็น Assassin จริงในไฟล์บันทึก */
async function savedAssassin(key: string, build: StatBlock) {
  const playerId = await saved(key, build);
  const { DatabaseSync } = await import("node:sqlite");
  const db = new DatabaseSync(joinPath(dir, "save.sqlite"));
  try { db.exec("PRAGMA busy_timeout=2000"); db.prepare("UPDATE players SET job_id='assassin' WHERE player_id=?").run(playerId); } finally { db.close(); }
  return playerId;
}

test("G4.40 an Assassin who raised STR gets the points back once, and can raise STR again if they like", async () => {
  const str: StatBlock = { ...zeroStats(), str: 11, vit: 6, dex: 4 };
  const playerId = await savedAssassin("assassin-str", str);
  const both = await Promise.all([loadEntryGrowth(playerId, 10, "test"), loadEntryGrowth(playerId, 10, "test")]);
  assert.equal(both[0]!.jobId, "assassin");
  assert.deepEqual(both.map((x) => x.statsRefunded).filter((x) => x !== undefined), [EARNED], "once even from two tabs");
  assert.deepEqual(await stored(playerId), zeroStats());
  // เลือก STR เองอีกครั้ง = เคารพ ไม่คืนซ้ำ
  await services.growth.commitStats({ playerId, requestId: "own-choice", decide: () => ({ ok: true, statsAdded: str, added: str, spent: EARNED }) });
  const later = await loadEntryGrowth(playerId, 10, "test");
  assert.equal(later.statsRefunded, undefined);
  assert.deepEqual(later.record.statsAdded, str);
  assert.match(ASSASSIN_STAT_REFUND, /:v1$/);
});

test("G4.40 an Assassin on AGI and every other class keep their points", async () => {
  const agi: StatBlock = { ...zeroStats(), agi: 11, vit: 6, dex: 4 }, str: StatBlock = { ...zeroStats(), str: 11, vit: 6, dex: 4 };
  const a = await loadEntryGrowth(await savedAssassin("assassin-agi", agi), 10, "test");
  assert.equal(a.statsRefunded, undefined);
  assert.deepEqual(a.record.statsAdded, agi);
  const w = await loadEntryGrowth(await saved("novice-str", str), 10, "test");
  assert.equal(w.statsRefunded, undefined);
  assert.deepEqual(w.record.statsAdded, str);
});
