// (แชมป์ G10.67 G10.68 · 25 ธ.ค. 2026) กล่องเควสขวาจอ: เควสละหนึ่งกล่อง ปุ่มอยู่ในกล่องของตัวเอง ข้อความครบในครั้งเดียวและคงเดิมทั้งเควส
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, mainQuestPoint, type MainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { CLASS_PATH_TITLE } from "@upclass/shared/data/class-path-quest.ts";
import { TOWN_V69_LANDMARKS } from "@upclass/shared/data/town-v69.generated.ts";
import { POTION_SHOP_INTRO_ABOUT, POTION_SHOP_INTRO_TITLE, TUTORIAL_GOALS, TUTORIAL_STEPS, TUTORIAL_TARGETS, tutorialObjective, tutorialStepIndex, type TutorialState } from "@upclass/shared/data/tutorial.ts";
import { textWidth } from "./font-width.ts";
import { questBox, questBoxKey } from "../src/art/hud/quest-boxes.ts";
import { QUEST_FIT, questHeight, questRoom, questShort } from "../src/art/hud/quest-fit.ts";
import { HUD_PERCENT } from "../src/art/hud/hud-math.ts";
import { blockRects, hudLayout } from "../src/art/hud/v34-layout.ts";
import { CLASS_PATH_ABOUT, ClassPathControl, trainerPoint } from "../src/logic/class-path-control.ts";
import { FARM_MAPS, NEXT_ABOUT } from "../src/logic/next-goal.ts";
import { QuestNav } from "../src/logic/quest-nav.ts";
import {
  nameRuns, partText, STORY_TEXT, storyAbout, storyParts, TUTORIAL_ABOUT, tutorialHint, TutorialTally, tutorialParts, tutorialShownStep, tutorialWalkTarget,
} from "../src/logic/quest-box.ts";
import { TH } from "../src/logic/text-th.ts";
import { TUTORIAL_QUEST_TITLE } from "../src/logic/tutorial.ts";
import type { TutorialEvent } from "../src/net/tutorial-protocol.ts";
import { MainQuestControl } from "../src/scenes/main-quest-control.ts";
import type { QuestLine } from "../src/view/renderer.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");

// ---------- หน้าเว็บจำลองเท่าที่กล่องใช้ ----------

class Node0 {
  className = ""; type = ""; alt = ""; src = ""; dataset: Record<string, string> = {}; attrs: Record<string, string> = {};
  children: (Node0 | string)[] = []; parent?: Node0; on = new Map<string, ((e: Event0) => void)[]>();
  constructor(readonly tag: string) {}
  classList = {
    contains: (c: string) => this.className.split(" ").includes(c),
    toggle: (c: string, want?: boolean) => {
      const all = this.className.split(" ").filter((x) => x && x !== c);
      if (want ?? !this.classList.contains(c)) all.push(c);
      this.className = all.join(" ");
    },
  };
  append(...nodes: (Node0 | string)[]) { for (const n of nodes) { if (n instanceof Node0) n.parent = this; this.children.push(n); } }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener(k: string, f: (e: Event0) => void) { this.on.set(k, [...(this.on.get(k) ?? []), f]); }
  get textContent(): string { return this.children.map((c) => (typeof c === "string" ? c : c.textContent)).join(""); }
  set textContent(t: string) { this.children = t ? [t] : []; }
  all(cls: string): Node0[] { return this.children.flatMap((c) => (typeof c === "string" ? [] : [...(c.className.split(" ").includes(cls) ? [c] : []), ...c.all(cls)])); }
  /** ส่งเหตุการณ์แบบเบราว์เซอร์: ขึ้นไปหาแม่จนกว่าจะถูกหยุด · คืนว่าทะลุถึงหน้าเกมไหม */
  fire(kind: string): { reachedGame: boolean; prevented: boolean } {
    const e = new Event0();
    for (let n: Node0 | undefined = this; n && !e.stopped; n = n.parent) for (const f of n.on.get(kind) ?? []) f(e);
    return { reachedGame: !e.stopped, prevented: e.prevented };
  }
}
class Event0 { stopped = false; prevented = false; stopPropagation() { this.stopped = true; } preventDefault() { this.prevented = true; } }
(globalThis as { document?: unknown }).document = { createElement: (tag: string) => new Node0(tag) };

const about = (id: string, over: Partial<QuestLine> = {}): QuestLine => ({
  questId: id, title: `เควส ${id}`, objective: "", progress: 0, goal: 1, completed: false, about: `ข้อความ ${id}`, parts: [{ label: "คุย", done: false, now: true }], ...over,
});
/** วาดกล่องตามรายการ แบบเดียวกับ ArtHud.setQuests (ปุ่มอ่าน guide ล่าสุดของกล่องนั้น) */
function draw(lines: QuestLine[]) {
  const opened: number[] = [];
  const act = { open: () => opened.push(1), press: (i: number) => lines[i]?.guide?.onPress() };
  return { opened, boxes: lines.map((q, i) => questBox(q, i, act) as unknown as Node0) };
}
const go = (box: Node0) => box.all("ahud-quest-go")[0];

test("G10.67 one box per quest: each has its own button inside, and the quest name on the card", () => {
  const pressed: string[] = [];
  const guide = (id: string, label = "นำทาง", walking = false) => ({ label, walking, onPress: () => pressed.push(id) });
  const { boxes, opened } = draw([about("a", { guide: guide("a") }), about("b", { guide: guide("b", "คุย") }), about("c")]);
  assert.deepEqual(boxes.map((b) => b.dataset.quest), ["a", "b", "c"]);
  assert.deepEqual(boxes.map((b) => b.all("ahud-quest-go").map((g) => g.textContent)), [["นำทาง"], ["คุย"], []]);
  // ปุ่มของแต่ละกล่องกดได้เฉพาะของเควสนั้น และไม่เปิดสมุดเควส
  go(boxes[1]!)!.fire("click");
  go(boxes[0]!)!.fire("click");
  assert.deepEqual(pressed, ["b", "a"]);
  assert.equal(opened.length, 0);
  // แตะตัวกล่อง = เปิดสมุดเควสเหมือนเดิม ไม่เริ่มนำทาง
  boxes[2]!.all("ahud-tracker")[0]!.fire("click");
  boxes[0]!.all("ahud-tracker")[0]!.fire("click");
  assert.equal(opened.length, 2);
  assert.deepEqual(pressed, ["b", "a"]);
  // ปุ่มไม่ซ้อนในปุ่ม
  for (const b of boxes) assert.equal(b.all("ahud-tracker")[0]!.all("ahud-quest-go").length, 0);
});

test("G10.67 clicks on a box or its button never reach the game", () => {
  const { boxes } = draw([about("a", { guide: { label: "นำทาง", walking: false, onPress: () => {} } })]);
  for (const node of [boxes[0]!.all("ahud-tracker")[0]!, go(boxes[0]!)!])
    for (const kind of ["mousedown", "pointerdown"]) assert.equal(node.fire(kind).reachedGame, false, `${node.className} ${kind}`);
  // กดเมาส์แล้วไม่ย้ายโฟกัสไปที่ปุ่ม (Space ที่กดในเกมจะไม่กดปุ่มซ้ำ)
  assert.equal(go(boxes[0]!)!.fire("mousedown").prevented, true);
  // พื้นที่ว่างระหว่างกล่องไม่รับเมาส์ คลิกตีในเกมได้: เฉพาะการ์ดกับปุ่มเปิดรับคลิก
  const css = read("../src/art/hud/assets.ts");
  for (const sel of [".ahud-quests{", ".ahud-qbox{"]) assert.doesNotMatch(css.slice(css.indexOf(sel)).split("}")[0]!, /pointer-events/);
});

test("G10.67 only the box being walked for shows stop; another box switches to it at once", () => {
  // ตัวเดินตัวเดียวใช้ร่วมกันทุกกล่อง เหมือนในฉาก (navigateMainQuest)
  let walkTo: string | undefined;
  const stops: string[] = [];
  const nav = new QuestNav(() => walkTo !== undefined, () => { stops.push(walkTo!); walkTo = undefined; });
  const main = new MainQuestControl({
    connected: () => true, position: () => ({ x: 0, y: 0 }), mapId: () => "meadow-01",
    walking: () => nav.isWalking("main"), stopNavigation: () => { stops.push("stop"); walkTo = undefined; },
    navigate: (p: MainQuestPoint) => { nav.take("main"); walkTo = p.id; }, send: () => true, requestId: () => "r", notice: () => {}, talk: () => {},
  } as unknown as ConstructorParameters<typeof MainQuestControl>[0]);
  main.view = view(0, "ready");
  const cls = new ClassPathControl({
    jobId: () => "novice", level: () => 10, mapId: () => "meadow-01", position: () => ({ x: 0, y: 0 }),
    navigate: (p) => { nav.take("class"); walkTo = p.id; }, walking: () => nav.isWalking("class"), stopNavigation: () => { stops.push("stop"); walkTo = undefined; }, talk: () => {},
  });
  cls.talked = false;
  const labels = () => { nav.tick(); return [cls.guide?.label, main.guide?.label]; };
  assert.deepEqual(labels(), ["นำทาง", "นำทาง"]);
  main.guide!.onPress();
  assert.deepEqual(labels(), ["นำทาง", "หยุดนำทาง"]);
  // กดกล่องอื่น = หยุดของเดิมแล้วไปของใหม่ในครั้งเดียว
  cls.guide!.onPress();
  assert.deepEqual(labels(), ["หยุดนำทาง", "นำทาง"]);
  assert.equal(walkTo, trainerPoint().id);
  assert.deepEqual(stops, [mainQuestPoint("mina").id]);
  // กดหยุด = หยุดจริง ทุกกล่องกลับเป็นนำทาง
  cls.guide!.onPress();
  assert.equal(walkTo, undefined);
  assert.deepEqual(labels(), ["นำทาง", "นำทาง"]);
  // เดินถึงเองแล้ว ไม่มีกล่องไหนค้าง "หยุดนำทาง"
  main.guide!.onPress();
  walkTo = undefined;
  assert.deepEqual(labels(), ["นำทาง", "นำทาง"]);
  assert.equal(nav.owner, undefined);
});

test("G10.67 the scene gives each quest walk its owner and puts the button on its own line", () => {
  const f = read("../src/scenes/FieldScene.ts");
  assert.match(f, /walking: \(\) => this\.questNav\.isWalking\("tutorial"\),\n\s*onNavigate: \(\) => this\.beginQuestWalk\("tutorial"\)/);
  assert.match(f, /navigate:p=>\{this\.beginQuestWalk\("main"\);this\.navigateMainQuest\(p\);\}/);
  assert.match(f, /navigate:p=>\{this\.beginQuestWalk\("class"\);this\.navigateMainQuest\(p\);\}/);
  assert.match(f, /this\.questNav\.tick\(\);\n\s*this\.hud\.setQuests\?\.\(this\.questTrackerLines\(\)\);/);
  assert.doesNotMatch(f, /setQuestGuide/, "ปุ่มเดียวใต้ทุกเควสแบบเดิมไม่มีแล้ว");
});

test("G10.67 waiting at a gate: moving, a dialog, falling or a new trip from the world map drops the quest walk", () => {
  const f = read("../src/scenes/FieldScene.ts");
  const body = (name: string) => f.slice(f.indexOf("  private " + name + "("), f.indexOf("\n  }\n", f.indexOf("  private " + name + "(")));
  assert.match(body("controlDir"), /if \(pressed \|\| tapped \|\| click \|\| mapClick \|\| talked \|\| pose\.kind !== "alive"\) \{\n      this\.dropGateWalk\(\);/);
  // เดิมไม่ยกเลิก: ห้องย้ายแมพแล้วเควสพาเดินต่อ แย่งกับการเดินทางที่เพิ่งสั่ง
  assert.match(body("beginJourney"), /this\.dropGateWalk\(\);[\s\S]*this\.walkToGate\(\);/);
});

test("G10.67 navigate on any quest box takes control like a right click: AUTO, a map trip and party follow end first", () => {
  const f = read("../src/scenes/FieldScene.ts");
  const at = f.indexOf("  private beginQuestWalk(");
  // เดิม AUTO สั่งเดินทับภายใน 140 ms ปุ่มเหมือนไม่ทำงาน · ติดตามสมาชิกอยู่ = ถึงที่หมายแล้วเดินกลับไปหาสมาชิก
  assert.match(f.slice(at, f.indexOf("\n  }\n", at)),
    /this\.cancelJourney\(\);\s*this\.auto\.stop\("กลับมาควบคุมเอง"\);\s*this\.party\.ownMove\(\);\s*this\.followSteering=false;\s*this\.questNav\.take\(owner\);/);
  assert.equal(f.split("this.questNav.take(").length - 1, 1, "ทุกกล่องเริ่มนำทางผ่าน beginQuestWalk");
  // บทสอน: ยึดการควบคุมก่อนเริ่มเดิน (หลังเริ่มแล้ว การหยุด AUTO จะยกเลิกการเดินนี้เอง)
  assert.match(read("../src/scenes/tutorial-control.ts"), /this\.deps\.onNavigate\?\.\(\);\s*const ok = walk\.startAutoWalk\(target\);/);
});

test("G10.67 a changed button or number redraws the boxes; a new press handler alone does not", () => {
  const g = (label: string, walking = false) => ({ label, walking, onPress: () => {} });
  const base = [about("a", { guide: g("นำทาง") })];
  assert.equal(questBoxKey(base), questBoxKey([about("a", { guide: g("นำทาง") })]));
  assert.notEqual(questBoxKey(base), questBoxKey([about("a", { guide: g("หยุดนำทาง", true) })]));
  assert.notEqual(questBoxKey(base), questBoxKey([about("a", { guide: g("นำทาง"), parts: [{ label: "คุย", done: true }] })]));
});

// ---------- ข้อความ ----------

/** เหตุการณ์ที่เซิร์ฟเวอร์ส่งจริง: ขั้นจาก tutorialObjective ของ shared */
function event(s: TutorialState): TutorialEvent {
  const o = tutorialObjective(s);
  if (!o) return { step: "done", stepIndex: 7, totalSteps: 7, progress: 0, goal: 0, target: null };
  return { step: o.step, stepIndex: tutorialStepIndex(o.step), totalSteps: 7, progress: o.progress, goal: o.goal, target: TUTORIAL_TARGETS[o.step] };
}
const marks = (step: TutorialEvent["step"], t: TutorialTally) =>
  step === "done" ? "" : tutorialParts(step, t).map((p) => (p.done ? "✓" : p.now ? ">" : "") + partText(p)).join(" ");

test("G10.68 first quest: one text from accept to turn-in, walking steps merged, only numbers and checks change", () => {
  const s: TutorialState = { accepted: false, defeats: 0, available: 0, sold: 0, reported: false, where: "town" };
  const t = new TutorialTally();
  const rows: string[] = [], shown: string[] = [], hints: string[] = [];
  let hinted: string | undefined;
  const play = (change: Partial<TutorialState>) => {
    const e = event(Object.assign(s, change));
    t.see(e);
    if (e.step === "done") return;
    rows.push(marks(e.step, t));
    shown.push(tutorialShownStep(e.step, t));
    const h = tutorialHint(e.step, t);
    if (h.shown !== hinted) { hinted = h.shown; hints.push(h.text); }
  };
  play({});
  play({ accepted: true });                       // go-field
  play({ where: "field" });                       // hunt-slime 0/3
  play({ defeats: 2, available: 0 });
  play({ defeats: 3 });                           // collect-loot
  play({ available: 1 });                         // return-town
  play({ where: "town" });                        // sell-loot
  play({ sold: 1, available: 0 });                // report-guild
  assert.deepEqual(rows, [
    ">รับเควสกับมีนา",
    ">สไลม์ 0/3 เยลลี่ 0/1 ขาย 0/1 ส่งมีนา",
    ">สไลม์ 0/3 เยลลี่ 0/1 ขาย 0/1 ส่งมีนา",
    ">สไลม์ 2/3 เยลลี่ 0/1 ขาย 0/1 ส่งมีนา",
    "✓สไลม์ >เยลลี่ 0/1 ขาย 0/1 ส่งมีนา",
    "✓สไลม์ ✓เยลลี่ >ขาย 0/1 ส่งมีนา",
    "✓สไลม์ ✓เยลลี่ >ขาย 0/1 ส่งมีนา",
    "✓สไลม์ ✓เยลลี่ ✓ขาย >ส่งมีนา",
  ]);
  // เดินถึงทุ่งหรือถึงเมืองไม่เปลี่ยนงาน และไม่ขึ้นประกาศใหม่ (7 ขั้นของเซิร์ฟเวอร์ = 5 งาน)
  assert.deepEqual(shown, ["join-guild", "hunt-slime", "hunt-slime", "hunt-slime", "collect-loot", "sell-loot", "sell-loot", "report-guild"]);
  assert.equal(hints.length, 5);
  assert.equal(TUTORIAL_STEPS.length, 7, "ลำดับขั้นที่เซิร์ฟเวอร์นับเท่าเดิม");
});

test("G10.68 first quest: navigate goes to the next real task, also from the wrong side of the gate", () => {
  const t = new TutorialTally();
  const at = (s: Partial<TutorialState>) => {
    const e = event({ accepted: true, defeats: 0, available: 0, sold: 0, reported: false, where: "town", ...s });
    t.see(e);
    return tutorialWalkTarget(e, t);
  };
  at({ accepted: false });
  assert.deepEqual(at({}), TUTORIAL_TARGETS["hunt-slime"], "ในเมือง: ไปหาสไลม์ในทุ่งเลย");
  at({ where: "field", defeats: 3 });
  assert.deepEqual(at({ where: "field", defeats: 3, available: 1 }), TUTORIAL_TARGETS["sell-loot"], "ในทุ่ง: ไปหาโทบี้เลย");
  // เข้าเกมใหม่กลางขั้นกลับเมือง: ยังไม่รู้ว่ารับเควสแล้วไหม = ประตูตามเซิร์ฟเวอร์ และไม่ติ๊กถูกเอง
  const fresh = new TutorialTally(), e = event({ accepted: true, defeats: 3, available: 1, sold: 0, reported: false, where: "field" });
  fresh.see(e);
  assert.deepEqual(tutorialWalkTarget(e, fresh), TUTORIAL_TARGETS["return-town"]);
  assert.equal(marks("return-town", fresh), "สไลม์ 3 ตัว เยลลี่ 1 ชิ้น ขาย 1 ชิ้น ส่งมีนา");
});

/** สถานะเควสหลักแบบที่เซิร์ฟเวอร์ส่ง (main-quest-service.ts) */
function view(i: number, status: MainQuestView["status"], at = 0, progress = 0): MainQuestView {
  const q = MAIN_QUEST_DATA[i]!, o = q.objectives[at]!;
  const goal = o.goal ?? MAIN_QUEST_GOALS[(o as { goalParameter: string }).goalParameter]!;
  const target = typeof o.target === "string" ? mainQuestPoint(o.target) : { id: o.key, mapId: "meadow-01", x: 0, y: 0, label: "มอน" };
  return {
    questId: q.id, episode: q.episode, title: q.title, status, dialogue: [],
    npc: mainQuestPoint(status === "ready" ? q.submitTo : q.acceptor), canAccept: status === "available", canSubmit: status === "ready",
    ...(status === "active" ? { objective: { key: o.key, label: target.label, progress, goal, target } } : {}),
  };
}

test("G10.68 main quests 2–6: name and text stay the same from offer to turn-in, near or far; only numbers and checks change", () => {
  for (const [i, q] of MAIN_QUEST_DATA.entries()) {
    assert.ok(STORY_TEXT[q.id], q.id);
    let pos = { x: 0, y: 0 }, mapId = "elsewhere";
    const c = new MainQuestControl({
      connected: () => true, position: () => pos, mapId: () => mapId, navigate: () => {}, send: () => true, requestId: () => "r", notice: () => {}, talk: () => {},
    } as unknown as ConstructorParameters<typeof MainQuestControl>[0]);
    const views = [view(i, "available"), ...q.objectives.flatMap((_, k) => [view(i, "active", k)]), view(i, "ready")];
    const seen = new Set<string>(), labels = new Set<string>();
    for (const v of views) {
      c.view = v;
      for (const arrive of [false, true]) {
        const p = c.point!;
        [pos, mapId] = arrive ? [{ x: p.x, y: p.y }, p.mapId] : [{ x: -9999, y: 0 }, "elsewhere"];
        const line = c.line!;
        seen.add(`${line.title}|${line.about}`);
        if (v.status !== "available") labels.add(line.parts!.map((x) => x.label).join("|"));
        assert.equal(line.parts!.filter((x) => x.now).length, 1, "บอกงานตอนนี้ชิ้นเดียว");
      }
    }
    assert.deepEqual([...seen], [`${q.title}|${storyAbout(q.id)}`], q.id);
    assert.equal(labels.size, 1, q.id);
    if(q.objectives[0].kind==="kill")assert.equal(storyParts(view(i, "active", 0, 2))[0]!.progress, 2);
    assert.ok(storyParts(view(i, "ready")).slice(0, -1).every((p) => p.done));
  }
});

test("G10.68 the names and places in the texts are where the text says", () => {
  // มีนากับลูน่ายืนหน้ากิลด์ ไคข้างกิลด์ โทบี้ที่ตลาดกลาง นาเดียที่ลานฝึก
  const mark = (id: string) => { const l = TOWN_V69_LANDMARKS.find((x) => x.id === id)!; return { x: l.x, y: l.y }; };
  const near = (npc: string, id: string) => { const n = NPC_BY_ID.get(npc)!, m = mark(id); return Math.hypot(n.x - m.x, n.y - m.y); };
  for (const [npc, id] of [["guild-clerk", "guild"], ["luna", "guild"], ["kai", "guild"], ["town-buyer", "market"], ["trainer", "range"]] as const) assert.ok(near(npc, id) <= 420, `${npc} ${Math.round(near(npc, id))}`);
  for (const [q, name] of MAIN_QUEST_DATA.map((q) => [q, NPC_BY_ID.get(q.acceptor === "mina" ? "guild-clerk" : q.acceptor === "kai-return" ? "kai" : q.acceptor)!.name.split(" · ")[0]!] as const)) {
    assert.ok(STORY_TEXT[q.id]!.about.startsWith(name), `${q.id} คนให้เควส`);
    const kill = q.objectives.find((o) => o.kind === "kill")?.target as { mapId: string; minLevel: number; maxLevel: number } | undefined;
    if(!kill){assert.ok("category" in q && q.category==="survey");continue;}
    assert.ok(STORY_TEXT[q.id]!.about.includes(TH.mapNames[kill.mapId]!), `${q.id} แมพ`);
    assert.ok(STORY_TEXT[q.id]!.about.replaceAll("Lv ","Lv").includes(`Lv${kill.minLevel}${kill.maxLevel === kill.minLevel ? "" : `–${kill.maxLevel}`}`), `${q.id} เลเวล`);
    assert.deepEqual(Object.keys(STORY_TEXT[q.id]!.parts), q.objectives.map((o) => o.key));
  }
  assert.ok(TUTORIAL_ABOUT.includes(TH.mapNames["meadow-01"]!));
  assert.equal(TUTORIAL_GOALS.defeat, 3);
});

// ---------- ขนาด ----------

const css = read("../src/art/hud/assets.ts");
const rule = (sel: string) => css.split("\n").find((l) => l.startsWith(sel + "{")) ?? assert.fail(`ไม่มี CSS ของ ${sel}`);
const num = (r: string, re: RegExp) => Number(re.exec(r)?.[1] ?? assert.fail(String(re)));
const CARD = num(rule(".ahud-rail"), /width:(\d+)px/) - 2 * num(rule(".ahud-tracker"), /padding:\d+px (\d+)px/);

/** จำลองการตัดบรรทัดไทยของเบราว์เซอร์ (พจนานุกรม ICU ชุดเดียวกัน) · ชื่อไม่ถูกตัดกลาง · เผื่อ 4 px */
function wrap(text: string, room = CARD - 4): string[] {
  const seg = new Intl.Segmenter("th", { granularity: "word" });
  const words = nameRuns(text).flatMap((r) => (r.keep ? [r.text] : [...seg.segment(r.text)].map((s) => s.segment)));
  const out: string[] = [];
  let cur = "";
  for (const w of words) {
    if (cur && textWidth((cur + w).trimEnd(), 13, "Prompt-Medium.ttf") > room) { out.push(cur.trimEnd()); cur = w.trimStart(); }
    else cur += w;
  }
  return [...out, cur];
}

const TEXTS: [string, string][] = [
  ["ร้านยา", POTION_SHOP_INTRO_ABOUT], ["บทสอน", TUTORIAL_ABOUT], ["อาชีพ", CLASS_PATH_ABOUT], ...MAIN_QUEST_DATA.map((q): [string, string] => [q.id, storyAbout(q.id)]),
  ["ถึง Lv 10", NEXT_ABOUT.level], ["เลือกอาชีพ", NEXT_ABOUT.choose], ["ใกล้ตัว", NEXT_ABOUT.near],
  ...FARM_MAPS.map((m): [string, string] => [m.mapId, NEXT_ABOUT.farm(TH.mapNames[m.mapId] ?? assert.fail(m.mapId), m.min, m.max)]),
];

test("G10.68 every quest text fits two lines of the box without cutting a name in half", () => {
  assert.match(rule(".ahud-quest-about"), /font:500 13px\/1\.3 .*-webkit-line-clamp:2;/);
  for (const [id, text] of TEXTS) {
    const lines = wrap(text);
    assert.ok(lines.length <= 2, `${id}: ${lines.length} บรรทัด · ${lines.join(" / ")}`);
    assert.equal(nameRuns(text).map((r) => r.text).join(""), text);
  }
  assert.deepEqual(nameRuns("ถึง Lv 2–3 ที่ตลาดกลาง").filter((r) => r.keep).map((r) => r.text), ["Lv 2–3", "ตลาดกลาง"]);
});

test("G10.67 quest names clear the button, button labels fit, and the numbers row stays on one line", () => {
  const title = num(rule(".ahud-tracker-title"), /font-size:(\d+)px/), icon = num(rule(".ahud-tracker-title img"), /width:(\d+)px/);
  const badge = num(rule(".ahud-new"), /width:(\d+)px/), gap = num(rule(".ahud-tracker-title"), /gap:(\d+)px/);
  const reserve = num(rule(".ahud-qbox.has-go .ahud-tracker-title"), /padding-right:(\d+)px/);
  const w = (t: string) => textWidth(t, title, "Prompt-SemiBold.ttf") + 4;
  for (const t of [POTION_SHOP_INTRO_TITLE, TUTORIAL_QUEST_TITLE, "ก้าวต่อไป", ...MAIN_QUEST_DATA.map((q) => q.title)]) assert.ok(w(t) <= CARD - icon - gap - reserve, `${t} ${Math.round(w(t))}`);
  assert.ok(w(CLASS_PATH_TITLE) <= CARD - badge - gap - reserve);
  const b = rule(".ahud-quest-go"), max = num(b, /max-width:(\d+)px/), pad = num(b, /padding:0 (\d+)px/);
  for (const t of ["นำทาง", "หยุดนำทาง", "คุย", "ตรวจ", "เลือกอาชีพ", "กระเป๋า"]) assert.ok(textWidth(t, 13, "Prompt-SemiBold.ttf") + pad * 2 + 4 <= max, t);
  // แถวตัวเลข: ช่องไฟ 4 + จุด + 4 ระหว่างส่วน · เครื่องหมายถูก 16
  const row = (parts: { label: string; done: boolean; goal?: number; progress?: number }[]) =>
    parts.reduce((s, p) => s + textWidth(partText(p), 12, "Prompt-SemiBold.ttf") + (p.done ? 16 : 0), 0) + (parts.length - 1) * (8 + textWidth("·", 12, "Prompt-Medium.ttf"));
  for (const [i, q] of MAIN_QUEST_DATA.entries())
    for (const v of [view(i, "available"), ...q.objectives.map((_, k) => view(i, "active", k)), view(i, "ready")]) assert.ok(row(storyParts(v)) <= CARD - 4, `${q.id} ${v.status} ${Math.round(row(storyParts(v)))}`);
  const t = new TutorialTally();
  for (const s of [{ accepted: false }, {}, { where: "field" as const, defeats: 3 }, { where: "field" as const, defeats: 3, available: 1 }, { defeats: 3, sold: 1 }]) {
    const e = event({ accepted: true, defeats: 0, available: 0, sold: 0, reported: false, where: "town", ...s });
    t.see(e);
    if (e.step !== "done") assert.ok(row(tutorialParts(e.step, t)) <= CARD - 4, e.step);
  }
});

test("G10.67 up to three boxes stay between the minimap and the menu buttons at 1366×768 and 1920×1080, every HUD size", () => {
  // ความสูงที่ใช้คิดไม่น้อยกว่า CSS จริง
  const pad = /padding:(\d+)px \d+px (\d+)px/.exec(rule(".ahud-tracker"))!.slice(1).map(Number);
  const head = num(rule(".ahud-tracker-title img"), /height:(\d+)px/), rowGap = num(rule(".ahud-tracker"), /gap:(\d+)px/);
  const parts = 12 * 1.35, text = 13 * 1.3 * 2 + num(rule(".ahud-quest-about"), /margin:(\d+)px 0 0/);
  // ปุ่ม (พร้อมเงา 2 px) จบก่อนบรรทัดแรกของข้อความ: ไม่บังสระบนและวรรณยุกต์
  const go = rule(".ahud-quest-go");
  assert.ok(num(go, /top:(\d+)px/) + num(go, /height:(\d+)px/) + 2 <= pad[0]! + head + rowGap + 3);
  assert.ok(pad[0]! + pad[1]! + head + rowGap * 2 + text + parts <= QUEST_FIT.full);
  assert.ok(pad[0]! + pad[1]! + head + rowGap + parts <= QUEST_FIT.short);
  assert.equal(num(rule(".ahud-tracker"), /min-height:(\d+)px/), QUEST_FIT.plain);
  assert.ok(pad[0]! + pad[1]! + head + rowGap + 14 * 1.35 <= QUEST_FIT.plainShort);
  assert.match(rule(".ahud-qbox.short .ahud-tracker"), /min-height:0/);
  assert.equal(num(rule(".ahud-quests"), /gap:(\d+)px/), QUEST_FIT.gap);
  const about = { about: true, walking: false }, plain = { about: false, walking: false };
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const)
    for (let pc = HUD_PERCENT.min; pc <= HUD_PERCENT.max; pc += HUD_PERCENT.step)
      for (const boxes of [[about], [about, about], [about, about, about], [about, about, plain]]) {
        const L = hudLayout(w, h, pc), b = blockRects(w, h, pc);
        const used = questHeight(boxes, questShort(boxes, questRoom(w, h, pc)));
        const bottom = b.minimap.y + b.minimap.h + (QUEST_FIT.railGap + used) * L.css;
        assert.ok(bottom + QUEST_FIT.menuGap <= b.menu.y + 0.01, `${w}×${h} @${pc}% ${boxes.length} กล่อง: ${Math.round(bottom)} / ${Math.round(b.menu.y)}`);
      }
});

test("G10.67 when room runs out the lower boxes shorten first and the one being walked for last", () => {
  const box = (walking: boolean) => ({ about: true, walking });
  const three = [box(false), box(false), box(true)];
  const all = questHeight(three, [false, false, false]);
  assert.deepEqual(questShort(three, all), [false, false, false]);
  assert.deepEqual(questShort(three, all - 1), [false, true, false]);
  assert.deepEqual(questShort(three, all - 40), [true, true, false]);
  assert.deepEqual(questShort(three, 0), [true, true, true]);
});
