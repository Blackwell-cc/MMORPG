// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) tools/restore-character.mts บนเซฟชั่วคราวเท่านั้น:
// รายชื่อตัวละครที่ลบ · กู้เมื่อช่องและชื่อว่าง · ไม่ทำเมื่อมีเซิร์ฟเวอร์ถือเซฟ · ไม่สร้างไฟล์ใหม่
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Accounts } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { acquireSaveLock } from "../../src/persistence/save-lock.ts";
import { PresenceBoard } from "../../src/world/presence.ts";
import { listDeleted, run, withStoppedSave } from "../../../../tools/restore-character.mts";

const fastDerive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();

function open(file: string) {
  const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  const accounts = new Accounts(file, Date.now, { derive: fastDerive });
  const entry = new CharacterEntry(accounts, services.save, { presence: () => new PresenceBoard() });
  return { services, accounts, entry, close: async () => { accounts.close(); await services.save.close(); } };
}

test("G1.28 restore tool lists deleted characters and restores one only when its slot and name are free and no server holds the save", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "g128-restore-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "game.sqlite");
  let s = open(file);
  const { token } = await s.accounts.register("ownerone", "Test12345");
  const a = s.accounts.session(token)!.id;
  assert.equal((await s.entry.create(a, { slot: "main", name: "Aster", appearance: "F05:9:2" })).ok, true);
  assert.equal((await s.entry.create(a, { slot: "extra", name: "Mira", appearance: "F05:9:2" })).ok, true);
  const aster = (s.entry.named(s.accounts.slotKey(a, "main")) as { player_id: string }).player_id;
  s.accounts.db.prepare("UPDATE players SET level = 7 WHERE player_id = ?").run(aster);
  assert.equal((await s.entry.delete(a, { slot: "main", name: "Aster" })).ok, true);
  // ผู้เล่นสร้างตัวใหม่ชื่อเดิมในช่องเดิม: กู้ไม่ได้ (ช่องไม่ว่าง)
  assert.equal((await s.entry.create(a, { slot: "main", name: "Aster", appearance: "M01:3:0" })).ok, true);
  await s.close();

  const out: string[] = [];
  const say = (text: string) => out.push(text);
  assert.equal(run(["--save", file], say), 0);
  assert.match(out.at(-1)!, new RegExp(`^${aster}  Aster  Lv7  ลบเมื่อ .+  ownerone/main  ช่องไม่ว่าง$`));
  assert.equal(run(["--save", file, "--restore", aster], say), 1);
  assert.match(out.at(-1)!, /slot-taken/);

  // ตัวใหม่ถูกลบ แต่มีอีกตัวในช่องอื่นใช้ชื่อ Aster: กู้ไม่ได้ (ชื่อมีคนใช้)
  s = open(file);
  assert.equal((await s.entry.delete(a, { slot: "main", name: "Aster" })).ok, true);
  assert.equal((await s.entry.delete(a, { slot: "extra", name: "Mira" })).ok, true);
  assert.equal((await s.entry.create(a, { slot: "extra", name: "Aster", appearance: "M01:3:0" })).ok, true);
  await s.close();
  assert.equal(run(["--save", file, "--restore", aster], say), 1);
  assert.match(out.at(-1)!, /name-taken/);
  s = open(file);
  assert.equal((await s.entry.delete(a, { slot: "extra", name: "Aster" })).ok, true);
  await s.close();
  assert.equal(withStoppedSave(file, (db) => listDeleted(db)).length, 4);

  // มีเซิร์ฟเวอร์ (โปรเซสอื่นที่ยังมีชีวิต) ถือเซฟ: ไม่ทำ ไม่เปลี่ยนอะไร
  const held = acquireSaveLock(file, { pid: process.ppid });
  try {
    assert.equal(run(["--save", file, "--restore", aster], say), 1);
    assert.match(out.at(-1)!, new RegExp(`pid ${process.ppid}`));
    assert.equal(run(["--save", file], say), 1);
  } finally {
    held.release();
  }
  // ไฟล์ที่ไม่มีอยู่: ไม่สร้าง
  const missing = join(dir, "missing.sqlite");
  assert.equal(run(["--save", missing], say), 1);
  assert.equal(existsSync(missing), false);
  assert.equal(run([], say), 2);

  // กู้ได้: ช่องเดิม ชื่อเดิม เลเวลเดิม ค้นชื่อเจอ · ตัวที่ลบอื่นยังอยู่ในรายชื่อ
  assert.equal(run(["--save", file, "--restore", aster], say), 0);
  assert.match(out.at(-1)!, /^กู้แล้ว: /);
  assert.equal(run(["--save", file, "--restore", aster], say), 1, "กู้ซ้ำ = ไม่พบตัวที่ลบ");
  assert.match(out.at(-1)!, /not-deleted/);
  assert.equal(existsSync(file + ".lock"), false, "ปล่อยล็อกแล้ว");
  s = open(file);
  try {
    assert.deepEqual((await s.entry.roster(a)).map((x) => x.character && { name: x.character.name, level: x.character.level }), [{ name: "Aster", level: 7 }, null, null]);
    assert.deepEqual(await s.services.save.findPlayerByName("aster"), { playerId: aster });
    assert.deepEqual(withStoppedSave(file, (db) => listDeleted(db)).map((c) => c.name).sort(), ["Aster", "Aster", "Mira"]);
    // กู้แล้วลบซ้ำได้ตามปกติ
    assert.equal((await s.entry.delete(a, { slot: "main", name: "Aster" })).ok, true);
  } finally {
    await s.close();
  }
});
