// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) ตรวจว่าไฟล์เซฟอยู่บนฮาร์ดดิสก์จานหมุนไหม: เตือนเฉพาะเมื่อ Windows ตอบ HDD ชัด ๆ ไม่เดา
import { test } from "node:test";
import assert from "node:assert/strict";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { driveLetterOf, parseProbe, saveDiskMessage, saveDiskOf, windowsProbe, type DiskProbe } from "../../src/beta/disk.ts";

const answer = (out: string): DiskProbe => () => out;

test("อ่านคำตอบของ Windows: HDD เตือน SSD และ SCM ดี อย่างอื่นไม่รู้", () => {
  assert.deepEqual(parseProbe("HDD|WDC WD10EZEX-00WN4A0\r\n"), { kind: "hdd", model: "WDC WD10EZEX-00WN4A0" });
  assert.deepEqual(parseProbe("SSD|Lexar SSD NM620 256GB"), { kind: "ssd", model: "Lexar SSD NM620 256GB" });
  assert.deepEqual(parseProbe("SCM|Optane"), { kind: "ssd", model: "Optane" });
  assert.deepEqual(parseProbe("Unspecified|USB Flash"), { kind: "unknown", model: "USB Flash" });
  assert.deepEqual(parseProbe(""), { kind: "unknown" });
  assert.deepEqual(parseProbe("HDD"), { kind: "hdd" });
});

test("อักษรไดรฟ์: Windows เท่านั้น ที่อยู่เครือข่ายไม่นับ", () => {
  assert.equal(driveLetterOf("D:/ไม่มีจริง/upclass/beta.sqlite", "win32"), process.platform === "win32" ? "D" : undefined);
  assert.equal(driveLetterOf("/srv/upclass/beta.sqlite", "linux"), undefined);
  if (process.platform === "win32") {
    assert.equal(driveLetterOf("c:\\ไม่มีจริง\\beta.sqlite", "win32"), "C");
    assert.equal(driveLetterOf("\\\\server\\share\\beta.sqlite", "win32"), undefined);
    // ไฟล์เซฟยังไม่มี: ใช้โฟลเดอร์แรกที่มีอยู่ (ที่นี่คือโฟลเดอร์ชั่วคราว)
    const tmpDrive = /^([A-Za-z]):/.exec(tmpdir())?.[1]?.toUpperCase();
    assert.equal(driveLetterOf(join(tmpdir(), "ไม่มีจริง", "ลึก", "beta.sqlite"), "win32"), tmpDrive);
  }
});

test("ดิสก์ของไฟล์เซฟ: ถามไม่สำเร็จหรือไม่ใช่ Windows = ไม่รู้ ไม่เตือน", () => {
  const file = "D:/upclass-beta/beta.sqlite";
  if (process.platform === "win32") {
    assert.deepEqual(saveDiskOf(file, { platform: "win32", probe: answer("HDD|WDC WD10EZEX-00WN4A0") }), { kind: "hdd", drive: "D", model: "WDC WD10EZEX-00WN4A0" });
    assert.deepEqual(saveDiskOf(file, { platform: "win32", probe: () => { throw new Error("no partition"); } }), { kind: "unknown", drive: "D" });
  }
  let asked = false;
  assert.deepEqual(saveDiskOf("/srv/beta.sqlite", { platform: "linux", probe: () => ((asked = true), "HDD|x") }), { kind: "unknown" });
  assert.equal(asked, false);
});

test("ข้อความ: HDD เตือนพร้อมเหตุผลและทางแก้ SSD บอกว่าดี ไม่รู้ไม่พูด", () => {
  const hdd = saveDiskMessage({ kind: "hdd", drive: "D", model: "WDC WD10EZEX-00WN4A0" });
  assert.equal(hdd.warn, true);
  assert.match(hdd.lines.join("\n"), /ฮาร์ดดิสก์จานหมุน D: \(WDC WD10EZEX-00WN4A0\)/);
  assert.match(hdd.lines.join("\n"), /34 ms/);
  assert.match(hdd.lines.join("\n"), /UPCLASS_SAVE_FILE/);
  assert.deepEqual(saveDiskMessage({ kind: "ssd", drive: "C" }), { warn: false, lines: ["ไฟล์เซฟอยู่บน SSD C: ดีแล้ว"] });
  assert.deepEqual(saveDiskMessage({ kind: "unknown", drive: "Z" }), { warn: false, lines: [] });
  assert.deepEqual(saveDiskMessage({ kind: "unknown" }), { warn: false, lines: [] });
});

test("ถาม Windows จริง: ได้คำตอบที่อ่านได้ หรือไม่รู้ (ไม่ค้าง ไม่โยนข้อผิดพลาด)", { skip: process.platform !== "win32" }, () => {
  const disk = saveDiskOf(join(tmpdir(), "beta.sqlite"));
  assert.ok(["hdd", "ssd", "unknown"].includes(disk.kind), disk.kind);
  assert.throws(() => windowsProbe("C; Remove-Item x"), /อักษรไดรฟ์ไม่ถูกต้อง/);
});
