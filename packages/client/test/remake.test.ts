// (G1.41) การ์ดเปลี่ยนชื่อและสีผม ฝั่งเครื่องผู้เล่น: ขั้นตอน ข้อความเหตุ หมวด การ์ดข้อมูล ภาพ และคลัง
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ITEM } from "@upclass/shared/data/items.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";
import { v88CategoryOf } from "../src/logic/bag-v88.ts";
import { itemCardData } from "../src/logic/item-card.ts";
import { remakeErrorText, RemakeFlow, type RemakeError, type RemakeStart } from "../src/logic/remake.ts";
import { depositCheck } from "../src/logic/storage.ts";
import { TH } from "../src/logic/text-th.ts";

const me = { name: "Aster", look: "F03:2:1" };
let id = 0;
const next = () => "r" + ++id;
const open = (from: RemakeStart = me, hairstyle?: boolean) => {
  const f = new RemakeFlow(hairstyle);
  f.start(from);
  return f;
};

test("G1.41 เปิดมามีชื่อและสีเดิม · ยังไม่เปลี่ยน = ยังใช้การ์ดไม่ได้ · ปิดแล้วไม่ส่งอะไร", () => {
  const f = open();
  assert.deepEqual([f.phase, f.text, f.dye, f.changed], ["editing", "Aster", 2, false]);
  assert.equal(f.ask(), false);
  assert.equal(f.error, "no-change");
  assert.equal(f.confirm(next), undefined, "ต้องผ่านกล่องยืนยันก่อน");
  assert.equal(f.close(), true);
  assert.equal(f.pending(), undefined);
});

test("G1.41 เปลี่ยนอย่างเดียวหรือสองอย่างได้ · ยืนยันอีกครั้งก่อนส่ง · ถอยแล้วแก้ต่อได้", () => {
  const f = open();
  f.pickDye(7);
  assert.equal(f.ask(), true);
  f.setText("ไม่ควรเปลี่ยน");
  assert.equal(f.text, "Aster", "เปิดกล่องยืนยันอยู่ แก้ไม่ได้");
  f.back();
  f.setText("  Nova   Star ");
  assert.equal(f.ask(), true);
  const msg = f.confirm(next)!;
  assert.deepEqual(msg, { requestId: msg.requestId, name: "Nova Star", dye: 7 });
  assert.equal(f.close(), false, "รอคำตอบอยู่ปิดไม่ได้");
  assert.equal(f.confirm(next), undefined, "กดซ้ำไม่ส่งซ้ำ");
});

test("G1.41 หลุดระหว่างรอ = ส่ง requestId เดิม · ผลของคำขออื่นไม่นับ · สำเร็จแล้วปิด", () => {
  const f = open();
  f.setText("Nova");
  f.ask();
  const msg = f.confirm(next)!;
  assert.equal(f.pending(), msg);
  assert.equal(f.result({ requestId: "other", ok: true, name: "X" }), false);
  assert.equal(f.phase, "sending");
  assert.equal(f.result({ requestId: msg.requestId, ok: true, name: "Nova", repeated: true }), true);
  assert.deepEqual([f.open, f.pending()], [false, undefined]);
  f.start({ name: "Nova", look: "F03:2:1" });
  assert.equal(f.text, "Nova");
});

test("G1.41 ไม่สำเร็จ = กลับมาแก้พร้อมเหตุ ข้อความที่พิมพ์ยังอยู่ · ลองใหม่ใช้รหัสใหม่", () => {
  const f = open();
  f.setText("Nova");
  f.ask();
  const first = f.confirm(next)!;
  f.result({ requestId: first.requestId, ok: false, reason: "taken", name: "Aster" });
  assert.deepEqual([f.phase, f.text, f.error], ["editing", "Nova", "taken"]);
  f.setText("Nova2");
  assert.equal(f.error, undefined);
  f.ask();
  const second = f.confirm(next)!;
  assert.notEqual(second.requestId, first.requestId);
  assert.equal(f.rejected(first.requestId, "bad-request"), false);
  assert.equal(f.rejected(second.requestId, "name-unavailable"), true);
  assert.equal(f.error, "name-unavailable");
  f.ask();
  f.confirm(next);
  f.sendFailed();
  assert.equal(f.error, "offline");
});

test("G1.41 ชื่อผิดรูปไม่เปิดกล่องยืนยัน · ชื่อเก่าที่ผิดกติกาใหม่ยังเปลี่ยนสีได้", () => {
  const f = open();
  for (const [text, reason] of [["  ", "empty"], ["x".repeat(17), "too-long"], ["a<b>", "bad-chars"]] as const) {
    f.setText(text);
    assert.equal(f.ask(), false);
    assert.equal(f.error, reason);
  }
  const old = open({ name: "a<b>", look: "M01:3:0" });
  old.pickDye(1);
  assert.equal(old.ask(), true);
});

test("G1.41 ไม่รู้สีเดิม (ช่องบอกอาชีพ Cleric): เปลี่ยนชื่ออย่างเดียวไม่ส่งสี · เลือกสีได้", () => {
  const f = open({ name: "Sun", look: "cleric.sun" });
  assert.deepEqual([f.dye, f.oldDye], [undefined, undefined]);
  f.setText("Moon");
  f.ask();
  assert.deepEqual(Object.keys(f.confirm(next)!), ["requestId", "name"]);
  const g = open({ name: "Sun", look: "cleric.sun" });
  g.pickDye(0);
  g.ask();
  assert.equal(g.confirm(next)!.dye, 0);
});

test("G1.41 ภาพตัวอย่างใช้สีผิวจริง · ตัวเก่าไม่มีหน้าในเซฟเลือกทรงได้ตามเพศที่เกมแสดง · ช่องบอกอาชีพ = ไม่รู้เพศ", () => {
  const f = open({ name: "Dark", look: "M06:0:2" });
  assert.deepEqual([f.look, f.sex], ["M06:0:2", "M"]);
  f.pickDye(4);
  f.pickStyle("M02");
  assert.equal(f.look, "M02:4:2");
  for (const [job, look] of [["archer", "F05:3:0"], ["mage", "M08:9:0"], ["warrior", "M01:3:0"]] as const) for (const blank of ["", undefined]) {
    const g = open({ name: "Old", look: blank, job });
    assert.deepEqual([g.look, g.sex, g.changed], [look, look[0], false]);
  }
  const h = open({ name: "Old", look: "", job: "archer" });
  h.pickStyle("F05");
  assert.equal(h.ask(), true, "ทรงเดียวกับที่แสดงก็เลือกได้ เพราะเซฟยังไม่มีหน้า");
  assert.equal(h.confirm(next)!.style, "F05");
  assert.equal(open({ name: "Sun", look: "cleric.sun", job: "cleric" }).sex, undefined);
});

test("G1.41 ทรงผม: เลือกแล้วส่งไปด้วยเมื่อเปลี่ยน · ปิดค่าคงที่ = เลือกไม่ได้", () => {
  const f = open(me, false);
  f.pickStyle("F05");
  assert.equal(f.changed, false);
  const g = open();
  g.pickStyle("F05");
  g.ask();
  assert.equal(g.confirm(next)!.style, "F05");
});

test("G1.41 ทุกเหตุมีข้อความไทย", () => {
  const all: RemakeError[] = ["empty", "too-long", "bad-chars", "taken", "not-allowed", "no-card", "no-change", "bad-style", "dead", "fighting", "duel", "trading", "transferring", "save-error", "bad-request", "name-unavailable", "offline"];
  for (const e of all) assert.match(remakeErrorText(e) ?? "", /[ก-๙]/, e);
});

test("G1.41 การ์ดในกระเป๋า: ของใช้ ผูกตัวละคร น้ำหนัก 0 ภาพที่เจ้าของรับแล้วมีไฟล์จริง · ฝากไม่ได้", () => {
  const line = { stackId: "c", itemTypeId: ITEM.renameCard, name: "การ์ดเปลี่ยนชื่อและทรงผม", qty: 1 };
  assert.equal(v88CategoryOf(ITEM.renameCard), "use");
  const card = itemCardData(line, { equipped: [] } as never);
  assert.match(card.sub, /^ติดตัวละคร/);
  assert.match(card.lore, /1 ครั้ง/);
  assert.equal(card.sellPrice, undefined);
  const icon = pickItemIcon(ITEM.renameCard, 64);
  assert.equal(icon.kind, "art");
  if (icon.kind === "art") assert.ok(existsSync(fileURLToPath(new URL("../public" + icon.url.replace(/^\/?|\?.*$/g, (m) => (m.startsWith("?") ? "" : "/")), import.meta.url))));
  assert.equal(depositCheck(line), "bound");
  assert.ok(TH.storage.reasons.bound);
});
