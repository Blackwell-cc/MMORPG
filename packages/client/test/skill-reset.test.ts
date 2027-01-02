// (G4.8 แชมป์ 25 ธ.ค.) ปุ่มรีเซ็ตแต้มของหน้าต่างสกิลทุกอาชีพ: สถานะก่อนกด กล่องยืนยัน คำขอ C2S.resetSkills
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { GrowthSnapshot, ResetSkillsMessage, ResetSkillsResult } from "@upclass/shared";
import { NOVICE_SKILLS, SKILL_RESET } from "@upclass/shared/data/novice-skills.ts";
import { SKILLS } from "@upclass/shared/data/growth.ts";
import { refundPoints, resetBlock, resetConfirmLines, resetCostLine, resetGoLines, resetTipLines, type ResetState } from "../src/logic/skill-reset.ts";
import { GrowthControl } from "../src/scenes/growth-control.ts";
import { TH } from "../src/logic/text-th.ts";

const root = path.resolve(import.meta.dirname, "..");
const R = TH.skills.resetPoints;
const ok: ResetState = { refund: 4, needsTicket: false, tickets: 0, pending: false, canSend: true, atTrainer: true };

test("แต้มที่ได้คืน = ระดับที่เกินระดับเริ่มต้น (ฟันฉับเริ่ม 1 ไม่นับ)", () => {
  assert.equal(refundPoints({ "novice.slash": 3, "novice.calm": 2 }, NOVICE_SKILLS), 4);
  assert.equal(refundPoints({ "novice.slash": 1 }, NOVICE_SKILLS), 0);
  assert.equal(refundPoints(undefined, NOVICE_SKILLS), 0);
  assert.equal(refundPoints({ "warrior.skill1": 4, "warrior.cleave": 1 }, SKILLS), 5, "(G5.92) ดาบกวาดเริ่ม 0 คืนทุกระดับ");
});

test("ก่อนกด: ฟรีถึงเลเวล 30 · เลยแล้วต้องมีตั๋ว · ไม่มีแต้มลงไว้หรือรอผลอยู่ = กดไม่ได้", () => {
  assert.equal(SKILL_RESET.freeUntilLevel, 30);
  assert.equal(resetBlock(ok), undefined);
  assert.equal(resetBlock({ ...ok, refund: 0 }), "nothing");
  assert.equal(resetBlock({ ...ok, pending: true }), "pending");
  assert.equal(resetBlock({ ...ok, canSend: false }), "offline");
  assert.equal(resetBlock({ ...ok, needsTicket: true }), "no-ticket");
  assert.equal(resetBlock({ ...ok, needsTicket: true, tickets: 2 }), undefined);
  assert.equal(resetCostLine(ok), "ตอนนี้: ฟรี");
  assert.equal(resetCostLine({ ...ok, needsTicket: true, tickets: 2 }), "ตอนนี้: ใช้การ์ดคืนแต้มสกิล 1 ใบ · มี 2 ใบ");
  assert.equal(resetCostLine({ ...ok, needsTicket: true }), "ตอนนี้: ไม่มีการ์ดคืนแต้มสกิล ซื้อได้ที่ร้านพริม");
});

test("G4.41 รีเซ็ตได้ที่ครูนาเดียเท่านั้น: อยู่ไกล = กล่องพาไปหา ไม่ใช่กล่องรีเซ็ต", () => {
  const far = { ...ok, atTrainer: false };
  assert.equal(resetBlock(far), "far");
  assert.equal(resetBlock({ ...far, needsTicket: true }), "far", "บอกที่ก่อน แล้วบรรทัดราคาบอกว่าไม่มีตั๋ว");
  assert.equal(resetBlock({ ...far, refund: 0 }), "nothing", "ไม่มีแต้มให้คืน ไม่ต้องเดินไป");
  assert.deepEqual(resetGoLines(far), { title: "ไปหาครูนาเดียก่อน", body: ["รีเซ็ตแต้มสกิลได้ที่ลานฝึกในเมือง", "ฟรีถึงเลเวล 30 หลังจากนั้นใช้ตั๋ว 1 ใบ", "ตอนนี้: ฟรี"], yes: "พาไปหาครู", no: "ยกเลิก" });
  assert.equal(resetGoLines({ ...far, needsTicket: true }).body[2], R.noTicket);
  assert.match(R.reasons["not-at-trainer"]!, /ครูนาเดีย/);
  const button = fs.readFileSync(path.join(root, "src/ui/skill-reset.ts"), "utf8");
  assert.match(button, /if \(this\.asks === "go"\) \{\s*this\.deps\.go\(\);\s*return;/, "คำตอบทำตามที่กล่องถามเท่านั้น");
});

test("ข้อความตอนชี้และกล่องยืนยัน ตามที่เจ้าของสั่ง", () => {
  assert.equal(R.label, "รีเซ็ตแต้ม");
  assert.deepEqual(resetTipLines(ok), ["รีเซ็ตได้ที่ครูนาเดียในเมือง\nฟรีถึงเลเวล 30 หลังจากนั้นใช้การ์ดคืนแต้มสกิล 1 ใบ", "ตอนนี้: ฟรี", "ได้แต้มคืน 4 แต้ม"]);
  assert.deepEqual(resetTipLines({ ...ok, refund: 0 }).slice(-1), [R.nothing]);
  const free = resetConfirmLines(ok);
  assert.equal(free.title, "รีเซ็ตแต้มสกิล?");
  assert.deepEqual(free.body, ["ได้แต้มคืน 4 แต้ม", "ฟรี ไม่ใช้ตั๋ว"]);
  assert.deepEqual(resetConfirmLines({ ...ok, needsTicket: true, tickets: 3 }).body, ["ได้แต้มคืน 4 แต้ม", "ใช้การ์ดคืนแต้มสกิล 1 ใบ (เหลือ 2 ใบ)"]);
  assert.equal(R.done(4, true), "รีเซ็ตแต้มสกิลแล้ว · ได้คืน 4 แต้ม · ใช้การ์ดคืนแต้มสกิล 1 ใบ");
});

function rig(connected = true, canReset = true) {
  const sent: ResetSkillsMessage[] = [];
  const learn: unknown[] = [];
  const notices: Array<{ text: string; tone: string }> = [];
  const outcomes: Array<{ kind: string; ok: boolean }> = [];
  const applied: GrowthSnapshot[] = [];
  let n = 0;
  const control = new GrowthControl({
    link: {
      status: connected ? "connected" : "reconnecting",
      sendLearnSkills: (m: unknown) => (learn.push(m), true),
      ...(canReset ? { sendResetSkills: (m: ResetSkillsMessage) => (sent.push(m), true) } : {}),
    } as never,
    hud: { notice: (text: string, tone: string) => notices.push({ text, tone }), growthOutcome: (o: { kind: string; ok: boolean }) => outcomes.push(o) } as never,
    newRequestId: () => `r${++n}`,
    applyGrowth: (g) => applied.push(g),
  });
  return { control, sent, learn, notices, outcomes, applied };
}

const growth = { skillRanks: { "novice.slash": 1 }, skillPoints: 4 } as unknown as GrowthSnapshot;

test("คำขอรีเซ็ต: ส่งครั้งละ 1 ไม่ซ้อนกับการอัปสกิล ไม่ส่งตอนหลุด เซิร์ฟเวอร์ที่ไม่มีข้อความนี้ไม่ส่ง", () => {
  const { control, sent, learn } = rig();
  assert.equal(control.canReset, true);
  assert.equal(control.requestReset(), true);
  assert.deepEqual(sent, [{ requestId: "r1" }]);
  assert.equal(control.resetBusy, true);
  assert.equal(control.learnBusy, true, "อัปสกิลรอจนรีเซ็ตเสร็จ");
  assert.equal(control.requestReset(), false);
  assert.equal(control.requestLearn({ "novice.push": 1 }), false);
  assert.equal(learn.length, 0);
  const off = rig(false);
  assert.equal(off.control.requestReset(), false);
  assert.equal(off.notices[0]?.text, TH.notConnected);
  const old = rig(true, false);
  assert.equal(old.control.canReset, false);
  assert.equal(old.control.requestReset(), false);
});

test("(G4.66) คืนแต้มสเตตัสฟรี: ส่ง stats ไม่ส่งการ์ด ไม่ซ้อนกัน และบอกว่าฟรี · ต่อใหม่ส่งซ้ำด้วยคำขอเดิม", () => {
  const { control, sent, notices, outcomes } = rig();
  assert.equal(control.requestReset(undefined, undefined, true), true);
  assert.deepEqual(sent, [{ requestId: "r1", stats: true }]);
  assert.equal(control.busy, true);
  assert.equal(control.requestReset(undefined, undefined, true), false);
  control.resend();
  assert.deepEqual(sent[1], { requestId: "r1", stats: true });
  control.onResetResult({ requestId: "r1", ok: true, statReset: true, refunded: 7, ticketUsed: false, growth });
  assert.deepEqual(outcomes, [{ kind: "stats", ok: true }]);
  assert.deepEqual(notices, [{ text: "คืนแต้มสเตตัสแล้ว 7 แต้ม · ฟรี", tone: "good" }]);
  assert.equal(control.busy, false);
});

test("ผลรีเซ็ต: ใช้ข้อมูลของเซิร์ฟเวอร์ บอกแต้มที่ได้คืน ผลซ้ำไม่แจ้งซ้ำ · ไม่ผ่านบอกเหตุ", () => {
  const { control, notices, outcomes, applied } = rig();
  control.requestReset();
  const r: ResetSkillsResult = { requestId: "r1", ok: true, refunded: 4, ticketUsed: false, growth };
  control.onResetResult(r);
  assert.deepEqual(applied, [growth]);
  assert.deepEqual(outcomes, [{ kind: "reset", ok: true }]);
  assert.deepEqual(notices, [{ text: "รีเซ็ตแต้มสกิลแล้ว · ได้คืน 4 แต้ม", tone: "good" }]);
  assert.equal(control.resetBusy, false);
  control.onResetResult({ ...r, repeated: true });
  assert.equal(notices.length, 1, "ผลซ้ำไม่แจ้งซ้ำ");
  control.requestReset();
  control.onResetResult({ requestId: "r2", ok: false, reason: "no-ticket", refunded: 0, ticketUsed: false, growth });
  assert.deepEqual(notices.at(-1), { text: "ไม่มีการ์ดคืนแต้มสกิล", tone: "warn" });
});

test("รีเซ็ตที่ค้าง: หมดเวลาแจ้งครั้งเดียว · ต่อใหม่ส่งซ้ำด้วยรหัสเดิม · ถูกปฏิเสธปลดปุ่ม", () => {
  const a = rig();
  a.control.requestReset();
  a.control.resend();
  assert.deepEqual(a.sent, [{ requestId: "r1" }, { requestId: "r1" }]);
  a.control.expire(performance.now() + 60_000);
  assert.equal(a.control.resetBusy, false);
  assert.deepEqual(a.outcomes, [{ kind: "reset", ok: false }]);
  const b = rig();
  b.control.requestReset();
  assert.equal(b.control.onRejected({ requestId: "r1", reason: "dead" } as never), true);
  assert.equal(b.control.resetBusy, false);
});

test("หน้าต่างสกิลทุกอาชีพใช้ปุ่มเดียวกัน ไม่มีปุ่ม ดูแผน และ รีแต้ม เดิม", () => {
  for (const f of ["src/ui/skill-window.ts", "src/ui/archer-skill-board.ts", "src/scenes/mage-541-picker.ts"]) {
    const src = fs.readFileSync(path.join(root, f), "utf8");
    assert.match(src, /new SkillResetButton\(ui\.summary/, f);
    assert.doesNotMatch(src, /ดูแผน ·/, f);
  }
  const knife = fs.readFileSync(path.join(root, "src/ui/assassin-skill-board.ts"), "utf8");
  assert.match(knife, /live && new SkillResetButton\(ui\.summary/, "(G4.41) ผังนักฆ่าในเกมจริงใช้ปุ่มเดียวกัน");
  assert.match(knife, /if\(resetPoints\) resetPoints\.render\(\);\s*else ui\.summary\.textContent=`ดูแผน/, "ดูแผนเหลือเฉพาะหน้าทดลองของ Codex");
  const light = fs.readFileSync(path.join(root, "playtest/cleric-board.ts"), "utf8");
  assert.match(light, /reset &&\s*new SkillResetButton\(ui\.summary/, "(G4.47) ผัง Cleric ในเกมจริงใช้ปุ่มเดียวกัน");
  assert.match(light, /if \(resetPoints\) resetPoints\.render\(\);\s*else ui\.summary\.textContent = `ดูแผน/, "ดูแผนเหลือเฉพาะหน้าทดลอง");
  const mage = fs.readFileSync(path.join(root, "src/scenes/mage-541-picker.ts"), "utf8");
  assert.doesNotMatch(mage, /textContent="รีแต้ม"/);
  const scene = fs.readFileSync(path.join(root, "src/scenes/FieldScene.ts"), "utf8");
  assert.match(scene, /resetSkills: \(\) => this\.growthReq\.requestReset\(\)/);
  assert.match(scene, /l\.on\("resetSkillsResult"/);
  assert.match(scene, /e\.targetId === CLASS_TRAINER_ID \? \{ label: TH\.skills\.resetPoints\.talk, onPress: \(\) => this\.openSkillReset\(\)/, "(G4.41) ปุ่มในหน้าคุยของครู");
});
