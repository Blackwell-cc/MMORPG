// (G5.81 + G4.8 แชมป์ ทีม H 25 ธ.ค. 2026 เจ้าของสั่ง) ผังสกิล Novice และรีเซ็ตแต้มสกิลผ่านห้องจริง
// เซฟในหน่วยความจำ · นาฬิกาทดสอบ · ไม่มีเสียง ไม่มีเบราว์เซอร์
// - Novice ได้ฟันฉับระดับ 1 ตั้งแต่เริ่ม · สกิล Warrior Archer Mage = class-locked (ลงแต้มและใช้) · ท่าเดิม warrior.skill1 = ฟันฉับ
// - ตัวเลขทุกสกิล (ดาเมจ มานา คูลดาวน์ ฟื้นเลือด ติดตัว) อ่านจากตาราง data/novice-skills.ts
// - เซฟเก่าที่ตัว Novice ลงแต้ม Warrior ไว้: แต้มเต็มในผัง Novice · เปลี่ยนอาชีพแล้วแต้ม Novice หาย ติดตัว Novice เลิกทำงาน
// - รีเซ็ต: ฟรีถึง Lv 30 · requestId เดิม = ผลเดิม · ไม่มีแต้ม / ล้มอยู่ / กำลังออกท่า / Lv 31 ไม่มีตั๋ว · HP ไม่เกินค่าสูงสุดใหม่
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type ChangeJobResult, type GrowthSnapshot, type LearnSkillsResult, type ResetSkillsResult } from "@upclass/shared";
import { NOVICE_SKILL_BOOK, NOVICE_SKILLS, NOVICE_SLASH_AREA, noviceSkillDamage, noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { ARCHER_SKILL_BOOK } from "@upclass/shared/data/archer.ts";
import { WARRIOR_BASH, WARRIOR_BASIC_COMBO, WARRIOR_SKILL1, WARRIOR_SKILLS, warriorSkillDamage } from "@upclass/shared/data/warrior.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { seatCombatStats, seatMpRegen } from "../../src/growth/combat-stats.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, join, until, newRequestId, sendAndWait, type TestPlayer,metTrainer } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => {
  setNoviceMode(true);
  server = await bootFreePort(createServer(createMemoryServices(), { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => {
  setNoviceMode(true);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => {
  await server.shutdown();
  setNoviceMode(false);
});

const def = (id: string) => NOVICE_SKILL_BOOK.get(id)!;

async function novice(skills: Record<string, number> = {}, others: Array<{ x: number; y: number }> = []) {
  const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }, ...others], spawn: { x: 1000, y: 800 } });
  const p = await join(server, room, `g581-${newRequestId()}`, "มือใหม่");
  await until(() => p.growths.length > 0, "growth แรก");
  const rt = () => room["runtimes"].get(p.sessionId)!;
  const st = () => room.state.players.get(p.sessionId)!;
  p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
  await until(() => st().level === 10, "Lv10");
  await rt().saves;
  rt().growth.jobLevel = 10; // 9 skill points, like a Novice who farmed to the job change
  Object.assign(rt().growth.record.skillsLearned, skills);
  rt().growth.mp = 999;
  (room as unknown as { atTrainer: () => boolean }).atTrainer = () => true; // (G4.41) the reset rules themselves; the place is tested below and in town
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 10_000_000;
  m.stun(room.now + 1e9);
  const learnResults: LearnSkillsResult[] = [];
  const resets: ResetSkillsResult[] = [];
  p.sdk.onMessage(S2C.learnSkillsResult, (r: LearnSkillsResult) => learnResults.push(r));
  p.sdk.onMessage(S2C.resetSkillsResult, (r: ResetSkillsResult) => resets.push(r));
  const learn = async (ranks: Record<string, number>) => {
    const n = learnResults.length;
    p.sdk.send(C2S.learnSkills, { requestId: newRequestId(), ranks });
    await until(() => learnResults.length > n, "learnSkillsResult");
    return learnResults[n]!;
  };
  const reset = async (requestId = newRequestId()) => {
    const n = resets.length;
    p.sdk.send(C2S.resetSkills, { requestId });
    await until(() => resets.length > n, "resetSkillsResult");
    return resets[n]!;
  };
  const snap = (): GrowthSnapshot => rt().growth.snapshot(st().level);
  return { room, p, rt, st, learn, reset, snap };
}

/** One attack; resolves once the server answered it (an action of ours or a rejection). */
async function attack(room: import("../../src/rooms/FieldRoom.ts").FieldRoom, p: TestPlayer, msg: Record<string, unknown>) {
  const acts = p.actions.length, rej = p.rejected.length;
  const requestId = newRequestId();
  await sendAndWait(room, p, C2S.attack, { requestId, aimX: 1100, aimY: 800, targetId: "slime-1", ...msg });
  await until(() => p.actions.length > acts || p.rejected.length > rej, "attack answer");
  return { action: p.actions.slice(acts).find((a) => a.requestId === requestId), rejected: p.rejected.slice(rej).find((r) => r.requestId === requestId) };
}
const pendingOf = (room: import("../../src/rooms/FieldRoom.ts").FieldRoom, actionId: string) =>
  (room["pendingHits"] as Array<{ actionId: string; baseDamage?: number; beat: { damage: number } }>).filter((h) => h.actionId === actionId);
const idle = (room: import("../../src/rooms/FieldRoom.ts").FieldRoom, ms: number) => { for (let t = 0; t < ms; t += 50) room.advance(50); };

test("G5.81 table: 3 actives + 3 passives, max rank 5, actives at least 6 MP, only slash starts learned", () => {
  assert.deepEqual(NOVICE_SKILLS.map((s) => s.id), ["novice.slash", "novice.push", "novice.breath", "novice.vigor", "novice.body", "novice.calm"]);
  for (const s of NOVICE_SKILLS) {
    assert.equal(s.maxRank, 5, s.id);
    assert.equal(s.effect.length, 5, s.id);
    assert.equal(s.startRank, s.id === "novice.slash" ? 1 : 0, s.id);
    if (s.kind === "active") assert.ok(s.mpCost >= 6, `${s.id} MP ${s.mpCost}`);
    else assert.equal(s.mpCost, 0, s.id);
  }
  assert.equal(def("novice.slash").move, WARRIOR_SKILL1.moveId);
  assert.equal(def("novice.push").move, WARRIOR_BASH.moveId);
  assert.equal(def("novice.slash").cooldownMs, WARRIOR_SKILL1.cooldownMs, "slash keeps the sweep's cooldown");
  assert.equal(def("novice.push").cooldownMs, WARRIOR_BASH.cooldownMs, "push keeps the shield bash's cooldown");
  // The skill window shows these numbers; the server deals exactly these.
  // (G5.111) rank 5 now gives what rank 3 gave before.
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((r) => noviceSkillDamage("novice.slash", r)), [0, 60, 64, 69, 73, 78]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((r) => noviceSkillDamage("novice.push", r)), [0, 50, 55, 60, 65, 70]);
  for (const id of ["novice.breath", "novice.vigor", "novice.body", "novice.calm", "warrior.skill1"]) assert.equal(noviceSkillDamage(id, 1), undefined, id);
  // Text never points at another class's skill or move (a new player does not know them).
  const others = [...SKILL_BY_ID.values(), ...ARCHER_SKILL_BOOK.values()].map((s) => s.name)
    .concat(Object.values(WARRIOR_SKILLS).map((m) => m.name)).filter((n): n is string => typeof n === "string" && n.length > 2);
  for (const s of NOVICE_SKILLS) for (const name of others) assert.ok(!s.detail.includes(name), `${s.id} text names "${name}"`);
  assert.ok(!def("novice.slash").detail.includes("{v}") && !def("novice.push").detail.includes("{v}"), "damage is shown as a number, not {v}%");
});

test("G5.81 Novice tree: own points only, old Warrior points refunded in full, class skills locked", async () => {
  const { room, p, learn, snap } = await novice({ "warrior.skill1": 3, "warrior.thrust": 2 });
  const s = snap();
  assert.equal(s.skillTree, "novice");
  assert.equal(s.skillPoints, 9, "old Warrior points do not count on the Novice tree");
  assert.equal(s.skillRanks["novice.slash"], 1);
  assert.equal(s.skillRanks["warrior.skill1"], undefined);
  assert.equal(s.skillResetNeedsTicket, undefined);
  const locked = await learn({ "warrior.thrust": 3 });
  assert.equal(locked.ok, false);
  assert.equal(locked.reason, "class-locked");
  for (const skillId of ["warrior.thrust", "warrior.storm", "archer.pierce"]) {
    const { rejected } = await attack(room, p, { kind: "skill", skillId });
    assert.equal(rejected?.reason, "class-locked", skillId);
  }
  assert.equal((await attack(room, p, { kind: "skill", skillId: "novice.vigor" })).rejected?.reason, "unknown-skill", "a passive is not cast");
  assert.equal((await attack(room, p, { kind: "skill", skillId: "novice.breath" })).rejected?.reason, "not-learned");
  const ok = await learn({ "novice.push": 1, "novice.vigor": 2 });
  assert.equal(ok.ok, true, JSON.stringify(ok));
  assert.equal(snap().skillPoints, 6);
  assert.equal(snap().skillRanks["novice.vigor"], 2);
});

test("G5.81 slash from the start: sweep move, 6 MP, 60 × rank % · old id warrior.skill1 is slash", async () => {
  const { room, p, rt } = await novice();
  const mp = rt().growth.mp;
  const { action } = await attack(room, p, { kind: "skill" });
  assert.equal(action?.moveId, WARRIOR_SKILL1.moveId);
  assert.equal(rt().growth.mp, mp - def("novice.slash").mpCost);
  const sweep = warriorSkillDamage(WARRIOR_SKILL1.moveId, 1, WARRIOR_SKILL1.beats[0]!.damage);
  assert.equal(sweep, 60);
  assert.deepEqual(pendingOf(room, action!.actionId).map((h) => h.baseDamage), [60]);
  assert.equal(rt().skillReadyAt.get(WARRIOR_SKILL1.moveId), action!.startedAt + def("novice.slash").cooldownMs);
  idle(room, 2000);
  rt().growth.record.skillsLearned["novice.slash"] = 4; // rank 5
  const again = await attack(room, p, { kind: "skill", skillId: "warrior.skill1" });
  assert.equal(again.action?.moveId, WARRIOR_SKILL1.moveId);
  assert.deepEqual(pendingOf(room, again.action!.actionId).map((h) => h.baseDamage), [78]);
});

test("G5.110 slash is a small fan: hits in front, misses what the Warrior sweep reached, no Warrior rank bonus", async () => {
  const at = (deg: number, d: number) => ({ x: 1000 + Math.cos(deg * Math.PI / 180) * d, y: 800 + Math.sin(deg * Math.PI / 180) * d });
  const { room, p, rt } = await novice({}, [at(35, 170), at(0, 300), at(75, 190)]);
  const mobs = [1, 2, 3, 4].map((n) => room.monster(`slime-${n}`)!);
  for (const m of mobs) { m.state.maxHp = m.state.hp = 10_000_000; m.stun(room.now + 1e9); }
  for (const rank of [1, 5]) {
    rt().growth.mp = 999;
    rt().growth.record.skillsLearned["novice.slash"] = rank - 1;
    for (const m of mobs) m.state.hp = m.state.maxHp;
    const { action } = await attack(room, p, { kind: "skill" });
    const pending = room["pendingHits"].filter((h) => h.actionId === action!.actionId);
    assert.equal(pending.length, 1, "one beat, no second wave");
    assert.equal(pending[0]!.beat.reach, NOVICE_SLASH_AREA.reach);
    idle(room, 2000);
    assert.deepEqual(mobs.map((m) => m.state.hp < m.state.maxHp), [true, true, false, false], `rank ${rank}`);
  }
  assert.deepEqual([WARRIOR_SKILL1.beats[0]!.reach, Math.round(WARRIOR_SKILL1.spread! * 180 / Math.PI)], [320, 164], "Warrior unchanged");
});

test("G5.81 push: shield bash move, 8 MP, 50 × rank %, bash cooldown", async () => {
  const { room, p, rt } = await novice({ "novice.push": 5 });
  const mp = rt().growth.mp;
  const { action } = await attack(room, p, { kind: "skill", skillId: "novice.push" });
  assert.equal(action?.moveId, WARRIOR_BASH.moveId);
  assert.equal(rt().growth.mp, mp - skillMpCost("novice.push", 5));
  assert.deepEqual(pendingOf(room, action!.actionId).map((h) => h.baseDamage), [70]);
  assert.equal(rt().skillReadyAt.get(WARRIOR_BASH.moveId), action!.startedAt + WARRIOR_BASH.cooldownMs);
});

test("G5.81 vigor raises the basic hit; body raises max HP; calm raises MP regen", async () => {
  const plain = await novice();
  const a = await attack(plain.room, plain.p, { kind: "basic" });
  assert.deepEqual(pendingOf(plain.room, a.action!.actionId).map((h) => h.baseDamage), [undefined], "no vigor: unchanged");
  const hpBefore = seatCombatStats(plain.rt().growth, 10).maxHp;
  const regenBefore = seatMpRegen(plain.rt().growth, false)!;
  await server.cleanup();

  const strong = await novice({ "novice.vigor": 5, "novice.body": 5, "novice.calm": 5 });
  const b = await attack(strong.room, strong.p, { kind: "basic" });
  const beat = WARRIOR_BASIC_COMBO[0]!.beats[0]!.damage;
  assert.deepEqual(pendingOf(strong.room, b.action!.actionId).map((h) => h.baseDamage), [Math.round(beat * 115 / 100)]);
  assert.equal(seatCombatStats(strong.rt().growth, 10).maxHp, Math.round(hpBefore * 118 / 100));
  assert.ok(Math.abs(seatMpRegen(strong.rt().growth, false)! - regenBefore * 1.75) < 1e-9);
});

test("G5.81 breath heals at once, costs 10 MP, has its own cooldown, refuses at full HP", async () => {
  const { room, p, rt, st } = await novice({ "novice.breath": 1 });
  st().hp = 10;
  const mp = rt().growth.mp;
  const { action } = await attack(room, p, { kind: "skill", skillId: "novice.breath" });
  const heal = Math.ceil(st().maxHp * noviceSkillEffect("novice.breath", 1) / 100);
  assert.equal(action?.moveId, "novice.breath");
  assert.equal(action?.healed, heal);
  assert.equal(st().hp, 10 + heal);
  assert.equal(rt().growth.mp, mp - def("novice.breath").mpCost);
  assert.equal((await attack(room, p, { kind: "skill", skillId: "novice.breath" })).rejected?.reason, "cooldown");
  idle(room, def("novice.breath").cooldownMs + 100);
  st().hp = st().maxHp;
  assert.equal((await attack(room, p, { kind: "skill", skillId: "novice.breath" })).rejected?.reason, "full-hp");
});

test("G5.81 job change: Novice points leave with the tree, the new class starts with today's points, Novice passives stop", async () => {
  const { room, p, rt, learn, snap } = await novice();
  assert.equal((await learn({ "novice.body": 3 })).ok, true);
  const answers: ChangeJobResult[] = [];
  p.sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => answers.push(m));
  await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: "warrior" });
  await until(() => answers.length === 1, "เปลี่ยนอาชีพ");
  assert.equal(answers[0]!.ok, true, JSON.stringify(answers[0]));
  assert.deepEqual(rt().growth.record.skillsLearned, {});
  const s = snap();
  assert.equal(s.skillTree, "warrior");
  assert.equal(s.skillPoints, 9, "(G5.108) Job 1: 9 class points, then 1 per Job Lv as before");
  assert.ok(Object.values(s.skillRanks).every((rank) => rank === 0), "(G5.92) nothing learned in advance");
  assert.equal(s.skillRanks["novice.slash"], undefined);
  const hp = seatCombatStats(rt().growth, 10).maxHp;
  rt().growth.record.skillsLearned["novice.body"] = 3;
  assert.equal(seatCombatStats(rt().growth, 10).maxHp, hp, "a Novice passive does nothing on a Warrior");
});

test("G4.8 reset: free at Lv 10, refunds Novice points, resend = same answer, nothing left, dead and busy refused", async () => {
  const { room, p, rt, st, learn, reset, snap } = await novice({ "warrior.cleave": 2 });
  assert.equal((await learn({ "novice.push": 1, "novice.vigor": 2 })).ok, true);
  const id = newRequestId();
  const first = await reset(id);
  assert.deepEqual([first.ok, first.refunded, first.ticketUsed, first.repeated], [true, 3, false, undefined]);
  assert.equal(first.growth.skillPoints, 9);
  assert.equal(first.growth.skillRanks["novice.slash"], 1, "the start rank stays");
  assert.deepEqual(rt().growth.record.skillsLearned, {});
  const again = await reset(id);
  assert.deepEqual([again.ok, again.refunded, again.repeated], [true, 3, true]);
  assert.equal((await reset()).reason, "nothing-to-reset");

  assert.equal((await learn({ "novice.push": 1 })).ok, true);
  st().hp = 0;
  assert.equal((await reset()).reason, "dead");
  st().hp = st().maxHp;
  idle(room, 7000);
  await attack(room, p, { kind: "skill", skillId: "novice.push" });
  assert.equal((await reset()).reason, "busy");
  idle(room, 2000);
  assert.equal((await reset()).ok, true);
  assert.equal(snap().skillPoints, 9);
});

test("G4.41 reset: a field has no class trainer, so nothing is refunded there", async () => {
  const { room, rt, learn, reset } = await novice();
  delete (room as unknown as { atTrainer?: () => boolean }).atTrainer;
  assert.equal((await learn({ "novice.push": 1 })).ok, true);
  const out = await reset();
  assert.deepEqual([out.ok, out.reason, out.refunded, out.ticketUsed], [false, "not-at-trainer", 0, false]);
  assert.equal(rt().growth.record.skillsLearned["novice.push"], 1);
});

test("G4.8 reset: HP and MP stay within the new max; Lv 31 needs a ticket", async () => {
  const { rt, st, learn, reset, snap } = await novice();
  assert.equal((await learn({ "novice.body": 3 })).ok, true);
  const high = seatCombatStats(rt().growth, 10).maxHp;
  st().maxHp = st().hp = high;
  const out = await reset();
  assert.equal(out.ok, true);
  const low = seatCombatStats(rt().growth, 10).maxHp;
  assert.ok(low < high);
  assert.deepEqual([st().hp, st().maxHp], [low, low]);
  assert.ok(rt().growth.mp <= rt().growth.maxMp);

  assert.equal((await learn({ "novice.push": 1 })).ok, true);
  st().level = 31;
  assert.equal(snap().skillResetNeedsTicket, true);
  const paid = await reset();
  assert.deepEqual([paid.ok, paid.reason, paid.ticketUsed], [false, "no-ticket", false]);
  assert.equal(rt().growth.record.skillsLearned["novice.push"], 1, "nothing refunded without a ticket");
});
