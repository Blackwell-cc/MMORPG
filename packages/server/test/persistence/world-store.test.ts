// ฐานข้อมูลรุ่น 2: แมพล่าสุด ภารกิจไม่นับซ้ำ อยู่รอดหลังปิดเปิด อัปเดตไฟล์รุ่น 1 ไม่เสียข้อมูล
// (G1.30 เจ้าของสั่ง 25 ธ.ค.) ตำแหน่งผู้เล่นเก็บในตาราง player_spots ที่เดียว ผังแมพเปลี่ยนแล้วไม่เกิดในต้นไม้/น้ำ: ตอนเข้าเลื่อนไปที่ว่าง (test/world/return-spot.test.ts) · เจ้าของไฟล์: ลูกทีม ข
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import type { WorldStore } from "@upclass/shared";
import { FIRST_STEPS_QUEST, talkEventId } from "@upclass/shared/data/quests.ts";
import { SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { dropHomes } from "../../src/persistence/visited-maps-seed.ts";
import { createMemoryWorldStore } from "../../src/world/memory-world-store.ts";
import { memorySaves, tempSaves } from "./temp-save.ts";

const Q = FIRST_STEPS_QUEST;
const TALK = talkEventId("guild-clerk");

test("ฐานข้อมูลรุ่นล่าสุด (13 · 5 ระบบเติบโต 6 ยา 7 ตะกร้า 8 สวมและถอด 9 คลัง 10 ตั้งชื่อ 11 เพื่อน 12 เกรด 13 ตีบวก 14 จุดยืน) · คอลัมน์ตำแหน่ง (x, y) มีในตาราง player_spots ที่เดียว", (t) => {
  const saves = tempSaves(t);
  saves.open();
  // เปิดอ่านอย่างเดียว ต้องปิดก่อนตัวช่วยลบโฟลเดอร์ (Windows ลบไฟล์ที่เปิดอยู่ไม่ได้)
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal(SCHEMA_VERSION, 14); // รุ่น 5 growth (main) · 6 ยา · 7 ตะกร้า · 8 สวมและถอด (อุปกรณ์ขั้น B 14 ธ.ค.) · 9 คลัง (N10 14 ธ.ค.) · 10 ตั้งชื่อ (G1.2 16 ธ.ค.) · 11 เพื่อน (G11.17 16 ธ.ค.)
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    const tables = (raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[]).map((r) => r.name);
    assert.deepEqual(tables.sort(), [
      "account_storage_access",
      "account_storage_stacks",
      "applied_rewards",
      "bag_layouts",
      "battle_pass_kills",
      "battle_pass_progress",
      "buy_cart_requests",
      "buy_requests",
      "buyback_entries",
      "buyback_requests",
      "chat_blocks",
      "daily_reward_progress",
      "discard_requests",
      "equip_requests",
      "equipped_items",
      "forge_levels",
      "forge_requests",
      "friend_links",
      "friend_requests",
      "friend_results",
      "growth_requests",
      "guild_applications",
      "guild_card_members",
      "guild_cards",
      "guild_help",
      "guild_invites",
      "guild_level_gifts",
      "guild_members",
      "guild_offers",
      "guild_points",
      "guild_profile",
      "guild_recruitment",
      "guilds",
      "item_stacks",
      "item_use_requests",
      "mail_messages",
      "market_listings",
      "market_receipts",
      "name_requests",
      "name_tries",
      "name_words",
      "novice_outfit_archive",
      "oakheart_world",
      "pickup_requests",
      "player_appearance",
      "player_capacity",
      "player_fashion",
      "player_hotbars",
      "player_maps",
      "player_spots",
      "player_vitals",
      "players",
      "quest_events",
      "quest_progress",
      "remake_requests",
      "sell_lines",
      "sell_requests",
      "skill_ranks",
      "skill_reset_requests",
      "stat_reset_requests",
      "storage_requests",
      "storage_stacks",
    ]);
    for (const table of tables) {
      if (table === "player_spots") continue;
      const cols = (raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((r) => r.name);
      for (const col of cols) assert.doesNotMatch(col, /^(x|y|pos|position|pos_x|pos_y|last_x|last_y)$/i, `${table}.${col}`);
    }
  } finally {
    raw.close();
  }
});

test("แมพล่าสุด: เริ่มเป็น null จดแล้วอ่านได้ เปลี่ยนได้ ผู้เล่นที่ไม่มีจดไม่ได้", async (t) => {
  const { save, world } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("world-key-1", "A");
  assert.equal(await world.getLastMap(p.playerId), null);
  await world.setLastMap(p.playerId, "town-01");
  assert.equal(await world.getLastMap(p.playerId), "town-01");
  await world.setLastMap(p.playerId, "meadow-01");
  assert.equal(await world.getLastMap(p.playerId), "meadow-01");
  await assert.rejects(world.setLastMap("ghost", "town-01"), /ไม่พบผู้เล่น/);
  await assert.rejects(world.setLastMap(p.playerId, ""), TypeError);
  assert.equal(await world.getLastMap("ghost"), null);
});

/** (G9.107) แมพที่เคยไป: จดเองเมื่อเข้าแมพ ไม่ซ้ำ ไม่หายเมื่อย้ายแมพ */
async function visitedRules(world: WorldStore, a: string, b: string): Promise<void> {
  assert.deepEqual(await world.visitedMaps(a), []);
  await world.setLastMap(a, "town-01");
  await world.setLastMap(a, "meadow-01", { x: 1, y: 2 });
  await world.setLastMap(a, "town-01");
  assert.deepEqual((await world.visitedMaps(a)).sort(), ["meadow-01", "town-01"]);
  assert.deepEqual(await world.visitedMaps(b), [], "คนอื่นไม่ได้แมพของเราไปด้วย");
}

test("G9.107 แมพที่เคยไป: SQLite กับตัวในหน่วยความจำกติกาเดียวกัน อยู่รอดหลังปิดเปิด", async (t) => {
  await visitedRules(createMemoryWorldStore(), "mem-a", "mem-b");
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("seen-a", "A")).playerId, b = (await s.save.loadOrCreatePlayer("seen-b", "B")).playerId;
  await visitedRules(s.world, a, b);
  await s.save.close();
  s = saves.open();
  assert.deepEqual((await s.world.visitedMaps(a)).sort(), ["meadow-01", "town-01"]);
});

test("G9.107 ตัวละครที่เล่นมาก่อนมีตาราง: เติมครั้งเดียวจากแมพล่าสุด จุดยืน และของที่ดรอปในแมพเดียว · เลขรุ่นไม่เปลี่ยน", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("old-a", "A")).playerId, b = (await s.save.loadOrCreatePlayer("old-b", "B")).playerId;
  await s.world.setLastMap(a, "plum-ridge-01", { x: 5, y: 6 });
  await s.save.close();
  const homes = dropHomes();
  const only = (map: string) => [...homes].find(([, at]) => at === map)![0];
  assert.equal(homes.get("mat.slime-jelly"), "meadow-01");
  assert.equal([...homes.values()].includes("town-01"), false);
  const raw = new DatabaseSync(saves.file);
  raw.exec("DROP TABLE player_maps");
  const pick = raw.prepare("INSERT INTO pickup_requests (player_id, request_id, drop_id, claimed_drop_id, ok, result_json, created_at) VALUES (?, ?, ?, ?, ?, ?, 1)");
  const got = (item: string) => JSON.stringify({ ok: true, stack: { stackId: "s", itemTypeId: item, qty: 1 } });
  pick.run(a, "r1", "d1", "d1", 1, got(only("windmill-bluff-01")));
  pick.run(a, "r2", "d2", null, 0, got(only("caravan-camp-01")));
  pick.run(b, "r3", "d3", "d3", 1, got("potion.hp-s"));
  raw.close();
  s = saves.open();
  assert.deepEqual((await s.world.visitedMaps(a)).sort(), ["plum-ridge-01", "windmill-bluff-01"], "เก็บไม่สำเร็จไม่นับ");
  assert.deepEqual(await s.world.visitedMaps(b), [], "ยามีขายในเมือง ไม่ใช่หลักฐาน");
  await s.save.close();
  // เปิดซ้ำไม่เติมซ้ำ (ลบแถวแล้วเปิดใหม่ แถวไม่กลับมา)
  const again = new DatabaseSync(saves.file);
  again.exec("DELETE FROM player_maps");
  assert.equal((again.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 14);
  again.close();
  s = saves.open();
  assert.deepEqual(await s.world.visitedMaps(a), []);
});

/** (G1.30) กติกาจุดยืนชุดเดียวกัน ทั้งตัว SQLite และตัวในหน่วยความจำ */
async function spotRules(world: WorldStore, a: string, b: string): Promise<void> {
  assert.equal(await world.getLastSpot(a), null, "ยังไม่เคยจด");
  await world.saveSpots("meadow-01", [{ playerId: a, x: 1, y: 2 }]);
  assert.equal(await world.getLastSpot(a), null, "ยังไม่มีแมพล่าสุด = ไม่จด");
  await world.setLastMap(a, "meadow-01", { x: 100.25, y: 200.5 });
  await world.setLastMap(b, "town-01", { x: 7, y: 8 });
  assert.deepEqual(await world.getLastSpot(a), { mapId: "meadow-01", x: 100.25, y: 200.5 });
  // ทั้งห้องรายการเดียว: คนที่แมพล่าสุดไม่ใช่แมพนี้แล้ว (ย้ายแมพ หรือล้ม) ไม่ถูกทับ
  await world.saveSpots("meadow-01", [{ playerId: a, x: 300, y: 400 }, { playerId: b, x: 1, y: 1 }]);
  assert.deepEqual(await world.getLastSpot(a), { mapId: "meadow-01", x: 300, y: 400 });
  assert.deepEqual(await world.getLastSpot(b), { mapId: "town-01", x: 7, y: 8 });
  await world.saveSpots("meadow-01", []);
  // จดแมพโดยไม่บอกจุด (ล้ม → เมือง) = ลืมจุดเดิม
  await world.setLastMap(a, "town-01");
  assert.equal(await world.getLastSpot(a), null);
  await world.saveSpots("meadow-01", [{ playerId: a, x: 5, y: 5 }]);
  assert.equal(await world.getLastSpot(a), null, "งานจดของแมพเก่าที่มาช้าไม่ทำให้จุดกลับมา");
}

test("G1.30 จุดยืนล่าสุด (SQLite): จดพร้อมแมพ จดทั้งห้อง ไม่ทับข้ามแมพ ลืมเมื่อจดแมพเปล่า อยู่รอดหลังปิดเปิด", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("spot-key-a", "A")).playerId, b = (await s.save.loadOrCreatePlayer("spot-key-b", "B")).playerId;
  await spotRules(s.world, a, b);
  await assert.rejects(s.world.setLastMap(a, "town-01", { x: Number.NaN, y: 1 }), TypeError);
  await assert.rejects(s.world.saveSpots("town-01", [{ playerId: a, x: 1, y: Infinity }]), TypeError);
  await assert.rejects(s.world.setLastMap("ghost", "town-01", { x: 1, y: 1 }), /ไม่พบผู้เล่น/);
  await s.world.saveSpots("town-01", [{ playerId: a, x: 11, y: 12 }, { playerId: "ghost", x: 1, y: 1 }]);
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.world.getLastSpot(a), { mapId: "town-01", x: 11, y: 12 });
  assert.equal(await s.world.getLastSpot("ghost"), null);
});

test("G1.30 จุดยืนล่าสุด (ตัวในหน่วยความจำ): กติกาเดียวกับ SQLite", async () => {
  await spotRules(createMemoryWorldStore(), "mem-a", "mem-b");
});

/** กติกาภารกิจชุดเดียวกัน ใช้ทดสอบทั้งตัว SQLite และตัวในหน่วยความจำ */
async function questRules(world: WorldStore, playerId: string) {
  assert.deepEqual(await world.getQuests(playerId), []);
  const first = await world.advanceQuest({ playerId, questId: Q.id, eventId: TALK, goal: Q.goal });
  assert.deepEqual(first, { quest: { questId: Q.id, progress: 1, goal: 1, completed: true }, changed: true });
  // คุยซ้ำ (เหตุการณ์เดิม) และเหตุการณ์อื่นหลังครบแล้ว: ยัง 1/1 ไม่เปลี่ยน
  const again = await world.advanceQuest({ playerId, questId: Q.id, eventId: TALK, goal: Q.goal });
  assert.deepEqual(again, { quest: { questId: Q.id, progress: 1, goal: 1, completed: true }, changed: false });
  const other = await world.advanceQuest({ playerId, questId: Q.id, eventId: "talk:someone-else", goal: Q.goal });
  assert.equal(other.changed, false);
  assert.equal(other.quest.progress, 1);
  // ภารกิจที่ต้องทำหลายครั้ง: เหตุการณ์ต่างกันนับทีละ 1 เหตุการณ์ซ้ำไม่นับ ไม่เกิน goal
  const multi = { playerId, questId: "test-multi", goal: 3 };
  assert.equal((await world.advanceQuest({ ...multi, eventId: "e1" })).quest.progress, 1);
  assert.equal((await world.advanceQuest({ ...multi, eventId: "e1" })).changed, false);
  assert.equal((await world.advanceQuest({ ...multi, eventId: "e2" })).quest.progress, 2);
  const done = await world.advanceQuest({ ...multi, eventId: "e3" });
  assert.deepEqual(done.quest, { questId: "test-multi", progress: 3, goal: 3, completed: true });
  assert.equal((await world.advanceQuest({ ...multi, eventId: "e4" })).quest.progress, 3);
  assert.deepEqual(
    (await world.getQuests(playerId)).map((q) => [q.questId, q.progress]),
    [[Q.id, 1], ["test-multi", 3]],
  );
  await assert.rejects(world.advanceQuest({ playerId, questId: Q.id, eventId: TALK, goal: 0 }), TypeError);
}

test("ภารกิจ (SQLite): นับครั้งเดียวต่อเหตุการณ์ ไม่เกิน goal", async (t) => {
  const { save, world } = memorySaves(t);
  const p = await save.loadOrCreatePlayer("world-key-2", "B");
  await questRules(world, p.playerId);
  await assert.rejects(world.advanceQuest({ playerId: "ghost", questId: Q.id, eventId: TALK, goal: 1 }), /ไม่พบผู้เล่น/);
  assert.deepEqual(await world.getQuests("ghost"), []);
});

test("ภารกิจ (ตัวในหน่วยความจำ): กติกาเดียวกับ SQLite", async () => {
  await questRules(createMemoryWorldStore(), "mem-player");
});

test("ปิดเปิดเซิร์ฟเวอร์แล้วภารกิจยัง 1/1 แมพล่าสุดยังอยู่ และคุยอีกก็ไม่นับซ้ำ", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const p = await s.save.loadOrCreatePlayer("world-key-3", "C");
  await s.world.advanceQuest({ playerId: p.playerId, questId: Q.id, eventId: TALK, goal: Q.goal });
  await s.world.setLastMap(p.playerId, "town-01");
  await s.save.close();

  s = saves.open();
  const back = await s.save.loadOrCreatePlayer("world-key-3", "C");
  assert.equal(back.playerId, p.playerId);
  assert.deepEqual(await s.world.getQuests(p.playerId), [{ questId: Q.id, progress: 1, goal: 1, completed: true }]);
  assert.equal(await s.world.getLastMap(p.playerId), "town-01");
  const again = await s.world.advanceQuest({ playerId: p.playerId, questId: Q.id, eventId: TALK, goal: Q.goal });
  assert.equal(again.changed, false);
});

test("ไฟล์บันทึกรุ่น 1 (ก่อนงานเมือง) อัปเดตเป็นรุ่นล่าสุดได้ ข้อมูลเดิมอยู่ครบ (เหรียญย้ายเข้ากระเป๋าเงิน)", async (t) => {
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });
  const v1 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v1, 1);
  assert.equal((v1.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 1);
  v1.prepare("INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    "old-player", "old-player-key", "Old", 4, 77, 1, 1,
  );
  v1.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run(
    "old-stack", "old-player", "currency.coin", 42, 1,
  );
  v1.prepare("INSERT INTO applied_rewards (player_id, reward_id, exp_gained, applied_at) VALUES (?, ?, ?, ?)").run(
    "old-player", "old-reward", 77, 1,
  );
  v1.close();

  const s = saves.open();
  const p = await s.save.loadOrCreatePlayer("old-player-key", "Old");
  assert.deepEqual(p, { playerId: "old-player", name: "Old", level: 4, exp: 77 });
  assert.deepEqual(await s.save.getInventory("old-player"), [{ stackId: "wallet", itemTypeId: "currency.coin", qty: 42 }]);
  // รางวัลเดิมยังกันซ้ำได้
  const replay = await s.save.applyKillReward({ rewardId: "old-reward", playerId: "old-player", expGained: 77, newLevel: 9, newExp: 0 });
  assert.equal(replay.level, 4);
  assert.equal(await s.world.getLastMap("old-player"), null);
  assert.deepEqual(await s.world.getQuests("old-player"), []);
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.throws(() => migrate(raw, 99), RangeError);
  } finally {
    raw.close();
  }
});
