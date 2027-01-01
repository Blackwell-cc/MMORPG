// (G1.46 แชมป์ 1 ม.ค. 2027) ความจำของตัวกรองชื่อ: คำที่สอนมีผลทันที จำชื่อที่ลอง เรียนรู้ชื่อเลี่ยงเฉพาะบัญชี และเครื่องมือทีมงาน
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { ensureNameMemorySchema, forgetWord, markReviewed, NAME_TRIES, NameMemory, taughtWords, teachWord, triesSinceReview } from "../../src/naming/name-memory.ts";
import { LOOK, nameWorld } from "./name-guard-world.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const count = (db: DatabaseSync, where = "1") => Number(db.prepare(`SELECT count(*) n FROM name_tries WHERE ${where}`).get()!.n);

test("คำที่สอนจากอีกโปรแกรมมีผลกับชื่อตัวละคร ชื่อกิลด์ และคำอธิบายกิลด์ทันที · เลิกสอนแล้วกลับมาใช้ได้", async (t) => {
  const w = await nameWorld(t);
  const a = await w.account("teacher"), id = a.id;
  assert.equal(((await w.entry.create(id, { slot: "main", name: "Zorgle", appearance: LOOK })) as { ok: boolean }).ok, true);
  const leader = String(w.row(id).player_id), guilds = w.durable.save.guilds;
  const guild = (name: string, description = "ล่ามอนด้วยกัน") => guilds.create(leader, { name, description, emblem: "none", color: "none" }, Date.now()).reason;
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), false);
  assert.equal(guild("Zorgle Clan"), "bad-input", "ชื่อผ่าน ตกที่ตราซึ่งตั้งใจใส่ผิด");

  const tool = new DatabaseSync(w.file);
  teachWord(tool, "zorgle", "any");
  assert.deepEqual(w.entry.check(id, { name: "Big Zorgle" }), { ok: false, reason: "not-allowed" });
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), true);
  assert.equal(guild("Zorgle Clan"), "name-not-allowed");
  assert.equal(guild("Leafbound", "มาอยู่กับ zorgle กัน"), "text-not-allowed");
  assert.equal(guilds.recruitment.apply(leader, "x", "รัก zorgle", Date.now()).reason, "text-not-allowed");

  teachWord(tool, "zorgle", "allow");
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), false);
  teachWord(tool, "zorgle", "word");
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), true);
  assert.equal(forgetWord(tool, "zorgle"), true);
  assert.equal(forgetWord(tool, "zorgle"), false);
  tool.close();
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), false);
});

test("จำชื่อที่ถูกปฏิเสธและชื่อใหม่ที่ผ่าน · การกดตรวจชื่อเฉย ๆ ไม่นับเป็นชื่อใหม่ · ลบตัวละครและบัญชีแล้วไม่พัง", async (t) => {
  const w = await nameWorld(t);
  const { id } = await w.account("memory");
  w.entry.check(id, { name: "Aster" });
  assert.deepEqual(w.tries(), []);
  await w.entry.create(id, { slot: "main", name: "เกมกาก", appearance: LOOK });
  await w.entry.create(id, { slot: "main", name: "Aster", appearance: LOOK });
  await w.entry.create(id, { slot: "main", name: "Aster", appearance: LOOK }); // ส่งซ้ำ
  assert.deepEqual(w.tries(), [{ account_id: id, name: "เกมกาก", result: "bad" }, { account_id: id, name: "Aster", result: "ok" }]);
  assert.equal(((await w.entry.delete(id, { slot: "main", name: "Aster" })) as { ok: boolean }).ok, true);
  w.db.prepare("DELETE FROM login_sessions WHERE account_id=?").run(id);
  w.db.prepare("DELETE FROM login_accounts WHERE id=?").run(id);
  assert.equal(w.tries().length, 2);
  assert.deepEqual(w.entry.check((await w.account("later")).id, { name: "Aster" }), { ok: true, name: "Aster" });
});

test("เรียนรู้ชื่อเลี่ยง: เฉพาะบัญชีที่เพิ่งโดนปฏิเสธใน 30 นาที เข้าคิวรอตรวจ และไม่ห้ามทั้งเกม", () => {
  let now = 1_000_000_000_000;
  const db = new DatabaseSync(":memory:"), memory = new NameMemory(db, () => now);
  assert.equal(memory.judge("a", "fuxck"), undefined, "ยังไม่เคยโดนปฏิเสธ");
  assert.equal(memory.judge("a", "fuck"), "not-allowed");
  now += 29 * 60_000;
  assert.equal(memory.judge("a", "fuxck"), "not-allowed");
  assert.equal(memory.judge("a", "Aster"), undefined);
  assert.equal(memory.judge("b", "fuxck"), undefined, "บัญชีอื่นไม่โดน");
  assert.equal(taughtWords(db).length, 0, "เกมไม่สอนตัวเอง");
  assert.deepEqual(triesSinceReview(db).tries.map((r) => [r.name, r.result, r.accounts]), [["fuxck", "near", 1], ["fuck", "bad", 1]]);
  now += 2 * 60_000;
  assert.equal(memory.judge("a", "fuxck"), undefined, "เกิน 30 นาทีจากชื่อที่ถูกปฏิเสธ");
  // พิมพ์ผิดแล้วแก้ให้ถูก
  assert.equal(memory.judge("c", "น้องหี"), "not-allowed");
  assert.equal(memory.judge("c", "น้องหมี"), undefined);
  // ชื่อที่ทีมงานยอมให้ใช้ไม่ติดกติกานี้
  teachWord(db, "fuxck", "allow", "", now);
  assert.equal(memory.judge("a", "fuck"), "not-allowed");
  assert.equal(memory.judge("a", "fuxck"), undefined);
  db.close();
});

test("เก็บไม่เกิน 90 วันและ 5,000 แถว · บัญชีเดียวไล่แถวของคนอื่นออกไม่ได้ · จดไม่ได้ก็ยังตัดสินชื่อได้", (t) => {
  let now = 1_000_000_000_000;
  const db = new DatabaseSync(":memory:"), memory = new NameMemory(db, () => now);
  memory.judge("victim", "fuck");
  for (let i = 0; i < NAME_TRIES.refusedPerAccount + 30; i++) { now += 1000; memory.judge("flood", `fuck ${i}`); }
  assert.equal(count(db, "account_id='flood'"), NAME_TRIES.refusedPerAccount);
  assert.equal(count(db, "account_id='victim'"), 1);
  db.exec("BEGIN");
  const put = db.prepare("INSERT INTO name_tries VALUES(?,?,'ok',?)");
  for (let i = 0; i < NAME_TRIES.rows + 200; i++) put.run(`acc${i}`, `n${i}`, now + i);
  db.exec("COMMIT");
  now += NAME_TRIES.rows + 200;
  markReviewed(db, now - NAME_TRIES.keepMs * 2);
  memory.passed("last", "Aster");
  assert.equal(count(db, "result<>'seen'"), NAME_TRIES.rows);
  assert.equal(count(db, "account_id='last'"), 1);
  assert.equal(count(db, "result='seen'"), 1, "เวลาที่ตรวจล่าสุดไม่ถูกลบ");
  now += NAME_TRIES.keepMs + 1;
  memory.passed("new", "Mira");
  assert.equal(count(db, "result<>'seen'"), 1);

  const errors = t.mock.method(console, "error", () => {});
  db.exec("PRAGMA query_only=ON");
  assert.equal(memory.judge("x", "fuck you"), "not-allowed");
  assert.equal(errors.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(errors.mock.calls[0]!.arguments), /fuck/, "log ไม่มีชื่อที่ผู้เล่นพิมพ์");
  db.close();
});

test("name-review: ดูคิว สอนคำ ยอมให้ใช้ เลิกสอน · ไม่ใส่ --go ไม่เขียนอะไร", async (t) => {
  const w = await nameWorld(t);
  const { id } = await w.account("reviewer");
  await w.entry.create(id, { slot: "main", name: "Zorgle", appearance: LOOK });
  await w.entry.create(id, { slot: "extra", name: "Mira", appearance: LOOK });
  w.entry.check(id, { name: "fuck" });
  w.entry.check(id, { name: "fuxck" });
  w.oldName(id, "ไอ้ควายดำ", "extra");
  const run = (...args: string[]) => {
    const out = spawnSync(process.execPath, ["--import", "tsx", "tools/server/name-review.mts", ...args, "--save", w.file], { cwd: ROOT, encoding: "utf8" });
    return { status: out.status, text: out.stdout + out.stderr };
  };
  const queue = run();
  assert.equal(queue.status, 0, queue.text);
  assert.match(queue.text, /รอตรวจ[^\n]*\(1\)\n {2}fuxck · 1 บัญชี/);
  assert.match(queue.text, /ชื่อที่ถูกปฏิเสธ \(1\)\n {2}fuck ·/);
  assert.match(queue.text, /ชื่อใหม่ที่ผ่าน \(2\)/);
  assert.match(queue.text, /ตัวละครที่ต้องตั้งชื่อใหม่ \(1\)\n {2}ไอ้ควายดำ · Lv\.1/);

  const look = run("block", "ZORGLE");
  assert.match(look.text, /คำ "zorgle": ตัวละครที่จะต้องตั้งชื่อใหม่เพิ่ม 1 ตัว · ที่จะกลับมาใช้ได้ 0 ตัว · จากทั้งหมด 2[\s\S]*Zorgle · Lv\.1[\s\S]*ดูอย่างเดียว/);
  assert.equal(taughtWords(w.db).length, 0);
  assert.match(run("block", "zorgle", "word", "--note", "ทดสอบ", "--go").text, /บันทึกแล้ว/);
  assert.deepEqual(taughtWords(w.db).map(({ word, kind, note }) => [word, kind, note]), [["zorgle", "word", "ทดสอบ"]]);
  assert.equal(w.entry.mustRename(w.accounts.slotKey(id, "main")), true, "มีผลกับเซิร์ฟเวอร์ที่เปิดอยู่");
  assert.match(run("allow", "ควายดำ").text, /กลับมาใช้ได้ 1 ตัว[\s\S]*ไอ้ควายดำ[\s\S]*ดูอย่างเดียว/);
  assert.match(run("forget", "zorgle", "--go").text, /กลับมาใช้ได้ 1 ตัว[\s\S]*บันทึกแล้ว/);
  assert.equal(taughtWords(w.db).length, 0);

  assert.match(run("seen").text, /ดูอย่างเดียว/);
  assert.equal(triesSinceReview(w.db).since, 0);
  assert.match(run("seen", "--go").text, /จดว่าตรวจแล้ว/);
  assert.match(run().text, /ชื่อที่ถูกปฏิเสธ \(0\)/);
  for (const bad of [["block"], ["block", "x", "sometimes"], ["forget", "zorgle"], ["block", "9"], ["wipe"]]) assert.equal(run(...bad).status, 1, bad.join(" "));
});

test("เซฟรุ่นก่อนที่ไม่มีตารางนี้: เครื่องมืออ่านได้ และสร้างตารางตอนเขียน", () => {
  const db = new DatabaseSync(":memory:");
  assert.deepEqual(taughtWords(db), []);
  assert.deepEqual(triesSinceReview(db), { since: 0, tries: [] });
  assert.equal(forgetWord(db, "x"), false);
  teachWord(db, "zorgle", "any");
  ensureNameMemorySchema(db);
  assert.equal(taughtWords(db).length, 1);
  db.close();
});
