// (G10.79 แชมป์ ทีม E 30 ธ.ค. 2026) ปุ่ม E ปุ่มเดียวทำเควสทั้งวง · กดรัวหรือกดเกินไม่หยุดเดิน ไม่หยุด AUTO ไม่ส่งซ้ำ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MAIN_QUEST_DATA, MAIN_QUEST_GOALS, mainQuestPoint, type MainQuestAction, type MainQuestPoint, type MainQuestView } from "@upclass/shared/data/main-quests.ts";
import { GO_ON, questGo, questKey, type QuestKeyInput } from "../src/logic/quest-key.ts";
import { storyNext, type TalkAction } from "../src/logic/quest-offer.ts";
import { talkStep } from "../src/logic/talk-step.ts";
import { QUEST_ARRIVE_MS, QuestNav } from "../src/logic/quest-nav.ts";
import { MainQuestControl, MAIN_QUEST_NEXT_PAGE } from "../src/scenes/main-quest-control.ts";

const idle: QuestKeyInput = { waiting: false, walking: false, atQuest: false, npcOpen: false, autoHunting: false, canGo: true, go: true };
const key = (over: Partial<QuestKeyInput> = {}) => questKey({ ...idle, ...over });
const go = (label: string): TalkAction => ({ label, onPress() {} });

test("ลำดับ: จุดเควสตรงนี้ → คนใกล้ตัว → ไปต่อ → ไม่มีใครใกล้", () => {
  assert.equal(key({ atQuest: true, npc: "toby" }), "quest");
  assert.equal(key({ npc: "toby" }), "talk");
  assert.equal(key(), "go");
  assert.equal(key({ go: false }), "nobody");
});

test("กดเกิน: รอเซิร์ฟเวอร์ กำลังเดิน หรือ AUTO ล่าเควสที่ยังไม่ครบ = ไม่เกิดอะไร", () => {
  assert.equal(key({ waiting: true, atQuest: true, npc: "mina" }), "none");
  assert.equal(key({ walking: true }), "none", "ไม่หยุดเดิน ไม่เริ่มใหม่");
  assert.equal(key({ walking: true, npc: "toby" }), "none", "เดินผ่านพ่อค้าไม่หยุดคุย");
  assert.equal(key({ autoHunting: true }), "none");
  assert.equal(key({ autoHunting: false }), "go", "ล่าครบแล้ว = เดินกลับไปส่ง");
  assert.equal(key({ autoHunting: true, atQuest: true }), "quest", "ยืนตรงจุดเควสแล้วยังกดได้");
});

test("คนที่เควสเสร็จธุระแล้ว: E ไปต่อ ไม่เปิดคนเดิมซ้ำ · ไม่มีที่ไปแล้ว = คุยตามเดิม", () => {
  assert.equal(key({ npc: "toby", npcDone: "toby" }), "go");
  assert.equal(key({ npc: "toby", npcDone: "toby", npcOpen: true }), "go", "ร้านที่ขายเสร็จแล้ว = ปิดร้านไปต่อ");
  assert.equal(key({ npc: "toby", npcDone: "mina" }), "talk");
  assert.equal(key({ npc: "toby", npcDone: "toby", go: false }), "talk");
  assert.equal(key({ npc: "toby", npcOpen: true }), "none", "ร้านเปิดอยู่ กดรัวไม่เปิดซ้ำ");
  assert.equal(key({ canGo: false }), "none", "ล้ม ย้ายแมพ หรือหน้าต่างเปิดทับ = ไม่เดิน");
});

test("เน็ตช้า: เดินถึงแล้วเซิร์ฟเวอร์ดึงตัวกลับไปใกล้คนอื่น E เดินไปหาคนของเควสต่อ · ได้คุยแล้ว เดินเอง หรือเกิน 8 วินาที = คุยคนใกล้ตามเดิม", () => {
  let walking = false, arrived = true, now = 1000;
  const nav = new QuestNav(() => walking, () => { walking = false; }, () => arrived, () => now);
  const walk = (reach: boolean) => { nav.take("tutorial"); walking = true; nav.tick(); assert.equal(nav.unfinished, false); walking = false; arrived = reach; nav.tick(); };
  const nearLuna = () => questKey({ ...idle, npc: "luna", go: true, unfinished: nav.unfinished });
  assert.equal(nearLuna(), "talk", "ยังไม่เคยนำทาง");
  walk(true);
  assert.equal(nearLuna(), "go");
  assert.equal(questKey({ ...idle, npc: "luna", go: false, unfinished: true }), "talk", "ไม่มีที่ต้องไป");
  nav.settle();
  assert.equal(nearLuna(), "talk", "คุยกับคนของเควสแล้ว");
  walk(false);
  assert.equal(nearLuna(), "talk", "ผู้เล่นเดินเอง");
  walk(true);
  now += QUEST_ARRIVE_MS;
  assert.equal(nearLuna(), "talk", "นานแล้ว");
});

test("ไปต่อกล่องไหน: บทสอน → เควสครบรอส่ง → เลือกอาชีพ → เควสที่ติดตาม → ร้านยา → จุดล่าตามเลเวล", () => {
  const t = go("t"), i = go("i"), c = go("c"), m = go("m");
  const all = { tutorial: false, tutorialGo: t, intro: true, introGo: i, classOpen: true, classGo: c, main: "active" as const, mainGo: m };
  assert.equal(questGo({ ...all, tutorial: true }), t);
  assert.equal(questGo({ ...all, main: "ready" }), m);
  assert.equal(questGo(all), c);
  assert.equal(questGo({ ...all, classOpen: false }), m);
  assert.equal(questGo({ ...all, classOpen: false, mainGo: undefined }), undefined, "ยืนตรงจุดล่าแล้วไม่ถูกพาไปเควสอื่น");
  assert.equal(questGo({ ...all, classOpen: false, main: "complete" }), i);
  assert.equal(questGo({ ...all, classOpen: false, intro: false, main: "complete" }), m);
  assert.equal(questGo({ tutorial: false, intro: false, classOpen: false }), undefined);
});

test("หน้าคุย: ปุ่มของหน้า → เควสที่ทำต่อตรงนี้ → ไปต่อ · พ่อค้าไม่มีไปต่อ", () => {
  const own = go("ส่งเควส"), here = go("เควสต่อไป"), away = go(GO_ON);
  assert.deepEqual(talkStep(0, 1, own, () => here, () => away), { kind: "act", action: own });
  assert.deepEqual(talkStep(0, 1, undefined, () => here, () => away), { kind: "act", action: here });
  assert.deepEqual(talkStep(0, 1, undefined, () => undefined, () => away), { kind: "act", action: away });
  assert.deepEqual(talkStep(0, 1, undefined, () => undefined), { kind: "end" });
  assert.equal(talkStep(0, 2, undefined, undefined, () => away).kind, "next", "ไม่ข้ามข้อความ");
});

test("กำลังนำทางอยู่ไหม นับทุกกล่อง", () => {
  let walking = false;
  const nav = new QuestNav(() => walking, () => { walking = false; });
  assert.equal(nav.active, false);
  nav.take("class"); walking = true;
  assert.equal(nav.active, true);
});

const quest = MAIN_QUEST_DATA[0]!;
const hunt = quest.objectives.findIndex((o) => o.kind === "kill");
function view(status: MainQuestView["status"], at = 0): MainQuestView {
  const o = quest.objectives[at]!;
  const goal = o.goal ?? MAIN_QUEST_GOALS[(o as { goalParameter: string }).goalParameter]!;
  const target: MainQuestPoint = typeof o.target === "string" ? mainQuestPoint(o.target) : { id: o.key, mapId: "meadow-01", x: 5000, y: 3000, label: "มอน" };
  return {
    questId: quest.id, episode: quest.episode, title: quest.title, status, dialogue: [{ speaker: "มีนา", text: "หนึ่ง" }],
    npc: mainQuestPoint(status === "ready" ? quest.submitTo : quest.acceptor), canAccept: status === "available", canSubmit: status === "ready",
    ...(status === "active" ? { objective: { key: o.key, label: target.label, progress: 0, goal, target } } : {}),
  };
}
function control(start: MainQuestView) {
  const at = { x: 0, y: 0, mapId: "" };
  const stand = (p: MainQuestPoint) => Object.assign(at, { x: p.x, y: p.y, mapId: p.mapId });
  const talks: Array<{ id: string; lines: string[]; action?: TalkAction }> = [], went: MainQuestPoint[] = [], sent: MainQuestAction[] = [];
  const c = new MainQuestControl({
    connected: () => true, position: () => at, mapId: () => at.mapId, navigate: (p) => went.push(p),
    send: (a) => { sent.push(a); return true; }, requestId: () => "r" + sent.length, notice() {},
    talk: (id, _title, lines, action) => talks.push({ id, lines, ...(action ? { action } : {}) }),
  });
  c.receive(start);
  return { c, talks, went, sent, stand };
}

test("รับเควสแล้วจุดหมายอยู่ที่อื่น: เปิดหน้าสั้นปุ่มไปต่อ กดแล้วนำทางทันที", () => {
  const w = control(view("available"));
  w.stand(mainQuestPoint(quest.acceptor));
  w.c.press();
  w.talks.at(-1)!.action!.onPress();
  assert.equal(w.sent.length, 1);
  assert.equal(w.c.onward(), undefined, "รอเซิร์ฟเวอร์ = ยังไม่มีไปต่อ");
  w.c.press();
  w.c.result({ requestId: w.sent[0]!.requestId, ok: true });
  assert.equal(w.talks.length, 1, "ยังไม่รู้ขั้นใหม่ = ยังไม่เปิด");
  const far = quest.objectives.findIndex((o) => typeof o.target !== "string" || mainQuestPoint(o.target).mapId !== mainQuestPoint(quest.acceptor).mapId);
  assert.ok(far >= 0);
  w.c.receive(view("active", far));
  const page = w.talks.at(-1)!;
  assert.equal(page.id, MAIN_QUEST_NEXT_PAGE);
  assert.match(page.lines[0]!, /^รับเควสแล้ว · ต่อไป: ./);
  assert.equal(page.action!.label, GO_ON);
  page.action!.onPress();
  assert.equal(w.went.length, 1);
  assert.equal(w.went[0]!.mapId, w.c.point!.mapId);
  assert.equal(w.sent.length, 1, "ส่งคำขอครั้งเดียว");
});

test("ล่าครบแล้ว ไปต่อ = กลับไปส่ง · ยืนตรงจุดแล้วไม่มีไปต่อ · ไม่ได้กดเอง ไม่มีหน้าเด้ง", () => {
  const w = control(view("active", Math.max(0, hunt)));
  assert.equal(w.talks.length, 0, "เข้าเกมมาเฉย ๆ ไม่เปิดหน้า");
  w.c.receive(view("ready"));
  assert.equal(w.talks.length, 0);
  w.c.onward()!.onPress();
  assert.deepEqual(w.went, [mainQuestPoint(quest.submitTo)]);
  w.stand(mainQuestPoint(quest.submitTo));
  assert.equal(w.c.onward(), undefined);
  assert.equal(w.c.ready, true);
});

test("ประโยคขั้นถัดไปอ่านรู้เรื่องทุกเควส ทุกขั้น", () => {
  for (const q of MAIN_QUEST_DATA) {
    const base = { questId: q.id, episode: q.episode, title: q.title, dialogue: [], npc: mainQuestPoint(q.acceptor) };
    assert.match(storyNext({ ...base, status: "available", canAccept: true, canSubmit: false }), /^รับเควส ".+" กับ./, q.id);
    assert.match(storyNext({ ...base, status: "ready", canAccept: false, canSubmit: true }), /^กลับไปส่งเควสกับ./, q.id);
    for (const o of q.objectives) {
      const target = { id: o.key, mapId: "meadow-01", x: 0, y: 0, label: "จุดหมาย" };
      const text = storyNext({ ...base, status: "active", canAccept: false, canSubmit: false, objective: { key: o.key, label: "จุดหมาย", progress: 0, goal: 1, target } });
      assert.ok(text.trim().length > 2 && !/undefined|\[object/.test(text), q.id + " " + o.key + " " + text);
    }
  }
});

test("ฉาก: E และปุ่มแตะใช้กติกาเดียวกัน · พิมพ์ตัวเลขอยู่ E เป็นตัวอักษร · การ์ดเควสรับ E แม้โฟกัสหลุด", () => {
  const read = (p: string) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8").replaceAll("\r\n", "\n");
  const scene = read("scenes/FieldScene.ts");
  assert.match(scene, /const act = this\.rivalId \? "none" : this\.questKeyAct\(\);/);
  assert.equal(scene.match(/this\.pressQuestKey\(now, connected\)/g)?.length, 2, "ในเมืองและในทุ่ง");
  assert.match(scene, /private pressQuestKey[\s\S]{0,260}closest\("input:not/);
  assert.match(scene, /questLines && \(\(\) => this\.questGoOn\(\)\)/, "พ่อค้าและคนทั่วไปไม่มีไปต่อ");
  assert.match(read("ui/quest-offer.ts"), /window\.addEventListener\("keydown", outside, true\)/);
});

test("G10.91 รับใบขยายคลังจากเรน หรือของขวัญ Lv 30 จากพริมแล้ว: E ครั้งต่อไปไปเควสที่ติดตาม ไม่เปิดคลังหรือร้านวนซ้ำ", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replaceAll("\r\n", "\n");
  assert.match(scene, /if\(e\.storageIntro\)\{[^\n]*this\.questNpcDone=e\.targetId;/);
  assert.match(scene, /this\.gift30\.claimed = true;\n\s*this\.questNpcDone = e\.targetId;/);
  assert.match(scene, /this\.closeShop\(\);\n\s*this\.closeStorage\(\);\n\s*go\?\.onPress\(\);/, "หน้าต่างคลังปิดเองเมื่อไปต่อ");
  // คลังยังเปิดค้างอยู่ก็ไปต่อได้
  assert.equal(questKey({ ...idle, npc: "storage-keeper", npcDone: "storage-keeper", npcOpen: true }), "go");
});
