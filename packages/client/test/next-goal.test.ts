import { test } from "node:test";
import assert from "node:assert/strict";
import type { MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { MainQuestControl, type MainQuestHost } from "../src/scenes/main-quest-control.ts";
import { FARM_MAPS, farmFor, meadowSpot, nextGoal, nextHop, type NextGoal } from "../src/logic/next-goal.ts";
import { MEADOW_QUEST_SITE_AT } from "@upclass/shared/data/meadow-packs.ts";

// (G10.62) จบเควสหลักตอนสุดท้ายแล้ว กล่องเควสบอกเป้าถัดไปแทน "สำเร็จแล้ว"
const name = (id: string) => ({ "meadow-01": "ทุ่งใบอ่อน", "hollowwood-01": "ป่าโพรงไม้" } as Record<string, string>)[id] ?? id;
const allOpen = () => true;

test("a Novice under Lv 10 is told to hunt to Lv 10, with the level as progress and a meadow spot at their level", () => {
  const g = nextGoal({ novice: true, level: 8, mapName: name, open: allOpen });
  assert.equal(g.line.objective, "ล่ามอนในทุ่งให้ถึง Lv 10");
  assert.deepEqual([g.line.progress, g.line.goal, g.line.completed], [8, 10, false]);
  assert.equal(g.target?.mapId, "meadow-01");
  assert.equal(g.target?.label, "จุดล่า Lv 8");
  assert.equal(g.openCharacter, undefined);
});

test("the meadow spot never has monsters above the player's level", () => {
  for (let lv = 1; lv <= 12; lv++) assert.ok(meadowSpot(lv)!.level <= Math.max(lv, 1));
  assert.equal(meadowSpot(9)!.level, 9);
  // (G6.92) จุดเควสย้ายเข้ากลุ่ม: จุดล่าคือตำแหน่งที่มอนอยู่จริง
  for (let lv = 1; lv <= 12; lv++) { const s = meadowSpot(lv)!; assert.deepEqual({ x: s.x, y: s.y }, MEADOW_QUEST_SITE_AT[s.id], `Lv ${lv}`); }
});

test("a Novice at Lv 10 is sent to trainer Nadia to choose a class (G10.71), and the guide opens the character page", () => {
  const g = nextGoal({ novice: true, level: 10, mapName: name, open: allOpen });
  assert.equal(g.line.objective, "ไปคุยกับครูนาเดียที่ลานฝึกในเมือง");
  assert.equal(g.openCharacter, true);
  assert.equal(g.target, undefined);
});

test("after the class change the box names an open farm map whose monsters fit the level", () => {
  const g = nextGoal({ novice: false, level: 10, mapName: name, open: allOpen });
  assert.equal(g.target?.mapId, "hollowwood-01");
  assert.match(g.line.objective, /^ไปล่าที่ป่าโพรงไม้ \(มอน Lv 10–17\)$/);
  // a map that is not open is never suggested: fall back to the meadow spot
  const meadowOnly = nextGoal({ novice: false, level: 10, mapName: name, open: id => id === "meadow-01" });
  assert.equal(meadowOnly.target?.mapId, "meadow-01");
  assert.equal(meadowOnly.target?.label, "จุดล่า Lv 10");
});

test("farm maps come from the monsters already placed, and the newest fitting map wins", () => {
  assert.ok(FARM_MAPS.every(m => m.min <= m.max && Number.isFinite(m.min)));
  assert.equal(farmFor(17, allOpen)?.mapId, "forest-stairs-01");
  assert.equal(farmFor(99, allOpen)?.mapId, "amber-root-01");
  assert.equal(farmFor(5, () => false), undefined);
});

test("guiding to a map that is not next door goes one gate at a time", () => {
  const links: Record<string, (string | null)[]> = { "town-01": ["meadow-01", null], "meadow-01": ["town-01", "hollowwood-01"], "hollowwood-01": ["meadow-01"], "lonely-01": ["town-01"] };
  const of = (id: string) => links[id] ?? [];
  assert.equal(nextHop("town-01", "hollowwood-01", of), "meadow-01");
  assert.equal(nextHop("meadow-01", "hollowwood-01", of), "hollowwood-01");
  assert.equal(nextHop("hollowwood-01", "hollowwood-01", of), undefined);
  // a one-way opening is not a route
  assert.equal(nextHop("town-01", "lonely-01", of), undefined);
});

const point = { id: "mina", mapId: "town-01", x: 50, y: 50, label: "มีนา" };
const done: MainQuestView = { questId: "main-return-06", episode: 6, title: "ตอน 6", status: "complete", npc: point, dialogue: [], canAccept: false, canSubmit: false };
function control(goal: NextGoal | undefined, at = { x: 50, y: 50 }, map = "town-01") {
  const walks: unknown[] = [], opened: number[] = [], sent: unknown[] = [];
  const host: MainQuestHost = { connected: () => true, position: () => at, mapId: () => map, navigate: p => walks.push(p),
    send: a => { sent.push(a); return true; }, requestId: () => "1", talk: () => {}, notice: () => {},
    nextGoal: () => goal, openCharacter: () => opened.push(1) };
  const c = new MainQuestControl(host);
  c.receive(done);
  return { c, walks, opened, sent };
}

test("the quest box shows the next goal instead of สำเร็จแล้ว once the last episode is done", () => {
  const goal = nextGoal({ novice: true, level: 8, mapName: name, open: allOpen });
  const { c, walks, sent } = control(goal);
  assert.equal(c.line?.objective, "ล่ามอนในทุ่งให้ถึง Lv 10");
  assert.equal(c.line?.completed, false);
  assert.equal(c.point?.mapId, "meadow-01");
  assert.equal(c.guide?.label, "นำทาง");
  c.guide!.onPress();
  assert.deepEqual(walks, [goal.target]);
  assert.equal(sent.length, 0);
});

test("standing on the hunting spot hides the guide and pressing sends nothing to the server", () => {
  const goal = nextGoal({ novice: true, level: 8, mapName: name, open: allOpen });
  const { c, sent } = control(goal, { x: goal.target!.x, y: goal.target!.y }, "meadow-01");
  assert.equal(c.guide, undefined);
  c.press();
  assert.equal(sent.length, 0);
});

test("at Lv 10 the guide opens the character page", () => {
  const { c, opened } = control(nextGoal({ novice: true, level: 10, mapName: name, open: allOpen }));
  // (G10.67) ปุ่มอยู่ในกล่อง: ป้ายสั้นพอดีที่ข้างชื่อเควส
  assert.equal(c.guide?.label, "เลือกอาชีพ");
  c.guide!.onPress();
  assert.equal(opened.length, 1);
});

test("without a next goal (job not known yet) the box keeps สำเร็จแล้ว as before", () => {
  const { c } = control(undefined);
  assert.equal(c.line?.objective, "สำเร็จแล้ว");
  assert.equal(c.line?.completed, true);
  assert.equal(c.guide, undefined);
});

test("G10.86 เควสหลักตอนต่อไปรอเลเวล: กล่องบอกเลเวลกับชื่อตอน พาไปแมพที่เหมาะ · ถึงเลเวลแล้วกลับเป็นกล่องเดิม", () => {
  const story = { title: "เงาปีกเหนือทางแคบ", level: 18 };
  const wait = nextGoal({ novice: false, level: 16, mapName: name, open: allOpen, story });
  assert.match(wait.line.objective, /Lv 18/);
  assert.match(wait.line.about!, /เงาปีกเหนือทางแคบ/);
  assert.deepEqual([wait.line.progress, wait.line.goal], [16, 18]);
  const plain = nextGoal({ novice: false, level: 16, mapName: name, open: allOpen });
  assert.deepEqual(wait.target, plain.target);
  assert.deepEqual(nextGoal({ novice: false, level: 18, mapName: name, open: allOpen, story }), nextGoal({ novice: false, level: 18, mapName: name, open: allOpen }));
  // Novice ยังไปเก็บ Lv 10 หรือเลือกอาชีพก่อนเสมอ
  assert.deepEqual(nextGoal({ novice: true, level: 8, mapName: name, open: allOpen, story }), nextGoal({ novice: true, level: 8, mapName: name, open: allOpen }));
});
