// (G5.117 · แชมป์ 28 ธ.ค. 2026) หน้าต่างจริงบนหน้าเว็บจำลอง: คำตอบเลือกอาชีพหาย ปุ่มกลับมา · แผนผังธนูไม่หาย
import { doc, type FakeEl } from "./fake-page.ts";
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { VOLLEY } from "@upclass/shared/data/archer.ts";
import { classPaths } from "../src/logic/class-path.ts";
import { changeJobText } from "../src/logic/novice-choice.ts";
import type { GrowthView } from "../src/view/renderer.ts";
const { CLASS_ANSWER_MS, CLASS_NO_ANSWER, ClassPathPage } = await import("../src/ui/class-path-page.ts");
const { ClassChoiceWindow } = await import("../src/ui/class-choice.ts");
const { WARRIOR_PATH } = await import("../src/ui/warrior-career.ts");
const { ARCHER_PATH } = await import("../src/ui/archer-career.ts");
const { ArcherSkillBoard } = await import("../src/ui/archer-skill-board.ts");

const host = () => { doc.body.replaceChildren(); return doc.body as unknown as HTMLElement; };
const buttons = (root: FakeEl, text: RegExp) => root.querySelectorAll("button").filter((b) => !b.hidden && !b.disabled && text.test(b.textContent));

function classPage() {
  let state: "ready" | "classed" = "ready";
  const asked: string[] = [];
  const page = new ClassPathPage(host(), {
    player: () => ({ name: "ก", level: 10 }), growth: () => undefined, paths: () => classPaths({ warrior: WARRIOR_PATH, archer: ARCHER_PATH }),
    state: () => state, choose: (job: string) => (asked.push(job), true), goToTrainer() {},
  } as unknown as ConstructorParameters<typeof ClassPathPage>[1]);
  // Mage เป็นหน้าข้อความ (ไม่ต้องมีแผนผังภาพ)
  page.show("mage");
  const confirm = () => { buttons(doc.body, /^เลือกอาชีพนี้$/)[0]!.click(); buttons(doc.body, /^ยืนยัน$/)[0]!.click(); };
  return { page, asked, confirm, classed: () => (state = "classed") };
}

test("G5.117 class page: no answer in time gives the button back with a reason, and it can be pressed again", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const c = classPage();
    c.confirm();
    assert.deepEqual(c.asked, ["mage"]);
    assert.match(doc.body.textContent, /กำลังตรวจสอบอาชีพของคุณ/);
    assert.equal(buttons(doc.body, /^(ยืนยัน|เลือกอาชีพนี้)$/).length, 0, "ระหว่างรอไม่มีปุ่ม");
    mock.timers.tick(CLASS_ANSWER_MS);
    assert.ok(doc.body.textContent.includes(CLASS_NO_ANSWER));
    c.confirm();
    assert.deepEqual(c.asked, ["mage", "mage"]);
    c.page.result({ ok: true });
    assert.equal(c.page.isOpen, false);
    mock.timers.tick(CLASS_ANSWER_MS);
    assert.equal(c.page.isOpen, false, "ได้คำตอบแล้ว ตัวจับเวลาไม่ทำอะไร");
  } finally {
    mock.timers.reset();
  }
});

test("G5.117 class page: after a reconnect the button returns at once, or the page closes when the class did change", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    const back = classPage();
    back.confirm();
    back.page.noAnswer();
    assert.equal(buttons(doc.body, /^เลือกอาชีพนี้$/).length, 1);
    const done = classPage();
    done.confirm();
    done.classed();
    done.page.update();
    assert.equal(done.page.isOpen, false);
    // ไม่ได้รออยู่: เรียกแล้วไม่มีข้อความผิด
    const idle = classPage();
    idle.page.noAnswer();
    assert.equal(doc.body.textContent.includes(CLASS_NO_ANSWER), false);
    // เหตุผลจริงจากเซิร์ฟเวอร์ยังขึ้นเหมือนเดิม
    idle.confirm();
    idle.page.result({ ok: false, reason: "busy" });
    assert.ok(doc.body.textContent.includes(changeJobText({ ok: false, reason: "busy" })));
  } finally {
    mock.timers.reset();
  }
});

test("G5.147 the shared showcase selects all five classes, opens the existing career, and confirms only the selected first class", () => {
  const asked: string[] = [];
  let state: "ready" | "trainer" = "trainer";
  const page = new ClassPathPage(host(), {
    player: () => ({ name: "ทดสอบ", level: 10 }), growth: () => undefined,
    paths: () => classPaths({ warrior: WARRIOR_PATH, archer: ARCHER_PATH }), state: () => state,
    choose: job => (asked.push(job), true), goToTrainer() {},
  });
  page.show();
  for (const id of ["warrior", "archer", "mage", "assassin", "cleric"]) {
    doc.querySelector(`[data-novice-job="${id}"]`)!.click();
    assert.equal(page.looking, id);
    assert.equal(doc.querySelector(`[data-novice-job="${id}"]`)!.getAttribute("aria-pressed"), "true");
    assert.match(doc.querySelector(".cp-strengths")!.textContent, /.+/);
  }
  assert.equal(asked.length, 0);
  assert.match(doc.querySelector(".cp-choice-status")!.textContent, /ครูนาเดีย/);
  state = "ready";
  page.update();
  doc.querySelector('[data-novice-job="mage"]')!.click();
  doc.querySelector(".cp-detail-action")!.click();
  assert.equal(page.isOpen, false);
  assert.equal(asked.length, 0);
  buttons(doc.body, /^กลับไปเลือกอาชีพ$/).at(-1)!.click();
  assert.equal(page.isOpen, true);
  assert.equal(page.looking, "mage");
  const actions = () => doc.querySelector(".cp-choice-actions")!;
  buttons(actions(), /^ยืนยันเปลี่ยนอาชีพ$/)[0]!.click();
  assert.equal(asked.length, 0);
  buttons(actions(), /^ยกเลิก$/)[0]!.click();
  assert.equal(asked.length, 0);
  buttons(actions(), /^ยืนยันเปลี่ยนอาชีพ$/)[0]!.click();
  buttons(actions(), /^ยืนยัน$/)[0]!.click();
  assert.deepEqual(asked, ["mage"]);
  page.result({ ok: true });
  assert.equal(page.isOpen, false);
});

test("G5.117 small class window: no answer in time gives the button back", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  try {
    host();
    let asked = 0;
    const w = new ClassChoiceWindow(() => (asked++, true));
    w.update({ jobId: "novice" } as GrowthView, 10);
    w.open();
    doc.querySelector('[data-novice-job="archer"]')!.click();
    const go = doc.querySelector('[data-novice="choose"]')!;
    go.click();
    go.click();
    assert.equal(asked, 1);
    assert.equal(w.read().confirmDisabled, true);
    mock.timers.tick(CLASS_ANSWER_MS);
    assert.equal(w.read().confirmDisabled, false);
    assert.equal(w.read().status, CLASS_NO_ANSWER);
    go.click();
    assert.equal(asked, 2);
    w.destroy();
  } finally {
    mock.timers.reset();
  }
});

test("G5.117 Archer board: a refused or unanswered confirm keeps the planned points", () => {
  const stage = host();
  const sent: Record<string, number>[] = [];
  const board = new ArcherSkillBoard(stage, () => {}, () => {}, (ranks) => (sent.push(ranks), true));
  const growth = (rank: number, points: number) => board.sync({ skillRanks: { [VOLLEY.id]: rank }, skillPoints: points, stats: { dex: 5 } } as unknown as GrowthView);
  board.frame.hidden = false;
  growth(0, 5);
  (board as unknown as { select(id: string): void }).select("volley");
  const plus = doc.querySelectorAll("button").find((b) => /วางแต้ม Lv\. 1/.test(b.textContent))!;
  plus.click();
  plus.click();
  const status = () => doc.querySelectorAll(".skw-tip").map((e) => e.textContent).join(" ");
  assert.doesNotMatch(status(), /คืนไม่ได้/);
  assert.match(status(), /รีเซ็ตที่ครูนาเดีย ฟรีถึงเลเวล 30/);
  const confirm = () => buttons(doc.body, /ยืนยันอัปสกิล/)[0]!;
  confirm().click();
  assert.equal(sent.length, 1);
  board.outcome(false);
  confirm().click();
  assert.deepEqual(sent[1], sent[0], "แผนเดิมยังอยู่ ส่งซ้ำได้");
  // สำเร็จ: แผนล้าง เหลือระดับจริงจากเซิร์ฟเวอร์
  growth(2, 3);
  board.outcome(true);
  assert.equal(buttons(doc.body, /ยืนยันอัปสกิล/).length, 0);
});
