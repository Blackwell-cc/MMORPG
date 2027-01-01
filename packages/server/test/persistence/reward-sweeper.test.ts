// (G18.25 แชมป์ 22 ธ.ค. 2026) ตัวกวาดใบรับรางวัลมอนของห้องที่ปิดแล้ว (applied_rewards) บน SQLite จริง
// ต้องพิสูจน์: รางวัลส่งซ้ำในห้องที่ยังเปิดยังนับครั้งเดียว · ใบรับครั้งเดียว (ชุดเริ่มต้น ทดลองเล่น) อยู่รอดทั้งการกวาดและรีสตาร์ต
// · ไฟล์เซฟรุ่นเก่าเปิดได้ปกติ · กวาดทีละชุดเล็กและปล่อยลูปเกมเดินระหว่างชุด · ไม่เปลี่ยนรุ่นเซฟ
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { CLASS_ARM_REWARD, CLASS_KIT_REWARD, CLASS_SKILLS_REWARD, STARTER_ARMS_REWARD, STARTER_POTIONS_REWARD, STARTER_SCROLLS_REWARD } from "../../src/persistence/sqlite-backend.ts";
import { killRewardId, killRewardRoom, roomClosed, roomOpened, roomRewardsInUse } from "../../src/persistence/room-rewards.ts";
import { startRewardSweeper, type RewardPruner, type RewardSweeperOptions } from "../../src/persistence/reward-sweeper.ts";
import { tempSaves } from "./temp-save.ts";

const GRACE = 60_000;
/** One-time receipts that live in applied_rewards today (starter kits, playtest start, novice lab). */
const ONE_TIME = ["starter-kit:novice-b:v1", STARTER_ARMS_REWARD, CLASS_ARM_REWARD, STARTER_POTIONS_REWARD, STARTER_SCROLLS_REWARD, CLASS_KIT_REWARD, CLASS_SKILLS_REWARD];

function rewardIds(file: string, playerId: string): string[] {
  const raw = new DatabaseSync(file, { readOnly: true });
  try {
    return (raw.prepare("SELECT reward_id FROM applied_rewards WHERE player_id = ? ORDER BY reward_id").all(playerId) as { reward_id: string }[]).map((r) => r.reward_id);
  } finally {
    raw.close();
  }
}

/** Row counts of every table except applied_rewards: the sweep must not touch them. */
function otherTables(file: string): Record<string, number> {
  const raw = new DatabaseSync(file, { readOnly: true });
  try {
    const names = (raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name <> 'applied_rewards' ORDER BY name").all() as { name: string }[]).map((r) => r.name);
    return Object.fromEntries(names.map((n) => [n, Number((raw.prepare(`SELECT COUNT(*) AS n FROM "${n}"`).get() as { n: number }).n)]));
  } finally {
    raw.close();
  }
}

function insertRewards(file: string, playerId: string, ids: readonly string[]) {
  const raw = new DatabaseSync(file, { enableForeignKeyConstraints: true });
  try {
    raw.exec("BEGIN");
    const ins = raw.prepare("INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?, ?, 5, 1)");
    for (const id of ids) ins.run(playerId, id);
    raw.exec("COMMIT");
  } finally {
    raw.close();
  }
}

async function sweepOnce(save: RewardPruner, options: RewardSweeperOptions = {}) {
  const sweeper = startRewardSweeper(save, { pauseMs: 0, graceMs: GRACE, log: () => {}, ...options });
  sweeper.request();
  await sweeper.idle();
  sweeper.stop();
  return sweeper.deleted;
}

test("G18.25 รูปแบบรหัส: ใบรับมอน = 4 ส่วน ห้อง:มอน:ลำดับชีวิต:ผู้เล่น · ใบรับครั้งเดียวทุกแบบไม่ใช่ใบรับมอน", () => {
  assert.equal(killRewardRoom(killRewardId("Ab3_x-9Qz", "slime-3", 7, "p1"), "p1"), "Ab3_x-9Qz");
  assert.equal(killRewardRoom(killRewardId("r1", "hollow.thorn-chestnut.10-2", 0, "p1"), "p1"), "r1");
  for (const id of [...ONE_TIME, "playtest-start:p1:job", "novice-lab:p1:req-1"]) assert.equal(killRewardRoom(id, "p1"), undefined, id);
  assert.equal(killRewardRoom("r1:slime-1:3:p2", "p1"), undefined, "ท้ายรหัสไม่ใช่เจ้าของแถว");
  assert.equal(killRewardRoom("r1:slime-1:x:p1", "p1"), undefined, "ลำดับชีวิตไม่ใช่ตัวเลข");
  assert.equal(killRewardRoom("r.1:slime-1:3:p1", "p1"), undefined, "ไม่ใช่รหัสห้อง Colyseus");
  assert.equal(killRewardRoom("r1::3:p1", "p1"), undefined, "ไม่มีรหัสมอน");
  assert.equal(killRewardRoom("r1:slime-1:3:p1:extra", "p1"), undefined, "เกิน 4 ส่วน");
});

test("G18.25 ห้องที่ยังเปิด: กวาดแล้วใบรับยังอยู่ รางวัลเดิมส่งซ้ำนับครั้งเดียว · ปิดแล้วเก็บจนครบเวลารอ จากนั้นถูกลบ", async (t) => {
  const saves = tempSaves(t);
  const { save } = saves.open();
  const p = await save.loadOrCreatePlayer("sweep-open", "Open");
  const room = "openRoomA1";
  roomOpened(room);
  const reward = killRewardId(room, "slime-1", 1, p.playerId);
  await save.applyKillReward({ rewardId: reward, playerId: p.playerId, expGained: 10, newLevel: 1, newExp: 10 });

  assert.equal(await sweepOnce(save), 0, "ห้องเปิดอยู่: ไม่ลบ");
  assert.deepEqual(rewardIds(saves.file, p.playerId), [reward]);
  const again = await save.applyKillReward({ rewardId: reward, playerId: p.playerId, expGained: 10, newLevel: 1, newExp: 20 });
  assert.equal(again.exp, 10, "รางวัลเดิมส่งซ้ำหลังกวาด: ไม่นับซ้ำ");

  const closedAt = 5_000_000;
  roomClosed(room, closedAt, GRACE);
  assert.equal(await sweepOnce(save, { now: () => closedAt + GRACE - 1 }), 0, "เพิ่งปิด ยังไม่ครบเวลารอ: ไม่ลบ");
  assert.deepEqual(rewardIds(saves.file, p.playerId), [reward]);
  assert.equal(await sweepOnce(save, { now: () => closedAt + GRACE }), 1, "ครบเวลารอ: ลบ");
  assert.deepEqual(rewardIds(saves.file, p.playerId), []);
  assert.equal((await save.loadOrCreatePlayer("sweep-open", "Open")).exp, 10, "EXP ที่ได้แล้วอยู่ครบ");
});

test("G18.25 ใบรับครั้งเดียวอยู่รอดทั้งการกวาดและรีสตาร์ต · ใบรับมอนของห้องรอบก่อนถูกลบ · ตารางอื่นไม่ถูกแตะ", async (t) => {
  const saves = tempSaves(t);
  let services = saves.open();
  const p = await services.save.loadOrCreatePlayer("sweep-keep", "Keep");
  await services.save.applyKillReward({ rewardId: "playtest-start:" + p.playerId + ":job", playerId: p.playerId, expGained: 0, newLevel: 1, newExp: 0 });
  const live = "liveRoomK1";
  roomOpened(live);
  const kept = [...ONE_TIME, `playtest-start:${p.playerId}:job`, `novice-lab:${p.playerId}:req-1`, killRewardId(live, "slime-2", 4, p.playerId)];
  const gone = [killRewardId("oldRoomK1", "slime-1", 1, p.playerId), killRewardId("oldRoomK2", "puffcap-3", 12, p.playerId)];
  insertRewards(saves.file, p.playerId, [...kept.filter((id) => !id.startsWith("playtest-start:")), ...gone]);
  const before = otherTables(saves.file);

  assert.equal(await sweepOnce(services.save), gone.length);
  assert.deepEqual(rewardIds(saves.file, p.playerId), [...kept].sort());
  assert.deepEqual(otherTables(saves.file), before, "ตารางอื่น (เควส บทสอน ของ ผู้เล่น) เท่าเดิม");

  // รีสตาร์ต: ปิดไฟล์ เปิดใหม่ ห้องเดิมปิดไปแล้ว (โปรเซสใหม่ไม่รู้จัก) แล้วกวาดรอบเปิดเซิร์ฟเวอร์
  await services.save.close();
  roomClosed(live, 1, GRACE);
  services = saves.open();
  assert.equal(await sweepOnce(services.save, { now: () => 1 + GRACE }), 1, "ใบรับมอนของห้องที่ปิดไปตอนรีสตาร์ต");
  assert.deepEqual(rewardIds(saves.file, p.playerId), kept.filter((id) => !id.startsWith(live)).sort());
  assert.deepEqual(otherTables(saves.file), before);
  for (const id of ONE_TIME) {
    const replay = await services.save.applyKillReward({ rewardId: id, playerId: p.playerId, expGained: 99, newLevel: 2, newExp: 0 });
    assert.equal(replay.level, 1, `${id} ยังกันให้ซ้ำหลังรีสตาร์ต`);
  }
});

test("G18.25 ไฟล์เซฟรุ่น 5: เปิดได้ปกติ กวาดแล้วไม่เปลี่ยนรุ่น ข้อมูลผู้เล่นครบ ใบรับมอนเก่าถูกลบ ใบรับชุดเริ่มต้นอยู่", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v5 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v5, 5);
  v5.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id, job_level, job_exp) VALUES ('vet', 'vet-key', 'Vet', 9, 40, 1, 1, 300, 'town-01', 4, 77)").run();
  v5.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('j1', 'vet', ?, 12, 1)").run(ITEM.slimeJelly);
  const ins = v5.prepare("INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES ('vet', ?, 6, 1)");
  for (const id of ["Qw1-xYz_9:slime-4:2:vet", "Qw1-xYz_9:slime-5:1:vet", "Zz9aaBBcc:crab-1:30:vet", "starter-kit:novice-b:v1"]) ins.run(id);
  v5.close();

  const { save } = saves.open();
  const version = () => {
    const raw = new DatabaseSync(saves.file, { readOnly: true });
    try {
      return {
        version: (raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version,
        integrity: (raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check,
        foreignKeys: raw.prepare("PRAGMA foreign_key_check").all().length,
      };
    } finally {
      raw.close();
    }
  };
  assert.deepEqual(version(), { version: SCHEMA_VERSION, integrity: "ok", foreignKeys: 0 }, "เปิดรุ่น 5 ได้ปกติ");
  assert.equal(await sweepOnce(save), 3);
  assert.deepEqual(version(), { version: SCHEMA_VERSION, integrity: "ok", foreignKeys: 0 }, "กวาดแล้วไม่เปลี่ยนรุ่นเซฟ");
  assert.deepEqual(rewardIds(saves.file, "vet"), ["starter-kit:novice-b:v1"]);
  const vet = await save.loadOrCreatePlayer("vet-key", "Vet");
  assert.deepEqual([vet.level, vet.exp], [9, 40]);
  assert.equal((await save.getInventory("vet")).find((s) => s.itemTypeId === ITEM.slimeJelly)?.qty, 12);
});

test("G18.25 ไม่ลบทีเดียว: 1,000 แถวกวาดทีละไม่เกิน 100 แถว และลูปเกมได้เดินระหว่างทุกชุด", async (t) => {
  const saves = tempSaves(t);
  const { save } = saves.open();
  const p = await save.loadOrCreatePlayer("sweep-bulk", "Bulk");
  insertRewards(saves.file, p.playerId, [...ONE_TIME, ...Array.from({ length: 1000 }, (_, i) => killRewardId(`bulkRoom${i % 7}`, "slime-1", i, p.playerId))]);

  let ticks = 0;
  let spinning = true;
  const spin = () => {
    ticks++;
    if (spinning) setImmediate(spin);
  };
  setImmediate(spin);
  const seen: { scanned: number; tick: number }[] = [];
  const counting: RewardPruner = {
    pruneKillRewards(after, limit, inUse) {
      const r = save.pruneKillRewards(after, limit, inUse);
      seen.push({ scanned: r.scanned, tick: ticks });
      return r;
    },
  };
  try {
    assert.equal(await sweepOnce(counting, { batch: 100 }), 1000);
  } finally {
    spinning = false;
  }
  assert.ok(seen.length >= 10, `${seen.length} ชุด`);
  assert.ok(seen.every((s) => s.scanned <= 100), "ไม่มีชุดไหนเกิน 100 แถว");
  for (let i = 1; i < seen.length; i++) assert.ok(seen[i]!.tick > seen[i - 1]!.tick, `ลูปเกมเดินก่อนชุดที่ ${i + 1}`);
  assert.deepEqual(rewardIds(saves.file, p.playerId), [...ONE_TIME].sort());
});

test("G18.25 หยุดตัวกวาดแล้วปิดไฟล์: ไม่มีชุดค้างไปแตะไฟล์ที่ปิดแล้ว · ไฟล์ปิดแล้วตอบว่าจบ", async (t) => {
  const saves = tempSaves(t);
  const { save } = saves.open();
  const p = await save.loadOrCreatePlayer("sweep-stop", "Stop");
  insertRewards(saves.file, p.playerId, Array.from({ length: 50 }, (_, i) => killRewardId("stopRoom", "slime-1", i, p.playerId)));
  const sweeper = startRewardSweeper(save, { batch: 10, pauseMs: 5, log: () => {} });
  sweeper.request();
  await new Promise((resolve) => setTimeout(resolve, 8));
  sweeper.stop();
  await sweeper.idle();
  await save.close();
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert.deepEqual(save.pruneKillRewards(0, 10, () => false), { next: null, scanned: 0, deleted: 0 });
  assert.equal(roomRewardsInUse("stopRoom"), false);
});
