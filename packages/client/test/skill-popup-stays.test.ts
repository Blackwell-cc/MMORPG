// (G15.72 เจ้าของสั่ง 1 ม.ค. 2027) กด "ยืนยันอัปสกิล" แล้วหน้าสกิลเปิดค้างที่สกิลเดิม ทุกอาชีพ ตัวเลขอัปเดตในหน้าเดิม กดต่อได้ทันที
// หน้าต่างตัวจริงของแต่ละอาชีพ + GrowthControl ตัวจริง · เซิร์ฟเวอร์จำลองตอบด้วยข้อมูลเติบโตใหม่เหมือนห้องจริง
// อาชีพใหม่: SKILL_BOARD บังคับให้มีแถวอยู่แล้ว (skill-reset-boards.test.ts) เทสต์นี้วนทุกแถวเอง
import { doc, type FakeEl } from "./fake-page.ts";
import { EventEmitter } from "node:events";
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import type { GrowthSnapshot, LearnSkillsMessage } from "@upclass/shared";
import { CLASS_SKILLS } from "@upclass/shared/data/class-books.ts";
import { NOVICE_SKILLS } from "@upclass/shared/data/novice-skills.ts";
import { FIRST_CLASSES, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { SKILL_BOARD } from "../src/logic/skill-reset.ts";
import { TH } from "../src/logic/text-th.ts";
import { GrowthControl } from "../src/scenes/growth-control.ts";
import { sceneText, sceneWith } from "./scene-methods.ts";
const { SkillWindow } = await import("../src/ui/skill-window.ts");
const { mage541Picker } = await import("../src/scenes/mage-541-picker.ts");
const { connectCleric } = await import("../playtest/cleric-light.ts");

const JOBS: readonly NoviceClass[] = ["novice", ...FIRST_CLASSES];
const WAIT = "กำลังบันทึก…";
const defs = (job: NoviceClass) => job === "novice" ? NOVICE_SKILLS : [...CLASS_SKILLS[job].book.values()];
/** ท่าที่ไม่มีเงื่อนไขก่อนเรียน: ลงแต้มได้ตั้งแต่เริ่ม */
const free = (job: NoviceClass) => defs(job).filter((s) => {
  const d = s as { needs?: unknown; needsAny?: unknown; alsoNeeds?: unknown; mastery?: unknown; pointGate?: unknown; inGame?: boolean };
  return !d.needs && !d.needsAny && !d.alsoNeeds && !d.mastery && !d.pointGate && d.inGame !== false;
});

function growthOf(job: NoviceClass, up: Record<string, number>, left: number): GrowthSnapshot {
  return {
    jobId: job, jobLevel: 20, jobMaxLevel: 50, jobExp: 0, jobExpToNext: 1, mp: 50, maxMp: 50, statPoints: 0,
    stats: { str: 5, agi: 5, vit: 5, int: 5, dex: 5, luk: 5 }, statsAdded: { str: 0, agi: 0, vit: 0, int: 0, dex: 0, luk: 0 },
    skillRanks: Object.fromEntries(defs(job).map((s) => [s.id, up[s.id] ?? s.startRank])), skillPoints: left,
    ...(job === "cleric" ? {} : { skillTree: job }),
  } as unknown as GrowthSnapshot;
}

interface Rig { sent: LearnSkillsMessage[]; control: GrowthControl; growth: GrowthSnapshot; open(): void; yes(): void; no(reason: string): void; mage(): { showResult(text: string): void } | undefined }

/** หน้าสกิลของอาชีพนี้ต่อกับ GrowthControl ตัวจริงแบบเดียวกับฉาก (ข้อมูลเติบโตมาก่อน แล้วบอกผล) */
function rig(job: NoviceClass, first: GrowthSnapshot): Rig {
  doc.body.replaceChildren();
  const r = { sent: [], growth: first } as unknown as Rig;
  const skillWindow = new SkillWindow(doc.body as never);
  const events = new EventEmitter();
  const listeners = new Map<string, Set<(e: any) => void>>();
  let id = 0;
  const link = {
    status: "connected", sessionId: "me", room: { name: "field", onMessage: () => () => undefined },
    state: { players: new Map([["me", { name: "ก", level: 20 }]]), monsters: new Map() },
    sendLearnSkills: (m: LearnSkillsMessage) => (r.sent.push(m), true),
    on: (type: string, fn: (e: any) => void) => { const set = listeners.get(type) ?? new Set(); listeners.set(type, set); set.add(fn); return () => set.delete(fn); },
  };
  const shared = "private showLearnResult(ok: boolean, text: string): void {";
  const scene: any = sceneText.includes(`\n  ${shared}`) ? sceneWith([shared], {}) : { showLearnResult(this: any, ok: boolean, text: string) { this.mage541Window?.outcome(ok, text); } };
  const apply = (g: GrowthSnapshot) => {
    r.growth = scene.lastGrowth = g;
    if (SKILL_BOARD[job] === "hud") skillWindow.setGrowth(g as never);
    scene.mage541Window?.setGrowth(g.skillRanks, g.skillPoints, false);
  };
  const control = new GrowthControl({
    link: link as never,
    hud: { notice() {}, growthOutcome: (o: never) => skillWindow.growthOutcome(o) } as never,
    newRequestId: () => `s${++id}`,
    applyGrowth: apply,
    failed: (kind, text) => void (kind === "skills" && scene.showLearnResult(false, text)),
  });
  r.control = control;
  const info = () => ({ pending: control.learnBusy, canSend: true, tickets: 0, atTrainer: true });
  const learn = (ranks: Record<string, number>) => control.requestLearn(ranks);
  Object.assign(scene, {
    link, events, lastGrowth: first, serverNow: 0, world: {}, hud: { notice() {} }, newRequestId: () => `c${++id}`,
    skillReset: { info, send: () => false, go() {} }, sendSkills: learn,
  });
  skillWindow.setActions({ learnSkills: learn, resetInfo: info } as never);
  apply(first);
  const clock = { events: new EventEmitter(), scene: { getScenes: () => [scene] } };
  connectCleric(clock as never);
  mock.timers.tick(200);
  stop = () => clock.events.emit("destroy");

  r.mage = () => scene.mage541Window;
  r.open = () => {
    if (SKILL_BOARD[job] === "hud") return skillWindow.open(job === "archer");
    if (SKILL_BOARD[job] === "cleric") return void events.emit("cleric:skills");
    const close = () => { scene.mage541Window?.destroy(); scene.mage541Window = undefined; };
    scene.mage541Window = mage541Picker({
      cast: () => "", learn, close, selected: "", ranks: r.growth.skillRanks, points: r.growth.skillPoints,
      needsTicket: false, resetSkills: () => false, goReset() {}, resetInfo: info,
    } as never);
  };
  const answer = (ok: boolean, reason: string | undefined, growth: GrowthSnapshot, ranks: Record<string, number>, spent: number) => {
    const e = { requestId: r.sent.at(-1)!.requestId, ok, ranks, spent, growth, ...(reason ? { reason } : {}) } as never;
    control.onLearnResult(e);
    scene.showLearnResult(ok, ok ? "เรียนสกิลสำเร็จ" : TH.skills.reasons[reason!]!);
    for (const fn of listeners.get("learnSkillsResult") ?? []) fn(e);
  };
  r.yes = () => {
    const want = Object.fromEntries(Object.entries(r.sent.at(-1)!.ranks).filter(([k, v]) => v !== r.growth.skillRanks[k]));
    const spent = Object.entries(want).reduce((n, [k, v]) => n + v - r.growth.skillRanks[k]!, 0);
    answer(true, undefined, { ...r.growth, skillRanks: { ...r.growth.skillRanks, ...want }, skillPoints: r.growth.skillPoints - spent }, want, spent);
  };
  r.no = (reason) => answer(false, reason, { ...r.growth }, {}, 0);
  return r;
}
let stop = () => {};

function run(job: NoviceClass, first: GrowthSnapshot, body: (r: Rig) => void): void {
  mock.timers.enable({ apis: ["setInterval"] });
  try {
    const r = rig(job, first);
    r.open();
    body(r);
  } finally {
    stop();
    mock.timers.reset();
  }
}

const shown = (e: FakeEl): boolean => { for (let n: FakeEl | null = e; n; n = n.parentElement) if (n.hidden) return false; return true; };
const all = (css: string) => doc.body.querySelectorAll(css).filter(shown);
const pages = () => all(".skw-frame").length;
const up = () => all(".skw-up")[0]!;
const confirm = () => all(".skw-confirm").find((b) => b.closest(".skw-detail"))!;
const level = () => all(".skw-detail-lv")[0]!.textContent;
const detail = () => all(".skw-detail")[0]!.textContent;
const status = () => all(".skw-tip")[0]!.textContent;
const failed = () => all(".skw-tip")[0]!.classList.contains("failed");
const points = () => Number(/\d+/.exec(all(".skw-points")[0]!.textContent)![0]);
const chosen = () => all(".skw-node").filter((n) => n.getAttribute("aria-pressed") === "true").map((n) => n.dataset.skill);
/** ผังวาดช่องใหม่ได้ (Mage): หาช่องใหม่ทุกครั้ง · รหัสบนช่องของบางอาชีพเป็นชื่อสั้น */
const pick = (job: NoviceClass, id: string) => {
  const def = defs(job).find((s) => s.id === id)! as { codexId?: string };
  const node = all(".skw-node").find((n) => [id, def.codexId, id.split(".").at(-1)].includes(n.dataset.skill!));
  assert.ok(node, `${job}: ไม่มีช่อง ${id}`);
  node.click();
};

test("G15.72 the scene hands every answer to the pages outside the HUD, and Cleric sends through GrowthControl", () => {
  assert.match(sceneText, /readonly sendSkills = \(ranks: Record<string, number>\): boolean => this\.growthReq\.requestLearn\(ranks\);/);
  assert.match(sceneText, /if \(kind === "skills"\) this\.showLearnResult\(false, text\);/);
  assert.match(sceneText, /this\.growthReq\.onLearnResult\(e\);\n\s*this\.showLearnResult\(e\.ok,/);
});

for (const job of JOBS) {
  const [skill, other] = free(job);

  test(`G15.72 ${job}: confirm keeps the page on the same skill and the next rank can be added right away`, () => run(job, growthOf(job, {}, 5), (r) => {
    const start = skill!.startRank;
    pick(job, skill!.id);
    const at = chosen();
    for (const rank of [start + 1, start + 2]) {
      const left = points();
      up().click();
      confirm().click();
      assert.equal(r.sent.length, rank - start, `${job}: ส่งหนึ่งคำขอต่อการยืนยัน`);
      assert.equal(r.sent.at(-1)!.ranks[skill!.id], rank);
      // รอคำตอบ: หน้ายังเปิด ปุ่มบอกว่ากำลังบันทึก กดซ้ำไม่ส่งซ้ำ
      assert.equal(pages(), 1, `${job}: หน้าสกิลปิดเองหลังกดยืนยัน`);
      assert.equal(confirm().textContent, WAIT, job);
      assert.ok(!all(".skr-btn").some((b) => b.textContent === TH.skills.resetPoints.sending), `${job}: กำลังอัปสกิล ปุ่มรีเซ็ตไม่บอกว่ากำลังรีเซ็ต`);
      confirm().disabled = up().disabled = false;
      confirm().click();
      up().click();
      assert.equal(r.sent.length, rank - start, `${job}: กดซ้ำระหว่างรอไม่ส่งซ้ำ`);
      r.yes();
      assert.equal(pages(), 1, `${job}: หน้าสกิลปิดเองหลังบันทึก`);
      assert.deepEqual(chosen(), at, `${job}: ต้องอยู่ที่สกิลเดิม`);
      assert.match(level(), new RegExp(`Lv\\. ${rank} /`), job);
      assert.equal(points(), left - 1, `${job}: แต้มคงเหลือ`);
      assert.equal(up().disabled, false, `${job}: อัประดับต่อไปได้ทันที`);
      assert.match(up().textContent, new RegExp(`Lv\\. ${rank + 1}`), job);
      assert.match(confirm().textContent, /^ยืนยันอัปสกิล$/, job);
      assert.equal(confirm().disabled, true, "ยังไม่วางแต้มใหม่");
    }
  }));

  test(`G15.72 ${job}: looking at another skill while it saves does not jump back`, () => run(job, growthOf(job, {}, 5), (r) => {
    pick(job, skill!.id);
    up().click();
    pick(job, other!.id);
    const at = chosen();
    confirm().click();
    assert.deepEqual(chosen(), at, `${job}: กดยืนยันแล้วเด้งไปสกิลอื่น`);
    r.yes();
    assert.deepEqual(chosen(), at, `${job}: บันทึกแล้วเด้งไปสกิลอื่น`);
  }));

  test(`G15.72 ${job}: a refused, lost or unsent confirm says why in the page and keeps the plan`, () => run(job, growthOf(job, {}, 5), (r) => {
    pick(job, skill!.id);
    up().click();
    const ready = confirm().textContent;
    assert.equal(failed(), false, job);
    confirm().click();
    r.no("not-enough-points");
    assert.equal(pages(), 1, job);
    assert.ok(detail().includes(TH.skills.reasons["not-enough-points"]!), `${job}: ${status()}`);
    // AUTO ร่ายอยู่ข้างหลัง: ข้อความร่ายเวทไม่ทับเหตุผล
    r.mage()?.showResult("เริ่มร่ายเวท");
    assert.ok(detail().includes(TH.skills.reasons["not-enough-points"]!), `${job}: ${status()}`);
    assert.equal(failed(), true, `${job}: มือถือเห็นเหตุผลเหนือปุ่ม (mobile.css .skw-tip.failed)`);
    assert.deepEqual([confirm().textContent, confirm().disabled], [ready, false], `${job}: แผนยังอยู่ กดอีกครั้งได้`);
    confirm().click();
    r.control.expire(performance.now() + 60_000);
    assert.equal(pages(), 1, job);
    assert.ok(detail().includes(TH.requestTimeout), `${job}: ${status()}`);
    assert.deepEqual([confirm().textContent, confirm().disabled], [ready, false], job);
    const before = r.sent.length;
    (r.control as any).host.link.status = "reconnecting";
    confirm().click();
    assert.equal(r.sent.length, before);
    assert.equal(pages(), 1, job);
    assert.match(status(), /ยังไม่ได้ส่ง/, job);
    assert.deepEqual([confirm().textContent, confirm().disabled], [ready, false], job);
  }));

  test(`G15.72 ${job}: no points left and the highest rank are written on the button, the page stays until the player closes it`, () => {
    run(job, growthOf(job, {}, 1), (r) => {
      pick(job, skill!.id);
      up().click();
      confirm().click();
      r.yes();
      assert.deepEqual([pages(), points(), up().disabled], [1, 0, true], job);
      assert.match(up().textContent, /แต้มสกิลหมด/, job);
    });
    run(job, growthOf(job, { [skill!.id]: skill!.maxRank - 1 }, 3), (r) => {
      pick(job, skill!.id);
      up().click();
      confirm().click();
      r.yes();
      assert.deepEqual([pages(), points(), up().disabled], [1, 2, true], job);
      assert.match(up().textContent, /ระดับสูงสุดแล้ว/, job);
      all(".d2-close")[0]!.click();
      assert.equal(pages(), 0, `${job}: ปุ่มปิดยังปิดได้`);
    });
  });
}
