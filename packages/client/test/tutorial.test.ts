// (แชมป์ G10.17) บทสอน V109b ฝั่งหน้าจอ: ลำดับขั้น ตัวติดตาม การ์ดคำแนะนำ และธงจบ A ครั้งเดียว
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { CONFIRM_LABEL, isTutorialEvent, NPC_NAMES, plateLabel, questMark, trackerView, TUTORIAL_HEADING, TUTORIAL_ORDER, TUTORIAL_TEXT, TutorialFlow } from "../src/logic/tutorial.ts";
import type { TutorialEvent, TutorialStepId } from "../src/net/tutorial-protocol.ts";

// รูปเดียวกับเซิร์ฟเวอร์ G10.2 ของทีม A (claude/tutorial-chain)
const ev = (step: TutorialEvent["step"], progress = 0, goal = 1, justFinished = false): TutorialEvent => ({
  step,
  stepIndex: step === "done" ? 9 : TUTORIAL_ORDER.indexOf(step),
  totalSteps: 9,
  progress,
  goal: step === "done" ? 0 : goal,
  target: step === "done" ? null : step === "equip-sword" ? { kind: "bag", itemTypeId: "weapon.traveler-sword" } : { kind: "npc", mapId: "town-01", npcId: "guild-clerk" },
  ...(justFinished ? { justFinished: true as const } : {}),
});

test("ลำดับ 9 ขั้นตาม G10-c1: สมัครกิลด์ → สวมดาบ → ซื้อยา → ออกทุ่ง → ล่า → เก็บ → กลับเมือง → ขาย → ส่งเควส", () => {
  assert.deepEqual(TUTORIAL_ORDER, ["join-guild", "equip-sword", "buy-potion", "go-field", "hunt-slime", "collect-loot", "return-town", "sell-loot", "report-guild"]);
  for (const s of TUTORIAL_ORDER) {
    const t = TUTORIAL_TEXT[s];
    assert.ok(t.title && t.place && t.say && t.hint, s);
  }
  // ยืนยันกับเจ้าหน้าที่ได้แค่สองขั้น
  assert.deepEqual(Object.keys(CONFIRM_LABEL).sort(), ["join-guild", "report-guild"]);
});

test("ตัวติดตาม: ขั้นที่ n / 9 · แถบรวมความคืบหน้าในขั้น · จบแล้วหรือไม่มีบทสอน = ซ่อน", () => {
  const a = trackerView(ev("join-guild"));
  assert.equal(a?.index, 1);
  assert.equal(a?.total, 9);
  assert.equal(a?.fill, 0);
  const h = trackerView(ev("hunt-slime", 2, 3));
  assert.equal(h?.index, 5);
  assert.equal(h?.progress, 2);
  assert.ok(Math.abs((h?.fill ?? 0) - (4 + 2 / 3) / 9) < 1e-9);
  // ค่าจากเซิร์ฟเวอร์เกินช่วง ไม่ทำแถบล้น
  assert.equal(trackerView(ev("hunt-slime", 9, 3))?.progress, 3);
  assert.equal(trackerView(ev("equip-sword"))?.target?.kind, "bag");
  assert.equal(trackerView(ev("done")), undefined);
  assert.equal(trackerView(undefined), undefined);
});

test("ข้อความรูปผิดไม่รับ", () => {
  assert.equal(isTutorialEvent(ev("join-guild")), true);
  assert.equal(isTutorialEvent(ev("done", 0, 1, true)), true);
  assert.equal(isTutorialEvent({ ...ev("join-guild"), step: "dance" }), false);
  assert.equal(isTutorialEvent({ ...ev("join-guild"), target: 5 }), false);
  assert.equal(isTutorialEvent({ step: "join-guild" }), false);
  assert.equal(isTutorialEvent(null), false);
});

test("การ์ดคำแนะนำเปิดเมื่อขั้นเปลี่ยนเท่านั้น ไม่เปิดซ้ำเมื่อความคืบหน้าขยับหรือต่อใหม่ในขั้นเดิม", () => {
  const f = new TutorialFlow();
  assert.equal(f.update(ev("join-guild")).prompt, "join-guild");
  assert.equal(f.update(ev("join-guild")).prompt, undefined); // ต่อใหม่ส่งซ้ำ
  assert.equal(f.update(ev("hunt-slime", 0, 3)).prompt, "hunt-slime");
  assert.equal(f.update(ev("hunt-slime", 1, 3)).prompt, undefined);
  assert.equal(f.update(ev("collect-loot", 0, 1)).prompt, "collect-loot");
});

test("สวมดาบระหว่างเปิดกระเป๋า: การ์ดขั้นซื้อยารอจนปิดกระเป๋า (V109b)", () => {
  const f = new TutorialFlow();
  f.update(ev("equip-sword"));
  f.setBagOpen(true);
  assert.equal(f.update(ev("buy-potion")).prompt, undefined);
  assert.equal(f.setBagOpen(false).prompt, "buy-potion");
  assert.equal(f.setBagOpen(true).prompt, undefined);
  assert.equal(f.setBagOpen(false).prompt, undefined); // ไม่ค้างแสดงซ้ำ
});

test("ธงจบ A ขึ้นครั้งเดียวหลังส่งเควสในรอบนี้ · ส่ง done ซ้ำ (ต่อใหม่) ไม่ขึ้นอีก", () => {
  const f = new TutorialFlow();
  f.update(ev("report-guild"));
  assert.equal(f.update(ev("done", 0, 1, true)).flag, true);
  assert.equal(f.update(ev("done")).flag, false);
  assert.equal(f.update(ev("done", 0, 1, true)).flag, false);
  assert.equal(f.done, true);
  assert.equal(f.confirmStep(), undefined);
});

test("เข้าเกมใหม่ทีหลัง: done ไม่มี justFinished ไม่ขึ้นธง · มี justFinished (หลุดตอนส่งพอดีแล้วได้ข้อความแรก) ขึ้นธง", () => {
  const later = new TutorialFlow();
  assert.equal(later.update(ev("done")).flag, false);
  const fresh = new TutorialFlow();
  assert.equal(fresh.update(ev("done", 0, 1, true)).flag, true);
});

test("ธงรอกระเป๋าปิดก่อน (G10.2: แสดงหลังปิดกระเป๋า ไม่รบกวนระหว่างจัดของ)", () => {
  const f = new TutorialFlow();
  f.update(ev("report-guild"));
  f.setBagOpen(true);
  assert.equal(f.update(ev("done", 0, 1, true)).flag, false);
  assert.equal(f.flagPending, true); // กล่องภารกิจเดิมยังซ่อนระหว่างรอ
  assert.equal(f.setBagOpen(false).flag, true);
  assert.equal(f.flagPending, false);
  assert.equal(f.setBagOpen(true).flag, false);
  assert.equal(f.setBagOpen(false).flag, false);
});

test("ยืนยันได้เฉพาะขั้นสมัครสมาชิกและส่งเควส", () => {
  const f = new TutorialFlow();
  const steps: Array<[TutorialStepId, string | undefined]> = [
    ["join-guild", "join-guild"],
    ["equip-sword", undefined],
    ["sell-loot", undefined],
    ["report-guild", "report-guild"],
  ];
  for (const [s, want] of steps) {
    f.update(ev(s));
    assert.equal(f.confirmStep(), want, s);
  }
});

test("ภาพที่หน้าจอใช้มีในเกมแล้ว ตรงกับต้นฉบับ (ภาพผู้พูด V81 ตรากิลด์ V71)", () => {
  const sha = (p: string) => createHash("sha256").update(readFileSync(new URL(p, import.meta.url))).digest("hex");
  const pairs: Array<[string, string]> = [
    ["../public/art/v81/npc/portraits/guild-clerk.webp", "../../../art/final/npc-lite-v81/portraits/guild-clerk.webp"],
    ["../public/art/v81/npc/portraits/merchant.webp", "../../../art/final/npc-lite-v81/portraits/merchant.webp"],
    ["../public/art/v71/quest/guild-crest.png", "../../../art/final/quest-ui-v71/guild-crest.png"],
  ];
  for (const [game, src] of pairs) assert.equal(sha(game), sha(src), game);
});

test("V109c หัวตัวติดตามตามกลุ่มขั้น", () => {
  assert.equal(trackerView(ev("join-guild"))?.heading, "ก้าวแรกของนักผจญภัย");
  assert.equal(trackerView(ev("buy-potion"))?.heading, "เตรียมออกล่า");
  assert.equal(trackerView(ev("hunt-slime", 4, 9))?.heading, "การล่าครั้งแรก");
  assert.equal(trackerView(ev("sell-loot"))?.heading, "กลับหมู่บ้าน");
  assert.equal(trackerView(ev("report-guild"))?.heading, "รายงานผลการล่า");
  for (const s of TUTORIAL_ORDER) assert.ok(TUTORIAL_HEADING[s], s);
});

test("V109c เครื่องหมายเหนือหัว: ! ที่ NPC เป้าหมาย · ? ตอนส่งเควส · ไม่มีเมื่อเป้าหมายไม่ใช่ NPC หรือจบแล้ว", () => {
  assert.deepEqual(questMark(ev("join-guild")), { npcId: "guild-clerk", kind: "accept" });
  assert.deepEqual(questMark(ev("report-guild")), { npcId: "guild-clerk", kind: "report" });
  assert.deepEqual(questMark({ ...ev("buy-potion"), target: { kind: "npc", mapId: "town-01", npcId: "potion-seller" } }), { npcId: "potion-seller", kind: "accept" });
  assert.equal(questMark(ev("equip-sword")), undefined);
  assert.equal(questMark({ ...ev("hunt-slime", 0, 9), target: { kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" } }), undefined);
  assert.equal(questMark(ev("done")), undefined);
  assert.equal(questMark(undefined), undefined);
});

test("ป้ายชื่อ: ชื่อ G8.20 ยังไม่อนุมัติ จึงแสดงบทบาทอย่างเดียว · มีชื่อในตารางแล้ว = ชื่อ · บทบาท", () => {
  assert.equal(Object.keys(NPC_NAMES).length, 0);
  assert.equal(plateLabel("guild-clerk", "เจ้าหน้าที่กิลด์"), "เจ้าหน้าที่กิลด์");
  (NPC_NAMES as Record<string, string>)["guild-clerk"] = "ทดสอบ";
  try {
    assert.equal(plateLabel("guild-clerk", "เจ้าหน้าที่กิลด์"), "ทดสอบ · เจ้าหน้าที่กิลด์");
  } finally {
    delete (NPC_NAMES as Record<string, string>)["guild-clerk"];
  }
});

test("ทีม ก passed: ใช้ตัวเลขเซิร์ฟเวอร์ (ขายเกินเป้าได้) · ล่าครบพร้อมเยลลี่ 2 บรรทัด · ส่งเควสไม่ขึ้น ✓ · มี passed ว่าง = ไม่เดาเอง", () => {
  const f = new TutorialFlow();
  f.update(ev("hunt-slime", 2, 3));
  const both = f.update({ ...ev("return-town"), passed: [{ step: "hunt-slime", progress: 3, goal: 3 }, { step: "collect-loot", progress: 1, goal: 1 }] });
  assert.deepEqual(both.completed?.map((p) => `${p.step} ${p.progress}/${p.goal}`), ["hunt-slime 3/3", "collect-loot 1/1"]);
  const sold = f.update({ ...ev("report-guild"), passed: [{ step: "sell-loot", progress: 3, goal: 1 }] });
  assert.deepEqual(sold.completed?.map((p) => `${p.progress}/${p.goal}`), ["3/1"]);
  const end = f.update({ ...ev("done", 0, 0, true), passed: [{ step: "report-guild", progress: 1, goal: 1 }] });
  assert.equal(end.completed, undefined);
  assert.equal(end.flag, true);
  const g = new TutorialFlow();
  g.update(ev("buy-potion"));
  assert.equal(g.update({ ...ev("go-field"), passed: [] }).completed, undefined);
  // รูปผิดตัดทิ้ง
  const h = new TutorialFlow();
  h.update(ev("buy-potion"));
  const bad = h.update({ ...ev("go-field"), passed: [{ step: "nope" as TutorialStepId, progress: 1, goal: 1 }, { step: "buy-potion", progress: Number.NaN, goal: 1 }] });
  assert.equal(bad.completed, undefined);
});

test("V109c ✓ ขั้นที่ผ่าน n/n: ขึ้นเมื่อขั้นเปลี่ยนในรอบนี้ ใช้เป้าหมายของขั้นเก่า · ไม่ขึ้นตอนเข้าเกมครั้งแรกหรือหลังส่งเควส", () => {
  const f = new TutorialFlow();
  assert.equal(f.update(ev("hunt-slime", 8, 9)).completed, undefined);
  assert.equal(f.update(ev("hunt-slime", 9, 9)).completed, undefined);
  assert.deepEqual(f.update(ev("collect-loot", 0, 1)).completed, [{ step: "hunt-slime", title: TUTORIAL_TEXT["hunt-slime"].title, progress: 9, goal: 9 }]);
  assert.equal(f.update(ev("collect-loot", 0, 1)).completed, undefined);
  const g = new TutorialFlow();
  g.update(ev("report-guild"));
  const end = g.update(ev("done", 0, 0, true));
  assert.equal(end.completed, undefined);
  assert.equal(end.flag, true);
});
