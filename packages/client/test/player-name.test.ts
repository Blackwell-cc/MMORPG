// (แชมป์ G1.2) กติกาชื่อฝั่งหน้าจอ (สำเนาของสัญญาทีม ข) และขั้นตอนส่งชื่อ: ส่งทีละคำขอ · ต่อใหม่ส่ง requestId เดิม · ไม่สำเร็จเก็บข้อความที่พิมพ์
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { NameFlow, nameErrorText, normalizePlayerName, playerNameLength, playerNameProblem, randomName, RANDOM_NAMES } from "../src/logic/player-name.ts";
import { playerName } from "../src/net/connection.ts";
import * as shared from "@upclass/shared/rules/player-name.ts";
import { PLAYER_NAME_MAX } from "@upclass/shared/rules/player-name.ts";

test("กติกาชื่อมาจาก shared ที่เดียว (หน้าจอกับเซิร์ฟเวอร์ใช้ฟังก์ชันเดียวกัน)", () => {
  assert.equal(normalizePlayerName, shared.normalizePlayerName);
  assert.equal(playerNameLength, shared.playerNameLength);
  assert.equal(playerNameProblem, shared.playerNameProblem);
});

test("จัดรูปชื่อ: NFC ตัดช่องว่างหัวท้าย ช่องว่างกลางเหลือหนึ่ง", () => {
  assert.equal(normalizePlayerName("  Aster   the\tBrave  "), "Aster the Brave");
  // e + เครื่องหมายเน้นเสียงแยกตัว → ตัวเดียวแบบ NFC
  assert.equal(normalizePlayerName("Amélie"), "Amélie");
});

// วิธีนับความยาว (code point หรือตัวที่เห็นบนจอ) เป็นของ G1.2 ใน shared: ที่นี่ทดสอบเฉพาะที่ไม่ขึ้นกับวิธีนับ
test("16 ผ่าน 17 ยาวเกิน · ว่าง · ตัวอักษรต้องห้าม", () => {
  assert.equal(playerNameProblem("a".repeat(16)), undefined);
  assert.equal(playerNameProblem("a".repeat(17)), "too-long");
  assert.equal(playerNameProblem("   "), "empty");
  assert.equal(playerNameProblem(""), "empty");
  assert.equal(playerNameProblem("a​b"), "bad-chars");
  assert.equal(playerNameProblem("😀"), "bad-chars");
  assert.equal(playerNameProblem("a<b>"), "bad-chars");
  assert.equal(playerNameProblem("..."), "bad-chars");
  assert.equal(playerNameProblem("Leaf_01-x.y z"), undefined);
  // ขึ้นบรรทัดใหม่กลายเป็นช่องว่างหลังจัดรูป ไม่ใช่ตัวต้องห้าม
  assert.equal(playerNameProblem("a\nb"), undefined);
});

test("ชื่อสุ่มไม่ซ้ำชื่อในช่อง และผ่านกติกาทุกชื่อ", () => {
  for (const n of RANDOM_NAMES) assert.equal(playerNameProblem(n), undefined, n);
  for (let i = 0; i < RANDOM_NAMES.length; i++) {
    const r = randomName(RANDOM_NAMES[0]!, () => i / RANDOM_NAMES.length);
    assert.notEqual(r, RANDOM_NAMES[0]);
  }
  assert.ok(randomName("", () => 0.9999));
});

test("ข้อความเหตุเป็นภาษาไทยทุกเหตุ", () => {
  for (const e of ["empty", "too-long", "bad-chars", "taken", "already-named", "save-error", "bad-request", "name-unavailable", "offline"] as const) {
    assert.match(nameErrorText(e), /[ก-๙]/u, e);
  }
  assert.match(nameErrorText("too-long", 16), /16/);
});

test("ชื่อเริ่มจาก ?name= ตัดที่ 16 code point ไม่ผ่าครึ่งอักษรนอก BMP", () => {
  const long = "𝓐".repeat(20);
  const n = playerName("abcd1234", `?name=${encodeURIComponent(long)}`);
  assert.equal([...n].length, 16);
  assert.equal(n, "𝓐".repeat(16));
  assert.equal(playerName("abcd1234", ""), "นักล่า-abcd");
});

function ids(): () => string {
  let i = 0;
  return () => `req-${++i}`;
}

test("ขั้นตอน: เปิดเมื่อ nameRequired · ส่งทีละคำขอ · สำเร็จแล้วปิด ไม่เปิดซ้ำ", () => {
  const f = new NameFlow();
  const id = ids();
  assert.equal(f.phase, "hidden");
  f.required({ current: "นักล่า-1e92", maxLength: 16 });
  assert.equal(f.phase, "editing");
  assert.equal(f.text, "นักล่า-1e92");
  f.setText("Aster");
  assert.equal(f.canSubmit(false), true);
  assert.equal(f.canSubmit(true), false, "IME กำลังประกอบคำ");
  const d = f.submit(id);
  assert.deepEqual(d, { requestId: "req-1", name: "Aster" });
  assert.equal(f.phase, "sending");
  assert.equal(f.submit(id), undefined, "ไม่ส่งซ้อน");
  assert.equal(f.result({ requestId: "other", ok: true, name: "X" }), false, "คำตอบของคำขออื่นไม่สน");
  assert.equal(f.result({ requestId: "req-1", ok: true, name: "Aster" }), true);
  assert.equal(f.phase, "done");
  assert.equal(f.saved, "Aster");
  assert.equal(f.required({ current: "Aster", maxLength: 16 }), undefined);
  assert.equal(f.phase, "done", "nameRequired ช้าหลังสำเร็จไม่เปิดหน้าใหม่");
  assert.equal(f.result({ requestId: "req-1", ok: true, name: "Aster" }), false, "คำตอบซ้ำไม่ทำอะไร");
});

test("ขั้นตอน: ตรวจในเครื่องไม่ผ่าน = ไม่ส่ง ใส่เหตุ · พิมพ์ใหม่ล้างเหตุ", () => {
  const f = new NameFlow();
  f.required({ current: "", maxLength: 16 });
  assert.equal(f.submit(ids()), undefined);
  assert.equal(f.error, "empty");
  f.setText("x".repeat(17));
  assert.equal(f.error, undefined);
  assert.equal(f.submit(ids()), undefined);
  assert.equal(f.error, "too-long");
  assert.equal(f.phase, "editing");
});

test("ขั้นตอน: taken คงข้อความ แสดงเหตุ กดใหม่เป็นคำขอใหม่", () => {
  const f = new NameFlow();
  const id = ids();
  f.required({ current: "Hunter", maxLength: 16 });
  f.setText("ใบเตย");
  f.submit(id);
  f.result({ requestId: "req-1", ok: false, reason: "taken", name: "Hunter" });
  assert.equal(f.phase, "editing");
  assert.equal(f.text, "ใบเตย");
  assert.equal(f.error, "taken");
  f.setText("ใบเตย2");
  assert.equal(f.submit(id)?.requestId, "req-2");
});

test("ขั้นตอน: already-named ปิดหน้าเหมือนสำเร็จ แสดงชื่อที่เซิร์ฟเวอร์มี", () => {
  const f = new NameFlow();
  f.required({ current: "Hunter", maxLength: 16 });
  f.setText("Other");
  f.submit(ids());
  f.result({ requestId: "req-1", ok: false, reason: "already-named", name: "Aster" });
  assert.equal(f.phase, "done");
  assert.equal(f.saved, "Aster");
});

test("ขั้นตอน: ต่อใหม่ระหว่างรอ → nameRequired อีก → ส่ง requestId เดิม ชื่อเดิม", () => {
  const f = new NameFlow();
  const id = ids();
  f.required({ current: "Hunter", maxLength: 16 });
  f.setText("Rowan");
  f.submit(id);
  // ต่อใหม่แต่เซิร์ฟเวอร์บันทึกไปแล้ว (ไม่มี nameRequired) ก็ยังรู้ว่าต้องส่งอะไรซ้ำ
  assert.deepEqual(f.pending(), { requestId: "req-1", name: "Rowan" });
  const again = f.required({ current: "Hunter", maxLength: 16 });
  assert.deepEqual(again, { requestId: "req-1", name: "Rowan" });
  assert.equal(f.phase, "sending");
  f.result({ requestId: "req-1", ok: true, name: "Rowan" });
  assert.equal(f.pending(), undefined);
  // ระหว่างพิมพ์ (ยังไม่ส่ง) ต่อใหม่ = ไม่ทับข้อความที่พิมพ์
  const g = new NameFlow();
  g.required({ current: "Hunter", maxLength: 16 });
  g.setText("Mira");
  assert.equal(g.required({ current: "Hunter", maxLength: 16 }), undefined);
  assert.equal(g.text, "Mira");
});

test("ขั้นตอน: save-error กดใหม่ชื่อเดิม = requestId เดิม · เปลี่ยนชื่อ = คำขอใหม่ · bad-request = คำขอใหม่", () => {
  const f = new NameFlow();
  const id = ids();
  f.required({ current: "Hunter", maxLength: 16 });
  f.setText("Kai");
  f.submit(id);
  assert.equal(f.rejected("req-1", "save-error"), true);
  assert.equal(f.error, "save-error");
  assert.equal(f.submit(id)?.requestId, "req-1");
  f.rejected("req-1", "save-error");
  f.setText("Kai2");
  assert.equal(f.submit(id)?.requestId, "req-2");
  assert.equal(f.rejected("req-2", "bad-request"), true);
  assert.equal(f.error, "bad-request");
  assert.equal(f.submit(id)?.requestId, "req-3");
  f.rejected("req-3", "name-unavailable");
  assert.equal(f.error, "name-unavailable");
  assert.equal(f.submit(id)?.requestId, "req-4");
  assert.equal(f.rejected("not-mine", "save-error"), false);
  assert.equal(f.rejected(undefined, "save-error"), false);
});

test("ขั้นตอน: ส่งไม่ออก (ยังไม่เชื่อมต่อ) คงข้อความ กดใหม่ใช้ requestId เดิม", () => {
  const f = new NameFlow();
  const id = ids();
  f.required({ current: "Hunter", maxLength: 16 });
  f.setText("Nova");
  f.submit(id);
  f.sendFailed();
  assert.equal(f.phase, "editing");
  assert.equal(f.error, "offline");
  assert.equal(f.submit(id)?.requestId, "req-1");
});

test("maxLength จากเซิร์ฟเวอร์ใช้แสดงตัวนับเท่านั้น (ตรวจด้วยกติกากลาง) · ค่าแปลกใช้เพดานกลาง", () => {
  const f = new NameFlow();
  f.required({ current: "", maxLength: 4 });
  assert.equal(f.maxLength, 4);
  f.setText("abcde");
  assert.equal(f.canSubmit(false), true);
  f.setText("x".repeat(PLAYER_NAME_MAX + 1));
  assert.equal(f.canSubmit(false), false);
  const g = new NameFlow();
  g.required({ current: "", maxLength: 0 });
  assert.equal(g.maxLength, 16);
});

test("ภาพที่หน้าตั้งชื่อใช้ตรงกับต้นฉบับ Codex (sha256)", () => {
  const pairs: Array<[string, string]> = [
    ["art/final/quest-ui-v71/clean-2026-12-21/quest-board.png", "packages/client/public/art/v71/quest/quest-board.png"],
    ["art/final/quest-ui-v71/guild-crest.png", "packages/client/public/art/v71/quest/guild-crest.png"],
    ["art/final/warrior-v8/idle.png", "packages/client/public/art/v62/warrior/idle.png"],
    ["art/proposals/bag-shop-v97/glade.png", "packages/client/public/art/v97/glade.png"],
  ];
  const root = new URL("../../../", import.meta.url);
  const sha = (p: string): string => createHash("sha256").update(readFileSync(new URL(p, root))).digest("hex");
  for (const [src, game] of pairs) assert.equal(sha(game), sha(src), game);
});
