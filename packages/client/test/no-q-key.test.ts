// (G2.12 แชมป์ 25 ธ.ค. เจ้าของสั่ง) เลิกปุ่ม Q: กดเลข 1 ใช้สกิลช่อง 1 ตามปกติ · กด Q ไม่ทำอะไร (เว้นไว้ใช้อย่างอื่น)
// ไม่มี Q ในแถบลัด แถบคำแนะนำล่างจอ หน้าตั้งค่า คู่มือ บทสอน AUTO และหน้าสกิล Mage
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TH } from "../src/logic/text-th.ts";

const root = path.resolve(import.meta.dirname, "..");
const read = (f: string) => fs.readFileSync(path.join(root, f), "utf8");
/** Q ตัวเดียว (ไม่ใช่ส่วนของคำอื่นหรือรหัสวาด SVG) */
const LONE_Q = /(^|[^A-Za-z_.\/-])Q([^A-Za-z_0-9-]|$)/;

test("ฉากทุ่ง: ไม่ลงทะเบียนปุ่ม Q ไม่อ่าน Q เป็นการกดแถบลัด", () => {
  const scene = read("src/scenes/FieldScene.ts");
  const keys = scene.match(/addKeys\("([^"]+)"\)/)?.[1] ?? "";
  assert.ok(keys.includes("ONE"), "ยังลงทะเบียนเลข 1");
  assert.ok(!keys.split(",").includes("Q"), "ไม่มี Q ใน addKeys");
  // (G2.27) ปุ่มเลขบนแถบ และการแตะช่องบนจอ (SLOT_TAP + ช่อง) เท่านั้น
  assert.match(scene, /const HOTBAR_TAPS: ReadonlySet<string> = new Set\(\[\.\.\.HOTBAR_KEY_NAMES\.map\(\(\[, key\]\) => key\), \.\.\.HOTBAR_KEYS\.map\(\(slot\) => SLOT_TAP \+ slot\)\]\);/);
  assert.doesNotMatch(scene, /keys\.Q\b|tap ?=== ?"Q"|tap ?!== ?"Q"|"Q"[,\]]/);
  assert.doesNotMatch(scene, /const (ARCHER|RANGED)_HELP = "[^"]*\bQ\b/);
});

test("ข้อความผู้เล่นไม่มีปุ่ม Q: คำแนะนำล่างจอ ป้ายแถบลัด สถานะสกิล", () => {
  for (const text of [TH.help, TH.skillReady, TH.skillWait("1.0"), TH.hud.skillKey, TH.hud.skillHint, TH.hotbar.skillHint("1")]) {
    assert.doesNotMatch(text, LONE_Q, text);
  }
  assert.equal(TH.hotbar.skillHint("1"), "กด 1 เพื่อใช้ · ลากออกเพื่อเอาออก");
  assert.ok(!("qEmpty" in TH.hotbar), "ไม่มีข้อความ Q ตอนช่อง 1 ว่าง");
  assert.ok(!("sweepKey" in TH.r8), "ไม่มีป้าย Q มุมช่อง 1");
});

test("ทุกไฟล์ของเครื่องผู้เล่น: ไม่มีข้อความไทยที่บอกให้กด Q", () => {
  const found: string[] = [];
  const walk = (dir: string) => {
    for (const name of fs.readdirSync(path.join(root, dir))) {
      const rel = path.join(dir, name);
      if (fs.statSync(path.join(root, rel)).isDirectory()) walk(rel);
      else if (/\.(ts|html|css)$/.test(name)) {
        read(rel).split(/\r?\n/).forEach((line, i) => {
          const code = line.trim();
          if (/^(\/\/|\*|\/\*)/.test(code) || !/[\u0E00-\u0E7F]/.test(code)) return;
          if (LONE_Q.test(code.replace(/\/\/.*$/, ""))) found.push(`${rel}:${i + 1}`);
        });
      }
    }
  };
  walk("src");
  assert.deepEqual(found, []);
});

test("หน้าตั้งค่าและหน้าสกิล Mage: ไม่มีแถว Q ไม่มีปุ่ม Q ร่ายเวท", () => {
  const settings = read("src/ui/hud-windows.ts");
  assert.doesNotMatch(settings, /\["ใช้สกิลในช่อง 1", "Q"\]/);
  assert.doesNotMatch(settings, /this\.keys\(hint, "Q"\)/);
  const mage = read("src/scenes/mage-541-picker.ts");
  assert.doesNotMatch(mage, /KeyQ/);
  assert.match(mage, /cast\.textContent="ร่ายเวท";/);
  const hud = read("src/art/hud/art-hud.ts");
  assert.doesNotMatch(hud, /QUICK_SKILL_KEY|"Q หรือ 1"/);
});
