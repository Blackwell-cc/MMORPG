// (G10.70 แชมป์ ทีม E 26 ธ.ค. 2026) E ในหน้าคุย = ทำเควสต่อทุกขั้น ไม่เคยอยู่ที่ปิด · กดหนึ่งครั้งไปหนึ่งขั้น
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { talkStep, TalkUnderWindow, walkedAway, TALK_WALK_AWAY } from "../src/logic/talk-step.ts";
import { KeyTaps } from "../src/logic/key-taps.ts";
import { MainQuestControl, type MainQuestHost } from "../src/scenes/main-quest-control.ts";
import type { TalkAction } from "../src/logic/quest-offer.ts";
import type { MainQuestAction, MainQuestView } from "@upclass/shared/data/main-quests.ts";

const act = (label: string): TalkAction => ({ label, onPress() {} });

test("ข้อความยังไม่หมด = ต่อไป แม้มีปุ่มเควสรออยู่ (ไม่ข้ามข้อความ)", () => {
  assert.equal(talkStep(0, 3, act("ส่งเควส")).kind, "next");
  assert.equal(talkStep(1, 3, undefined, () => act("เควสต่อไป")).kind, "next");
});
test("ข้อความสุดท้าย: ปุ่มของหน้านี้มาก่อน แล้วจึงเควสที่ทำต่อได้ตรงนี้ · ไม่มีอะไรแล้ว = จบ (E ไม่ปิด)", () => {
  const own = act("ส่งเควส"), more = act("เควสต่อไป");
  assert.deepEqual(talkStep(2, 3, own, () => more), { kind: "act", action: own });
  assert.deepEqual(talkStep(2, 3, undefined, () => more), { kind: "act", action: more });
  assert.deepEqual(talkStep(0, 1, undefined, () => undefined), { kind: "end" });
  assert.deepEqual(talkStep(0, 1, undefined), { kind: "end" });
});
test("เดินห่างจากจุดที่คุย = ปิดเอง", () => {
  assert.equal(walkedAway({ x: 0, y: 0 }, { x: TALK_WALK_AWAY, y: 0 }), false);
  assert.equal(walkedAway({ x: 0, y: 0 }, { x: TALK_WALK_AWAY + 1, y: 0 }), true);
  assert.equal(walkedAway(undefined, { x: 999, y: 0 }), false);
});
test("กด E ค้างจนการ์ดเควสปิด: การกดซ้ำของคีย์บอร์ดไม่นับเป็นการกดใหม่", () => {
  let down: (key?: unknown, event?: { repeat?: boolean }) => void = () => {};
  const taps = new KeyTaps<string>();
  taps.watch("E", { on: (_e, fn) => { down = fn; } });
  down({}, { repeat: true }); taps.beginFrame();
  assert.equal(taps.take("E"), false);
  down({}, { repeat: false }); taps.beginFrame();
  assert.equal(taps.take("E"), true);
  assert.equal(taps.take("E"), false, "กดหนึ่งครั้งได้หนึ่งขั้น");
});

/** หน้าคุยปลอมที่ใช้กติกาจริง (talkStep) + ตัวคุมเควสหลักจริง + เซิร์ฟเวอร์ปลอมที่ตอบตามลำดับจริง (ผล → เควส) */
function world(start: MainQuestView) {
  const mina = { id: "mina", mapId: "town-01", x: 50, y: 50, label: "มีนา" };
  let talk: { lines: string[]; index: number; action?: TalkAction; card: boolean } | undefined;
  const sent: MainQuestAction[] = [], log: string[] = [];
  const host: MainQuestHost = {
    connected: () => true, position: () => ({ x: 60, y: 60 }), mapId: () => "town-01", navigate: () => log.push("walk"),
    send: (a) => { sent.push(a); return true; }, requestId: () => "r" + sent.length, notice: (t) => log.push(t),
    talk: (_id, title, lines, action) => { talk = { lines, index: 0, action, card: false }; log.push("เปิด " + title); },
  };
  const quest = new MainQuestControl(host);
  quest.receive(start);
  return {
    quest, sent, log, mina,
    get open() { return !!talk; },
    /** ปุ่มที่ป้าย E อยู่ตอนนี้ */
    get key() {
      if (!talk) return quest.ready ? "คุย" : "";
      if (talk.card) return "รับเควส";
      const s = talkStep(talk.index, talk.lines.length, talk.action, () => quest.follow());
      return s.kind === "next" ? "ต่อไป" : s.kind === "act" ? s.action.label : "";
    },
    e() {
      if (!talk) { if (quest.near) quest.press(); return; }
      const s = talkStep(talk.index, talk.lines.length, talk.action, () => quest.follow());
      if (s.kind === "end") return;
      if (s.kind === "next") { talk.index += 1; return; }
      if (s.action.offer && !talk.card) { talk.card = true; return; }
      talk = undefined;
      s.action.onPress();
    },
  };
}
const mina = { id: "mina", mapId: "town-01", x: 50, y: 50, label: "มีนา" };
const view = (episode: number, status: MainQuestView["status"], objective?: string): MainQuestView => ({
  questId: "main-return-0" + episode, episode, title: "ตอน " + episode, status, npc: mina,
  dialogue: [{ speaker: "มีนา", text: "หนึ่ง" }, { speaker: "มีนา", text: "สอง" }],
  canAccept: status === "available", canSubmit: status === "ready",
  ...(objective ? { objective: { key: objective, label: "รายงาน", progress: 0, goal: 1, target: mina } } : {}),
});

test("กด E อย่างเดียว: ตรวจรายงาน → ส่งเควส → คำขอบคุณ → เควสถัดไปของมีนา → รับ · ไม่มีครั้งไหน E อยู่ที่ปิด", () => {
  const w = world(view(5, "active", "compare-report"));
  const keys: string[] = [];
  const press = () => { keys.push(w.key); w.e(); };
  press(); press(); press(); // เปิดคุย · ต่อไป · ยืนยันการตรวจ
  assert.equal(w.sent.at(-1)!.action, "interact");
  w.e(); w.e(); // กดย้ำระหว่างรอเซิร์ฟเวอร์: ไม่เปิดหน้าเดิม ไม่ส่งซ้ำ
  assert.equal(w.open, false); assert.equal(w.sent.length, 1);
  w.quest.result({ requestId: w.sent[0]!.requestId, ok: true });
  w.quest.receive(view(5, "ready"));
  assert.equal(w.open, true, "ขั้นถัดไปอยู่ที่คนเดิม เปิดต่อเอง");
  press(); press(); // ต่อไป · ส่งเควส
  assert.equal(w.sent.at(-1)!.action, "submit");
  w.quest.result({ requestId: w.sent[1]!.requestId, ok: true, completedDialogue: [{ speaker: "มีนา", text: "ขอบคุณ" }] });
  assert.equal(w.key, "", "เควสถัดไปยังไม่มา: ไม่มีป้าย E");
  w.e();
  assert.equal(w.open, true, "กด E ก่อนเควสถัดไปมา หน้าขอบคุณไม่ปิด");
  w.quest.receive(view(6, "available"));
  press(); // เควสต่อไป
  press(); press(); press(); // ต่อไป · เควส (เปิดการ์ด) · รับเควส
  assert.deepEqual(w.sent.map((a) => a.action), ["interact", "submit", "accept"]);
  assert.deepEqual(keys, ["คุย", "ต่อไป", "ยืนยันการตรวจ", "ต่อไป", "ส่งเควส", "เควสต่อไป", "ต่อไป", "เควส", "รับเควส"]);
});
test("เซิร์ฟเวอร์ไม่รับ = ไม่เปิดต่อเอง · ขั้นล่ามอนไม่มีป้าย E", () => {
  const w = world(view(5, "active", "compare-report"));
  w.e(); w.e(); w.e();
  w.quest.result({ requestId: w.sent[0]!.requestId, ok: false, reason: "too-far" });
  w.quest.receive(view(5, "active", "compare-report"));
  assert.equal(w.open, false);
  w.quest.receive(view(6, "active", "hunt"));
  assert.equal(w.quest.ready, false); assert.equal(w.quest.follow(), undefined);
});

test("ฉาก: ป้าย E อยู่ในปุ่ม ไม่อยู่ที่ปิด · การ์ดเควสให้ E เฉพาะปุ่มรับ/ส่ง · Esc ปิด", () => {
  const panel = readFileSync(new URL("../src/ui/town-panels.ts", import.meta.url), "utf8");
  assert.match(panel, /this\.nextKey\.hidden = !next;/);
  assert.match(panel, /if \(step\.kind === "end"\) return false;/);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /\(\) => this\.mainQuest\?\.follow\(\)/);
  assert.match(scene, /this\.questChanged\(\(\) => this\.mainQuest\?\.receive\(e\)\);this\.talk\?\.refresh\(\);/, "เควสใหม่มาแล้วป้าย E ในหน้าคุยอัปเดตทันที");
  const page = readFileSync(new URL("../src/ui/class-path-page.ts", import.meta.url), "utf8");
  assert.doesNotMatch(page, /KeyE/, "เลือกอาชีพย้อนไม่ได้ ต้องกดยืนยันเอง ไม่ผูกกับ E");
});

test("G15.63 เปิดหน้าต่างใหญ่ระหว่างคุย = จบการคุย · คุยขณะหน้าต่างเปิดอยู่แล้วไม่ถูกปิด", () => {
  const t = new TalkUnderWindow();
  assert.equal(t.update(false, true), false);
  assert.equal(t.update(true, true), true, "เพิ่งเปิดหน้าต่าง");
  assert.equal(t.update(true, true), false, "หน้าขอบคุณที่ขึ้นทีหลังต้องอ่านได้");
  assert.equal(t.update(false, false), false);
  assert.equal(t.update(true, false), false, "ไม่ได้คุยอยู่");
  assert.equal(t.update(true, true), false);
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /if \(this\.talkUnder\.update\(!!this\.hud\.windowOpen\?\.\(\), !!this\.talk\?\.isOpen\)\) this\.talk\?\.close\(\);/);
});
