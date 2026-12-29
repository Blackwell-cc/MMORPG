// (G17.13) ล็อกไฟล์เซฟ: ตัวที่สองถูกปฏิเสธ ล็อกค้างจากโปรเซสที่ตายถูกยึดต่อ ปล่อยแล้วเปิดใหม่ได้
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { acquireSaveLock, lockHolder, lockPathFor, processStartedAt, SaveLockedError } from "../../src/persistence/save-lock.ts";

const saveIn = () => join(mkdtempSync(join(tmpdir(), "upclass-lock-")), "save.sqlite");
// pid ของโปรเซสแม่ (ยังมีชีวิตแน่ ๆ และไม่ใช่เรา)
const OTHER_ALIVE = process.ppid;

test("ขอล็อกแล้วมีไฟล์ใส่ pid · ปล่อยแล้วไฟล์หาย", () => {
  const save = saveIn();
  const lock = acquireSaveLock(save);
  assert.equal(readFileSync(lockPathFor(save), "utf8").trim(), String(process.pid));
  assert.equal(lockHolder(save), process.pid);
  lock.release();
  assert.equal(existsSync(lockPathFor(save)), false);
  lock.release(); // ปล่อยซ้ำไม่พัง
});

test("(G18.66) ยังไม่มีโฟลเดอร์เซฟ (เครื่องที่เพิ่งดึงโค้ด): สร้างให้แล้วล็อกได้", () => {
  const save = join(mkdtempSync(join(tmpdir(), "upclass-lock-")), "data", "deep", "playtest.sqlite");
  const lock = acquireSaveLock(save);
  assert.equal(lockHolder(save), process.pid);
  lock.release();
  assert.equal(existsSync(lockPathFor(save)), false);
});

test("โปรเซสอื่นที่ยังมีชีวิตถือล็อกอยู่ = ปฏิเสธ ไม่แตะไฟล์ล็อก", () => {
  const save = saveIn();
  writeFileSync(lockPathFor(save), `${OTHER_ALIVE}\n`);
  assert.throws(() => acquireSaveLock(save), (e) => e instanceof SaveLockedError && e.pid === OTHER_ALIVE);
  assert.equal(readFileSync(lockPathFor(save), "utf8").trim(), String(OTHER_ALIVE));
});

test("ล็อกค้างจาก pid ที่ตายแล้วหรือไฟล์เสีย = ยึดต่อได้", () => {
  for (const stale of ["999999999\n", "ไม่ใช่เลข", ""]) {
    const save = saveIn();
    writeFileSync(lockPathFor(save), stale);
    assert.equal(lockHolder(save), undefined);
    const lock = acquireSaveLock(save);
    assert.equal(lockHolder(save), process.pid);
    lock.release();
  }
});

test("รอให้ตัวเก่าปิดตัว (waitMs) แล้วได้ล็อก · ไม่ทันก็ปฏิเสธ", () => {
  const save = saveIn();
  writeFileSync(lockPathFor(save), `${OTHER_ALIVE}\n`);
  const t0 = Date.now();
  assert.throws(() => acquireSaveLock(save, { waitMs: 300 }), SaveLockedError);
  assert.ok(Date.now() - t0 >= 250);
});

test("ปล่อยล็อกไม่ลบล็อกของตัวใหม่ที่ยึดต่อไปแล้ว", () => {
  const save = saveIn();
  const mine = acquireSaveLock(save, { pid: process.pid });
  writeFileSync(lockPathFor(save), `${OTHER_ALIVE}\n`);
  mine.release();
  assert.equal(readFileSync(lockPathFor(save), "utf8").trim(), String(OTHER_ALIVE));
});

// (G17.46 แชมป์ 28 ธ.ค. 2026) เครื่องดับแล้ว pid ในไฟล์ล็อกเป็นของโปรแกรมอื่น
test("G17.46 pid ในล็อกเป็นของโปรแกรมที่เปิดหลังเขียนล็อก = ล็อกค้าง ยึดต่อได้ · เปิดก่อนเขียนล็อก = ยังมีคนใช้", () => {
  const save = saveIn();
  const path = lockPathFor(save);
  writeFileSync(path, `${OTHER_ALIVE}\n`);
  assert.ok(processStartedAt(OTHER_ALIVE)! <= Date.now());
  assert.equal(lockHolder(save), OTHER_ALIVE, "โปรเซสแม่เปิดก่อนเขียนล็อก");
  assert.throws(() => acquireSaveLock(save), SaveLockedError);

  const old = new Date("2026-01-01T00:00:00Z");
  utimesSync(path, old, old);
  assert.equal(lockHolder(save), undefined, "เขียนไว้ตั้งแต่ก่อนโปรเซสนี้เกิด");
  const lock = acquireSaveLock(save);
  assert.equal(readFileSync(path, "utf8"), `${process.pid}\n`, "เนื้อไฟล์รูปเดิม เครื่องมือรุ่นเก่าอ่านได้");
  assert.equal(lockHolder(save), process.pid);
  lock.release();
});

test("G17.46 ล็อกค้างที่เลข pid บังเอิญตรงกับเราเอง: ใช้ต่อและลงเวลาใหม่ ตัวอื่นจึงไม่เห็นเป็นล็อกค้าง", () => {
  const save = saveIn();
  const path = lockPathFor(save);
  writeFileSync(path, `${process.pid}\n`);
  const old = new Date("2026-01-01T00:00:00Z");
  utimesSync(path, old, old);
  const lock = acquireSaveLock(save);
  assert.ok(statSync(path).mtimeMs > Date.now() - 60_000);
  lock.release();
});
