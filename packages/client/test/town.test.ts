import { test } from "node:test";
import assert from "node:assert/strict";
import { TOWN_01, TOWN_01_SPOTS } from "@upclass/shared/data/town-01.ts";
import { NPC_BY_ID, TALK_RANGE } from "@upclass/shared/data/npcs.ts";
import { FIRST_STEPS_QUEST } from "@upclass/shared/data/quests.ts";
import {
  clickBox,
  isTownMap,
  nearestInteractable,
  newlyCompleted,
  npcAt,
  questLines,
  TALK_RANGE_CLIENT,
  townNpcs,
  withinTalkRange,
} from "../src/logic/town.ts";

const npcs = townNpcs(TOWN_01.id);
const clerk = NPC_BY_ID.get("guild-clerk")!;
const board = NPC_BY_ID.get("quest-board")!;
const trainer = NPC_BY_ID.get("class-trainer")!;

test("town-01 has its clerk, board, shops, Nadia and two guards; the meadow has no NPCs", () => {
  assert.equal(isTownMap("town-01"), true);
  assert.equal(isTownMap("meadow-01"), false);
  // คนคุย กระดาน และร้านเดิมยังอยู่ครบ พร้อมนาเดียครูเปลี่ยนอาชีพ; ยามยังเป็นตัวประกอบ
  assert.deepEqual(npcs.filter((n) => n.role !== "ambient").map((n) => n.id).sort(), ["class-trainer", "guild-clerk", "potion-seller", "quest-board", "smith", "storage-clerk", "town-buyer"]); // (คลัง N10) เจ้าหน้าที่คลัง
  // ร้านรับซื้อเป็น role "talk" ที่มี shop: true (เซิร์ฟเวอร์ตอบ kind "shop") ไม่ใช่บทบาทใหม่
  assert.deepEqual(npcs.filter((n) => n.shop === true).map((n) => [n.id, n.role]), [["town-buyer", "talk"], ["potion-seller", "talk"], ["smith", "talk"]]); // (ร้านยารอบ 2) แม่ค้าน้ำยา · (อุปกรณ์ ขั้น B) ช่างตีเหล็ก
  for (const id of ["gate-guard-east", "gate-guard-west"]) assert.ok(npcs.some((n) => n.id === id && n.role === "ambient"), id);
  assert.deepEqual(townNpcs("meadow-01"), []);
  // ตำแหน่งตรงกับจุดในผัง (ที่เซิร์ฟเวอร์ใช้ตรวจระยะ)
  assert.deepEqual({ x: clerk.x, y: clerk.y }, TOWN_01_SPOTS.clerk);
  assert.deepEqual({ x: board.x, y: board.y }, TOWN_01_SPOTS.board);
  assert.equal(trainer.role, "talk");
  assert.equal(trainer.mapId, "town-01");
  assert.match(trainer.name, /นาเดีย/);
  assert.deepEqual({ x: trainer.x, y: trainer.y }, { x: 3597, y: 1459 });
});

test("E prompt: nearest talk/board NPC inside the client range, guards never", () => {
  assert.equal(nearestInteractable(npcs, { x: clerk.x - 85, y: clerk.y + 35 })?.id, "guild-clerk");
  assert.equal(nearestInteractable(npcs, { x: board.x, y: board.y + 48 })?.id, "quest-board");
  assert.equal(nearestInteractable(npcs, { x: trainer.x, y: trainer.y + 45 })?.id, "class-trainer");
  // ยืนชิดยาม: ไม่มีอะไรให้คุย
  const guard = TOWN_01_SPOTS.guardWest;
  assert.equal(nearestInteractable(npcs, { x: guard.x, y: guard.y + 30 }), undefined);
  // ไกลเกิน · ยังไม่รู้ตำแหน่งตัวเอง
  assert.equal(nearestInteractable(npcs, { x: clerk.x - TALK_RANGE_CLIENT - 1, y: clerk.y }), undefined);
  assert.equal(nearestInteractable(npcs, undefined), undefined);
});

test("client range is a bit shorter than the server's, so a request sent at the edge is not rejected as too far", () => {
  assert.ok(TALK_RANGE_CLIENT < TALK_RANGE);
  assert.equal(withinTalkRange(clerk, { x: clerk.x + TALK_RANGE_CLIENT, y: clerk.y }), true);
  assert.equal(withinTalkRange(clerk, { x: clerk.x + TALK_RANGE_CLIENT + 0.5, y: clerk.y }), false);
});

test("click boxes: clerk body, board picture and its label; guards are not clickable", () => {
  const layout = TOWN_01;
  assert.equal(npcAt(npcs, { x: clerk.x, y: clerk.y - 60 }, layout)?.id, "guild-clerk");
  assert.equal(npcAt(npcs, { x: clerk.x, y: clerk.y - 140 }, layout), undefined);
  assert.equal(npcAt(npcs, { x: trainer.x, y: trainer.y - 60 }, layout)?.id, "class-trainer");
  // กระดาน v69 (ของประกอบ board ที่ (3345,1070)): ขอบชนแถบโคน 168 × 30 กลางที่ (3345,1061) ภาพสูง 181
  // กล่องคลิก = กว้างเท่าขอบชน · จากขอบล่างขอบชน (1076) ขึ้นไปถึงยอดภาพ − 50 (ป้ายชื่อ ที่ 1070 − 213 = 857)
  const b = clickBox(board, layout);
  assert.deepEqual(b, { x0: 3261, y0: 839, x1: 3429, y1: 1076 });
  assert.equal(npcAt(npcs, { x: 3345, y: 950 }, layout)?.id, "quest-board", "middle of the board picture");
  assert.equal(npcAt(npcs, { x: 3345, y: 857 }, layout)?.id, "quest-board", "the label above it");
  assert.equal(npcAt(npcs, { x: 3345, y: 1100 }, layout), undefined, "below the board");
  const guard = TOWN_01_SPOTS.guardEast;
  assert.equal(npcAt(npcs, { x: guard.x, y: guard.y - 60 }, layout), undefined);
  // ไม่มีผัง: กระดานใช้กล่องเหนือโคน
  assert.deepEqual(clickBox(board, undefined), { x0: board.x - 100, y0: board.y - 250, x1: board.x + 100, y1: board.y });
});

test("quest tracker lines come only from server records, clamped, and completion is announced once", () => {
  const none = questLines([]);
  assert.deepEqual(none, [
    { questId: FIRST_STEPS_QUEST.id, title: "ก้าวแรกของนักผจญภัย", objective: "คุยกับมีนา เจ้าหน้าที่กิลด์", progress: 0, goal: 1, completed: false },
  ]);
  const done = questLines([{ questId: FIRST_STEPS_QUEST.id, progress: 1, goal: 1, completed: true }]);
  assert.equal(done[0]!.progress, 1);
  assert.equal(done[0]!.completed, true);
  // ค่าเกินช่วงจากข้อมูลเสียไม่ทำให้แสดง 3/1 หรือ -1/1
  assert.equal(questLines([{ questId: FIRST_STEPS_QUEST.id, progress: 3, goal: 1, completed: true }])[0]!.progress, 1);
  assert.equal(questLines([{ questId: FIRST_STEPS_QUEST.id, progress: -2, goal: 1, completed: false }])[0]!.progress, 0);
  // ภารกิจที่ไม่รู้จักไม่แสดง
  assert.equal(questLines([{ questId: "unknown", progress: 1, goal: 1, completed: true }]).length, 1);

  assert.deepEqual(newlyCompleted(none, done).map((l) => l.questId), [FIRST_STEPS_QUEST.id]);
  // ส่งซ้ำหลังต่อใหม่/เข้าห้องใหม่: ไม่แจ้งซ้ำ · ชุดแรกที่ได้ (ไม่มีชุดก่อนหน้า) ไม่แจ้ง
  assert.deepEqual(newlyCompleted(done, done), []);
  assert.deepEqual(newlyCompleted([], done), []);
});
