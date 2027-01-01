// (G1.46 G1.48 แชมป์ 1 ม.ค. 2027) ปุ่มตรวจชื่อและการตั้งชื่อใหม่แทนชื่อที่ไม่เหมาะสม ผ่านคำขอ HTTP จริงกับเซฟจริง
import { test } from "node:test";
import assert from "node:assert/strict";
import { REMAKE_CARD } from "@upclass/shared/data/remake-card.ts";
import { NAME_CHECK_BUSY } from "../../src/auth/character-entry.ts";
import { PresenceBoard } from "../../src/world/presence.ts";
import { httpOf, LOOK, nameWorld } from "./name-guard-world.ts";

test("check-name: ต้องเข้าสู่ระบบ ตอบเหตุครบ ไม่นับตัวเองเป็นชื่อซ้ำ และไม่จองชื่อ", async (t) => {
  const w = await nameWorld(t), post = await httpOf(t, w.accounts, w.entry);
  const a = await w.account("first"), b = await w.account("second");
  await w.entry.create(a.id, { slot: "main", name: "Aster", appearance: LOOK });
  assert.equal((await post("check-name", { name: "Mira" })).status, 401);
  const check = async (who: { cookie: string }, body: unknown) => (await post("check-name", body, who.cookie)).body;
  assert.deepEqual(await check(b, { name: "  Mira   Sun " }), { ok: true, name: "Mira Sun" });
  assert.deepEqual(await check(a, { name: "Mira Sun" }), { ok: true, name: "Mira Sun" }, "ตรวจแล้วไม่จอง");
  for (const [name, reason] of [["", "empty"], ["ชื่อนี้ยาวเกินสิบหกตัวแน่นอนครับ", "too-long"], ["x".repeat(3000), "too-long"], ["Aster\u3164", "bad-chars"], ["aster", "taken"], ["\u0410ster", "taken"], ["ไค", "taken"], ["เกมกาก", "not-allowed"], ["แอดมิน", "not-allowed"]])
    assert.deepEqual(await check(b, { name }), { ok: false, reason }, name!.slice(0, 20));
  assert.deepEqual(await check(a, { slot: "main", name: "Aster" }), { ok: true, name: "Aster" });
  assert.deepEqual(await check(a, { slot: "extra", name: "Aster" }), { ok: false, reason: "taken" });
  for (const body of [{}, { name: 5 }, { name: "Mira", slot: 1 }, { name: "Mira", slot: "fourth" }, null]) assert.equal((await post("check-name", body, a.cookie)).status, 400);
});

test("check-name: 30 ครั้งต่อนาทีต่อบัญชี แล้ว 429 ภาษาไทย · บัญชีอื่นบ้านเดียวกันไม่โดน", async (t) => {
  const w = await nameWorld(t), post = await httpOf(t, w.accounts, w.entry);
  const a = await w.account("first"), b = await w.account("second");
  for (let i = 0; i < 30; i++) assert.equal((await post("check-name", { name: `Mira ${i}` }, a.cookie)).status, 200, `ครั้งที่ ${i + 1}`);
  const over = await post("check-name", { name: "Mira" }, a.cookie);
  assert.deepEqual([over.status, over.body.message], [429, NAME_CHECK_BUSY]);
  assert.equal((await post("check-name", { name: "Mira" }, b.cookie)).status, 200);
});

test("rename-character: ชื่อเปลี่ยนอย่างเดียว ไม่ใช้การ์ด และทุกที่ที่แสดงชื่อเห็นชื่อใหม่", async (t) => {
  const renamed: string[][] = [];
  const memory = { forgetPlayer() {}, renamePlayer: (id: string, name: string) => void renamed.push([id, name]) };
  const w = await nameWorld(t, { social: () => memory, party: () => memory }), post = await httpOf(t, w.accounts, w.entry);
  const a = await w.account("first"), b = await w.account("second");
  await w.entry.create(a.id, { slot: "main", name: "Aster", appearance: LOOK });
  await w.entry.create(b.id, { slot: "main", name: "Rowan", appearance: LOOK });
  const id = String(w.row(a.id).player_id);
  w.db.prepare("UPDATE players SET level=23,exp=77,coins=4321 WHERE player_id=?").run(id);
  w.db.prepare("INSERT INTO item_stacks (stack_id,player_id,item_type_id,qty,created_at) VALUES('card',?,?,1,1)").run(id, REMAKE_CARD.itemTypeId);
  assert.equal(w.durable.save.guilds.create(id, { name: "Leafbound", description: "", emblem: "leaf", color: "#23574a" }, Date.now()).ok, true);
  const slots = async () => (await post("characters", {}, a.cookie)).body.slots;
  assert.equal("mustRename" in (await slots())[0].character, false, "ชื่อปกติไม่มีช่องนี้");
  assert.deepEqual((await post("rename-character", { slot: "main", name: "Mira" }, a.cookie)).body, { ok: false, reason: "already-named" });

  w.oldName(a.id, "ไอ้ควายดำ");
  const before = (await slots())[0].character;
  assert.equal(before.mustRename, true);
  const world = () => {
    const { name: _n, name_key: _k, updated_at: _u, ...rest } = w.row(a.id);
    return { rest, items: w.db.prepare("SELECT * FROM item_stacks WHERE player_id=? ORDER BY stack_id").all(id), quests: w.db.prepare("SELECT * FROM player_appearance WHERE player_id=?").all(id) };
  };
  const old = world();
  assert.equal((await post("rename-character", { slot: "main", name: "Mira" })).status, 401);
  for (const [name, reason] of [["", "empty"], ["Rowan", "taken"], ["R\u043Ewan", "taken"], ["ไอ้ควายดำ", "not-allowed"], ["เกมขยะ", "not-allowed"], ["Mira\u3164", "bad-chars"]])
    assert.deepEqual((await post("rename-character", { slot: "main", name }, a.cookie)).body, { ok: false, reason }, name);
  assert.equal(w.row(a.id).name, "ไอ้ควายดำ");
  const done = (await post("rename-character", { slot: "main", name: " Mira  Sun " }, a.cookie)).body;
  const { mustRename: _m, ...same } = before;
  assert.deepEqual([done.ok, done.name, done.slots[0].character], [true, "Mira Sun", { ...same, name: "Mira Sun" }]);
  assert.deepEqual(world(), old, "เลเวล เงิน ของ การ์ด หน้าตา และ name_chosen เท่าเดิม");
  assert.equal(w.row(a.id).name_chosen, 1);
  assert.equal(w.durable.save.guilds.members(w.durable.save.guilds.membership(id)!.id)[0]!.name, "Mira Sun");
  assert.deepEqual(renamed, [[id, "Mira Sun"], [id, "Mira Sun"]], "เพื่อนและปาร์ตี้ในหน่วยความจำ");
  assert.equal(w.tries().at(-1)!.name, "Mira Sun");
  // คำตอบรอบก่อนหายกลางทาง: ส่งชื่อเดิมซ้ำ = สำเร็จ · ชื่ออื่นเปลี่ยนไม่ได้แล้ว
  assert.equal((await post("rename-character", { slot: "main", name: "mira sun" }, a.cookie)).body.ok, true);
  assert.deepEqual((await post("rename-character", { slot: "main", name: "Hope" }, a.cookie)).body, { ok: false, reason: "already-named" });
  assert.equal((await post("rename-character", { slot: "extra", name: "Hope" }, a.cookie)).status, 404);
  assert.equal((await post("rename-character", { slot: "main" }, a.cookie)).status, 400);
  // ชื่อเดิมที่ว่างแล้วก็ยังตั้งไม่ได้ และเปิดเซฟใหม่ชื่อยังอยู่
  assert.equal(w.db.prepare("SELECT old_name FROM remake_requests WHERE player_id=?").get(id)!.old_name, "ไอ้ควายดำ");
});

test("สองบัญชีตั้งชื่อใหม่ชื่อเดียวกันพร้อมกันได้คนเดียว · ตัวละครที่ค้างในห้องถูกเอาออกก่อนเปลี่ยน", async (t) => {
  const board = new PresenceBoard();
  const w = await nameWorld(t, { presence: () => board });
  const a = await w.account("first"), b = await w.account("second");
  for (const [who, name, bad] of [[a, "Aster", "ควายหนึ่ง"], [b, "Rowan", "ควายสอง"]] as const) {
    await w.entry.create(who.id, { slot: "main", name, appearance: LOOK });
    w.oldName(who.id, bad);
  }
  const id = String(w.row(a.id).player_id), seen: unknown[] = [];
  board.sit({ playerId: id, mapId: "m", roomId: "r", roomName: "field", release: async () => void seen.push(w.row(a.id).name) });
  assert.deepEqual(await w.entry.rename(a.id, { slot: "main", name: "เกมกาก" }), { ok: false, reason: "not-allowed" });
  assert.ok(board.where(id), "ชื่อไม่ผ่านไม่ต้องเตะออก");
  const both = await Promise.all([w.entry.rename(a.id, { slot: "main", name: "Hope" }), w.entry.rename(b.id, { slot: "main", name: "H\u043Epe" })]);
  assert.deepEqual(both.map((r) => r.ok).sort(), [false, true]);
  assert.deepEqual(both.find((r) => !r.ok), { ok: false, reason: "taken" });
  assert.deepEqual(seen, ["ควายหนึ่ง"]);
  assert.equal(board.where(id), undefined);
});
