// (G5.91 แชมป์ 25 ธ.ค. 2026) เปลี่ยนอาชีพสด: จับจากสถานะ หน้าตาเดิมจนสว่างสุด รอภาพครบ ไม่เล่นซ้ำ ไม่ขึ้นตอนเห็นครั้งแรก
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASS_ARMS, ITEM } from "@upclass/shared/data/items.ts";
import { CLASS_FX, ClassChangeWatch, classKitGears, jobKeyOf, titleAlpha } from "../src/logic/class-change.ts";

const ready = () => true;

test("อาชีพจากสถานะผู้เล่น: novice ก่อน · archerTrial · mageTrial · นอกนั้นนักดาบ", () => {
  assert.equal(jobKeyOf({ novice: true, archerTrial: true }), "novice");
  assert.equal(jobKeyOf({ archerTrial: true }), "archer");
  assert.equal(jobKeyOf({ mageTrial: true }), "mage");
  assert.equal(jobKeyOf({ mageTrial: true, clericTrial: true }), "cleric");
  assert.equal(jobKeyOf({}), "warrior");
});

test("Novice → นักธนู: หน้าตาเดิมจนสว่างสุด แล้วหน้าตาใหม่ · สลับครั้งเดียว · แสงจางหมดแล้วหายจากตัววาด", () => {
  const w = new ClassChangeWatch<string>();
  let swaps = 0;
  assert.equal(w.observe("a", "novice", "novice-look", 10, ready), "novice-look");
  assert.equal(w.view("a", 10), undefined);
  assert.equal(w.observe("a", "archer", "archer-look", 10.1, ready, () => swaps++), "novice-look", "เริ่มแสง: ยังหน้าตาเดิม");
  const v = w.view("a", 10.3)!;
  assert.equal(v.to, "archer");
  assert.ok(v.rise > 0 && v.rise < 1 && v.after === undefined);
  assert.equal(w.observe("a", "archer", "archer-look", 10.1 + CLASS_FX.peakS - 0.01, ready, () => swaps++), "novice-look", "ก่อนสว่างสุด");
  assert.equal(w.observe("a", "archer", "archer-look", 10.1 + CLASS_FX.peakS + 1e-6, ready, () => swaps++), "archer-look", "สว่างสุด: สลับ");
  assert.equal(swaps, 1);
  w.observe("a", "archer", "archer-look", 11.5, ready, () => swaps++);
  assert.equal(swaps, 1, "ไม่สลับซ้ำ");
  assert.ok(w.view("a", 11.5)?.after !== undefined);
  assert.equal(w.view("a", 10.1 + CLASS_FX.peakS + CLASS_FX.afterS + 0.01), undefined, "แสงจางหมด");
  w.observe("a", "archer", "archer-look", 20, ready, () => swaps++);
  assert.equal(w.run("a"), undefined, "พ้นข้อความแล้วลบรอบนี้");
});

test("ภาพของอาชีพยังไม่ครบ: แสงค้างรอ (holding) หน้าตาเดิม จนครบ · รอนานสุด = แสงและข้อความไปต่อ หน้าตาเดิมจนภาพครบ", () => {
  const w = new ClassChangeWatch<string>();
  let loaded = false;
  const r = () => loaded;
  w.observe("a", "novice", "old", 0, r);
  w.observe("a", "mage", "new", 1, r);
  assert.equal(w.observe("a", "mage", "new", 1 + CLASS_FX.peakS + 1, r), "old");
  assert.equal(w.view("a", 1 + CLASS_FX.peakS + 1)!.holding, true);
  loaded = true;
  assert.equal(w.observe("a", "mage", "new", 1 + CLASS_FX.peakS + 1.2, r), "new", "ครบแล้วสลับทันที");
  const late = new ClassChangeWatch<string>();
  late.observe("b", "novice", "old", 0, () => false);
  late.observe("b", "warrior", "new", 1, () => false);
  assert.equal(late.observe("b", "warrior", "new", 1 + CLASS_FX.maxWaitS - 0.01, () => false), "old");
  let swaps = 0;
  const after = 1 + CLASS_FX.maxWaitS + 1e-6;
  assert.equal(late.observe("b", "warrior", "new", after, () => false, () => swaps++), "old", "รอนานสุด: แสงไปต่อ ไม่โชว์ชุดครึ่งเดียว");
  assert.equal(swaps, 1);
  assert.equal(late.holding("b", after), true);
  assert.ok(late.view("b", after + 0.5)?.after !== undefined, "แสงกำลังจาง");
  assert.equal(late.view("b", after + CLASS_FX.afterS + 0.1), undefined);
  assert.equal(late.observe("b", "warrior", "new", after + 5, () => false, () => swaps++), "old", "แสงจบแล้วยังรอภาพ");
  assert.equal(late.observe("b", "warrior", "new", after + 6, () => true, () => swaps++), "new", "ภาพครบ: ใช้หน้าตาใหม่");
  assert.equal(late.holding("b", after + 6), false);
  assert.equal(swaps, 1, "เสียงและข้อความครั้งเดียว");
  assert.equal(late.run("b"), undefined);
  const broken = new ClassChangeWatch<string>();
  broken.observe("c", "novice", "old", 0, () => false);
  broken.observe("c", "mage", "new", 1, () => false);
  broken.observe("c", "mage", "new", 1 + CLASS_FX.maxWaitS, () => false);
  assert.equal(broken.observe("c", "mage", "new", 1 + CLASS_FX.lookMaxS - 0.01, () => false), "old");
  assert.equal(broken.observe("c", "mage", "new", 1 + CLASS_FX.lookMaxS, () => false), "new", "ไฟล์เสีย: ตัวสำรองของเกม");
});

test("ถามภาพด้วยอาชีพปลายทางและหน้าตาใหม่ ตั้งแต่เฟรมแรกของแสง (เริ่มโหลดชิ้นที่ขาดทันที)", () => {
  const w = new ClassChangeWatch<string>();
  const asked: string[] = [];
  const r = (to: string, look: string) => { asked.push(to + ":" + look); return true; };
  w.observe("a", "novice", "old", 0, r);
  assert.deepEqual(asked, [], "ยังไม่เปลี่ยน = ไม่ถาม");
  w.observe("a", "archer", "new", 1, r);
  assert.deepEqual(asked, ["archer:new"]);
});

test("ตัวเรา: กดยืนยันแล้วชุดบนตัวค้างจนสลับ (กระเป๋าใหม่ถึงก่อนสถานะ) · ไม่สำเร็จหรือคำตอบหาย = เลิกค้าง", () => {
  const w = new ClassChangeWatch<string>();
  w.observe("me", "novice", "old", 0, ready);
  assert.equal(w.holding("me", 0), false);
  w.ask(1);
  assert.equal(w.holding("me", 1.05), true, "กระเป๋ามาแล้ว สถานะยังเป็น Novice");
  w.observe("me", "warrior", "new", 1.1, ready);
  assert.equal(w.holding("me", 1.2), true);
  const swapAt = 1.1 + CLASS_FX.peakS + 1e-6;
  w.observe("me", "warrior", "new", swapAt, ready, () => w.settle());
  assert.equal(w.holding("me", swapAt), false, "สลับแล้ว");
  w.observe("me", "warrior", "new", swapAt + 5, ready);
  assert.equal(w.holding("me", swapAt + 5), false, "จบรอบแล้วไม่กลับมาค้าง");
  w.ask(20); w.settle();
  assert.equal(w.holding("me", 20.1), false, "เซิร์ฟเวอร์ปฏิเสธหรือซ้ำ");
  w.ask(30);
  assert.equal(w.holding("me", 30 + CLASS_FX.askMaxS), false, "คำตอบหาย");
  w.ask(40); w.clear();
  assert.equal(w.holding("me", 40.1), false, "ออกจากฉาก");
});

test("ภาพที่โหลดไว้ก่อน: ทั้งชุดจาก CLASS_KITS เมื่อมีตาราง (G7.120) · ยังไม่มี = อาวุธใน CLASS_ARMS", () => {
  assert.deepEqual(classKitGears({}), Object.values(CLASS_ARMS).map((id) => ({ "right-hand": id })));
  assert.deepEqual(classKitGears({ CLASS_KITS: { archer: [["right-hand", ITEM.acornBow], ["head", ITEM.rangerLeaf]] } }), [{ "right-hand": ITEM.acornBow, head: ITEM.rangerLeaf }]);
  assert.ok(classKitGears().length >= 2);
});

test("เห็นครั้งแรกเป็นอาชีพแล้ว (เพิ่งเข้าแมพ ต่อใหม่) ไม่ขึ้นแสง · forget แล้วเห็นใหม่ก็ไม่ขึ้น · คำตอบซ้ำไม่เปลี่ยนสถานะ = ไม่เล่นซ้ำ", () => {
  const w = new ClassChangeWatch<string>();
  assert.equal(w.observe("a", "archer", "archer", 0, ready), "archer");
  assert.equal(w.view("a", 0.1), undefined);
  w.observe("b", "novice", "n", 0, ready);
  w.forget("b");
  w.observe("b", "warrior", "w", 1, ready);
  assert.equal(w.view("b", 1.1), undefined, "หายไปแล้วกลับมาเป็นอาชีพ = เห็นครั้งแรก");
  w.observe("c", "novice", "n", 0, ready);
  w.observe("c", "warrior", "w", 1, ready);
  w.observe("c", "warrior", "w", 1 + CLASS_FX.peakS + 1e-6, ready);
  assert.ok(w.run("c")?.swapAt !== undefined, "สลับแล้ว");
  w.observe("c", "warrior", "w", 9, ready);
  assert.equal(w.run("c"), undefined, "จบรอบ");
  w.observe("c", "warrior", "w", 9.1, ready);
  assert.equal(w.view("c", 9.2), undefined, "จบแล้วสถานะเดิมซ้ำ ไม่เริ่มใหม่");
});

test("ระหว่างแสงก่อนสลับ หน้าตาที่เปลี่ยน (ของที่สวมมาทีหลัง) ไม่กลายเป็นหน้าตาเดิม", () => {
  const w = new ClassChangeWatch<{ gear: string }>();
  w.observe("a", "novice", { gear: "sword" }, 0, () => false);
  w.observe("a", "archer", { gear: "none" }, 1, () => false);
  assert.deepEqual(w.observe("a", "archer", { gear: "bow" }, 1.5, () => false), { gear: "sword" });
  assert.deepEqual(w.observe("a", "archer", { gear: "bow" }, 1.7, () => true), { gear: "bow" });
});

test("ข้อความกลางจอ: ขึ้นเร็ว ค้าง จางท้าย · พ้นเวลา = 0", () => {
  assert.equal(titleAlpha(-0.1), 0);
  assert.ok(titleAlpha(0.1) > 0 && titleAlpha(0.1) < 1);
  assert.equal(titleAlpha(1), 1);
  assert.ok(titleAlpha(CLASS_FX.titleS - 0.1) < 0.5);
  assert.equal(titleAlpha(CLASS_FX.titleS), 0);
});

test("FieldScene: ผลเปลี่ยนอาชีพไม่โหลดหน้าใหม่ · ตัวเราและคนอื่นผ่าน classWatch · ชุดใหม่ของตัวเราตั้งตอนสลับ", () => {
  const src = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.doesNotMatch(src, /location\.reload\(\)/);
  assert.equal((src.match(/this\.classWatch\.observe\(/g) ?? []).length, 2);
  assert.match(src, /if \(this\.self && !this\.classWatch\.holding\(this\.self\.key, performance\.now\(\) \/ 1000\)\) this\.self\.sprite\.setGear\?\.\(this\.appearanceGear\(\)\);/);
  assert.match(src, /else if \(this\.gearHeld\) \{\s+this\.gearHeld = false;\s+s\.setGear\?\.\(this\.appearanceGear\(\)\);/);
  // ตัวเราสร้างใหม่ (ต่อใหม่ระหว่างรอคำตอบ) = เลิกค้างชุดเดิม
  assert.match(src, /this\.classWatch\.settle\(\);\s+this\.gearHeld = false;\s+this\.predictor\.reset\(/);
  // ทุกทางที่ขอเปลี่ยนอาชีพผ่าน sendClassChange (ค้างชุดเดิมตั้งแต่ส่ง) · ไม่สำเร็จหรือซ้ำ = เลิกค้าง
  assert.equal((src.match(/link\.sendChangeJob/g) ?? []).length, 1);
  assert.match(src, /if\(!e\.ok\|\|e\.repeated\)this\.classWatch\.settle\(\);/);
});
