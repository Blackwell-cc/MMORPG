// (G3.6 แชมป์ 16 ธ.ค.) หน้าฟื้นอัตโนมัติแบบ C: เวลาที่เหลือจาก downAt ของเซิร์ฟเวอร์ · ทุ่งใบอ่อนเท่านั้น · หมดเวลา = กำลังฟื้น…
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { FIRST_MAP } from "@upclass/shared";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import { REVIVE_TEXT, reviveView } from "../src/logic/field-revive.ts";

const DOWN = 1_000_000;
const me = (downAt: number, upAt = 0, hp = 0) => ({ hp, downAt, upAt });
const at = (ms: number, self = me(DOWN), mapId: string = FIRST_MAP.id) => reviveView({ mapId, self, serverNow: DOWN + ms });

test("นับถอยหลังจาก downAt + PLAYER.respawnMs (3 วินาที): เลขปัดขึ้น แถบเท่าสัดส่วนเวลาที่เหลือ", () => {
  assert.equal(PLAYER.respawnMs, 3000);
  assert.deepEqual(at(0), { show: true, phase: "counting", seconds: 3, fraction: 1 });
  assert.deepEqual(at(1), { show: true, phase: "counting", seconds: 3, fraction: 2999 / 3000 });
  assert.deepEqual(at(1000), { show: true, phase: "counting", seconds: 2, fraction: 2 / 3 }, "เหลือ 2 จาก 3 เหมือนภาพนิ่ง");
  assert.deepEqual(at(2500), { show: true, phase: "counting", seconds: 1, fraction: 500 / 3000 });
  assert.deepEqual(at(2999), { show: true, phase: "counting", seconds: 1, fraction: 1 / 3000 });
});

test("หมดเวลาแต่เซิร์ฟเวอร์ยังไม่ส่งการฟื้น = กำลังฟื้น… · เซิร์ฟเวอร์ยืนยัน (downAt 0) = ปิด", () => {
  assert.deepEqual(at(3000), { show: true, phase: "reviving", seconds: 0, fraction: 0 });
  assert.deepEqual(at(4500), { show: true, phase: "reviving", seconds: 0, fraction: 0 });
  // FieldRoom.respawnPlayer: downAt = 0, upAt = now, HP เต็ม
  assert.deepEqual(at(3050, me(0, DOWN + 3050, 100)), { show: false });
  assert.equal(REVIVE_TEXT.reviving, "กำลังฟื้น…");
});

test("กลับเข้าจอระหว่างล้ม: ใช้เวลาที่เหลือจากสถานะจริง (ไม่เริ่ม 3 ใหม่)", () => {
  // เปิดจอใหม่ตอนล้มไปแล้ว 1.8 วินาที: เหลือ 1.2 → แสดง 2 วินาที แถบ 40%
  assert.deepEqual(at(1800), { show: true, phase: "counting", seconds: 2, fraction: 0.4 });
});

test("แสดงเฉพาะทุ่งใบอ่อน · ไม่แสดงเมื่อยังไม่ล้ม · ล้มเก่ากว่าลุก (upAt) = ไม่แสดง · ไม่มีตัว = ไม่แสดง", () => {
  assert.deepEqual(at(500, me(DOWN), TOWN_MAP_ID), { show: false }, "ในเมืองไม่แสดง");
  assert.deepEqual(at(500, me(DOWN), "dungeon-x"), { show: false }, "ดันเจี้ยนไม่แสดง (ข้อความไม่เสียของห้ามใช้)");
  assert.deepEqual(at(500, me(0, 0, 100)), { show: false });
  assert.deepEqual(at(500, me(DOWN, DOWN + 10, 100)), { show: false });
  assert.deepEqual(reviveView({ mapId: FIRST_MAP.id, self: undefined, serverNow: DOWN }), { show: false });
});

test("ข้อความตามแบบ C และภาพผู้รักษาในไคลเอนต์ตรง sha256 ของ manifest Codex", () => {
  assert.deepEqual(REVIVE_TEXT.counting(2), { before: "จะฟื้นที่จุดเกิดใน", number: "2", after: "วินาที" });
  assert.equal(REVIVE_TEXT.keep, "ไอเทมและ EXP ยังอยู่ครบค่ะ");
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const manifest = JSON.parse(readFileSync(`${root}art/final/npc-lite-v81/portraits/manifest.json`, "utf8"));
  const want = Object.values(manifest).flatMap((v) => (v && typeof v === "object" ? Object.values(v as object) : [])).find((e: any) => e?.id === "healer" && e?.file === "healer.webp") as { sha256: string } | undefined;
  assert.ok(want, "manifest มีภาพผู้รักษา");
  const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
  assert.equal(sha(`${root}packages/client/public${REVIVE_TEXT.portrait}`), want!.sha256, "ภาพในไคลเอนต์");
  assert.equal(sha(`${root}art/final/npc-lite-v81/portraits/healer.webp`), want!.sha256, "ภาพต้นฉบับ");
});
