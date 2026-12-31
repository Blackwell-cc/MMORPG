// (แชมป์ 25 ธ.ค. 2026 เจ้าของสั่ง งานหน้าจอรอบ 3) G2.14 คลิกช่องแถบลัด · G15.39 EXP ในแชต และข้อความไกลเกินไปไม่ซ้อน
// G2.15 (Z = AUTO) อยู่ใน menu-shortcuts.test.ts · G15.37 G15.38 อยู่ใน monster-panel.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { KeyTaps } from "../src/logic/key-taps.ts";
import { noticeFamily } from "../src/logic/notice-family.ts";
import { TH, rejectText } from "../src/logic/text-th.ts";
import { textWidth } from "./font-width.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8").replace(/\r\n/g, "\n");

test("G2.14 คลิกช่องเข้าคิวเดียวกับปุ่มเลข: เฟรมถัดไปอ่านได้ครั้งเดียว ตามลำดับที่กด", () => {
  const taps = new KeyTaps<string>();
  let down: (() => void) | undefined;
  taps.watch("3", { on: (_e, fn) => (down = fn) });
  taps.push("1");
  down!();
  taps.push("SHIFT");
  assert.deepEqual(taps.takeAll(new Set(["1", "3"])), [], "ยังไม่ถึงเฟรม");
  taps.beginFrame();
  assert.deepEqual(taps.takeAll(new Set(["1", "3"])), ["1", "3"]);
  assert.equal(taps.take("SHIFT"), true);
  assert.deepEqual(taps.takeAll(new Set(["1", "3"])), [], "หยิบได้ครั้งเดียว");
  // ไม่มีใครหยิบในเฟรมนั้น = ทิ้ง ไม่ค้างไปทำงานทีหลัง (เหมือนปุ่มเลข)
  taps.push("2");
  taps.beginFrame();
  taps.beginFrame();
  assert.deepEqual(taps.takeAll(new Set(["2"])), []);
});

test("G2.14 HUD: คลิกช่อง 1–8 ที่มีของ = ใช้ · กล่อง Shift = พุ่ง · ช่องว่าง = ป้ายเดิม · ลากยังเป็นการย้าย · กดไม่ถึงเกม", () => {
  const hud = read("src/art/hud/art-hud.ts");
  assert.match(hud, /else if \(this\.slotPress && d\.kind === "slot" && \(skill \|\| this\.itemOn\(d\)\)\) this\.slotPress\(this\.slotOf\(d\)\);\n      else if \(this\.slotPress && d\.kind === "dash"\) this\.slotPress\("dash"\);\n      else show\(\);/);
  // Archer ยิงชุด (volley) ยังใช้ทางเดิมก่อน
  assert.match(hud, /if \(this\.archerTree && this\.combat && skill && !skill\.dim\) this\.archerPress\?\.\(skill\.skillId\);\n      else if \(this\.slotPress/);
  // ปุ่มทุกช่องกันเมาส์จากเกม: Phaser ไม่เห็นการกด ตัวละครไม่ตีไม่เดิน
  assert.match(hud, /hit\(b: Box, label: string\): HTMLButtonElement \{[\s\S]*?keepClickFromGame\(node\);\n    return node;/);
  assert.match(hud, /const keepClickFromGame = \(node: HTMLElement\) => \{\n  node\.addEventListener\("mousedown", \(e\) => \{\n    e\.preventDefault\(\);\n    e\.stopPropagation\(\);/);
  // ลากเกิน 6 px แล้วปล่อย: กินคลิกที่ตามมา (ไม่ใช้ของ)
  const drag = read("src/ui/hotbar-drag.ts");
  assert.match(drag, /const DRAG_START_PX = 6;/);
  assert.match(drag, /if \(!dragged \|\| e\.type !== "pointerup"\) return;\n[^\n]*\n    swallowNextClick\(\);/);
});

test("G2.14 ฉาก: คลิกช่อง = กดเลขช่องนั้น (คิว readHotbarKeys) · กล่อง Shift = กด Shift (G2.16 AUTO และนำทางไปต่อ)", () => {
  const scene = read("src/scenes/FieldScene.ts");
  assert.match(scene, /this\.hud\.onSlotPress\?\.\(key => \{\n      if \(key === "dash"\) \{\n        this\.keyTaps\.push\("SHIFT"\);\n        return;\n      \}\n      if \(!isHotbarKey\(key\)\) return;\n      this\.cancelMainNavigation\(\);\n      this\.keyTaps\.push\(SLOT_TAP \+ key\);/);
  // ปุ่มเลขอ่านคิวเดียวกัน (ยา สกิล Archer Mage ทางเดิมทั้งหมด)
  assert.match(scene, /for \(const pressed of this\.keyTaps\.takeAll\(HOTBAR_TAPS\)\) \{/);
  assert.match(scene, /if \(this\.keyTaps\.take\("SHIFT"\)\) this\.tryDash\(/);
  assert.match(read("src/view/renderer.ts"), /onSlotPress\?\(handler: \(key: string\) => void\): void;/);
});

test("G15.39 EXP ไม่ขึ้นกลางจอ: แชตบรรทัดเดียว Base + Job · มอนเลเวลต่ำยังบอกเปอร์เซ็นต์ · เลเวลอัปยังขึ้นกลางจอ", () => {
  assert.equal(TH.r8.chatExp(26, undefined, 12), "ได้รับ 26 Base EXP · 12 Job EXP");
  assert.equal(TH.r8.chatExp(26, 70, 12), "ได้รับ 26 Base EXP · 12 Job EXP (มอนเลเวลต่ำกว่าเรา ได้ 70%)");
  assert.equal(TH.r8.chatExp(26, 30, 12, true), "ได้รับ 26 Base EXP · 12 Job EXP (มอนเลเวลสูงกว่าเรา ได้ 30%)", "(G4.45) พาเก็บเลเวล");
  assert.equal(TH.r8.chatExp(26), "ได้รับ 26 Base EXP", "เซิร์ฟเวอร์ไม่ส่ง Job EXP");
  assert.equal(TH.r8.chatExp(26, undefined, 0), "ได้รับ 26 Base EXP", "เลเวลอาชีพเต็ม");
  const scene = read("src/scenes/FieldScene.ts");
  const reward = /private onReward\(e: RewardEvent\): void \{([\s\S]*?)\n  \}/.exec(scene)?.[1] ?? "";
  assert.doesNotMatch(reward, /TH\.expGained/, "ไม่มีข้อความ EXP กลางจอ");
  assert.match(reward, /if \(e\.leveledUp\) this\.hud\.notice\(TH\.levelUp\(e\.level\), "good"\);/);
  assert.match(reward, /this\.hud\.addChat\?\.\(\{ kind: "combat", text: TH\.r8\.chatExp\(e\.expGained, e\.expPct, e\.jobExpGained, e\.monsterAbove\) \}\);/);
  // (G4.45) ได้ 0 เพราะเลเวลห่าง: บอกเหตุผลแทน "ได้รับ 0" และไม่ซ้ำทุกตัวที่ฆ่า
  assert.match(reward, /if \(e\.expPct === 0\) \{[\s\S]*?NO_REWARD_CHAT_MS[\s\S]*?TH\.r8\.chatNoReward[\s\S]*?\} else this\.hud\.addChat/);
  assert.match(reward, /if \(e\.leveledUp\) this\.hud\.addChat\?\.\(\{ kind: "system", text: TH\.r8\.chatLevel\(e\.level\) \}\);/);
});

test("G15.39 ข้อความ 'อยู่ไกลเกินไป' ทุกแบบใช้แถวเดียว ไม่ซ้อน · ข้อความอื่นยังแยกกัน", () => {
  const far = [TH.town.tooFar, rejectText("too-far"), rejectText("out-of-range"), "อยู่ไกลเจ้าหน้าที่กิลด์เกินไป เดินเข้าไปใกล้อีกนิดนะ"];
  for (const t of far) assert.ok(/ไกล/.test(t), t);
  assert.deepEqual(new Set(far.map(noticeFamily)), new Set(["far"]));
  assert.equal(noticeFamily(TH.levelUp(5)), TH.levelUp(5));
  assert.notEqual(noticeFamily(rejectText("dead")), "far");
  const hud = read("src/art/hud/art-hud.ts");
  assert.match(hud, /const family = noticeFamily\(text\);\n    const same = this\.notices\.find\(\(n\) => noticeFamily\(n\.text\) === family\);\n    if \(same\) \{\n      if \(same\.text !== text\) \{\n        same\.text = text;\n        same\.el\.textContent = text;/);
});

test("ข้อความช่วยล่างจอ: ไม่มี Q · มี Z AUTO · ทุกแบบในทุ่งพอดีช่องว่างจอ 1366×768 (ไม่ถูกกล่องแชตและปุ่มเมนูบัง)", () => {
  const scene = read("src/scenes/FieldScene.ts");
  const archer = /const ARCHER_HELP = "([^"]*)"/.exec(scene)?.[1] ?? "";
  const ranged = /const RANGED_HELP = "([^"]*)"/.exec(scene)?.[1] ?? "";
  // (ตรวจจอ 25 ธ.ค.) 1366×768: กล่องแชตจบ x 336 ปุ่มเมนูเริ่ม x 1057 กลางจอ 683 → กว้างได้ ~690 px ที่ 14 px
  // ตัววัดจากไฟล์ฟอนต์อ่านกว้างกว่าเบราว์เซอร์ 3–5 px (บรรทัดเดิม 655 กับ 652) จึงตั้ง 684
  const ROOM = 684;
  assert.ok(ROOM < textWidth("WASD หรือคลิกขวา เดิน · Shift พุ่ง · คลิกซ้ายตี (กดค้างได้) · 1–8 หรือคลิกช่อง สกิลและยา · Z AUTO · เดินทับเพื่อเก็บของ · M แผนที่", 14), "บรรทัดที่ถูกตัดตอนตรวจจอยาวเกินจริง");
  for (const help of [TH.help, archer, ranged]) {
    assert.doesNotMatch(help, /\bQ\b/, help);
    assert.match(help, /Z AUTO/, help);
    assert.ok(textWidth(help, 14) <= ROOM, `${Math.round(textWidth(help, 14))} px: ${help}`);
  }
  assert.match(TH.help, /คลิกซ้ายตี \(กดค้างได้\)/);
  assert.match(TH.help, /เดินทับเก็บของ · M แผนที่$/);
});

test("(G2.27) ลากไปปล่อยบนปุ่มหน้า = ไม่ทำอะไร (สกิลไม่หลุดจากแถบ) · ลากผ่าน = เปิดหน้านั้น", () => {
  const drag = read("src/ui/hotbar-drag.ts");
  assert.match(drag, /if \(this\.host\.over\?\.\(e\.clientX, e\.clientY\)\) return;\n[\s\S]{0,240}this\.host\.drop\(/);
  const hud = read("src/art/hud/art-hud.ts");
  assert.match(hud, /if \(page !== undefined && page !== this\.barPage\) this\.pagePress\?\.\(page\);\n    return page !== undefined;/);
});
