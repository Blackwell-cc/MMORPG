// (แชมป์ G10.12) บทสอน V109b ฝั่งหน้าจอ: ลำดับขั้น ตัวติดตาม การ์ดคำแนะนำ และธงจบ A ครั้งเดียว
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { CONFIRM_LABEL, FLAG_RECENT_MS, isTutorialEvent, trackerView, TUTORIAL_ORDER, TUTORIAL_TEXT, tutorialTarget, TutorialFlow } from "../src/logic/tutorial.ts";
import type { TutorialEvent, TutorialStepId } from "../src/net/tutorial-protocol.ts";

const ev = (step: TutorialEvent["step"], progress = 0, goal = 1, finishedAt = 0): TutorialEvent => ({ step, progress, goal, finishedAt });

test("ลำดับ 9 ขั้นตาม G10-c1: สมัครกิลด์ → สวมดาบ → ซื้อยา → ออกทุ่ง → ล่า → เก็บ → กลับเมือง → ขาย → ส่งเควส", () => {
  assert.deepEqual(TUTORIAL_ORDER, ["join-guild", "equip-sword", "buy-potion", "go-field", "hunt-slime", "collect-loot", "return-town", "sell-loot", "report-guild"]);
  for (const s of TUTORIAL_ORDER) {
    const t = TUTORIAL_TEXT[s];
    assert.ok(t.title && t.place && t.say && t.hint, s);
  }
  // ยืนยันกับเจ้าหน้าที่ได้แค่สองขั้น
  assert.deepEqual(Object.keys(CONFIRM_LABEL).sort(), ["join-guild", "report-guild"]);
});

test("จุดหมายนำทางใช้รหัสเดิม: เจ้าหน้าที่กิลด์ แม่ค้าน้ำยา ร้านรับซื้อ ประตู และสไลม์ · ขั้นสวมดาบกับเก็บของไม่มีจุดหมาย", () => {
  assert.deepEqual(tutorialTarget("join-guild"), { kind: "npc", mapId: "town-01", npcId: "guild-clerk" });
  assert.equal(tutorialTarget("buy-potion")?.kind, "npc");
  assert.equal((tutorialTarget("sell-loot") as { npcId: string }).npcId, "town-buyer");
  assert.equal(tutorialTarget("go-field")?.kind, "gate");
  assert.equal((tutorialTarget("hunt-slime") as { typeId: string }).typeId, "slime.leaf");
  assert.equal(tutorialTarget("equip-sword"), undefined);
  assert.equal(tutorialTarget("collect-loot"), undefined);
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
  assert.equal(trackerView(ev("done")), undefined);
  assert.equal(trackerView(undefined), undefined);
});

test("ข้อความรูปผิดไม่รับ", () => {
  assert.equal(isTutorialEvent(ev("join-guild")), true);
  assert.equal(isTutorialEvent(ev("done", 0, 1, 5)), true);
  assert.equal(isTutorialEvent({ step: "dance", progress: 0, goal: 1, finishedAt: 0 }), false);
  assert.equal(isTutorialEvent({ step: "join-guild" }), false);
  assert.equal(isTutorialEvent(null), false);
});

test("การ์ดคำแนะนำเปิดเมื่อขั้นเปลี่ยนเท่านั้น ไม่เปิดซ้ำเมื่อความคืบหน้าขยับหรือต่อใหม่ในขั้นเดิม", () => {
  const f = new TutorialFlow();
  assert.equal(f.update(ev("join-guild"), 0).prompt, "join-guild");
  assert.equal(f.update(ev("join-guild"), 0).prompt, undefined); // ต่อใหม่ส่งซ้ำ
  assert.equal(f.update(ev("hunt-slime", 0, 3), 0).prompt, "hunt-slime");
  assert.equal(f.update(ev("hunt-slime", 1, 3), 0).prompt, undefined);
  assert.equal(f.update(ev("collect-loot", 0, 3), 0).prompt, "collect-loot");
});

test("สวมดาบระหว่างเปิดกระเป๋า: การ์ดขั้นซื้อยารอจนปิดกระเป๋า (V109b)", () => {
  const f = new TutorialFlow();
  f.update(ev("equip-sword"), 0);
  f.setBagOpen(true);
  assert.equal(f.update(ev("buy-potion"), 0).prompt, undefined);
  assert.equal(f.setBagOpen(false).prompt, "buy-potion");
  assert.equal(f.setBagOpen(true).prompt, undefined);
  assert.equal(f.setBagOpen(false).prompt, undefined); // ไม่ค้างแสดงซ้ำ
});

test("ธงจบ A ขึ้นครั้งเดียวหลังส่งเควสในรอบนี้ · ส่ง done ซ้ำ (ต่อใหม่) ไม่ขึ้นอีก", () => {
  const f = new TutorialFlow();
  f.update(ev("report-guild"), 1000);
  assert.equal(f.update(ev("done", 0, 1, 1000), 1100).flag, true);
  assert.equal(f.update(ev("done", 0, 1, 1000), 1200).flag, false);
  assert.equal(f.done, true);
  assert.equal(f.confirmStep(), undefined);
});

test("เข้าเกมใหม่ทีหลัง: done เก่าไม่ขึ้นธง · done ที่เพิ่งจบไม่เกิน 15 วินาที (หลุดตอนส่ง) ขึ้นธง", () => {
  const old = new TutorialFlow();
  assert.equal(old.update(ev("done", 0, 1, 1000), 1000 + FLAG_RECENT_MS + 1).flag, false);
  const fresh = new TutorialFlow();
  assert.equal(fresh.update(ev("done", 0, 1, 1000), 1000 + FLAG_RECENT_MS - 1).flag, true);
  assert.equal(fresh.update(ev("done", 0, 1, 1000), 1000 + 50).flag, false);
});

test("ธงรอกระเป๋าปิดก่อน (G10.2: แสดงหลังปิดกระเป๋า ไม่รบกวนระหว่างจัดของ)", () => {
  const f = new TutorialFlow();
  f.update(ev("report-guild"), 0);
  f.setBagOpen(true);
  assert.equal(f.update(ev("done", 0, 1, 10), 20).flag, false);
  assert.equal(f.setBagOpen(false).flag, true);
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
    f.update(ev(s), 0);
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
