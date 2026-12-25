// (แชมป์ G10.60 G10.61 · 23 ธ.ค. 2026) ป้ายจุดหมายเควสหลักไม่ทับตัว NPC · ปุ่มการ์ดบอกรับ/ส่งเควส
// (แชมป์ G10.64 · 25 ธ.ค.) เลิกป้ายข้อความลอย · ทุกจุดคุยเป็นคนจริง (เทสต์ main-quest-points)
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_POINTS } from "@upclass/shared/data/main-quests.ts";
import { NPCS } from "@upclass/shared/data/npcs.ts";
import { readFileSync } from "node:fs";
import { mainQuestMarker } from "../src/logic/main-quest-marker.ts";
import { offerButtonLabel } from "../src/logic/quest-offer.ts";
import { CONFIRM_LABEL } from "../src/logic/tutorial.ts";

const town = NPCS.filter((n) => n.mapId === "town-01");
const mina = MAIN_QUEST_POINTS.mina!;

test("G10.60 Mina's quest point shows ! above her name tag, not a second name on her body", () => {
  const m = mainQuestMarker(mina, town, true);
  assert.deepEqual(m, { mark: { npcId: "guild-clerk", kind: "accept" } });
  assert.equal(mainQuestMarker(mina, town, false).mark?.kind, "report");
});

test("G10.64 no floating text label anywhere: people get ! / ?, other points get nothing", () => {
  const report = MAIN_QUEST_POINTS["guild-original-report"]!;
  assert.deepEqual(mainQuestMarker(report, town, false), { mark: { npcId: "guild-clerk", kind: "report" } }, "Mina hands the report over");
  assert.deepEqual(mainQuestMarker(MAIN_QUEST_POINTS.luna!, town, true), { mark: { npcId: "luna", kind: "accept" } });
  assert.deepEqual(mainQuestMarker(MAIN_QUEST_POINTS["kai-return"]!, town, false), { mark: { npcId: "kai", kind: "report" } });
  assert.deepEqual(mainQuestMarker(MAIN_QUEST_POINTS["old-sign-front"]!, NPCS, false), {}, "a sign in the meadow: no label");
  for (const p of Object.values(MAIN_QUEST_POINTS)) assert.ok(!("text" in mainQuestMarker(p, NPCS, true)), p.id);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.doesNotMatch(scene, /mainQuestMarker=this\.add\.text/, "the old Phaser text label is gone");
});

test("G10.61 quest card button says รับเควส when accepting and ส่งเควส when handing in", () => {
  assert.equal(offerButtonLabel(CONFIRM_LABEL["join-guild"]!), "รับเควส");
  assert.equal(offerButtonLabel(CONFIRM_LABEL["report-guild"]!), "ส่งเควส");
  assert.equal(offerButtonLabel("เควส"), "รับเควส", "main quest accept");
});
