// (G10.2 แชมป์ 16 ธ.ค. 2026) บริการบทสอนตาม coord/quest-flow-v110.md บน SQLite จริง (ไม่ผ่านห้อง)
// งานปัจจุบันคำนวณจากยอดที่ยืนยันแล้ว · คุยไม่ใช่สมัคร · ของเริ่มต้นครั้งเดียว · ยอดซื้อสะสมแม้ดื่ม · เก็บของระหว่างล่าได้ · ยอดขายไม่ย้อน
// · ส่งเควสครั้งแรกเท่านั้นที่จบ · ปิดเปิดเซิร์ฟเวอร์ก่อน/หลังทุกหลักชัยยอดไม่ซ้ำ · ตัวเลขทั้งหมด ค่าทดลอง ยังไม่อนุมัติ
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_MAP } from "@upclass/shared";
import { ITEM } from "@upclass/shared/data/items.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import {
  TUTORIAL_GOALS,
  TUTORIAL_QUEST_ID,
  TUTORIAL_REWARD,
  TUTORIAL_STEPS,
  tutorialCounterId,
  tutorialObjective,
  type TutorialFact,
  type TutorialState,
} from "@upclass/shared/data/tutorial.ts";
import { TOWN_MAP_ID } from "@upclass/shared/data/world.ts";
import type { DurableServices } from "../../src/persistence/index.ts";
import { memorySaves, tempSaves } from "../persistence/temp-save.ts";

const TOWN = TOWN_MAP_ID;
const FIELD: string = FIRST_MAP.id;
const JOIN: TutorialFact = { kind: "confirm", step: "join-guild" };
const REPORT: TutorialFact = { kind: "confirm", step: "report-guild" };
const EQUIP: TutorialFact = { kind: "equip", itemTypeId: ITEM.travelerSword };
const kill = (key: string, typeId = SLIME_LEAF.typeId): TutorialFact => ({ kind: "kill", typeId, key });
const buy = (key: string, qty = 1, itemTypeId: string = ITEM.hpPotionS): TutorialFact => ({ kind: "buy", itemTypeId, qty, key });
const qtyOf = (bag: { itemTypeId: string; qty: number }[], id: string) => bag.filter((s) => s.itemTypeId === id).reduce((n, s) => n + s.qty, 0);

async function player(s: DurableServices, key: string) {
  return (await s.save.loadOrCreatePlayer(key, "A")).playerId;
}
/** เยลลี่ตกจริงแล้วเก็บเข้ากระเป๋าจริง แล้วแจ้งบทสอนเหมือนห้องทุ่ง */
async function pickJelly(s: DurableServices, playerId: string, key: string, mapId = FIELD) {
  const [drop] = s.loot.spawnDrops({ monsterId: key, x: 0, y: 0, topDamagePlayerId: playerId, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  const r = await s.loot.pickup({ requestId: `pick-${key}`, playerId, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 });
  assert.equal(r.ok, true, `เก็บเยลลี่ ${key}`);
  return s.tutorial.apply(playerId, { kind: "pickup", itemTypeId: ITEM.slimeJelly, qty: 1, key: drop!.dropId }, mapId);
}
/** ขายเยลลี่จริงที่ร้านรับซื้อ แล้วแจ้งบทสอนเหมือนห้องเมือง */
async function sellJelly(s: DurableServices, playerId: string, requestId: string, qty = 1) {
  const sold = await s.shop.sell({ requestId, playerId, npcId: "town-buyer", itemTypeId: ITEM.slimeJelly, qty });
  assert.equal(typeof sold, "object", `ขาย ${requestId}: ${String(sold)}`);
  return s.tutorial.apply(playerId, { kind: "sell", itemTypeId: ITEM.slimeJelly, qty, key: requestId }, TOWN);
}
const stepAt = async (s: DurableServices, playerId: string, mapId: string) => {
  const v = await s.tutorial.view(playerId, mapId);
  return [v.step, v.progress, v.goal] as const;
};

test("ตรรกะงานปัจจุบันเหมือน coord/quest-flow-v110/objective.mjs: ลำดับหลักชัย · งานเมืองตอนอยู่ทุ่ง = กลับเมือง · ขายบางส่วน/ดื่มยาไม่ย้อน", () => {
  const goals = { buy: 1, defeat: 9, sell: 1 };
  const start: TutorialState = { where: "town", accepted: false, equippedOnce: false, bought: 0, defeats: 0, available: 0, sold: 0, reported: false };
  let s = start;
  for (const [patch, expected] of [
    [{}, "join-guild"], [{ accepted: true }, "equip-sword"], [{ equippedOnce: true }, "buy-potion"],
    [{ bought: 1 }, "go-field"], [{ where: "field" }, "hunt-slime"], [{ defeats: 9 }, "collect-loot"],
    [{ available: 2 }, "return-town"], [{ where: "town" }, "sell-loot"], [{ sold: 1, available: 1 }, "report-guild"],
    [{ reported: true }, undefined],
  ] as const) {
    s = { ...s, ...patch };
    assert.equal(tutorialObjective(s, goals)?.step, expected);
  }
  const ready: TutorialState = { ...start, accepted: true, equippedOnce: true, bought: 1 };
  assert.deepEqual(tutorialObjective({ ...ready, where: "field", defeats: 4, available: 1 }, goals), { step: "hunt-slime", progress: 4, goal: 9 });
  assert.equal(tutorialObjective({ ...ready, defeats: 4, available: 1 }, goals)?.step, "go-field");
  assert.equal(tutorialObjective({ ...start, where: "field" }, goals)?.step, "return-town", "ยังไม่สมัครแต่อยู่ทุ่ง = กลับเมือง");
  assert.deepEqual(tutorialObjective({ ...ready, defeats: 12, sold: 1, available: 2 }, { ...goals, sell: 3 }), { step: "sell-loot", progress: 1, goal: 3 });
  assert.equal(tutorialObjective({ ...ready, defeats: 12, sold: 1, available: 0 }, goals)?.step, "report-guild", "ขายแล้วไม่ย้อนเป็นขาดของ");
  assert.deepEqual(TUTORIAL_STEPS, ["join-guild", "equip-sword", "buy-potion", "go-field", "hunt-slime", "collect-loot", "return-town", "sell-loot", "report-guild"]);
  assert.deepEqual(TUTORIAL_GOALS, { buy: 1, defeat: 3, sell: 1 }, "ค่าทดลองอยู่ตารางเดียว");
});

test("ก่อนสมัครไม่มีอะไรนับ · สมัคร = ยืนยันเท่านั้น ได้ดาบ 1 เงิน 12 ครั้งเดียว · สวมของอื่นไม่นับ", async (t) => {
  const s = memorySaves(t);
  const playerId = await player(s, "tut-accept");
  assert.deepEqual(await s.tutorial.view(playerId, TOWN), {
    step: "join-guild", stepIndex: 0, totalSteps: 9, progress: 0, goal: 1,
    target: { kind: "npc", mapId: TOWN, npcId: "guild-clerk", x: 4055, y: 1206 },
  });
  for (const f of [EQUIP, buy("early"), kill("early"), REPORT]) assert.deepEqual(await s.tutorial.apply(playerId, f, TOWN), { kind: "none" });
  assert.deepEqual(await s.save.getQuests(playerId), [], "ไม่มีแถวบทสอนก่อนสมัคร");
  const r = await s.tutorial.apply(playerId, JOIN, TOWN);
  assert.ok(r.kind === "advanced");
  assert.deepEqual([r.granted, r.passed, r.view.step], [true, [{ step: "join-guild", progress: 1, goal: 1 }], "equip-sword"]);
  assert.deepEqual(await s.tutorial.apply(playerId, JOIN, TOWN), { kind: "none" }, "สมัครซ้ำไม่ได้ของ");
  const bag = await s.save.getInventory(playerId);
  assert.equal(qtyOf(bag, ITEM.travelerSword), 1);
  assert.equal(qtyOf(bag, ITEM.coin), TUTORIAL_REWARD.coins);
  assert.deepEqual(await s.tutorial.apply(playerId, { kind: "equip", itemTypeId: ITEM.travelerShield }, TOWN), { kind: "none" });
  const equipped = await s.tutorial.apply(playerId, EQUIP, TOWN);
  assert.ok(equipped.kind === "advanced");
  assert.deepEqual([equipped.view.step, equipped.view.progress, equipped.view.goal], ["buy-potion", 0, 1]);
});

test("ยอดซื้อ: ยืนยันแล้วเท่านั้น ยาทุกชนิด requestId เดิมไม่นับซ้ำ · ยอดสะสมไม่ดูยาที่เหลือ · ซื้อก่อนสวมก็นับ", async (t) => {
  const s = memorySaves(t);
  const playerId = await player(s, "tut-buy");
  await s.tutorial.apply(playerId, JOIN, TOWN);
  assert.deepEqual(await s.tutorial.apply(playerId, buy("b1"), TOWN), { kind: "none" }, "ซื้อก่อนสวม: นับแต่ยังแสดงงานสวม");
  assert.deepEqual(await s.tutorial.apply(playerId, buy("b1"), TOWN), { kind: "none" });
  const eq = await s.tutorial.apply(playerId, EQUIP, TOWN);
  assert.ok(eq.kind === "advanced");
  assert.deepEqual(eq.passed, [{ step: "equip-sword", progress: 1, goal: 1 }, { step: "buy-potion", progress: 1, goal: 1 }], "สวมแล้วข้ามงานซื้อที่ทำไว้แล้ว");
  assert.equal(eq.view.step, "go-field");
  const q = (await s.save.getQuests(playerId)).find((x) => x.questId === tutorialCounterId("bought"))!;
  assert.equal(q.progress, 1, "ยอดซื้อสะสมในตารางภารกิจ (ไม่ดูยาที่เหลือในกระเป๋า)");
});

test("ล่า: นับเฉพาะสไลม์ใบไม้ที่ได้เครดิต (รหัสรางวัลเดิมไม่นับซ้ำ) · ล่าครบแล้วไม่มีเยลลี่ = เก็บ 0/1 · เก็บระหว่างล่า = ล่าครบแล้วกลับเมืองทันที", async (t) => {
  const s = memorySaves(t);
  const a = await player(s, "tut-hunt-a");
  const b = await player(s, "tut-hunt-b");
  for (const p of [a, b]) for (const f of [JOIN, EQUIP, buy(`b-${p}`)]) await s.tutorial.apply(p, f, TOWN);
  assert.deepEqual(await stepAt(s, a, FIELD), ["hunt-slime", 0, 3]);
  assert.deepEqual(await s.tutorial.apply(a, kill("other", "slime.rock"), FIELD), { kind: "none" });
  const one = await s.tutorial.apply(a, kill("k1"), FIELD);
  assert.ok(one.kind === "counted");
  assert.equal(one.view.progress, 1);
  assert.deepEqual(await s.tutorial.apply(a, kill("k1"), FIELD), { kind: "none" }, "รางวัลเดิมไม่นับซ้ำ");
  // a: ไม่เก็บระหว่างล่า
  await s.tutorial.apply(a, kill("k2"), FIELD);
  const huntedA = await s.tutorial.apply(a, kill("k3"), FIELD);
  assert.ok(huntedA.kind === "advanced");
  assert.deepEqual(huntedA.passed, [{ step: "hunt-slime", progress: 3, goal: 3 }]);
  assert.deepEqual([huntedA.view.step, huntedA.view.progress, huntedA.view.goal], ["collect-loot", 0, 1]);
  assert.deepEqual(await s.tutorial.apply(a, kill("k4"), FIELD), { kind: "none" }, "ล่าเกินไม่เปลี่ยนอะไร");
  const picked = await pickJelly(s, a, "a-late");
  assert.ok(picked.kind === "advanced");
  assert.deepEqual(picked.passed, [{ step: "collect-loot", progress: 1, goal: 1 }]);
  assert.equal(picked.view.step, "return-town");
  // b: เก็บเยลลี่ระหว่างล่า
  await s.tutorial.apply(b, kill("k1"), FIELD);
  assert.deepEqual(await pickJelly(s, b, "b-early"), { kind: "none" }, "เก็บระหว่างล่า ยังแสดงงานล่า");
  assert.deepEqual(await stepAt(s, b, FIELD), ["hunt-slime", 1, 3]);
  await s.tutorial.apply(b, kill("k2"), FIELD);
  const huntedB = await s.tutorial.apply(b, kill("k3"), FIELD);
  assert.ok(huntedB.kind === "advanced");
  assert.deepEqual(huntedB.passed, [{ step: "hunt-slime", progress: 3, goal: 3 }, { step: "collect-loot", progress: 1, goal: 1 }]);
  assert.equal(huntedB.view.step, "return-town");
  assert.deepEqual(await stepAt(s, b, TOWN), ["sell-loot", 0, 1], "ถึงเมือง = ขาย");
});

test("ของที่มีอยู่ = เยลลี่ที่เก็บระหว่างภารกิจและยังอยู่ในกระเป๋า · เยลลี่เก่าก่อนสมัครไม่นับ · ขายแล้วไม่ย้อนเป็นขาดของ · ขายของอื่นไม่นับ", async (t) => {
  const s = memorySaves(t);
  const p = await player(s, "tut-loot");
  await pickJelly(s, p, "before-join", TOWN);
  for (const f of [JOIN, EQUIP, buy("b"), kill("1"), kill("2"), kill("3")]) await s.tutorial.apply(p, f, FIELD);
  assert.deepEqual(await stepAt(s, p, FIELD), ["collect-loot", 0, 1], "เยลลี่ก่อนสมัครไม่นับ");
  await pickJelly(s, p, "during");
  assert.deepEqual(await stepAt(s, p, TOWN), ["sell-loot", 0, 1]);
  assert.deepEqual(await s.tutorial.apply(p, { kind: "sell", itemTypeId: ITEM.hpPotionS, qty: 1, key: "pot" }, TOWN), { kind: "none" });
  const sold = await sellJelly(s, p, "sell-1");
  assert.ok(sold.kind === "advanced");
  assert.deepEqual(sold.passed, [{ step: "sell-loot", progress: 1, goal: 1 }]);
  assert.equal(sold.view.step, "report-guild");
  assert.deepEqual(await sellJelly(s, p, "sell-2"), { kind: "none" }, "ขายเยลลี่ชิ้นที่เหลือ (ของเก่า) ไม่เปลี่ยน");
  assert.equal(qtyOf(await s.save.getInventory(p), ITEM.slimeJelly), 0);
  assert.deepEqual(await stepAt(s, p, TOWN), ["report-guild", 0, 1], "กระเป๋าว่างแล้วยังพร้อมส่ง ไม่ย้อนเป็นเก็บ");
  assert.deepEqual(await stepAt(s, p, FIELD), ["return-town", 0, 1]);
});

test("ส่งเควส: เฉพาะในเมืองเมื่อพร้อมส่ง · ครั้งแรกเท่านั้น completedNow · หลังจบไม่มีอะไรนับ", async (t) => {
  const s = memorySaves(t);
  const p = await player(s, "tut-report");
  for (const f of [JOIN, EQUIP, buy("b"), kill("1"), kill("2"), kill("3")]) await s.tutorial.apply(p, f, FIELD);
  assert.deepEqual(await s.tutorial.apply(p, REPORT, TOWN), { kind: "none" }, "ยังไม่ขาย ส่งไม่ได้");
  await pickJelly(s, p, "j");
  await sellJelly(s, p, "s");
  assert.deepEqual(await s.tutorial.apply(p, REPORT, FIELD), { kind: "none" }, "อยู่ทุ่ง ส่งไม่ได้");
  const done = await s.tutorial.apply(p, REPORT, TOWN);
  assert.ok(done.kind === "advanced");
  assert.deepEqual([done.completedNow, done.granted, done.passed], [true, true, [{ step: "report-guild", progress: 1, goal: 1 }]]);
  assert.deepEqual(done.view, { step: "done", stepIndex: 9, totalSteps: 9, progress: 0, goal: 0, target: null });
  for (const f of [REPORT, JOIN, EQUIP, buy("again"), kill("4")]) assert.deepEqual(await s.tutorial.apply(p, f, TOWN), { kind: "none" });
  const main = (await s.save.getQuests(p)).find((q) => q.questId === TUTORIAL_QUEST_ID)!;
  assert.deepEqual([main.progress, main.goal, main.completed], [3, 3, true]);
});

test("กระเป๋าเต็มตอนสมัคร: bag-full ไม่สมัคร ไม่ได้เงินครึ่งทาง · มีที่แล้วสมัครได้ของครบครั้งเดียว", async (t) => {
  const s = memorySaves(t, { loot: { maxBagStacks: 1 } });
  const p = await player(s, "tut-full");
  const [drop] = s.loot.spawnDrops({ monsterId: "m", x: 0, y: 0, topDamagePlayerId: p, now: 0, drops: [{ itemTypeId: ITEM.slimeJelly, qty: 1 }] });
  assert.equal((await s.loot.pickup({ requestId: "fill", playerId: p, playerX: 0, playerY: 0, dropId: drop!.dropId, now: 1 })).ok, true);
  assert.deepEqual(await s.tutorial.apply(p, JOIN, TOWN), { kind: "bag-full" });
  assert.equal((await s.tutorial.view(p, TOWN)).step, "join-guild");
  assert.equal(qtyOf(await s.save.getInventory(p), ITEM.coin), 0, "ไม่ได้เงินครึ่งทาง");
  await s.shop.sell({ requestId: "make-room", playerId: p, npcId: "town-buyer", itemTypeId: ITEM.slimeJelly, qty: 1 });
  assert.equal((await s.tutorial.apply(p, JOIN, TOWN)).kind, "advanced");
  assert.equal(qtyOf(await s.save.getInventory(p), ITEM.travelerSword), 1);
});

test("พร้อมกัน (สองหน้าต่าง/กดรัว): สมัคร 5 คำขอได้ของครั้งเดียว · ล่าตัวเดียวกันพร้อมกันนับ 1 · ส่ง 3 คำขอจบครั้งเดียว", async (t) => {
  const s = memorySaves(t);
  const p = await player(s, "tut-race");
  const joins = await Promise.all(Array.from({ length: 5 }, () => s.tutorial.apply(p, JOIN, TOWN)));
  assert.equal(joins.filter((r) => r.kind === "advanced").length, 1);
  const bag = await s.save.getInventory(p);
  assert.deepEqual([qtyOf(bag, ITEM.travelerSword), qtyOf(bag, ITEM.coin)], [1, 12]);
  for (const f of [EQUIP, buy("b")]) await s.tutorial.apply(p, f, TOWN);
  await Promise.all(Array.from({ length: 4 }, () => s.tutorial.apply(p, kill("same"), FIELD)));
  assert.deepEqual(await stepAt(s, p, FIELD), ["hunt-slime", 1, 3]);
  for (const k of ["2", "3"]) await s.tutorial.apply(p, kill(k), FIELD);
  await pickJelly(s, p, "j");
  await sellJelly(s, p, "s");
  const reports = await Promise.all(Array.from({ length: 3 }, () => s.tutorial.apply(p, REPORT, TOWN)));
  assert.equal(reports.filter((r) => r.kind === "advanced" && r.completedNow).length, 1, "จบครั้งเดียว");
});

test("ตรวจรับ V110: ปิดเปิดเซิร์ฟเวอร์ก่อนและหลังทุกหลักชัย (สมัคร ซื้อ ล่า เก็บ ขาย ส่ง) ส่งเหตุการณ์เดิมซ้ำแล้วยอดไม่ซ้ำ งานตรงเดิม", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const p = await player(s, "tut-restart");
  /** ปิดเปิด แล้วตรวจงานเดิม · ส่งข้อเท็จจริงที่ทำแล้วซ้ำ (ต่อใหม่แล้วเครื่องผู้เล่นส่งซ้ำ) ต้องไม่เปลี่ยนอะไร */
  const restart = async (mapId: string, expected: readonly [string, number, number], replay: TutorialFact[], label: string) => {
    const before = await stepAt(s, p, mapId);
    assert.deepEqual(before, expected, label);
    await s.save.close();
    s = saves.open();
    assert.deepEqual(await stepAt(s, p, mapId), expected, `${label}: งานเดิมหลังเปิดใหม่`);
    for (const f of replay) assert.deepEqual(await s.tutorial.apply(p, f, mapId), { kind: "none" }, `${label}: ส่งซ้ำ ${f.kind}`);
    assert.deepEqual(await stepAt(s, p, mapId), expected, `${label}: ส่งซ้ำแล้วยังเดิม`);
  };
  await restart(TOWN, ["join-guild", 0, 1], [], "ก่อนสมัคร");
  await s.tutorial.apply(p, JOIN, TOWN);
  await restart(TOWN, ["equip-sword", 0, 1], [JOIN], "หลังสมัคร");
  await s.tutorial.apply(p, EQUIP, TOWN);
  await restart(TOWN, ["buy-potion", 0, 1], [JOIN, EQUIP], "ก่อนซื้อ");
  await s.tutorial.apply(p, buy("buy-1"), TOWN);
  await restart(TOWN, ["go-field", 0, 1], [buy("buy-1")], "หลังซื้อ");
  await s.tutorial.apply(p, kill("k1"), FIELD);
  await restart(FIELD, ["hunt-slime", 1, 3], [kill("k1")], "ระหว่างล่า");
  await s.tutorial.apply(p, kill("k2"), FIELD);
  await s.tutorial.apply(p, kill("k3"), FIELD);
  await restart(FIELD, ["collect-loot", 0, 1], [kill("k1"), kill("k3")], "หลังล่า ก่อนเก็บ");
  assert.equal((await pickJelly(s, p, "j1")).kind, "advanced");
  await restart(FIELD, ["return-town", 0, 1], [], "หลังเก็บ");
  await restart(TOWN, ["sell-loot", 0, 1], [], "ถึงเมือง ก่อนขาย");
  await sellJelly(s, p, "sell-1");
  await restart(TOWN, ["report-guild", 0, 1], [{ kind: "sell", itemTypeId: ITEM.slimeJelly, qty: 1, key: "sell-1" }], "หลังขาย ก่อนส่ง");
  const done = await s.tutorial.apply(p, REPORT, TOWN);
  assert.ok(done.kind === "advanced" && done.completedNow);
  await restart(TOWN, ["done", 0, 0], [REPORT], "หลังส่ง");
  const bag = await s.save.getInventory(p);
  assert.deepEqual([qtyOf(bag, ITEM.travelerSword), qtyOf(bag, ITEM.coin)], [1, 12 + 2 + 8], "ของเริ่มต้นครั้งเดียวตลอดการปิดเปิด (เงิน 12 จากกิลด์ + 2 จากขายเยลลี่ 1 ชิ้น การซื้อในเทสต์นี้เป็นข้อเท็จจริงจำลอง ไม่หักเงิน)");
  const counters = (await s.save.getQuests(p)).filter((q) => q.questId.startsWith(`${TUTORIAL_QUEST_ID}.`)).map((q) => [q.questId, q.progress]);
  assert.deepEqual(new Map(counters as [string, number][]), new Map([
    [tutorialCounterId("bought"), 1], [tutorialCounterId("defeats"), 3], [tutorialCounterId("picked"), 1], [tutorialCounterId("sold"), 1], ["guild-journey.jelly-received",1],
  ]));
});
