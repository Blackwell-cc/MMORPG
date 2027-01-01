// (G1.41) การ์ดเปลี่ยนชื่อและสีผมในไฟล์บันทึกจริง ไม่เพิ่มรุ่นฐานข้อมูล
// - แจกตัวละครเก่าตัวละ 1 ใบครั้งเดียว · กระเป๋าเต็ม = รอ ไม่หาย · ตัวละครใหม่ไม่ได้
// - หักการ์ด ชื่อ และสีผมในรายการเดียว · ส่งซ้ำไม่หักซ้ำ · ไม่ผ่าน = ไม่เขียนอะไร · ข้อมูลอื่นทุกตารางเท่าเดิม
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { ITEM, ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { REMAKE_CARD, REMAKE_CARD_CREATED_BEFORE, REMAKE_CARD_HAIRSTYLE } from "@upclass/shared/data/remake-card.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { itemWeightOf } from "@upclass/shared/rules/bag-weight.ts";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { decideRemake } from "../../src/persistence/name-choice.ts";
import { parseRemake } from "../../src/naming/remake-messages.ts";
import { SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tradable } from "../../src/social/exchange.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { tempSaves } from "./temp-save.ts";

const CARD = REMAKE_CARD.itemTypeId;

async function setup(t: TestContext) {
  // ปิดตัวอ่านของเทสต์ก่อน tempSaves ลบโฟลเดอร์ (ตะขอทำงานตามลำดับที่ลงทะเบียน)
  let db!: DatabaseSync;
  t.after(() => db.close());
  const fixture = tempSaves(t);
  let s = fixture.open();
  db = new DatabaseSync(fixture.file);
  const cards = (id: string) => Number(db.prepare("SELECT COALESCE(SUM(qty),0) AS n FROM item_stacks WHERE player_id=? AND item_type_id=?").get(id, CARD)!.n);
  const login = async (key: string) => (await s.save.loadOrCreatePlayer(key, key)).playerId;
  /** ตัวละครที่ตั้งชื่อแล้ว สร้างเมื่อ createdAt */
  const old = async (key: string, name: string, look = "F03:2:1", createdAt = 1) => {
    const id = await login(key);
    assert.equal((await s.save.chooseName({ requestId: "first", playerId: id, name, appearance: look })).ok, true);
    db.prepare("UPDATE players SET created_at=? WHERE player_id=?").run(createdAt, id);
    return id;
  };
  return { db, cards, login, old, save: () => s.save, storage: () => s.storage, restart: async () => { await s.save.close(); s = fixture.open(); } };
}

test("G1.41 ไอเทม: ผูกตัวละคร น้ำหนัก 0 ขายไม่ได้ แลกไม่ได้ · เปลี่ยนทรงผมได้ตามที่เจ้าของเพิ่ม", () => {
  assert.equal(CARD, "service.rename-card");
  assert.equal(ITEM_TYPES[CARD]!.name, "การ์ดเปลี่ยนชื่อและทรงผม");
  assert.deepEqual([itemWeightOf(CARD), sellPriceOf(CARD), tradable(CARD)], [0, undefined, false]);
  assert.equal(REMAKE_CARD_HAIRSTYLE, true);
  assert.ok(Number.isSafeInteger(REMAKE_CARD_CREATED_BEFORE));
});

test("G1.41 แจก: ตัวละครเก่า 1 ใบครั้งเดียว เข้าออกและเปิดเซิร์ฟเวอร์ใหม่ไม่ได้ซ้ำ · ใช้แล้วไม่ได้อีก · ตัวใหม่และตัวที่ยังไม่ตั้งชื่อไม่ได้", async (t) => {
  const { db, cards, login, old, save, restart } = await setup(t);
  const a = await old("a", "Aster");
  const fresh = await old("b", "Rowan", "M01:3:0", REMAKE_CARD_CREATED_BEFORE);
  const last = await old("c", "Mira", "M01:3:0", REMAKE_CARD_CREATED_BEFORE - 1);
  const unnamed = await login("d");
  db.prepare("UPDATE players SET created_at=1 WHERE player_id=?").run(unnamed);
  assert.equal(await save().remakeCardWaiting(a), true);
  for (let i = 0; i < 3; i++) for (const key of ["a", "b", "c", "d"]) await login(key);
  assert.deepEqual([a, fresh, last, unnamed].map(cards), [1, 0, 1, 0]);
  assert.equal(await save().remakeCardWaiting(a), false);
  await restart();
  await login("a");
  assert.equal(cards(a), 1);
  assert.equal((await save().remakeCharacter({ requestId: "r1", playerId: a, name: "Aster", dye: 5 })).ok, true);
  await login("a");
  assert.equal(cards(a), 0);
  assert.equal(Number(db.prepare("PRAGMA user_version").get()!.user_version), SCHEMA_VERSION);
  assert.equal(SCHEMA_VERSION, 14);
});

test("G1.41 แจก: กระเป๋าเต็มยังไม่ได้และไม่มีใบรับ · มีที่ว่างแล้วได้ตอนเข้าครั้งถัดไป", async (t) => {
  const { db, cards, login, old, save } = await setup(t);
  const a = await old("a", "Aster");
  const add = db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)");
  const have = Number(db.prepare("SELECT COUNT(*) AS n FROM item_stacks WHERE player_id=?").get(a)!.n);
  for (let i = have; i < BAG_MAX_STACKS; i++) add.run("fill-" + i, a, ITEM.starterSword);
  await login("a");
  assert.deepEqual([cards(a), await save().remakeCardWaiting(a)], [0, true]);
  assert.equal(db.prepare("SELECT 1 FROM applied_rewards WHERE player_id=? AND reward_id=?").get(a, REMAKE_CARD.receipt), undefined);
  db.prepare("DELETE FROM item_stacks WHERE stack_id=?").run("fill-" + (BAG_MAX_STACKS - 1));
  await login("a");
  assert.deepEqual([cards(a), await save().remakeCardWaiting(a)], [1, false]);
});

test("G1.41 ใช้: ชื่อและสีผมเปลี่ยน การ์ดหาย 1 ใบ ที่เหลือทุกตารางเท่าเดิมทุกค่า · ส่งซ้ำและเปิดใหม่ = ผลเดิม · ชื่อเก่าว่าง", async (t) => {
  const { db, cards, login, old, save, restart } = await setup(t);
  const a = await old("a", "Aster");
  const b = await old("b", "Rowan");
  await login("a");
  db.prepare("UPDATE players SET level=37, exp=1234, job_id='mage', job_level=21, job_exp=77, str_added=3, int_added=40 WHERE player_id=?").run(a);
  db.prepare("INSERT INTO skill_ranks (player_id, skill_id, learned, updated_at) VALUES (?, 'mage.fire', 4, 1)").run(a);
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('jelly', ?, ?, 12, 1), ('card-2', ?, ?, 2, 1)").run(a, ITEM.slimeJelly, a, CARD);
  await save().loadOrCreatePlayer("a", "a");
  const tables = () => db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => String(r.name));
  const dump = () => Object.fromEntries(tables().filter((n) => n !== "remake_requests" && n !== "name_tries").map((name) => [name, db.prepare(`SELECT * FROM "${name}"`).all().map((r) => ({ ...r }))
    .filter((r) => r.item_type_id !== CARD)
    .map((r) => (name === "players" && r.player_id === a ? { ...r, name: 0, name_key: 0, updated_at: 0 } : name === "player_appearance" && r.player_id === a ? { ...r, look: 0 } : r))]));
  const before = dump();
  assert.equal(before.players!.length, 2);
  assert.equal(before.skill_ranks!.filter((r) => r.skill_id === "mage.fire").length, 1);
  assert.equal(before.item_stacks!.filter((r) => r.stack_id === "jelly").length, 1);

  const done = { ok: true, name: "Nova Star", appearance: "F03:7:1" };
  const ask = { requestId: "r1", playerId: a, name: "  Nova   Star ", dye: 7 };
  assert.equal(cards(a), 3);
  assert.deepEqual(await save().remakeCharacter(ask), done);
  assert.equal(cards(a), 2);
  assert.deepEqual(dump(), before);
  assert.deepEqual(await save().remakeCharacter({ ...ask, name: "Other", dye: 1, blocked: "fighting" }), { ...done, repeated: true });
  await restart();
  assert.deepEqual(await save().remakeCharacter(ask), { ...done, repeated: true });
  assert.equal(cards(a), 2);
  const now = await save().loadOrCreatePlayer("a", "a");
  assert.deepEqual([now.name, now.appearance, now.level, now.exp], ["Nova Star", "F03:7:1", 37, 1234]);
  assert.deepEqual(await save().nameChoice(a), { name: "Nova Star", chosen: true });
  // ชื่อเก่าว่าง: คนอื่นใช้ได้ · ชื่อใหม่ซ้ำไม่ได้
  db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES ('card-b', ?, ?, 1, 1)").run(b, CARD);
  const have = cards(b);
  assert.equal((await save().remakeCharacter({ requestId: "b1", playerId: b, name: "nova  star", dye: 2 })).reason, "taken");
  assert.equal((await save().remakeCharacter({ requestId: "b1", playerId: b, name: "Nоva Star", dye: 2 })).reason, "taken", "ตัว о ซีริลลิกมองเหมือนกัน");
  assert.equal(cards(b), have);
  assert.deepEqual(await save().remakeCharacter({ requestId: "b2", playerId: b, name: "Aster" }), { ok: true, name: "Aster", appearance: "F03:2:1" });
});

test("G1.41 ใช้ไม่ได้: ทุกเหตุไม่หักการ์ดและไม่เปลี่ยนอะไร · รหัสเดิมลองใหม่ได้", async (t) => {
  const { db, cards, login, old, save } = await setup(t);
  const a = await old("a", "Aster");
  await login("a");
  const ask = (name: string, dye = 2, extra = {}) => save().remakeCharacter({ requestId: "same", playerId: a, name, dye, ...extra });
  const kept = { ok: false, name: "Aster", appearance: "F03:2:1" };
  assert.deepEqual(await ask("Aster"), { ...kept, reason: "no-change" });
  assert.deepEqual(await ask("   "), { ...kept, reason: "empty" });
  assert.deepEqual(await ask("x".repeat(17)), { ...kept, reason: "too-long" });
  assert.deepEqual(await ask("a<b>"), { ...kept, reason: "bad-chars" });
  assert.deepEqual(await ask("Admin"), { ...kept, reason: "not-allowed" });
  assert.deepEqual(await ask("Nova", 4, { style: "M05" }), { ...kept, reason: "bad-style" });
  assert.deepEqual(await ask("Nova", 4, { blocked: "trading" }), { ...kept, reason: "trading" });
  db.prepare("UPDATE item_stacks SET locked=1 WHERE player_id=? AND item_type_id=?").run(a, CARD);
  assert.deepEqual(await ask("Nova", 4), { ...kept, reason: "no-card" });
  db.prepare("UPDATE item_stacks SET locked=0 WHERE player_id=? AND item_type_id=?").run(a, CARD);
  assert.equal(cards(a), 1);
  assert.deepEqual(await ask("Aster", 4, { style: "F05" }), { ok: true, name: "Aster", appearance: "F05:4:1" }, "เปลี่ยนทรงและสี ชื่อเดิม");
  assert.deepEqual(await save().remakeCharacter({ requestId: "next", playerId: a, name: "Nova", dye: 4 }), { ok: false, name: "Aster", appearance: "F05:4:1", reason: "no-card" });
});

test("G1.41 เซฟเก่าที่ไม่มีหน้าตา และชื่อเก่าที่ผิดกติกาใหม่ ยังเปลี่ยนสีได้", async (t) => {
  const { db, login, old, save } = await setup(t);
  const a = await old("a", "Aster");
  await login("a");
  db.prepare("DELETE FROM player_appearance WHERE player_id=?").run(a);
  db.prepare("UPDATE players SET name='Admin', name_key='admin' WHERE player_id=?").run(a);
  assert.deepEqual(await save().remakeCharacter({ requestId: "r", playerId: a, name: "Admin", dye: 9 }), { ok: true, name: "Admin", appearance: "M01:9:0" });
});

test("G1.41 เปลี่ยนเฉพาะทรงผม · ตัวเก่าไม่มีหน้าในเซฟเลือกได้ครบในเพศที่เกมแสดง เปลี่ยนแค่ชื่อไม่เขียนหน้า", async (t) => {
  const { db, cards, login, old, save } = await setup(t);
  const a = await old("a", "Aster");
  await login("a");
  assert.deepEqual(await save().remakeCharacter({ requestId: "s", playerId: a, name: "Aster", style: "F09" }), { ok: true, name: "Aster", appearance: "F09:2:1" }, "สีผมและสีผิวเดิม");
  assert.equal(cards(a), 0);
  const look = (id: string) => db.prepare("SELECT look FROM player_appearance WHERE player_id=?").get(id)?.look;
  for (const [job, own, other, done] of [["archer", "F02", "M02", "F02:3:0"], ["mage", "M02", "F02", "M02:9:0"], ["warrior", "M04", "F04", "M04:3:0"]] as const) {
    const id = await old(job, "Old " + job);
    await login(job);
    db.prepare("DELETE FROM player_appearance WHERE player_id=?").run(id);
    db.prepare("UPDATE players SET job_id=? WHERE player_id=?").run(job, id);
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, 1, 1)").run("more-" + job, id, CARD);
    assert.deepEqual(await save().remakeCharacter({ requestId: "x", playerId: id, name: "Old " + job, style: other }), { ok: false, name: "Old " + job, reason: "bad-style" });
    assert.equal((await save().remakeCharacter({ requestId: "x", playerId: id, name: "Old " + job })).reason, "no-change");
    assert.equal(cards(id), 2);
    const named = { ok: true, name: "New " + job };
    assert.deepEqual(await save().remakeCharacter({ requestId: "n", playerId: id, name: named.name }), named);
    assert.deepEqual(await save().remakeCharacter({ requestId: "n", playerId: id, name: named.name }), { ...named, repeated: true });
    assert.deepEqual([look(id), cards(id)], [undefined, 1]);
    assert.deepEqual(await save().remakeCharacter({ requestId: "x", playerId: id, name: named.name, style: own }), { ...named, appearance: done });
    assert.deepEqual([look(id), cards(id)], [done, 0]);
  }
});

test("G1.41 คลัง: ฝากการ์ดไม่ได้ ทั้งเซฟจริงและตัวจำลอง", async (t) => {
  const { cards, login, old, save, storage } = await setup(t);
  const a = await old("a", "Aster");
  await login("a");
  const stack = (await save().getInventory(a)).find((s) => s.itemTypeId === CARD)!;
  const out = await storage()!.answer({ requestId: "d1", playerId: a, kind: "deposit", stackId: stack.stackId, qty: 1, place: null });
  assert.deepEqual([out.ok, out.reason, cards(a)], [false, "bound", 1]);
  const mem = createMemoryServices();
  assert.ok(mem.save.remakeCharacter);
  const m = await mem.save.loadOrCreatePlayer("m", "Memo");
  assert.equal((await mem.save.remakeCharacter({ requestId: "r", playerId: m.playerId, name: "Nova", dye: 1 })).reason, "no-card");
});

test("G1.41 ทรงผม: ปิดอยู่ใส่ทรงมา = รูปผิด · เปิดแล้วเปลี่ยนได้เฉพาะเพศเดิม · สีนอกช่วง = รูปผิด", () => {
  const raw = { requestId: "r", name: "Nova", dye: 3 };
  assert.deepEqual(parseRemake({ ...raw, extra: 1 }), raw);
  assert.deepEqual(parseRemake({ requestId: "r", name: "Nova" }), { requestId: "r", name: "Nova" });
  assert.equal(parseRemake({ ...raw, style: "F05" }, false), undefined);
  assert.deepEqual(parseRemake({ ...raw, style: "F05" }, true), { ...raw, style: "F05" });
  for (const bad of [{ dye: 10 }, { dye: -1 }, { dye: 1.5 }, { dye: "3" }, { dye: null }, { style: "F10" }, { style: 5 }, { name: 5 }, { requestId: "" }]) assert.equal(parseRemake({ ...raw, ...bad }, true), undefined, JSON.stringify(bad));
  for (const bad of [{ skin: 3 }, { sex: "M" }, { appearance: "M01:3:0" }]) assert.equal(parseRemake({ ...raw, ...bad }, true), undefined, "เพศและสีผิวเปลี่ยนไม่ได้");
  const now = { name: "Aster", look: "F03:2:1", job: "novice" as const };
  const look = (style: string, on: boolean) => { const d = decideRemake(now, { name: "Nova", dye: 6, style }, () => false, on); return d.ok ? d.look : d.reason; };
  assert.deepEqual([look("F05", false), look("F05", true), look("M05", true)], ["F03:6:1", "F05:6:1", "bad-style"]);
});
