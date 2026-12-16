// (G17.8 แชมป์ ทีม F 16 ธ.ค. 2026) สำรองเซฟขณะเปิดใช้งาน หมุนเวียนเก็บ N ชุด และกู้คืนแล้วเซิร์ฟเวอร์อ่านได้จริง
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { createDurableServices, SCHEMA_VERSION } from "../../src/persistence/index.ts";
import { backupSave, inspectSave, listBackups, restoreSave } from "../../src/beta/backup.ts";

const dir = mkdtempSync(join(tmpdir(), "upclass-backup-"));
after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));

const KEY_A = "backup-test-player-a-0000000000";
const KEY_B = "backup-test-player-b-0000000000";

test("สำรองขณะเซิร์ฟเวอร์เปิดไฟล์อยู่ (WAL) ได้ภาพนิ่งที่ครบ แล้วกู้คืนให้เซิร์ฟเวอร์อ่านตัวละครเดิมได้", async () => {
  const save = join(dir, "live", "beta.sqlite");
  const backups = join(dir, "live", "backups");
  const live = createDurableServices(save);
  const a = await live.save.loadOrCreatePlayer(KEY_A, "ก่อนสำรอง");
  // สำรองระหว่างที่ไฟล์ยังเปิดอยู่ (เหมือนตั้งเวลาในเซิร์ฟเวอร์)
  const r = backupSave(save, backups, 7, new Date(Date.UTC(2026, 11, 16, 3, 4, 5)));
  assert.equal(basename(r.file), "beta-20261216-030405.sqlite");
  assert.ok(r.bytes > 0);
  const info = inspectSave(r.file);
  assert.deepEqual(info, { ok: true, problem: undefined, schemaVersion: SCHEMA_VERSION, players: 1 });
  // หลังสำรอง มีผู้เล่นใหม่ (จะหายเมื่อกู้คืนชุดก่อนหน้า)
  await live.save.loadOrCreatePlayer(KEY_B, "หลังสำรอง");
  await live.save.close();

  const restored = restoreSave(r.file, save, new Date(Date.UTC(2026, 11, 16, 9, 0, 0)));
  assert.equal(restored.players, 1);
  assert.equal(restored.schemaVersion, SCHEMA_VERSION);
  assert.ok(restored.keptAs && existsSync(restored.keptAs), "ไฟล์เดิมต้องเก็บไว้ ไม่ลบ");
  assert.equal(inspectSave(restored.keptAs!).players, 2);

  const again = createDurableServices(save);
  try {
    const back = await again.save.loadOrCreatePlayer(KEY_A, "ชื่ออื่น");
    assert.equal(back.playerId, a.playerId);
    assert.equal(back.name, "ก่อนสำรอง");
    assert.equal(inspectSave(save).players, 1, "ตัวละครที่สร้างหลังสำรองไม่อยู่ในชุดที่กู้");
  } finally {
    await again.save.close();
  }
});

test("หมุนเวียน: เก็บล่าสุด keep ชุด ลบเฉพาะไฟล์ของเซฟนี้ ไม่แตะไฟล์อื่น", async () => {
  const save = join(dir, "rot", "upclass.sqlite");
  const backups = join(dir, "rot", "backups");
  const s = createDurableServices(save);
  await s.save.loadOrCreatePlayer(KEY_A, "หมุนเวียน");
  await s.save.close();
  backupSave(save, backups, 3, new Date(Date.UTC(2026, 11, 1)));
  writeFileSync(join(backups, "notes.txt"), "ของคนอื่น");
  writeFileSync(join(backups, "other-20261201-000000.sqlite"), "เซฟอื่น");
  for (let d = 2; d <= 6; d++) backupSave(save, backups, 3, new Date(Date.UTC(2026, 11, d)));
  const kept = listBackups(save, backups).map((f) => basename(f));
  assert.deepEqual(kept, ["upclass-20261206-000000.sqlite", "upclass-20261205-000000.sqlite", "upclass-20261204-000000.sqlite"]);
  const all = readdirSync(backups).sort();
  assert.ok(all.includes("notes.txt") && all.includes("other-20261201-000000.sqlite"));
  // สองครั้งในวินาทีเดียวกันไม่ทับกัน
  const t = new Date(Date.UTC(2026, 11, 7));
  const x = backupSave(save, backups, 10, t);
  const y = backupSave(save, backups, 10, t);
  assert.notEqual(x.file, y.file);
});

test("กู้คืนจากไฟล์เสียหรือไม่ใช่เซฟเกม: ไม่ยอม และไม่แตะไฟล์ปัจจุบัน", async () => {
  const save = join(dir, "bad", "beta.sqlite");
  const s = createDurableServices(save);
  await s.save.loadOrCreatePlayer(KEY_A, "ยังอยู่");
  await s.save.close();
  const junk = join(dir, "bad", "junk.sqlite");
  writeFileSync(junk, "this is not sqlite at all, just text padding ".repeat(200));
  assert.throws(() => restoreSave(junk, save));
  assert.throws(() => restoreSave(join(dir, "bad", "missing.sqlite"), save), /ไฟล์สำรองใช้ไม่ได้/);
  assert.equal(inspectSave(save).players, 1);
});
