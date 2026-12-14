// เส้นทางอัปเดตไฟล์บันทึกของเจ้าของ: รุ่น 5 (ระบบเติบโต มีข้อมูลแล้ว) → รุ่นล่าสุด (6 ยา · 7 ตะกร้า · 8 สวมและถอด)
// เจ้าของไฟล์: ลูกทีม ข (14 ธ.ค. 2026 รวมร้านยาและอุปกรณ์ของทีม จ เข้า main)
// ไฟล์จริงของเจ้าของอยู่รุ่น 5 แล้ว: รุ่น 1–5 ห้ามเปลี่ยน รุ่นใหม่ต่อท้ายเท่านั้น ถ้าใครย้ายลำดับ ไฟล์รุ่น 5 จะข้ามตารางใหม่ไป เทสต์นี้ต้องพัง
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { decideAllocate } from "@upclass/shared/rules/growth.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "./temp-save.ts";

const BAG = { maxBagStacks: 200, maxStackQty: 9999, stackable: true };

test("ไฟล์รุ่น 5 ที่มีข้อมูลระบบเติบโต อัปเดตถึงรุ่นล่าสุด: ข้อมูลเดิมครบ ยา ตะกร้า สวมใส่ ใช้ได้ ปิดเปิดแล้วอยู่ครบ ส่งซ้ำไม่ทำซ้ำ", async (t) => {
  assert.equal(SCHEMA_VERSION, 9, "รุ่นใหม่ต้องต่อท้าย: ถ้าเพิ่มรุ่น 10 แก้เลขนี้ได้ แต่ห้ามแทรกก่อนรุ่น 5");
  const saves = tempSaves(t);
  mkdirSync(dirname(saves.file), { recursive: true });

  // ไฟล์รุ่น 5 แบบที่เครื่องเจ้าของมี: ผู้เล่นเก่า เงิน ของ และข้อมูลระบบเติบโตที่ลงไว้แล้ว
  const v5 = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  migrate(v5, 5);
  v5.prepare(
    "INSERT INTO players (player_id, player_key, name, level, exp, created_at, updated_at, coins, last_map_id, job_level, job_exp, str_added, dex_added) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
  ).run("vet", "vet-key", "Vet", 9, 40, 1, 1, 300, "town-01", 4, 77, 3, 2);
  v5.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run("j1", "vet", ITEM.slimeJelly, 12, 1);
  v5.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES ('vet', 'warrior.skill1', 2, 1)").run();
  v5.prepare("INSERT INTO growth_requests (player_id, kind, request_id, applied_json, points_spent, created_at) VALUES ('vet', 'stats', 'old-stats', '{\"str\":3,\"dex\":2}', 5, 1)").run();
  v5.close();

  let s = saves.open();
  const raw = new DatabaseSync(saves.file, { readOnly: true });
  try {
    assert.equal((raw.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, SCHEMA_VERSION);
    assert.equal((raw.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(raw.prepare("PRAGMA foreign_key_check").all(), []);
  } finally {
    raw.close();
  }

  // ข้อมูลเดิมครบ
  const me = await s.save.loadOrCreatePlayer("vet-key", "Vet");
  assert.deepEqual([me.playerId, me.level, me.exp], ["vet", 9, 40]);
  assert.equal(await s.world.getLastMap("vet"), "town-01");
  const growth = await s.growth.loadGrowth("vet");
  assert.deepEqual([growth.jobLevel, growth.jobExp, growth.record.statsAdded.str, growth.record.statsAdded.dex, growth.record.skillsLearned["warrior.skill1"]], [4, 77, 3, 2, 2]);
  const bag0 = await s.save.getInventory("vet");
  assert.deepEqual(bag0.map((x) => [x.itemTypeId, x.qty]), [[ITEM.coin, 300], [ITEM.slimeJelly, 12]]);
  assert.deepEqual(await s.equipment.getEquipped("vet"), [], "ทุกคนเริ่มไม่สวมอะไร");

  // ระบบใหม่ใช้ได้บนไฟล์ที่อัปเดต
  const cart = await s.items.buyCart({ requestId: "c-1", playerId: "vet", npcId: "potion-seller", lines: [{ itemTypeId: ITEM.hpPotionS, qty: 2 }, { itemTypeId: ITEM.hpPotionL, qty: 1 }] });
  assert.ok(!("reason" in cart), JSON.stringify(cart));
  const used = await s.items.use({ requestId: "u-1", playerId: "vet", itemTypeId: ITEM.hpPotionS, healed: 40, hpAfter: 100, readyAt: 5 });
  assert.equal(typeof used, "object");
  const pick = await s.save.commitPickup({ requestId: "g-1", playerId: "vet", dropId: "d-1", itemTypeId: ITEM.travelerSword, qty: 1 }, BAG);
  const eq = await s.equipment.answer({ requestId: "e-1", playerId: "vet", kind: "equip", stackId: pick.stack!.stackId, level: 9, dead: false });
  assert.equal(eq.ok, true, JSON.stringify(eq));
  const st = await s.growth.commitStats({ playerId: "vet", requestId: "s-1", decide: (cur) => decideAllocate(9, cur.statsAdded, { vit: 1 }) });
  assert.equal(st.repeated, false);
  const snapshot = async () => ({
    bag: (await s.save.getInventory("vet")).map((x) => [x.itemTypeId, x.qty]),
    equipped: (await s.equipment.getEquipped("vet")).map((e) => [e.slot, e.itemTypeId]),
    growth: await s.growth.loadGrowth("vet"),
  });
  const before = await snapshot();
  assert.deepEqual(before.equipped, [["right-hand", ITEM.travelerSword]]);
  assert.equal(before.growth.record.statsAdded.vit, 1);

  // ปิดเปิดเซิร์ฟเวอร์: อยู่ครบ · ส่ง requestId เดิมซ้ำไม่ทำซ้ำ
  await s.save.close();
  s = saves.open();
  assert.deepEqual(await s.items.buyCart({ requestId: "c-1", playerId: "vet", npcId: "potion-seller", lines: [{ itemTypeId: ITEM.hpPotionL, qty: 3 }] }), cart);
  assert.deepEqual(await s.items.findUse("vet", "u-1"), used);
  assert.equal((await s.equipment.answer({ requestId: "e-1", playerId: "vet", kind: "equip", stackId: pick.stack!.stackId, level: 9, dead: false })).ok, true);
  assert.equal((await s.growth.commitStats({ playerId: "vet", requestId: "s-1", decide: (cur) => decideAllocate(9, cur.statsAdded, { vit: 1 }) })).repeated, true);
  assert.deepEqual(await snapshot(), before);
});
