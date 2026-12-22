// (แชมป์ G10.60 G10.61 · 23 ธ.ค. 2026) ป้ายจุดหมายเควสหลักไม่ทับตัว NPC · ปุ่มการ์ดบอกรับ/ส่งเควส
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAIN_QUEST_POINTS } from "@upclass/shared/data/main-quests.ts";
import { NPCS } from "@upclass/shared/data/npcs.ts";
import { ABOVE_PLATE, MARKER_LIFT, mainQuestMarker } from "../src/logic/main-quest-marker.ts";
import { offerButtonLabel } from "../src/logic/quest-offer.ts";
import { CONFIRM_LABEL } from "../src/logic/tutorial.ts";

const town = NPCS.filter((n) => n.mapId === "town-01");
const mina = MAIN_QUEST_POINTS.mina!;
const plateAt = (top: number | undefined) => () => top;

test("G10.60 Mina's quest point shows ! above her name tag, not a second name on her body", () => {
  const m = mainQuestMarker(mina, town, true, plateAt(mina.y - 120));
  assert.deepEqual(m.mark, { npcId: "guild-clerk", kind: "accept" });
  assert.equal(m.text, undefined);
  assert.equal(mainQuestMarker(mina, town, false, plateAt(mina.y - 120)).mark?.kind, "report");
});

test("G10.60 a different label at an NPC sits above the tag and mark", () => {
  const report = MAIN_QUEST_POINTS["guild-original-report"]!;
  const top = report.y - 150;
  const m = mainQuestMarker(report, town, false, plateAt(top));
  assert.equal(m.mark?.npcId, "guild-clerk");
  assert.deepEqual(m.text, { x: report.x, y: top - ABOVE_PLATE, label: report.label });
  assert.ok(m.text!.y < top, "label bottom is above the tag");
});

test("G10.60 points without an NPC, or an NPC without a tag, keep the old label", () => {
  const sign = MAIN_QUEST_POINTS["old-sign-front"]!;
  assert.deepEqual(mainQuestMarker(sign, NPCS, true, plateAt(0)), { text: { x: sign.x, y: sign.y - MARKER_LIFT, label: sign.label } });
  const luna = MAIN_QUEST_POINTS.luna!;
  assert.equal(mainQuestMarker(luna, town, true, plateAt(0)).mark, undefined, "Luna stands 90 px from Mina: not her spot");
  const untagged = mainQuestMarker(mina, town, true, plateAt(undefined));
  assert.equal(untagged.mark?.npcId, "guild-clerk");
  assert.deepEqual(untagged.text, { x: mina.x, y: mina.y - MARKER_LIFT, label: mina.label });
});

test("G10.61 quest card button says รับเควส when accepting and ส่งเควส when handing in", () => {
  assert.equal(offerButtonLabel(CONFIRM_LABEL["join-guild"]!), "รับเควส");
  assert.equal(offerButtonLabel(CONFIRM_LABEL["report-guild"]!), "ส่งเควส");
  assert.equal(offerButtonLabel("เควส"), "รับเควส", "main quest accept");
});
