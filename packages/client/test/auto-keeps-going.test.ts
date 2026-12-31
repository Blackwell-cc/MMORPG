// (G12.37 เจ้าของสั่ง 31 ธ.ค. 2026) "กดออโต้แล้วหยุดเอง": ใกล้ประตูและปุ่ม E ไม่หยุด AUTO แล้ว
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { MAP_LAYOUTS } from "@upclass/shared/data/maps.ts";
import { GAME_RULES } from "../src/config/tuning.ts";
import { behindGate, byGate, GATE_KEEP, gateSkills, isHuntSkill, movesCaster, AUTO_DEFAULT_SKILLS } from "../src/logic/auto-hunt.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const gate = { x: 1000, y: 1000, radius: 80 };

test("a monster or a drop inside a gate ring is skipped, unless it is hit from where we stand", () => {
  const me = { x: 1300, y: 1000 };
  assert.equal(behindGate([gate], me, { x: 1050, y: 1000 }, 132), true, "in the ring and out of reach: never walk there");
  assert.equal(behindGate([gate], { x: 1170, y: 1000 }, { x: 1050, y: 1000 }, 132), false, "120 px away: hit it without a step");
  assert.equal(behindGate([gate], me, { x: 1125, y: 1000 }, 132), false, "outside the ring: hunt as anywhere");
  assert.equal(behindGate([], me, gate), false);
});

test("the margin is at least the walker's own, so its path never treats a ring as the destination", () => {
  const walker = read("../src/logic/click-move.ts");
  const ring = Number(/ringMargin: (\d+)/.exec(walker)![1]);
  assert.ok(GATE_KEEP.stand >= GAME_RULES.bodyRadius + ring, `${GATE_KEEP.stand} px`);
  for (const l of Object.values(MAP_LAYOUTS).flatMap((m) => m.links ?? [])) assert.equal(byGate([l], { x: l.x, y: l.y }, 0), true);
});

test("near a gate the moves that carry the character are left out, but never so that nothing is left to hit with", () => {
  const all = [...AUTO_DEFAULT_SKILLS], dash = all.filter((id) => movesCaster(id) && isHuntSkill(id));
  assert.ok(dash.length, "some class has a move that travels");
  assert.deepEqual(gateSkills(all, true), all.filter((id) => !movesCaster(id)));
  assert.deepEqual(gateSkills(dash, true), [], "basic attacks remain");
  assert.deepEqual(gateSkills(dash, false), dash, "no basic attack ticked: use what is ticked");
});

test("wiring: a gate never ends the hunt, and E leaves AUTO alone until AUTO said the quest is done", () => {
  const auto = read("../src/scenes/auto-control.ts"), scene = read("../src/scenes/FieldScene.ts");
  assert.doesNotMatch(auto, /finish\([^)]*ประตู/);
  assert.doesNotMatch(auto, /nearGate\([^\n]*\) \?/);
  assert.match(auto, /delete r\.questId;\n\s+r\.questDone = true;/);
  const getter = /private get autoHuntsQuest\(\): boolean \{[\s\S]*?\n  \}/.exec(scene)![0];
  assert.match(getter, /if \(!this\.auto\.active\) return false;/);
  assert.match(getter, /step === "collect-loot" \|\| !this\.auto\.questDone;/);
  assert.match(auto, /else if \(r\.guided\) \{ delete r\.guided; r\.questDone = true; \}/, "the tutorial hunt has no quest id");
});
