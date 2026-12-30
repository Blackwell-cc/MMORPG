// (G10.79 แชมป์ ทีม E 30 ธ.ค. 2026) ปุ่ม E กับหน้าคุย การ์ดเควส และบทสอนตัวจริง (หน้าเว็บจำลอง ไม่มีเบราว์เซอร์)
import "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { tutorialObjective, tutorialStepIndex, TUTORIAL_TARGETS, type TutorialState } from "@upclass/shared/data/tutorial.ts";
import { doc, FakeEl, win } from "./fake-page.ts";
import { GO_ON } from "../src/logic/quest-key.ts";
import { firstHuntOffer, type TalkAction } from "../src/logic/quest-offer.ts";
import { TOUCH_MIN, touchLayout, type TouchButtonId } from "../src/logic/touch-layout.ts";
import type { TutorialControlDeps } from "../src/scenes/tutorial-control.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").replaceAll("\r\n", "\n");

(FakeEl.prototype as unknown as { getContext(): null }).getContext = () => null;
const { TalkDialog } = await import("../src/ui/town-panels.ts");
const { TutorialControl } = await import("../src/scenes/tutorial-control.ts");

const host = () => { const e = new FakeEl("div"); doc.body.append(e); return e; };
const seen = (root: FakeEl, cls: string) => { const b = root.querySelector("." + cls)!; return b.hidden ? "" : b.textContent.replace(/^E/, "").trim(); };

test("หน้าคุยของเควส: อ่านจบแล้ว E = ไปต่อ (ปิดหน้าแล้วนำทางครั้งเดียว) · พ่อค้าอ่านจบแล้ว E ไม่ทำอะไร", () => {
  const root = host(), talk = new TalkDialog(root as unknown as HTMLElement);
  let went = 0;
  const go: TalkAction = { label: GO_ON, onPress: () => { went++; assert.equal(talk.isOpen, false, "ปิดหน้าก่อนเริ่มเดิน"); } };
  talk.open("guild-clerk", "มีนา", ["หนึ่ง", "สอง"], undefined, undefined, () => go);
  assert.equal(seen(root, "tdlg-act"), "", "ข้อความยังไม่หมด");
  talk.next();
  assert.equal(seen(root, "tdlg-act"), GO_ON);
  assert.equal(seen(root, "tdlg-next"), "ปิด");
  assert.equal(root.querySelector(".tdlg-next kbd")?.hidden ?? true, true, "ป้าย E ไม่อยู่ที่ปุ่มปิด");
  talk.next(); talk.next();
  assert.equal(went, 1);
  talk.open("potion-seller", "พริม", ["สวัสดี"]);
  assert.equal(talk.canStep, false, "ปุ่มไปต่อของหน้าก่อนไม่ติดมา");
  talk.next();
  assert.equal(talk.isOpen, true);
  assert.equal(went, 1);
  talk.close();
});

test("เควสใหม่มาระหว่างเปิดหน้าขอบคุณ: ปุ่มไปต่อขึ้นตอนรู้แล้วเท่านั้น", () => {
  const root = host(), talk = new TalkDialog(root as unknown as HTMLElement);
  let go: TalkAction | undefined;
  talk.open("main-quest-completed", "สำเร็จ", ["ขอบคุณ"], undefined, undefined, () => go);
  assert.equal(talk.canStep, false);
  go = { label: GO_ON, onPress() {} };
  talk.refresh();
  assert.equal(seen(root, "tdlg-act"), GO_ON);
  talk.close();
});

test("มือถือ: ปุ่มไปต่อหายไปใต้นิ้วแล้ว การแตะต้องไม่ลงฉากเป็นเมาส์จำลอง (ตีลม = การนำทางหยุด) · ปุ่มไม่ทับปุ่มสลับชุดและเท้าตัวละคร", () => {
  assert.match(read("../src/ui/touch-controls.ts"), /el\.addEventListener\("touchend", \(e\) => \{ if \(e\.cancelable\) e\.preventDefault\(\); \}, \{ passive: false \}\);/);
  const spots = touchLayout(393, 676), at = (id: TouchButtonId) => ({ x: 393 - spots[id].right, y: 676 - spots[id].bottom, r: spots[id].size / 2 });
  const go = at("go");
  assert.ok(go.r * 2 >= TOUCH_MIN);
  for (const id of Object.keys(spots) as TouchButtonId[]) {
    if (id === "go" || id === "talk") continue; // คุยกับไปต่อไม่ขึ้นพร้อมกัน
    const b = at(id);
    assert.ok(Math.hypot(b.x - go.x, b.y - go.y) >= b.r + go.r + 4, id);
  }
  // เท้าตัวละครบนจอ 393x676 อยู่ราว (197, 472)
  assert.ok(Math.hypot(go.x - 197, go.y - 472) >= go.r + 12);
});

test("การ์ดเควส: คลิกที่ว่างจนโฟกัสหลุดแล้ว E ยังรับเควส · กดค้างนับครั้งเดียว · ปุ่มไม่หลุดถึงเกม · ปิดการ์ดแล้วเกมได้ปุ่มคืน", () => {
  const root = host(), talk = new TalkDialog(root as unknown as HTMLElement);
  let accepted = 0, game = 0;
  win.addEventListener("keydown", () => { game++; });
  const press = (over: Record<string, unknown> = {}) => doc.body.fire("keydown", { code: "KeyE", key: "e", repeat: false, ...over });
  const open = () => { talk.open("guild-clerk", "มีนา", ["รับไหม"], { label: "เควส", offer: firstHuntOffer(false), onPress: () => accepted++ }); talk.next(); };
  open();
  assert.ok(doc.querySelector("dialog.quest-offer"), "การ์ดเปิด");
  press({ repeat: true });
  assert.equal(accepted, 0, "E ที่ค้างมาจากหน้าก่อนไม่กดรับให้");
  press();
  assert.equal(accepted, 1);
  assert.equal(game, 0, "การ์ดใช้ปุ่มนี้แล้ว เกมไม่ได้รับซ้ำ");
  assert.equal(doc.querySelector("dialog.quest-offer"), null);
  press();
  assert.equal(accepted, 1);
  assert.equal(game, 1, "การ์ดปิดแล้ว ปุ่มกลับไปที่เกม");
  open();
  press({ code: "Escape", key: "Escape" });
  assert.equal(accepted, 1);
  assert.equal(talk.isOpen, false, "Esc ปิดการ์ดได้แม้โฟกัสหลุด");
});

test("บทสอน: กดรัวส่งคำขอครั้งเดียว รับแล้วเปิดหน้าไปต่อ · ถึงสไลม์แล้วไม่พาเดินซ้ำ · เก็บครบ = ไปขาย", () => {
  const s: TutorialState = { accepted: false, defeats: 0, available: 0, sold: 0, reported: false, where: "town" };
  const sent: unknown[] = [], pages: Array<{ lines: string[]; go: TalkAction }> = [], walks: string[] = [];
  let slimeNear = false;
  const c = new TutorialControl({} as HTMLElement, {
    link: { sendTutorialConfirm: (m: unknown) => (sent.push(m), true) }, newRequestId: () => "q" + sent.length, bagOpen: () => false, openBag() {}, notice() {},
    autoWalk: { startAutoWalk: (target: { kind: string }) => (walks.push(target.kind), true), stopAutoWalk() {}, autoWalking: false },
    nextPage: (_title: string, lines: string[], go: TalkAction) => pages.push({ lines, go }), huntNear: () => slimeNear,
  } as unknown as TutorialControlDeps);
  const tell = (change: Partial<TutorialState>) => {
    const o = tutorialObjective(Object.assign(s, change))!;
    c.onTutorial({ step: o.step, stepIndex: tutorialStepIndex(o.step), totalSteps: 7, progress: o.progress, goal: o.goal, target: TUTORIAL_TARGETS[o.step] });
  };
  tell({});
  assert.equal(c.waiting, false);
  c.confirm("join-guild");
  assert.equal(c.waiting, true);
  assert.equal(c.onward(), undefined, "รอคำตอบ = ไม่ข้ามขั้น");
  c.onResult({ requestId: "q0", ok: true });
  assert.equal(c.waiting, true, "รู้ผลแล้วแต่ขั้นใหม่ยังไม่มา");
  tell({ accepted: true });
  assert.equal(c.waiting, false);
  assert.equal(sent.length, 1);
  assert.equal(pages.length, 1);
  assert.match(pages[0]!.lines[0]!, /^รับเควสแล้ว · ต่อไป: ./);
  pages[0]!.go.onPress();
  assert.deepEqual(walks, ["monster"], "ไปหาสไลม์เลย");
  tell({ where: "field" });
  assert.equal(c.onward()?.label, GO_ON, "เพิ่งเข้าประตู ยังไกลสไลม์");
  slimeNear = true;
  assert.equal(c.onward(), undefined);
  tell({ defeats: 3, available: 1 });
  c.onward()!.onPress();
  assert.deepEqual(walks, ["monster", "npc"], "ครบแล้วไปหาโทบี้");
  assert.equal(pages.length, 1, "ขั้นที่ไม่ได้กดรับ ไม่มีหน้าเด้ง");
});
