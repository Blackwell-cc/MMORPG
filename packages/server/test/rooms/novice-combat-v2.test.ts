// (G4.28 แชมป์ ทีม H 23 ธ.ค. 2026 · เจ้าของรับสมดุลรุ่น 2) ตีไว หลบ คริติคอล เจาะเกราะ และร่ายเวทไวของสาย Novice ในห้องจริง
// นาฬิกาทดสอบ (room.advance) · เซฟในหน่วยความจำ · ค่าสเตตัสตั้งตรงที่ที่นั่ง (ไม่ผ่านการลงแต้ม) เพื่อวัดสูตรของห้องอย่างเดียว
// - จังหวะตีปกติ (Warrior Novice Archer Mage) และสกิลไม่มีคูลดาวน์ (ศรสามดอก) ที่ 100% และ 140% · คอมโบยังต่อ · โดนจังหวะละครั้ง
// - ค่าที่อ่านตอนท่าเริ่ม: เปลี่ยนสเตตัสกลางท่าไม่ขยับจังหวะที่ต่อคิวไว้
// - คริติคอล 0% / 100% ผ่านตัวสุ่ม ทั้งสวิตช์ผลอุปกรณ์เปิดและปิด · หลบ · เกราะมอนคูณครั้งเดียวต่อการโดน (ฟันปกติ ศรสามดอก ศรฝังเมล็ด)
// - เวท 541: ร่ายเวทไวย่อจังหวะโดนและคูลดาวน์ ไม่ส่ง rate · ตัวละครเดิม (ไม่ใช่สาย Novice) เหมือนเดิมทุกข้อ
import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type ActionEvent, type ChangeJobResult, type HitEvent, type StatBlock } from "@upclass/shared";
import { WARRIOR_BASIC_COMBO } from "@upclass/shared/data/warrior.ts";
import { ARCHER_BASIC, ARCHER_SEED, ARCHER_VOLLEY, SEED, VOLLEY } from "@upclass/shared/data/archer.ts";
import { MAGE_BASIC } from "@upclass/shared/data/mage.ts";
import { trialMageAttack, trialMageCooldownId } from "@upclass/shared/data/mage-541.ts";
import { monsterArmorFactor } from "@upclass/shared/rules/novice.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { emptyGearTotals } from "@upclass/shared/rules/gear-stats.ts";
import { higherMonsterDamagePct } from "@upclass/shared/data/group-combat.ts";
import { SKILL_STUN_FALLBACK_MS } from "@upclass/shared/data/warrior.ts";
import { createServer } from "../../src/app.ts";
import { createMemoryServices } from "../../src/testing/memory-services.ts";
import { wrapNoviceLab } from "../../src/testing/novice-lab.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { seatCombatStats, setGearEffects } from "../../src/growth/combat-stats.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, join, until, newRequestId, sendAndWait, type TestPlayer,metTrainer } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => {
  setNoviceMode(true);
  server = await bootFreePort(createServer(createMemoryServices(), { wrapRoom: wrapNoviceLab }));
});
afterEach(async () => {
  setNoviceMode(true);
  setGearEffects(false);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => {
  await server.shutdown();
  setNoviceMode(false);
});

type Job = "novice" | "warrior" | "archer" | "mage" | "cleric";
const FAST: Partial<StatBlock> = { agi: 67 }; // 100 + min(40, 67 × 0.6) = 140%
const near = (a: number, b: number, label: string) => assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} ≠ ${b}`);

async function hero(job: Job, opts: { added?: Partial<StatBlock>; random?: () => number; legacy?: boolean; stun?: boolean; shield?: boolean; skills?: Record<string, number> } = {}) {
  if (opts.legacy) setNoviceMode(false);
  const { room } = await makeRoom(server, { slimes: [{ x: 1100, y: 800 }], spawn: { x: 1000, y: 800 }, ...(opts.random ? { random: opts.random } : {}), ...(opts.shield ? { monsterBreak: true } : {}) });
  const p = await join(server, room, `g428-${job}-${newRequestId()}`, "ตีไว");
  await until(() => p.growths.length > 0, "growth แรก");
  const rt = () => room["runtimes"].get(p.sessionId)!;
  assert.equal(rt().growth.noviceProfile, !opts.legacy);
  if (!opts.legacy) {
    p.sdk.send(C2S.noviceLab, { requestId: newRequestId(), action: "to10" });
    await until(() => room.state.players.get(p.sessionId)!.level === 10, "Lv10");
    if (job !== "novice") {
      const answers: ChangeJobResult[] = [];
      p.sdk.onMessage(S2C.changeJobResult, (m: ChangeJobResult) => answers.push(m));
      await metTrainer(room, p); p.sdk.send(C2S.changeJob, { requestId: newRequestId(), jobId: job });
      await until(() => answers.length === 1, "เปลี่ยนอาชีพ");
      assert.equal(answers[0]!.ok, true, JSON.stringify(answers[0]));
    }
  }
  Object.assign(rt().growth.record.statsAdded, opts.added ?? {});
  Object.assign(rt().growth.record.skillsLearned, opts.skills ?? {});
  rt().growth.mp = 999;
  const m = room.monster("slime-1")!;
  m.state.maxHp = m.state.hp = 10_000_000;
  if (opts.stun !== false) m.stun(room.now + 1e9);
  /** What the server reads for this character right now (attack speed, cast speed, crit...). */
  const combat = () => seatCombatStats(rt().growth, room.state.players.get(p.sessionId)!.level);
  return { room, p, rt, m, combat };
}

const own = (p: TestPlayer) => p.actions.filter((a) => a.actorId === p.sessionId);

/** The rate the server should use: its own attackSpeedPct ÷ 100, and exactly the 40% cap at AGI 72. (G6.88) Novice starts at 75, not 100. */
function expectRate(c: { attackSpeedPct?: number }, fast: boolean, base = 100): number {
  assert.equal(typeof c.attackSpeedPct, "number");
  if (fast) assert.equal(c.attackSpeedPct, base + 40, "AGI 72 reaches the 40% cap");
  else assert.ok(c.attackSpeedPct! >= base && c.attackSpeedPct! < base + 5, `base AGI: ${c.attackSpeedPct}`);
  return c.attackSpeedPct! / 100;
}

/** n moves back to back: each next request arrives inside the input buffer, so the server starts it exactly when the last one ends. */
async function chain(room: FieldRoom, p: TestPlayer, n: number, msg: () => Record<string, unknown>, beats = 1): Promise<ActionEvent[]> {
  const rt = () => room["runtimes"].get(p.sessionId)!;
  const first = own(p).length;
  await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), aimX: 1100, aimY: 800, ...msg() });
  await until(() => own(p).length === first + 1, "ท่าแรก");
  for (let i = 1; i < n; i++) {
    const end = rt().actionEndsAt;
    while (room.now + 50 < end) room.advance(50);
    assert.ok(room.now < end && end - room.now <= 150, "the next request lands inside the input buffer");
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), aimX: 1100, aimY: 800, ...msg() });
    room.advance(50);
    await until(() => own(p).length === first + 1 + i, `ท่าที่ ${i + 1}`);
  }
  room.advance(Math.max(0, rt().actionEndsAt - room.now) + 600);
  const moves = own(p).slice(first);
  const landed = (a: ActionEvent) => p.hits.filter((h) => h.actionId === a.actionId && h.targetKind === "monster").length;
  await until(() => moves.every((a) => landed(a) >= beats), "ทุกจังหวะถึงเครื่องผู้เล่น");
  await new Promise((r) => setTimeout(r, 30)); // a second hit for the same beat would arrive here
  return moves;
}

for (const speed of [{ label: "base AGI", added: {} as Partial<StatBlock>, fast: false }, { label: "+40% (AGI 72)", added: FAST, fast: true }]) {
  for (const job of ["novice", "warrior"] as const) {
    test(`G4.28 ${job} basic combo at ${speed.label}: every time ÷ rate, combo chains, one hit per swing`, async () => {
      const { room, p, combat } = await hero(job, { added: speed.added });
      const rate = expectRate(combat(), speed.fast, job === "novice" ? 75 : 100);
      const moves = await chain(room, p, 6, () => ({ kind: "basic", targetId: "slime-1" }));
      assert.deepEqual(moves.map((a) => a.comboIndex), [0, 1, 2, 0, 1, 2], "combo still chains");
      moves.forEach((a, i) => {
        const move = WARRIOR_BASIC_COMBO[a.comboIndex!]!;
        near(a.resolvesAt - a.startedAt, move.beats[0]!.atMs / rate, `hit time ${i}`);
        assert.equal(a.rate, rate === 1 ? undefined : rate);
        if (i > 0) near(a.startedAt - moves[i - 1]!.startedAt, WARRIOR_BASIC_COMBO[moves[i - 1]!.comboIndex!]!.durationMs / rate, `cadence ${i}`);
        assert.equal(p.hits.filter((h) => h.actionId === a.actionId && h.targetKind === "monster").length, 1, `one hit for swing ${i}`);
      });
      assert.equal(p.rejected.length, 0, JSON.stringify(p.rejected));
    });
  }
  for (const job of ["archer", "mage"] as const) {
    test(`G4.28 ${job} basic shot at ${speed.label}: cadence and hit time ÷ rate`, async () => {
      const { room, p, combat } = await hero(job, { added: speed.added });
      const rate = expectRate(combat(), speed.fast);
      const table = job === "archer" ? ARCHER_BASIC : MAGE_BASIC;
      const moves = await chain(room, p, 5, () => ({ kind: "basic", targetId: "slime-1" }));
      moves.forEach((a, i) => {
        assert.equal(a.moveId, table.moveId);
        near(a.resolvesAt - a.startedAt, table.beats[0]!.atMs / rate, `hit time ${i}`);
        assert.equal(a.rate, rate === 1 ? undefined : rate);
        if (i > 0) near(a.startedAt - moves[i - 1]!.startedAt, table.durationMs / rate, `cadence ${i}`);
        assert.equal(p.hits.filter((h) => h.actionId === a.actionId && h.targetKind === "monster").length, 1, `one hit for shot ${i}`);
      });
      assert.equal(p.rejected.length, 0, JSON.stringify(p.rejected));
    });
  }
  test(`G4.28 archer seed (no cooldown) at ${speed.label}: hit time ÷ rate, lands once`, async () => {
    const { room, p, combat } = await hero("archer", { added: speed.added, skills: { [SEED.id]: 1 } });
    const rate = expectRate(combat(), speed.fast);
    const moves = await chain(room, p, 3, () => ({ kind: "skill", skillId: SEED.id, targetId: "slime-1" }), ARCHER_SEED.beats.length);
    moves.forEach((a, i) => {
      assert.equal(a.moveId, ARCHER_SEED.moveId);
      assert.equal(a.rate, rate === 1 ? undefined : rate);
      near(a.resolvesAt - a.startedAt, ARCHER_SEED.beats[0]!.atMs / rate, `first beat ${i}`);
      if (i > 0) near(a.startedAt - moves[i - 1]!.startedAt, ARCHER_SEED.durationMs / rate, `cadence ${i}`);
      const hits = p.hits.filter((h) => h.actionId === a.actionId && h.targetKind === "monster");
      assert.deepEqual(hits.map((h) => h.hitIndex).sort(), ARCHER_SEED.beats.map((_, k) => k), `one hit per beat ${i}`);
    });
    assert.equal(p.rejected.length, 0, JSON.stringify(p.rejected));
  });
}

test("G4.28 the rate is read once when the move starts: a stat change mid-swing moves no queued hit", async () => {
  const { room, p, rt } = await hero("novice", { added: FAST });
  await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800, targetId: "slime-1" });
  await until(() => own(p).length === 1, "ท่าแรก");
  const a = own(p)[0]!;
  rt().growth.record.statsAdded.agi = 0;
  const queued = room["pendingHits"].filter((h: { actionId: string }) => h.actionId === a.actionId);
  assert.equal(queued.length, 1);
  near(queued[0]!.at, a.resolvesAt, "queued hit time");
  near(rt().actionEndsAt, a.startedAt + WARRIOR_BASIC_COMBO[0]!.durationMs / 1.15, "action end");
  near(rt().comboEndsAt, rt().actionEndsAt, "combo end");
  room.advance(600);
  await until(() => p.hits.some((h) => h.actionId === a.actionId), "โดน");
});

test("G4.28 skills with a cooldown keep their timing (archer pierce, volley)", async () => {
  const { room, p } = await hero("archer", { added: FAST, skills: { "archer.pierce": 1 } });
  const [a] = await chain(room, p, 1, () => ({ kind: "skill", skillId: "archer.pierce", targetId: "slime-1" }));
  assert.equal(a!.rate, undefined);
  near(a!.resolvesAt - a!.startedAt, 305, "pierce hit time");
  // (G5.109) the volley has a 2 s cooldown now, so it keeps its timing too
  const fast = await hero("archer", { added: FAST, skills: { [VOLLEY.id]: 1 } });
  const [v] = await chain(fast.room, fast.p, 1, () => ({ kind: "skill", skillId: VOLLEY.id, targetId: "slime-1" }), ARCHER_VOLLEY.beats.length);
  assert.equal(v!.rate, undefined);
  near(v!.resolvesAt - v!.startedAt, ARCHER_VOLLEY.beats[0]!.atMs, "volley first arrow");
});

async function oneHit(room: FieldRoom, p: TestPlayer, msg: Record<string, unknown> = { kind: "basic", targetId: "slime-1" }): Promise<HitEvent[]> {
  const moves = await chain(room, p, 1, () => msg);
  const hits = p.hits.filter((h) => h.actionId === moves[0]!.actionId && h.targetKind === "monster");
  assert.ok(hits.length > 0, "the move lands");
  return hits;
}

for (const effects of [false, true]) {
  test(`G4.28 crit from LUK, 0% and 100% via rng, gear effects ${effects ? "on" : "off (live)"}`, async () => {
    setGearEffects(effects);
    const lucky = { luk: 50, str: 40 }; // crit 25%, crit damage 200%
    const sure = await hero("novice", { added: lucky, random: () => 0 });
    const always = await oneHit(sure.room, sure.p);
    assert.equal(always[0]!.critical, true);
    await server.cleanup();
    const never = await hero("novice", { added: lucky, random: () => 0.999 });
    const plain = await oneHit(never.room, never.p);
    assert.equal(plain[0]!.critical, false);
    const ratio = always[0]!.damage / plain[0]!.damage;
    assert.ok(Math.abs(ratio - 2) < 0.05, `crit damage 200%: ${always[0]!.damage} vs ${plain[0]!.damage}`);
  });
}

test("G4.28 a Novice-line character dodges at its dodge chance (same event as the trial classes)", async () => {
  const hitsOn = async (random: () => number, legacy = false) => {
    const { room, p, m } = await hero("novice", { random, stun: false, legacy });
    await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), kind: "basic", aimX: 1100, aimY: 800, targetId: "slime-1" });
    for (let t = 0; t < 15_000 && !(m.attack && m.attack.targetSession === p.sessionId); t += 50) room.advance(50);
    assert.ok(m.attack, "the slime attacks");
    room.advance(Math.max(0, m.attack!.resolvesAt - room.now) + 100);
    await until(() => p.hits.some((h) => h.targetKind === "player"), "มอนตีผู้เล่น");
    const hit = p.hits.find((h) => h.targetKind === "player")!;
    await server.cleanup();
    return hit;
  };
  const dodged = await hitsOn(() => 0); // dodge 1.5% at AGI 5: rng 0 always dodges
  assert.equal(dodged.dodged, true);
  assert.equal(dodged.damage, 0);
  const struck = await hitsOn(() => 0.999);
  assert.ok(!struck.dodged && struck.damage > 0, JSON.stringify(struck));
  const legacy = await hitsOn(() => 0, true);
  assert.ok(!legacy.dodged && legacy.damage > 0, `a character outside the Novice line never rolls this dodge: ${JSON.stringify(legacy)}`);
});

const setLevel = (m: { def: { level?: number } }, level: number) => { (m as { def: object }).def = { ...m.def, level }; };

test("G4.59 the normal attack of Mage and Cleric uses ATK, never INT or magic penetration; their skills still use MATK", async () => {
  const hit = async (job: Job, added: Partial<StatBlock>, shot: Record<string, unknown>, skills: Record<string, number> = {}) => {
    const h = await hero(job, { added, skills });
    const damage = (await oneHit(h.room, h.p, { targetId: "slime-1", ...shot }))[0]!.damage;
    const c = h.combat();
    await server.cleanup();
    return { damage, c };
  };
  const basic = { kind: "basic" };
  for (const [job, skillId] of [["mage", "mage541.fire.1"], ["cleric", "cleric.lance"]] as const) {
    const plain = await hit(job, {}, basic), smart = await hit(job, { int: 60 }, basic), strong = await hit(job, { str: 20 }, basic);
    assert.equal(plain.damage, Math.round(NOVICE.casterBasic * plain.c.atk / 10), job);
    assert.equal(smart.damage, plain.damage, `${job}: INT ไม่เพิ่มโจมตีปกติ`);
    assert.ok(smart.c.matk >= plain.c.matk + 60);
    assert.ok(strong.damage > plain.damage, `${job}: STR เพิ่มโจมตีปกติ`);
    const skill = { kind: "skill", skillId }, one = { [skillId]: 1 };
    const s0 = await hit(job, {}, skill, one), s60 = await hit(job, { int: 60 }, skill, one);
    assert.ok(s60.damage > s0.damage * 1.5, `${job} ${skillId}: ${s0.damage} → ${s60.damage}`);
  }
});

test("G4.53 G4.59 skills of Mage and Cleric read magic penetration, normal attacks of every class do not", async () => {
  // INT +60 and no DEX put in: 60 × 0.2 = 12% magic penetration, physical stays at the class's own DEX.
  const SHOT = { mage: "mage541.fire.1", cleric: "cleric.lance", warrior: undefined } as const;
  const run = async (job: keyof typeof SHOT, level: number, skillId: string | undefined) => {
    const h = await hero(job, { added: { int: 60, str: 40 }, skills: skillId ? { [skillId]: 1 } : {} });
    setLevel(h.m, level);
    const damage = (await oneHit(h.room, h.p, { ...(skillId ? { kind: "skill", skillId } : { kind: "basic" }), targetId: "slime-1" }))[0]!.damage;
    const c = h.combat();
    await server.cleanup();
    return { damage, physical: c.penetrationPct!, magic: c.magicPenetrationPct! };
  };
  const over = higherMonsterDamagePct(10, 90) / 100;
  for (const [job, skillId] of [["mage", SHOT.mage], ["cleric", SHOT.cleric], ["mage", undefined], ["cleric", undefined], ["warrior", undefined]] as const) {
    const bare = await run(job, 0, skillId), armored = await run(job, 90, skillId);
    assert.ok(armored.magic >= 12 && armored.magic > armored.physical + 11, `${job} ${JSON.stringify(armored)}`);
    const used = skillId ? armored.magic : armored.physical, other = skillId ? armored.physical : armored.magic;
    const want = (pen: number) => Math.max(1, Math.round(Math.round(bare.damage * monsterArmorFactor(90, pen)) * over));
    assert.ok(Math.abs(armored.damage - want(used)) <= 1, `${job}: ${armored.damage}, expected ${want(used)}`);
    assert.ok(Math.abs(want(used) - want(other)) > 1, `${job}: the numbers can tell the two apart (${want(used)}, ${want(other)})`);
  }
});

test("G4.28 monster armor and penetration apply exactly once per hit (basic, volley beats, seed)", async () => {
  // DEX +90 → penetration about 45% (more with the job's and the bow's DEX). A level-0 target has no armor (factor 1),
  // so the same roll is measured against no armor and against level-40 armor.
  const added = { dex: 90, str: 40 };
  // Each measurement in a fresh room: hunt marks and combo steps from an earlier shot would change the second number.
  const measure = async (job: Job, level: number, shot: Record<string, unknown>) => {
    const h = await hero(job, { added, skills: { [VOLLEY.id]: 1, [SEED.id]: 1 } });
    setLevel(h.m, level);
    const hits = (await oneHit(h.room, h.p, shot)).map((x) => [x.hitIndex, x.damage] as const).sort((a, b) => a[0] - b[0]);
    const pen = h.combat().penetrationPct!; // (G4.59) a Mage's normal attack is physical too
    await server.cleanup();
    return { hits, pen };
  };
  for (const [job, shot] of [
    ["novice", { kind: "basic", targetId: "slime-1" }],
    ["archer", { kind: "basic", targetId: "slime-1" }],
    ["archer", { kind: "skill", skillId: VOLLEY.id, targetId: "slime-1" }],
    ["archer", { kind: "skill", skillId: SEED.id, targetId: "slime-1" }],
    ["mage", { kind: "basic", targetId: "slime-1" }],
  ] as const) {
    const low = await measure(job, 0, shot), high = await measure(job, 40, shot);
    const bare = low.hits, armored = high.hits;
    assert.ok(high.pen >= 45 && high.pen <= 50, `penetration ${high.pen}`);
    const f = monsterArmorFactor(40, high.pen);
    assert.ok(f > 1.1, `armor factor ${f}`);
    // (G3.10) a level-40 target is far above Lv 10: the higher-monster rule (applied after armor) takes its own share
    const g = higherMonsterDamagePct(10, 40) / 100;
    const label = `${job} ${"skillId" in shot ? shot.skillId : "basic"}: ${JSON.stringify({ bare, armored })}`;
    assert.ok(bare.some(([, d]) => Math.round(d * f) !== Math.round(Math.round(d * f) * f)), `the numbers can tell once from twice: ${label}`);
    // (G4.32) Archer ATK can carry half a point, so the bare number is already rounded: allow one point
    assert.deepEqual(armored.map(([i]) => i), bare.map(([i]) => i), label);
    bare.forEach(([, d], n) => assert.ok(Math.abs(armored[n]![1]! - Math.max(1, Math.round(Math.round(d * f) * g))) <= 1, label));
  }
  assert.equal(ARCHER_SEED.cooldownMs, 0);
});

test("G3.10 a monster more than 2 levels above a Novice-line character takes less damage and a shorter push stun", async () => {
  const measure = async (level: number) => {
    const h = await hero("novice", { added: { str: 40 }, stun: false, skills: { "novice.push": 1 } });
    setLevel(h.m, level);
    const basic = (await oneHit(h.room, h.p))[0]!.damage;
    const moves = await chain(h.room, h.p, 1, () => ({ kind: "skill", skillId: "novice.push" }));
    const push = h.p.hits.find((x) => x.actionId === moves[0]!.actionId && x.targetKind === "monster" && x.stunUntil);
    assert.ok(push, "push lands and stuns");
    const stunMs = h.m.def.skillStunMs ?? SKILL_STUN_FALLBACK_MS;
    const out = { basic, pen: h.combat().penetrationPct ?? 0, stun: push.stunUntil! - moves[0]!.resolvesAt, stunMs };
    await server.cleanup();
    return out;
  };
  const bare = await measure(0);
  for (const [level, pct] of [[12, 100], [13, 78], [15, 34], [40, 25]] as const) {
    assert.equal(higherMonsterDamagePct(10, level), pct, `Lv 10 vs ${level}`);
    const at = await measure(level);
    const f = monsterArmorFactor(level, at.pen);
    const armored = f === 1 ? bare.basic : Math.max(1, Math.round(bare.basic * f));
    assert.equal(at.basic, pct === 100 ? armored : Math.max(1, Math.round(armored * pct / 100)), `basic vs level ${level}`);
    assert.equal(at.stun, Math.round(at.stunMs * pct / 100), `push stun vs level ${level}`);
  }
});

test("G4.28 mage 541 spells: cast speed shortens hit time and cooldown through the haste factor, no rate", async () => {
  const id = "mage541.fire.1";
  const spell = trialMageAttack(id, 1)!;
  for (const cast of [{ dex: 0 }, { dex: 85 }]) {
    const { room, p, rt, combat } = await hero("mage", { added: { dex: cast.dex }, skills: { [id]: 1 } });
    const pct = combat().castSpeedPct!;
    if (cast.dex) assert.equal(pct, 140, "DEX 90+ reaches the 40% cast cap");
    else assert.ok(pct >= 100 && pct < 105, `base cast speed ${pct}`);
    const [a] = await chain(room, p, 1, () => ({ kind: "skill", skillId: id, targetId: "slime-1" }));
    assert.equal(a!.moveId, id);
    assert.equal(a!.rate, undefined);
    near(a!.resolvesAt - a!.startedAt, spell.move.beats[0]!.atMs * 100 / pct, `${pct}% hit time`);
    near(rt().skillReadyAt.get(trialMageCooldownId(id))!, a!.startedAt + spell.move.cooldownMs * 100 / pct, `${pct}% cooldown`);
    await server.cleanup();
  }
});

test("G4.28 a legacy character keeps its timing, crit and damage", async () => {
  const { room, p, m } = await hero("novice", { legacy: true, added: { agi: 67, luk: 50 }, random: () => 0 });
  const moves = await chain(room, p, 3, () => ({ kind: "basic", targetId: "slime-1" }));
  moves.forEach((a, i) => {
    assert.equal(a.rate, undefined);
    const move = WARRIOR_BASIC_COMBO[a.comboIndex!]!;
    near(a.resolvesAt - a.startedAt, move.beats[0]!.atMs, `hit time ${i}`);
    if (i > 0) near(a.startedAt - moves[i - 1]!.startedAt, WARRIOR_BASIC_COMBO[moves[i - 1]!.comboIndex!]!.durationMs, `cadence ${i}`);
  });
  setLevel(m, 0);
  const low = (await oneHit(room, p))[0]!;
  setLevel(m, 40);
  const high = (await oneHit(room, p))[0]!;
  assert.equal(low.critical, true, "rng 0 is under the old 5%");
  assert.equal(high.damage, low.damage, "no armor factor outside the Novice line");
});

// (G6.87) ฟันถี่ขึ้นต้องไม่ผลักมอนถี่ขึ้นจนเข้าไม่ถึงตัว: เดิมกอบลินตี 17 ครั้งใน 30 วิ เหลือ 0 เมื่อตีไว +40%
test("G6.87 a goblin still reaches a sword fighter who swings 40% faster", async () => {
  const attacks: number[] = [];
  for (const agi of [0, 67]) {
    const { room } = await makeRoom(server, {
      slimes: [], spawn: { x: 1000, y: 800 }, monsterBreak: true, random: () => 0.5,
      youngleafMinDistance: 0, youngleafSites: [{ typeId: "goblin.rookie", dx: 120, dy: 0 }],
    });
    const p = await join(server, room, `g687-${newRequestId()}`, "ผลัก");
    await until(() => p.growths.length > 0, "growth แรก");
    const rt = () => room["runtimes"].get(p.sessionId)!;
    rt().growth.record.statsAdded.agi = agi;
    const me = room.state.players.get(p.sessionId)!;
    const [id] = [...room.state.monsters.keys()];
    const m = room.monster(id!)!;
    m.state.maxHp = m.state.hp = 10_000_000;
    let started = 0;
    const from = room.now;
    let last = m.attack;
    const step = (ms: number) => {
      room.advance(ms);
      if (m.attack && m.attack !== last) started++;
      last = m.attack;
    };
    while (room.now - from < 15_000) {
      me.hp = me.maxHp;
      await sendAndWait(room, p, C2S.attack, { requestId: newRequestId(), aimX: m.state.x, aimY: m.state.y, kind: "basic", targetId: id });
      step(50);
      while (room.now + 50 < rt().actionEndsAt) step(50);
    }
    attacks.push(started);
  }
  assert.ok(attacks[0]! >= 5, `base speed: ${attacks[0]} attacks`);
  assert.ok(attacks[1]! >= attacks[0]! * 0.7, `+40% speed: ${attacks[1]} attacks against ${attacks[0]} at base speed`);
});

// (G4.37 แชมป์ 27 ธ.ค. 2026) ออปชั่นบนอุปกรณ์และโบนัสเซตมีผลกับตัวละครออนไลน์: ออนไลน์ปิดสวิตช์ผลอุปกรณ์ (UPCLASS_COMBAT_STATS=0)
// เดิมดาเมจและลดโล่มอนถูกข้าม และคริติคอลจากอุปกรณ์ไม่เข้าสูตร Novice ทั้งที่ข้อความบนไอเทมบอกว่าได้
for (const job of ["warrior", "archer", "mage"] as const) {
  test(`G4.37 ${job}: damage and crit options on worn gear work with the gear switch off, like the live server`, async () => {
    const { room, p, rt, combat } = await hero(job, { random: () => 0.5 });
    const total = async () => {
      const moves = await chain(room, p, 6, () => ({ kind: "basic", targetId: "slime-1" }));
      return p.hits.filter((h) => h.targetKind === "monster" && moves.some((a) => a.actionId === h.actionId)).reduce((n, h) => n + h.damage, 0);
    };
    const plain = await total(), before = combat().critPct;
    rt().growth.setGear({ ...emptyGearTotals(), bonus: { damage: 500, crit: 400 } });
    assert.equal(combat().critPct, before + 4, "4% crit from gear");
    const strong = await total();
    assert.ok(Math.abs(strong - plain * 1.05) <= 1, `damage +5%: ${plain} → ${strong}`);
    rt().growth.setGear(emptyGearTotals());
    assert.equal(combat().critPct, before, "taking the gear off takes the crit off");
    assert.ok(Math.abs((await total()) - plain) <= 1, "and the damage");
  });
}

test("G4.37 the shield option takes more shield off a monster, never more HP", async () => {
  const { room, p, rt, m } = await hero("warrior", { random: () => 0.5, shield: true });
  const spent = async () => {
    m.state.shield = m.state.shieldMax = 1_000_000;
    const hp = m.state.hp;
    await chain(room, p, 6, () => ({ kind: "basic", targetId: "slime-1" }));
    return { shield: 1_000_000 - m.state.shield, hp: hp - m.state.hp };
  };
  const plain = await spent();
  assert.ok(plain.shield > 0, "the test monster has a shield");
  rt().growth.setGear({ ...emptyGearTotals(), bonus: { break: 650 } });
  const strong = await spent();
  assert.ok(strong.shield > plain.shield, `shield ${plain.shield} → ${strong.shield}`);
  assert.ok(strong.shield <= Math.ceil(plain.shield * 1.065) + 6, "no more than the option says (rounding aside)");
  assert.equal(strong.hp, plain.hp);
});
