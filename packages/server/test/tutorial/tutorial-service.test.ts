// (G10.2 แชมป์ 16 ธ.ค. 2026) บริการบทสอนต่อกัน 9 ขั้นบน SQLite จริง (ไม่ผ่านห้อง)
// ลำดับเคร่ง · รางวัลครั้งเดียวในรายการเดียวกับการเลื่อนขั้น · ตัวนับล่ากันซ้ำด้วย key · ตัวนับครบแต่ขั้นค้างแล้วซ่อมเอง
// · กระเป๋าเต็มไม่เลื่อนขั้น · พร้อมกันหลายคำขอได้รางวัลครั้งเดียว · ปิดเปิดเซิร์ฟเวอร์แล้วขั้นเดิม · ตัวเลขทั้งหมด ค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import {
  TUTORIAL_QUEST_ID,
  TUTORIAL_REWARDS,
  TUTORIAL_SLIME_COUNT,
  TUTORIAL_STEPS,
  tutorialCounterId,
  type TutorialFact,
  type TutorialStepId,
} from "@upclass/shared/data/tutorial.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import type { TutorialService } from "../../src/tutorial/tutorial-service.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const kill = (key: string, typeId = SLIME_LEAF.typeId): TutorialFact => ({ kind: "kill", typeId, key });
const JOIN: TutorialFact = { kind: "confirm", step: "join-guild" };
const REPORT: TutorialFact = { kind: "confirm", step: "report-guild" };
const coinsOf = (bag: { itemTypeId: string; qty: number }[]) => bag.filter((s) => s.itemTypeId === ITEM.coin).reduce((n, s) => n + s.qty, 0);
const qtyOf = (bag: { itemTypeId: string; qty: number }[], id: string) => bag.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);

/** ข้อเท็จจริงที่ทำให้แต่ละขั้นผ่าน */
const PASS: Record<TutorialStepId, TutorialFact[]> = {
  "join-guild": [JOIN],
  "equip-sword": [{ kind: "equip", itemTypeId: ITEM.travelerSword }],
  "buy-potion": [{ kind: "buy", itemTypeId: ITEM.hpPotionS, qty: 1 }],
  "go-field": [{ kind: "enter-map", mapId: FIRST_MAP.id }],
  "hunt-slime": Array.from({ length: TUTORIAL_SLIME_COUNT }, (_, i) => kill(`walk-${i}`)),
  "collect-loot": [{ kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "walk-drop" }],
  "return-town": [{ kind: "enter-map", mapId: TOWN_MAP_ID }],
  "sell-loot": [{ kind: "sell", qty: 1 }],
  "report-guild": [REPORT],
};

/** ทำตั้งแต่ขั้นแรกจนถึงก่อนขั้น stepId */
async function walkTo(tutorial: TutorialService, playerId: string, stepId: TutorialStepId) {
  for (const step of TUTORIAL_STEPS) {
    if (step.id === stepId) return;
    for (const f of PASS[step.id]) await tutorial.apply(playerId, f);
  }
}

test("9 ขั้นตาม V109b / G10-c1 · ขั้นแรกสมัคร จุดหมายเจ้าหน้าที่กิลด์ · ทำก่อนถึงขั้นไม่นับ", async (t) => {
  assert.deepEqual(TUTORIAL_STEPS.map((s) => s.id), [
    "join-guild", "equip-sword", "buy-potion", "go-field", "hunt-slime", "collect-loot", "return-town", "sell-loot", "report-guild",
  ]);
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-order", "A");
  assert.deepEqual(await tutorial.view(playerId), {
    step: "join-guild",
    stepIndex: 0,
    totalSteps: 9,
    progress: 0,
    goal: 1,
    target: { kind: "npc", mapId: TOWN_MAP_ID, npcId: "guild-clerk", x: 4055, y: 1206 },
  });
  const early: TutorialFact[] = [
    { kind: "buy", itemTypeId: ITEM.hpPotionS, qty: 1 }, kill("early"), { kind: "sell", qty: 1 }, REPORT,
    { kind: "enter-map", mapId: FIRST_MAP.id }, { kind: "enter-map", mapId: TOWN_MAP_ID }, { kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "d" },
  ];
  for (const f of early) assert.deepEqual(await tutorial.apply(playerId, f), { kind: "none" }, `ยังไม่ถึงขั้น: ${f.kind}`);
  assert.equal((await tutorial.view(playerId)).stepIndex, 0);
  assert.deepEqual(await save.getInventory(playerId), [], "ไม่มีของหรือเงินจากการทำผิดลำดับ");
});

test("สมัคร: ได้ดาบนักเดินทาง 1 และเงิน 12 ครั้งเดียว · ยืนยันซ้ำไม่ได้ซ้ำ · ขั้นถัดไปนับเฉพาะของที่ถูก", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-join", "A");
  const r = await tutorial.apply(playerId, JOIN);
  assert.ok(r.kind === "advanced" && r.granted && !r.completedNow);
  assert.deepEqual(TUTORIAL_REWARDS["join-guild"], { coins: 12, items: [{ itemTypeId: ITEM.travelerSword, qty: 1 }] });
  for (let i = 0; i < 3; i++) assert.deepEqual(await tutorial.apply(playerId, JOIN), { kind: "none" }, "สมัครซ้ำ");
  const bag = await save.getInventory(playerId);
  assert.deepEqual([coinsOf(bag), qtyOf(bag, ITEM.travelerSword)], [12, 1], "ได้ครั้งเดียว");
  const v = await tutorial.view(playerId);
  assert.deepEqual([v.stepIndex, v.step, v.target], [1, "equip-sword", { kind: "bag", itemTypeId: ITEM.travelerSword }]);
  // สวมของอื่นไม่นับ
  assert.deepEqual(await tutorial.apply(playerId, { kind: "equip", itemTypeId: ITEM.travelerShield }), { kind: "none" });
  assert.equal((await tutorial.apply(playerId, { kind: "equip", itemTypeId: ITEM.travelerSword })).kind, "advanced");
  // ซื้อของที่ไม่ใช่ยาไม่นับ
  assert.deepEqual(await tutorial.apply(playerId, { kind: "buy", itemTypeId: ITEM.travelerShield, qty: 1 }), { kind: "none" });
  assert.equal((await tutorial.apply(playerId, { kind: "buy", itemTypeId: ITEM.hpPotionS, qty: 1 })).kind, "advanced");
  const gate = await tutorial.view(playerId);
  assert.deepEqual([gate.step, gate.target], ["go-field", { kind: "gate", mapId: TOWN_MAP_ID, toMapId: FIRST_MAP.id, linkId: "meadow-gate", x: 6060, y: 550 }]);
  // อยู่เมืองแล้วเข้าเมืองซ้ำไม่นับ · เข้าทุ่งนับ
  assert.deepEqual(await tutorial.apply(playerId, { kind: "enter-map", mapId: TOWN_MAP_ID }), { kind: "none" });
  assert.equal((await tutorial.apply(playerId, { kind: "enter-map", mapId: FIRST_MAP.id })).kind, "advanced");
});

test("ล่าสไลม์ 3: นับต่อมอนหนึ่งตัว (key เดิมไม่นับซ้ำ) · ชนิดอื่นไม่นับ · เก็บได้เฉพาะเยลลี่ · กลับเมืองผ่านประตูทุ่ง", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-hunt", "A");
  await walkTo(tutorial, playerId, "hunt-slime");
  const v0 = await tutorial.view(playerId);
  assert.deepEqual([v0.step, v0.progress, v0.goal, v0.target], ["hunt-slime", 0, 3, { kind: "monster", mapId: FIRST_MAP.id, typeId: SLIME_LEAF.typeId }]);
  assert.deepEqual(await tutorial.apply(playerId, kill("bun-1", "bun.sprout")), { kind: "none" }, "กระต่ายไม่นับ");
  const a = await tutorial.apply(playerId, kill("s1"));
  assert.ok(a.kind === "counted" && a.view.progress === 1);
  assert.deepEqual(await tutorial.apply(playerId, kill("s1")), { kind: "none" }, "ตัวเดิมไม่นับซ้ำ");
  assert.ok((await tutorial.apply(playerId, kill("s2"))).kind === "counted");
  const c = await tutorial.apply(playerId, kill("s3"));
  assert.ok(c.kind === "advanced" && !c.granted);
  const loot = await tutorial.view(playerId);
  assert.deepEqual([loot.step, loot.progress, loot.goal, loot.target], ["collect-loot", 0, 1, { kind: "drops", mapId: FIRST_MAP.id, itemTypeId: ITEM.slimeJelly }]);
  assert.deepEqual(await tutorial.apply(playerId, kill("s4")), { kind: "none" }, "ล่าเกินไม่มีผล");
  assert.deepEqual(await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.coin, key: "c" }), { kind: "none" }, "เก็บของอื่นไม่นับ");
  assert.equal((await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "j" })).kind, "advanced");
  const back = await tutorial.view(playerId);
  assert.deepEqual([back.step, back.target], ["return-town", { kind: "gate", mapId: FIRST_MAP.id, toMapId: TOWN_MAP_ID, linkId: "town-gate", x: 6620, y: 560 }]);
  assert.deepEqual(await tutorial.apply(playerId, { kind: "sell", qty: 1 }), { kind: "none" }, "ขายก่อนกลับเมืองไม่นับ");
  assert.equal((await tutorial.apply(playerId, { kind: "enter-map", mapId: TOWN_MAP_ID })).kind, "advanced");
  assert.equal((await tutorial.view(playerId)).step, "sell-loot");
});

test("ตัวนับล่าครบแต่ขั้นหลักยังไม่เลื่อน (ปิดเซิร์ฟเวอร์กลางทาง): สไลม์ตัวถัดไปเลื่อนขั้นให้ ไม่ค้าง", async (t) => {
  const { save, world, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-heal", "A");
  await walkTo(tutorial, playerId, "hunt-slime");
  for (const k of ["x1", "x2", "x3"]) await world.advanceQuest({ playerId, questId: tutorialCounterId("hunt-slime"), eventId: k, goal: 3 });
  assert.equal((await tutorial.view(playerId)).step, "hunt-slime");
  assert.equal((await tutorial.apply(playerId, kill("x4"))).kind, "advanced");
  assert.equal((await tutorial.view(playerId)).step, "collect-loot");
});

test("ครบทุกขั้น: ส่งเควส = จบ completedNow · step done จุดหมาย null · หลังจบไม่มีอะไรนับอีก", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-finish", "A");
  await walkTo(tutorial, playerId, "report-guild");
  assert.equal((await tutorial.view(playerId)).step, "report-guild");
  const r = await tutorial.apply(playerId, REPORT);
  assert.ok(r.kind === "advanced" && r.completedNow && !r.granted);
  assert.deepEqual(await tutorial.view(playerId), { step: "done", stepIndex: 9, totalSteps: 9, progress: 0, goal: 0, target: null });
  for (const f of [REPORT, JOIN, kill("after")]) assert.deepEqual(await tutorial.apply(playerId, f), { kind: "none" });
  assert.equal(qtyOf(await save.getInventory(playerId), ITEM.travelerSword), 1, "ดาบยังเป็นชิ้นเดียว");
});

test("กระเป๋าเต็มตอนสมัคร: bag-full ไม่เลื่อนขั้น ไม่ได้เงินครึ่งทาง · มีที่แล้วสมัครใหม่ได้ของครบครั้งเดียว", async (t) => {
  const services = memorySaves(t, { loot: { maxBagStacks: 1 } });
  const { save, tutorial, loot } = services;
  const { playerId } = await save.loadOrCreatePlayer("tut-full", "A");
  const [drop] = loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  assert.equal((await loot.pickup({ requestId: "fill", playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 })).ok, true);
  assert.deepEqual(await tutorial.apply(playerId, JOIN), { kind: "bag-full" });
  assert.equal((await tutorial.view(playerId)).stepIndex, 0, "ไม่เลื่อนขั้น");
  assert.equal(coinsOf(await save.getInventory(playerId)), 0, "ไม่ได้เงินครึ่งทาง");
  const sold = await services.shop.sell({ requestId: "make-room", playerId, npcId: "town-buyer", itemTypeId: ITEM.slimeJelly, qty: 1 });
  assert.equal(typeof sold, "object", "ขายเยลลี่ทิ้งให้มีที่");
  assert.equal((await tutorial.apply(playerId, JOIN)).kind, "advanced");
  const bag = await save.getInventory(playerId);
  assert.equal(qtyOf(bag, ITEM.travelerSword), 1);
  assert.ok(coinsOf(bag) >= 12);
});

test("สมัครพร้อมกัน 5 คำขอ (สองหน้าต่าง/กดรัว): เลื่อนขั้นครั้งเดียว ได้ดาบ 1 เงิน 12 · ล่าตัวเดียวกันพร้อมกันนับ 1", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-race", "A");
  const results = await Promise.all(Array.from({ length: 5 }, () => tutorial.apply(playerId, JOIN)));
  assert.equal(results.filter((r) => r.kind === "advanced").length, 1, "เลื่อนขั้นครั้งเดียว");
  const bag = await save.getInventory(playerId);
  assert.deepEqual([qtyOf(bag, ITEM.travelerSword), coinsOf(bag)], [1, 12]);
  assert.equal((await tutorial.view(playerId)).stepIndex, 1);

  await walkTo(tutorial, playerId, "hunt-slime");
  const same = await Promise.all(Array.from({ length: 4 }, () => tutorial.apply(playerId, kill("same-slime"))));
  assert.equal(same.filter((r) => r.kind === "counted").length, 1);
  assert.equal((await tutorial.view(playerId)).progress, 1);
});

test("บันทึกถาวร: ปิดเปิดเซิร์ฟเวอร์แล้วขั้นและตัวนับเดิม ไม่ได้รางวัลซ้ำ · ใช้ตารางภารกิจเดิม", async (t) => {
  const saves = tempSaves(t);
  const first = saves.open();
  const { playerId } = await first.save.loadOrCreatePlayer("tut-restart", "A");
  await walkTo(first.tutorial, playerId, "hunt-slime");
  await first.tutorial.apply(playerId, kill("r1"));
  const before = await first.tutorial.view(playerId);
  await first.save.close();

  const second = saves.open();
  assert.deepEqual(await second.tutorial.view(playerId), before, "ขั้นล่า 1/3 เหมือนเดิม");
  assert.deepEqual(await second.tutorial.apply(playerId, JOIN), { kind: "none" });
  assert.deepEqual(await second.tutorial.apply(playerId, kill("r1")), { kind: "none" }, "ตัวเดิมหลังเปิดใหม่ไม่นับซ้ำ");
  assert.equal(qtyOf(await second.save.getInventory(playerId), ITEM.travelerSword), 1);
  const quests = await second.world.getQuests(playerId);
  assert.deepEqual(
    quests.filter((q) => q.questId.startsWith(TUTORIAL_QUEST_ID)).map((q) => [q.questId, q.progress, q.goal]),
    [[TUTORIAL_QUEST_ID, 4, 9], [tutorialCounterId("hunt-slime"), 1, 3]],
    "ขั้นหลัก 4/9 ตัวนับย่อย 1/3",
  );
});

test("V109c: เก็บเยลลี่ระหว่างล่า = ล่าครบแล้วผ่านขั้นเก็บของทันที · passed บอกยอด ล่า 3/3 เก็บ 1/1 · ของซ้ำ/ของอื่นไม่นับ", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-early-loot", "A");
  await walkTo(tutorial, playerId, "hunt-slime");
  await tutorial.apply(playerId, kill("e1"));
  assert.deepEqual(await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.coin, key: "coin" }), { kind: "none" });
  assert.deepEqual(await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "j1" }), { kind: "none" }, "นับล่วงหน้า ไม่เปลี่ยนสิ่งที่แสดง");
  assert.deepEqual(await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "j1" }), { kind: "none" });
  const during = await tutorial.view(playerId);
  assert.deepEqual([during.step, during.progress, during.goal], ["hunt-slime", 1, 3], "ระหว่างล่ายังแสดงยอดล่า");
  await tutorial.apply(playerId, kill("e2"));
  const r = await tutorial.apply(playerId, kill("e3"));
  assert.ok(r.kind === "advanced");
  assert.deepEqual(r.passed, [{ step: "hunt-slime", progress: 3, goal: 3 }, { step: "collect-loot", progress: 1, goal: 1 }]);
  assert.equal(r.view.step, "return-town", "ข้ามขั้นเก็บของ ชี้ประตูกลับเมืองทันที");
});

test("V109c: ล่าครบโดยยังไม่มีเยลลี่ = ขั้นเก็บของ 0/1 รอเก็บ · เก็บแล้ว passed เก็บ 1/1 · ซื้อ/ขาย passed เป็นจำนวนชิ้น", async (t) => {
  const { save, tutorial } = memorySaves(t);
  const { playerId } = await save.loadOrCreatePlayer("tut-late-loot", "A");
  await walkTo(tutorial, playerId, "buy-potion");
  const bought = await tutorial.apply(playerId, { kind: "buy", itemTypeId: ITEM.hpPotionS, qty: 2 });
  assert.ok(bought.kind === "advanced");
  assert.deepEqual(bought.passed, [{ step: "buy-potion", progress: 2, goal: 1 }]);
  await walkTo(tutorial, playerId, "hunt-slime");
  for (const k of ["l1", "l2"]) await tutorial.apply(playerId, kill(k));
  const hunted = await tutorial.apply(playerId, kill("l3"));
  assert.ok(hunted.kind === "advanced");
  assert.deepEqual(hunted.passed, [{ step: "hunt-slime", progress: 3, goal: 3 }]);
  assert.deepEqual([hunted.view.step, hunted.view.progress, hunted.view.goal], ["collect-loot", 0, 1]);
  const picked = await tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.slimeJelly, key: "late" });
  assert.ok(picked.kind === "advanced");
  assert.deepEqual(picked.passed, [{ step: "collect-loot", progress: 1, goal: 1 }]);
  await tutorial.apply(playerId, { kind: "enter-map", mapId: TOWN_MAP_ID });
  const sold = await tutorial.apply(playerId, { kind: "sell", qty: 3 });
  assert.ok(sold.kind === "advanced");
  assert.deepEqual(sold.passed, [{ step: "sell-loot", progress: 3, goal: 1 }], "ขาย 3 ชิ้น");
});
