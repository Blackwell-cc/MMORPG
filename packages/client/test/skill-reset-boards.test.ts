// (G4.47 G4.48 เจ้าของสั่ง 31 ธ.ค. 2026) หน้าสกิลของทุกอาชีพที่เปิดเล่นต้องมีปุ่ม "รีเซ็ตแต้ม" ทั้งสองทาง:
// กดในหน้าสกิล และปุ่มในหน้าคุยของครูนาเดีย · เปิดหน้าต่างตัวจริงของแต่ละอาชีพบนหน้าเว็บจำลอง ไม่ใช่ตรวจข้อความในไฟล์
// อาชีพใหม่: เติมแถวใน WAYS (ตารางขาดแถว = ตรวจชนิดข้อมูลไม่ผ่าน) · เทสต์นี้ไม่ผ่าน = ผังของอาชีพนั้นยังไม่มีปุ่มรีเซ็ต
import { doc, win, type FakeEl } from "./fake-page.ts";
import { EventEmitter } from "node:events";
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import type { GrowthSnapshot } from "@upclass/shared";
import { CLASS_SKILLS, castableSkills } from "@upclass/shared/data/class-books.ts";
import { equipmentClassOf } from "@upclass/shared/data/equipment.ts";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { FIRST_CLASSES, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { HOTBAR_SLOTS } from "@upclass/shared/hotbar.ts";
import { AUTO_DEFAULT, huntingSkills } from "../src/logic/auto-hunt.ts";
import { HotbarItems, hotbarJob } from "../src/logic/hotbar-items.ts";
import { SKILL_BOARD, ranksDropped, skillBoardOf } from "../src/logic/skill-reset.ts";
import { TH } from "../src/logic/text-th.ts";
import { sceneWith } from "./scene-methods.ts";
const { ArtHud } = await import("../src/art/hud/art-hud.ts");
const { SkillWindow } = await import("../src/ui/skill-window.ts");
const { mage541Picker } = await import("../src/scenes/mage-541-picker.ts");
const { connectCleric } = await import("../playtest/cleric-light.ts");

const R = TH.skills.resetPoints;
const JOBS: readonly NoviceClass[] = ["novice", ...FIRST_CLASSES];

/** ผู้เล่นของอาชีพนี้ตามที่ห้องบอก (ธงใน PlayerView) */
const FLAGS: Readonly<Record<NoviceClass, object>> = {
  novice: { novice: true }, warrior: {}, archer: { archerTrial: true }, assassin: { assassinTrial: true },
  mage: { mageTrial: true }, "soul-binder": { soulBinder:true }, cleric: { mageTrial: true, clericTrial: true },
};
const skillIds = (job: NoviceClass) => job === "novice" ? NOVICE_SKILLS.map((s) => s.id) : [...CLASS_SKILLS[job].book.keys()];
const startOf = (job: NoviceClass, id: string) => job === "novice" ? NOVICE_SKILLS.find((s) => s.id === id)!.startRank : 0;

function growthOf(job: NoviceClass, up: Record<string, number>, left: number, ticket = false): GrowthSnapshot {
  const skillRanks = Object.fromEntries(skillIds(job).map((id) => [id, up[id] ?? startOf(job, id)]));
  return {
    jobId: job, jobLevel: 20, jobMaxLevel: 50, jobExp: 0, jobExpToNext: 1, mp: 50, maxMp: 50, statPoints: 0,
    stats: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    skillRanks, skillPoints: left, ...(job === "cleric" ? {} : { skillTree: job }), ...(ticket ? { skillResetNeedsTicket: true } : {}),
  } as unknown as GrowthSnapshot;
}
/** สกิลที่เรียนไว้ก่อนรีเซ็ต: 2 ท่าแรกที่กดใช้ได้ */
const learnedOf = (job: NoviceClass): Record<string, number> => {
  const ids = job === "novice" ? NOVICE_SKILLS.filter((s) => s.kind !== "passive").map((s) => s.id) : castableSkills(job).map((s) => s.id);
  return { [ids[0]!]: 3, [ids[1]!]: 1 };
};
const refundOf = (job: NoviceClass, ranks: Record<string, number>) => Object.entries(ranks).reduce((n, [id, r]) => n + r - startOf(job, id), 0);

interface Rig { sent: number; gone: number; info: { pending: boolean; canSend: boolean; tickets: number; atTrainer: boolean }; menu(): void; trainer(): void; growth(g: GrowthSnapshot): void; result(text: string): void; }

/** ฉากกับ HUD จำลองที่ใช้เมท็อดจริงของ FieldScene และ ArtHud ในการเลือกว่าเปิดหน้าไหน */
function rig(job: NoviceClass, first: GrowthSnapshot): Rig {
  doc.body.replaceChildren();
  const flags = FLAGS[job] as Parameters<typeof equipmentClassOf>[0];
  assert.equal(equipmentClassOf(flags), job, `${job}: equipmentClassOf ไม่รู้จักอาชีพนี้`);
  const r = { sent: 0, gone: 0, info: { pending: false, canSend: true, tickets: 0, atTrainer: true } } as Rig;
  const send = () => (r.sent++, (r.info.pending = true), true);
  const go = () => void r.gone++;

  const skillWindow = new SkillWindow(doc.body as never);
  skillWindow.setActions({ resetSkills: send, resetInfo: () => r.info, goReset: go, learnSkills: () => true } as never);
  if (SKILL_BOARD[job] === "hud") skillWindow.setGrowth(first as never);
  const shut = { close() {}, isOpen: false };
  const hud: any = Object.create(ArtHud.prototype);
  const portrait = { archer: "Archer", mage: "Mage", cleric: "Cleric" }[job as string];
  Object.assign(hud, { skillWindow, settingsWindow: shut, shopD2: shut, v88: shut, stats: { equipmentClass: equipmentClassOf(flags), ...(portrait ? { rangedPortrait: { job: portrait } } : {}) } });

  const scene: any = sceneWith(["private openSkillReset(): void {"], { skillBoardOf, equipmentClassOf });
  const listeners = new Map<string, Set<(e: any) => void>>();
  const events = new EventEmitter();
  const link = {
    sessionId: "me", room: { name: "field", onMessage: () => () => undefined }, state: { players: new Map([["me", { name: "ก", level: 20, ...flags }]]), monsters: new Map() },
    on: (type: string, fn: (e: any) => void) => { const set = listeners.get(type) ?? new Set(); listeners.set(type, set); set.add(fn); return () => set.delete(fn); },
  };
  Object.assign(scene, {
    link, hud: Object.assign(hud, { notice() {}, windowOpen: () => skillWindow.isOpen }), events, lastGrowth: first, serverNow: 0, world: {},
    newRequestId: () => "x", skillReset: { info: () => r.info, send, go },
    openMage541(this: any) {
      this.mageWindowOpen = true;
      const close = () => { this.mage541Window?.destroy(); this.mage541Window = undefined; this.mageWindowOpen = false; };
      this.mage541Window = mage541Picker({
        cast: () => "", learn: () => true, close, selected: "", ranks: this.lastGrowth.skillRanks, points: this.lastGrowth.skillPoints,
        needsTicket: this.lastGrowth.skillResetNeedsTicket === true, resetSkills: send, goReset: go, resetInfo: () => r.info,
      } as never);
    },
  });
  const clock = { events: new EventEmitter(), scene: { getScenes: () => [scene] } };
  connectCleric(clock as never);
  mock.timers.tick(200);
  stop = () => clock.events.emit("destroy");

  r.menu = () => {
    if (SKILL_BOARD[job] === "hud") skillWindow.toggle(job === "archer");
    else if (SKILL_BOARD[job] === "mage") scene.openMage541();
    else events.emit(`${SKILL_BOARD[job]}:skills`);
  };
  r.trainer = () => scene.openSkillReset();
  r.growth = (g) => {
    scene.lastGrowth = g;
    if (SKILL_BOARD[job] === "hud") skillWindow.setGrowth(g as never);
    scene.mage541Window?.setGrowth(g.skillRanks, g.skillPoints, g.skillResetNeedsTicket === true);
    for (const fn of listeners.get("growth") ?? []) fn(g);
  };
  // ลำดับเดียวกับฉาก: growth ก่อน แล้วบอกผลทุกหน้าต่าง
  r.result = (text) => {
    r.info.pending = false;
    skillWindow.growthOutcome({ kind: "reset", ok: true });
    scene.mage541Window?.resetOutcome(text);
    events.emit("cleric:reset", text);
  };
  return r;
}
let stop = () => {};

const shown = (e: FakeEl): boolean => { for (let n: FakeEl | null = e; n; n = n.parentElement) if (n.hidden) return false; return true; };
const buttons = (text: string) => doc.body.querySelectorAll("button").filter((b) => shown(b) && b.textContent === text);
const boxes = () => doc.body.querySelectorAll(".skr-shade").filter(shown);
const answer = (box: FakeEl, yes: boolean) => box.querySelector(yes ? ".skw-confirm" : ".skw-reset")!.click();

function run(job: NoviceClass, first: GrowthSnapshot, body: (r: Rig) => void): void {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    body(rig(job, first));
  } finally {
    stop();
    mock.timers.reset();
  }
}

test("G4.48 every open class has a row saying which skill page it uses, and its players are recognised", () => {
  assert.deepEqual(Object.keys(SKILL_BOARD).sort(), [...JOBS].sort());
  for (const job of JOBS) assert.equal(skillBoardOf(equipmentClassOf(FLAGS[job] as never)), SKILL_BOARD[job], job);
  assert.equal(skillBoardOf(undefined), "hud");
  assert.equal(skillBoardOf("toString"), "hud");
});

for (const job of JOBS) {
  const ranks = learnedOf(job), back = refundOf(job, ranks);
  const before = growthOf(job, ranks, 0), after = growthOf(job, {}, back);

  test(`G4.48 ${job}: the skill page has the reset button, asks first, sends once and shows the points back at once`, () => run(job, before, (r) => {
    r.menu();
    assert.equal(buttons(R.label).length, 1, `${job}: หน้าสกิลไม่มีปุ่ม "${R.label}" (ใช้ SkillResetButton ของ ui/skill-reset.ts)`);
    assert.doesNotMatch(doc.body.querySelectorAll("button").filter(shown).map((b) => b.textContent).join("|"), /ดูแผน/, job);
    buttons(R.label)[0]!.click();
    assert.equal(boxes().length, 1, `${job}: ต้องถามก่อน`);
    assert.match(boxes()[0]!.textContent, new RegExp(`รีเซ็ตแต้มสกิล\\?.*ได้แต้มคืน ${back} แต้ม`, "s"));
    answer(boxes()[0]!, false);
    assert.deepEqual([r.sent, boxes().length], [0, 0], "ยกเลิก = ไม่ส่ง");
    buttons(R.label)[0]!.click();
    answer(boxes()[0]!, true);
    assert.equal(r.sent, 1);
    assert.equal(buttons(R.label).length, 0, "รอผลอยู่ ปุ่มบอกว่ากำลังรีเซ็ต");
    assert.equal(buttons(R.sending).length, 1);
    buttons(R.sending)[0]!.click();
    assert.deepEqual([r.sent, boxes().length], [1, 0], "กดซ้ำระหว่างรอไม่ส่งซ้ำ");
    r.growth(after);
    r.result(R.done(back, false));
    const button = buttons(R.label)[0]!;
    assert.equal(button.getAttribute("aria-disabled"), "true", "ไม่มีแต้มให้คืนแล้ว");
    assert.match(doc.body.querySelectorAll(".skw-points").filter(shown).map((e) => e.textContent).join("|"), new RegExp(`\\b${back}\\b`), "แต้มคงเหลือใหม่");
  }));

  test(`G4.48 ${job}: the button at the trainer opens this class's own page with the question already open`, () => run(job, before, (r) => {
    r.trainer();
    assert.equal(doc.body.querySelectorAll(".skw-frame").filter(shown).length, 1, `${job}: เปิดหน้าสกิลหน้าเดียว`);
    assert.equal(boxes().length, 1);
    answer(boxes()[0]!, true);
    assert.equal(r.sent, 1);
  }));

  test(`G4.48 ${job}: far from the trainer the button offers the way there; over Lv 30 it needs a ticket`, () => run(job, growthOf(job, ranks, 0, true), (r) => {
    r.info.atTrainer = false;
    r.menu();
    buttons(R.label)[0]!.click();
    assert.match(boxes()[0]!.textContent, /ไปหาครูนาเดียก่อน/);
    answer(boxes()[0]!, true);
    assert.deepEqual([r.sent, r.gone], [0, 1]);
    assert.equal(doc.body.querySelectorAll(".skw-frame").filter(shown).length, 0, "ปิดหน้าต่างก่อนเดิน");
    r.info.atTrainer = true;
    r.trainer();
    assert.equal(boxes().length, 0, "ไม่มีตั๋ว: บอกเหตุผล ไม่ถาม");
    r.info.tickets = 2;
    buttons(R.label)[0]!.click();
    assert.match(boxes()[0]!.textContent, /ใช้การ์ดคืนแต้มสกิล 1 ใบ \(เหลือ 1 ใบ\)/);
  }));

  test(`G4.48 ${job}: after a reset the bar and AUTO drop the skills, potions stay, and learning again brings them back`, () => {
    const bar = new HotbarItems({ getItem: () => "{}", setItem: () => undefined });
    bar.setJob(hotbarJob({ jobId: job, combat: { profile: "novice" } }));
    const none = growthOf(job, {}, 0).skillRanks;
    const [a, b] = Object.keys(ranks) as [string, string];
    bar.jobKnown(before.skillRanks);
    for (const id of skillIds(job)) while (bar.keyOfSkill(id)) bar.clear(bar.keyOfSkill(id)!);
    assert.ok(bar.placeSkill("1", a, before.skillRanks) && bar.placeSkill(HOTBAR_SLOTS.at(-1)!, b, before.skillRanks), "ช่องแรกของหน้า 1 และช่องสุดท้ายของหน้า 2");
    const potions = Object.fromEntries(Object.entries(bar.entries()).filter(([, e]) => e?.kind === "item"));
    const gone = [a, b].filter((id) => !none[id]);
    assert.equal(bar.forget(before.skillRanks, {}), false, "ข้อมูลไม่มีระดับสกิลมา: แถบไม่หาย");
    assert.equal(bar.placeSkill("2", b, before.skillRanks), true, "ท่าเดียวกันวางไว้สองหน้า");
    assert.equal(bar.forget(before.skillRanks, none), true);
    for (const id of gone) assert.equal(bar.keyOfSkill(id), undefined, id);
    assert.deepEqual(Object.fromEntries(Object.entries(bar.entries()).filter(([, e]) => e?.kind === "item")), potions);
    const usable = () => huntingSkills({ ...AUTO_DEFAULT, skills: [a, b] }, bar.entries(), none);
    for (const id of gone) assert.equal(usable().includes(id), false, id);
    assert.equal(bar.forget(none, none), false, "ข้อมูลเดิมซ้ำไม่ทำอะไร");
    const again = bar.learned(none, before.skillRanks);
    assert.deepEqual([...again.placed.map((p) => p.id)].sort(), [...gone].sort());
    assert.deepEqual([bar.keyOfSkill(b, 0), bar.keyOfSkill(b, 1)], ["2", HOTBAR_SLOTS.at(-1)], "กลับช่องเดิมทั้งสองหน้า");
  });
}

for (const job of JOBS)
  test(`G4.48 ${job}: a plan not confirmed yet is cleared by a reset`, () => {
    const ranks = learnedOf(job), back = refundOf(job, ranks);
    run(job, growthOf(job, ranks, 4), (r) => {
      r.menu();
      const left = () => doc.body.querySelectorAll(".skw-points").filter(shown).map((e) => e.textContent).join("|");
      const calm = left();
      const up = () => doc.body.querySelectorAll(".skw-up").find((b) => shown(b) && !b.disabled);
      // เลือกสกิลแรกในผังที่วางแต้มได้
      for (const node of doc.body.querySelectorAll(".skw-node").filter(shown)) if (!up()) node.click();
      assert.ok(up(), `${job}: ไม่มีสกิลที่วางแต้มได้`);
      up()!.click();
      assert.notEqual(left(), calm, "วางแต้มแล้วแต้มคงเหลือลด");
      r.growth(growthOf(job, {}, back + 4));
      r.result(R.done(back, false));
      assert.match(left(), new RegExp(`\\b${back + 4}\\b`), "แผนถูกล้าง แต้มกลับมาครบ");
    });
  });

test("G4.47 Cleric: a plan not confirmed yet is cleared by a reset, and the result shows in the page", () => {
  const first = growthOf("cleric", { "cleric.lance": 3 }, 4);
  run("cleric", first, (r) => {
    r.menu();
    const confirm = () => doc.body.querySelectorAll("button").filter((b) => shown(b) && b.textContent.startsWith("ยืนยันอัปสกิล"))[0]!;
    assert.equal(confirm().disabled, true);
    doc.body.querySelectorAll(".skw-up").filter(shown)[0]!.click();
    assert.match(confirm().textContent, /ยืนยันอัปสกิล · 1 สกิล · 1 แต้ม/);
    // ไม่สำเร็จ: เหตุผลอยู่ในหน้า แผนยังอยู่
    r.info.pending = true;
    r.result(R.reasons["not-at-trainer"]!);
    assert.ok(doc.body.textContent.includes(R.reasons["not-at-trainer"]!));
    assert.match(confirm().textContent, /1 สกิล/);
    r.growth(growthOf("cleric", {}, 7));
    r.result(R.done(3, false));
    assert.ok(doc.body.textContent.includes(R.done(3, false)));
    assert.equal(confirm().disabled, true);
    assert.equal(confirm().textContent, "ยืนยันอัปสกิล");
  });
});

test("G4.47 Cleric: Escape closes the question first, then the page", () => run("cleric", growthOf("cleric", { "cleric.lance": 3 }, 0), (r) => {
  r.trainer();
  const esc = () => { const e: any = { type: "keydown", code: "Escape", target: doc.body, preventDefault() {}, stopImmediatePropagation() {} }; win.run(e, true); };
  esc();
  assert.deepEqual([boxes().length, buttons(R.label).length], [0, 1]);
  esc();
  assert.equal(buttons(R.label).length, 0);
}));

test("G4.48 a plan is dropped only when a rank went down", () => {
  assert.equal(ranksDropped({ a: 2 }, { a: 0 }), true);
  assert.equal(ranksDropped({ a: 2 }, { a: 3, b: 1 }), false);
  assert.equal(ranksDropped(undefined, { a: 0 }), false);
});
