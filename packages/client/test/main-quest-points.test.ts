// (แชมป์ G10.64 · 25 ธ.ค. 2026) กันถอย: ทุกจุดคุยของทุกเควสต้องเป็นคนที่วาดอยู่จริงในแมพนั้น
// เจ้าของเจอป้าย "ไค" "ลูน่า" ลอยบนพื้นเปล่าในเมือง (จุดเดิมห่างมีนา ±90) และป้ายมอนลอยกลางทุ่ง
// คน = NPC คุยได้ของเซิร์ฟเวอร์ ยืนบนตัวคนในภาพเมือง v69 และมีป้ายชื่อ · สิ่งของ = ของประกอบในภาพทุ่ง · ที่ = รายชื่อด้านล่างเท่านั้น
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_CUES, MAIN_QUEST_DATA, MAIN_QUEST_POINTS, mainQuestPoint, type MainQuestPoint } from "@upclass/shared/data/main-quests.ts";
import { SURVEY_POINTS } from "@upclass/shared/data/survey.ts";
import * as MAPS from "@upclass/shared/data/maps.ts";
import { MAP_LAYOUTS, type MapLayout } from "@upclass/shared/data/maps.ts";
import { farmCrowdPlans } from "@upclass/shared/data/farm-crowd.ts";
import { wildCrowdPlans } from "@upclass/shared/data/wild-crowd.ts";
import { NPCS, NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { TUTORIAL_TARGETS } from "@upclass/shared/data/tutorial.ts";
import { TOWN_V69_ACTORS, TOWN_V69_MARKERS } from "@upclass/shared/data/town-v69.generated.ts";
import { questPointNpc } from "../src/logic/main-quest-marker.ts";
import { CLASS_TRAINER_ID } from "@upclass/shared/data/class-path-quest.ts";
import { npcInit, shownMarkers } from "../src/logic/town-markers.ts";

/** จุดที่ไม่ใช่คนและไม่ใช่สิ่งของ: ไปดูสถานที่ (ไม่มีป้ายลอย ใช้นำทาง) · เพิ่มได้เมื่อบทบอกว่าเป็นสถานที่เท่านั้น */
const PLACES: Readonly<Record<string, { near: string; within: number }>> = {
  // "ลองดูทางอ้อมใกล้ตลิ่ง" (E4) = ริมลำธาร
  "return-route-observation": { near: "stream", within: 300 },
};
/** จุดที่เป็นสิ่งของ: ยืนหน้าของประกอบชนิดนี้ในภาพ (ตัวของชน จุดจึงอยู่หน้าของไม่เกิน OBJECT_FRONT) */
const OBJECTS: Readonly<Record<string, string>> = { "old-sign-front": "sign", "old-sign-back": "sign" };

const SAME = 4;
const OBJECT_FRONT = 48;
const props = (mapId: string) => Object.values(MAP_LAYOUTS).find((l) => l.id === mapId)?.props ?? [];

/** ทุกจุดที่เควสหลักอ้าง: คนรับ คนส่ง และเป้าที่ต้องไปคุย/ตรวจ */
function questPoints(): MainQuestPoint[] {
  const refs = new Set<string>();
  for (const q of MAIN_QUEST_DATA) {
    refs.add(q.acceptor).add(q.submitTo);
    for (const o of q.objectives) if (typeof o.target === "string") refs.add(o.target);
  }
  return [...refs].map(mainQuestPoint);
}

/** (G10.73) ตั้งแต่ตอน 7: จุดสำรวจหลังล่า = กลางฝูงมอนที่เพิ่งล่า · จุดสำรวจแมพที่ยังไม่มีมอน = หน้าประตูที่เพิ่งผ่านมา */
function continuationPlace(p: MainQuestPoint): boolean {
  const quest = MAIN_QUEST_DATA.find((q) => q.episode > 6 && q.objectives.some((o) => o.target === p.id));
  if (!quest) return false;
  const hunt = quest.objectives.find((o) => o.kind === "kill")?.target as { typeId: string; typeIds?: readonly string[] } | undefined;
  const spots = hunt
    ? [...farmCrowdPlans(p.mapId), ...wildCrowdPlans(p.mapId)].filter((h) => (hunt.typeIds ?? [hunt.typeId]).includes(h.def.typeId)).map((h) => h.home)
    : (Object.values(MAPS) as unknown as (MapLayout | undefined)[]).filter((m) => m?.id === p.mapId && !!m.links).flatMap((m) => m!.links!.map((l) => l.arrive));
  return spots.some((s) => Math.hypot(s.x - p.x, s.y - p.y) <= 60);
}

function drawnPerson(npcId: string): void {
  const npc = NPC_BY_ID.get(npcId)!;
  assert.equal(npc.role, "talk", `${npcId} คุยได้`);
  assert.equal(npc.mapId, "town-01", `${npcId}: ตอนนี้มีภาพคนเฉพาะเมือง`);
  const actor = TOWN_V69_ACTORS.find((a) => Math.abs(a.x - npc.x) <= SAME && Math.abs(a.y - npc.y) <= SAME);
  assert.ok(actor, `${npcId} ยืนบนตัวคนที่วาดในเมือง (${npc.x}, ${npc.y})`);
  const plate = shownMarkers(TOWN_V69_MARKERS, NPCS.filter((n) => n.mapId === npc.mapId).map(npcInit), []).find((t) => t.npcId === npcId);
  assert.ok(plate, `${npcId} มีป้ายชื่อ`);
  assert.equal(plate.label, npc.name);
  assert.match(npc.name, / · /, `${npcId} ป้ายแบบ "ชื่อ · หน้าที่"`);
}

test("G10.64 every main-quest point is a drawn person, a drawn object, or a listed place", () => {
  const pts = questPoints();
  assert.ok(pts.length >= 8);
  for (const p of pts) {
    const npcId = questPointNpc(p, NPCS);
    if (npcId) drawnPerson(npcId);
    else if (OBJECTS[p.id]) {
      const hit = props(p.mapId).find((q) => q.id === OBJECTS[p.id] && Math.hypot(q.x - p.x, q.y - p.y) <= OBJECT_FRONT);
      assert.ok(hit, `${p.id} อยู่หน้า ${OBJECTS[p.id]} ในภาพ ${p.mapId}`);
    } else if (PLACES[p.id]) {
      const { near, within } = PLACES[p.id]!;
      assert.ok(props(p.mapId).some((q) => q.id.startsWith(near) && Math.hypot(q.x - p.x, q.y - p.y) <= within), `${p.id} อยู่ใกล้ ${near}`);
      // (G10.87) จุดสำรวจทุกจุดมีของวางไว้แล้ว (ตรวจทีละจุดใน survey.test.ts)
    } else if (!SURVEY_POINTS.some((s) => s.id === p.id) && !continuationPlace(p)) assert.fail(`${p.id} (${p.label}) ไม่ใช่คน ไม่ใช่สิ่งของ และไม่อยู่ในรายชื่อสถานที่`);
  }
});

test("G10.64 Kai and Luna are real townspeople on their portrait art, each on their own actor", () => {
  assert.equal(questPointNpc(MAIN_QUEST_POINTS.luna!, NPCS), "luna");
  assert.equal(questPointNpc(MAIN_QUEST_POINTS["kai-return"]!, NPCS), "kai");
  const at = (id: string) => { const n = NPC_BY_ID.get(id)!; return TOWN_V69_ACTORS.find((a) => a.x === n.x && a.y === n.y)!; };
  assert.equal(at("kai").sprite, "traveler", "ไค = ภาพ traveler (ผมทอง ผ้าพันคอน้ำเงิน)");
  assert.equal(at("luna").sprite, "healer", "ลูน่า = ภาพ healer (หญิงสาวชุดคลุมถือคทา)");
  const spots = NPCS.filter((n) => n.mapId === "town-01").map((n) => `${n.x},${n.y}`);
  assert.equal(new Set(spots).size, spots.length, "ไม่มี NPC สองคนยืนบนตัวเดียวกัน");
  // บทเมื่อไม่มีเควสให้คุย = คิวแนะนำตัวของ Codex คำต่อคำ
  const cue = (id: string) => MAIN_QUEST_CUES.find((c) => c.id === id)!;
  assert.deepEqual(NPC_BY_ID.get("kai")!.lines, [cue("E2-12").text]);
  assert.equal(cue("E2-12").speaker, "ไค");
  assert.deepEqual(NPC_BY_ID.get("luna")!.lines, [cue("E3-10").text]);
  assert.equal(cue("E3-10").speaker, "ลูน่า");
});

test("G10.64 the tutorial quest also only sends the player to drawn people", () => {
  for (const t of Object.values(TUTORIAL_TARGETS)) if (t.kind === "npc") drawnPerson(t.npcId);
});

test("G10.65 the class-path quest sends the player to Nadia, a drawn person on the trainer marker", () => {
  drawnPerson(CLASS_TRAINER_ID);
  const n = NPC_BY_ID.get(CLASS_TRAINER_ID)!;
  assert.equal(n.name, "นาเดีย · ครูฝึก");
  assert.ok(TOWN_V69_MARKERS.some((m) => m.label === "ครูฝึก" && m.x === n.x), "ยืนที่ป้ายครูฝึกในภาพ");
});

test("G10.64 the scene hands every townsperson to the painter through npcInit (Kai and Luna keep their plate)", async () => {
  const { readFile } = await import("node:fs/promises");
  const scene = await readFile(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.world\.createNpc\?\.\(npcInit\(n\)\)/);
  assert.equal(npcInit(NPC_BY_ID.get("kai")!).ownPlate, true);
  assert.equal("ownPlate" in npcInit(NPC_BY_ID.get("guild-clerk")!), false);
});

test("G10.64 name plates of people standing side by side do not cover each other", () => {
  const tags = shownMarkers(TOWN_V69_MARKERS, NPCS.filter((n) => n.mapId === "town-01").map(npcInit), []).filter((t) => t.npcId);
  assert.ok(tags.length >= 8);
  for (const a of tags) for (const b of tags) if (a !== b) assert.ok(Math.abs(a.x - b.x) >= 200 || Math.abs(a.y - b.y) >= 42, `${a.npcId} กับ ${b.npcId}`);
});
