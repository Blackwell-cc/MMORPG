// (G5.89 แชมป์) ผลโดนเป็นของท่าที่ทำให้โดนจริง ไม่ใช่ท่าที่ผู้โจมตีทำอยู่ตอนนี้
// ปัญหาเดิม: การร่าย R T G B Y ค้างใน rig ~1.4 วินาที ท่าถัดไปในช่วงนั้นถูกวาดเป็นผลของท่าเก่า (มือใหม่: โล่ผลัก → ฟันฉับ · Warrior: กระแทกโล่ → ดาบกวาด แทง ตีปกติ)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WARRIOR_BASH, WARRIOR_SKILL1, WARRIOR_THRUST } from "@upclass/shared/data/warrior.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { hitCast, hitLook, LATE_HIT_S, type HitActor } from "../src/art/world/hit-cast.ts";
import { NOVICE_STRIKES, STRIKES, strikeOf, StrikeRun } from "../src/art/world/warrior-strikes.ts";
import { makeAction } from "../src/art/world/warrior.ts";

const T0 = 100;
/** หน่วงจากเซิร์ฟเวอร์ถึงจอ: ปกติ และสายช้า */
const LINES = [0.08, 0.9];
const SLASH_AT = [0.3, 0.7, 1.2];
const MONSTERS = ["m1", "m2", "m3"];

function act(moveId: string, startAt: number, kind: "skill" | "basic" = "skill") {
  const a = makeAction({ moveId, kind, angle: 0, startAt, own: true, ...(kind === "basic" ? { comboIndex: 0 } : {}) });
  assert.ok(a, moveId);
  return a;
}

/** ผู้เล่นตาม world.ts: ท่าใหม่แทน action · rig.run เปลี่ยนเฉพาะตอนเริ่มสกิล R T G B Y (startStrike) */
class Player implements HitActor {
  action: HitActor["action"];
  rig: HitActor["rig"] = { run: undefined };
  constructor(readonly novice: boolean) {}
  start(moveId: string, at: number, kind: "skill" | "basic" = "skill"): StrikeRun | undefined {
    this.action = act(moveId, at, kind);
    const def = strikeOf(moveId, this.novice);
    if (!def) return undefined;
    this.rig.run = new StrikeRun(def, 0, 0, 0, at, 1);
    return this.rig.run;
  }
}

type Hit = { at: number; moveId: string; target: string };
/** ผลโดนตามเวลาที่มาถึงจอ · ระหว่างนั้นท่าที่สองเริ่มตามเวลา */
function play(p: Player, first: { moveId: string }, second: { moveId: string; at: number; kind?: "skill" | "basic" }, line: number) {
  const firstRun = p.start(first.moveId, T0);
  const firstBeat = (getMove(first.moveId, 0)!.beats[0]!.atMs) / 1000;
  const secondBeat = (getMove(second.moveId, 0)!.beats[0]!.atMs) / 1000;
  const hits: Hit[] = [
    ...MONSTERS.map((target) => ({ at: T0 + firstBeat + line, moveId: first.moveId, target })),
    ...MONSTERS.map((target) => ({ at: T0 + second.at + secondBeat + line, moveId: second.moveId, target: `${target}b` })),
  ].sort((a, b) => a.at - b.at);
  let secondRun: StrikeRun | undefined;
  let started = false;
  const out: Array<Hit & { cast: ReturnType<typeof hitCast> }> = [];
  for (const h of hits) {
    if (!started && h.at >= T0 + second.at) {
      secondRun = p.start(second.moveId, T0 + second.at, second.kind);
      started = true;
    }
    out.push({ ...h, cast: hitCast(p, h.moveId, h.at) });
  }
  if (!started) secondRun = p.start(second.moveId, T0 + second.at, second.kind);
  return { out, firstRun, secondRun };
}

const label = (h: Hit, line: number, at: number) => `${h.moveId} → ${h.target} (ท่าที่สองที่ ${Math.round(at * 1000)}ms สาย ${line * 1000}ms)`;

test("G5.89 Novice: shove, then slash 300, 700 and 1,200 ms later, 3 monsters each: every hit shows the skill that really hit", () => {
  for (const line of LINES) {
    for (const at of SLASH_AT) {
      const p = new Player(true);
      const { out, firstRun } = play(p, { moveId: WARRIOR_BASH.moveId }, { moveId: WARRIOR_SKILL1.moveId, at }, line);
      assert.equal(firstRun?.def, NOVICE_STRIKES.get(WARRIOR_BASH.moveId));
      for (const h of out) {
        const look = hitLook(h.cast, true, false);
        const what = label(h, line, at);
        if (h.moveId === WARRIOR_BASH.moveId) {
          // โล่ผลัก: ใบไม้ แรงสะดุ้งของท่ากระแทก จุดโดนเข้าภาพโล่ผลัก
          assert.equal(h.cast.run, firstRun, `${what}: จุดโดนของโล่ผลัก`);
          assert.equal(h.cast.kind, "basic", what);
          assert.deepEqual(look, { effect: "leaf", reaction: 0.53, shake: 1.55, sound: "basicHit" }, what);
        } else {
          // ฟันฉับ: ใบไม้ แรงสะดุ้งและจอสั่นของดาบกวาด ไม่เติมจุดโดนให้โล่ผลัก
          assert.equal(h.cast.run, undefined, `${what}: ไม่ใช่จุดโดนของโล่ผลัก`);
          assert.equal(h.cast.kind, "sweep", what);
          assert.deepEqual(look, { effect: "leaf", reaction: 1, shake: 3.2, sound: "sweepHit" }, what);
        }
      }
    }
  }
});

test("G5.89 Warrior has the same problem: shield bash, then sweep, thrust or a basic attack; each hit stays with its own skill", () => {
  for (const line of LINES) {
    for (const at of SLASH_AT) {
      for (const second of [
        { moveId: WARRIOR_SKILL1.moveId, at },
        { moveId: WARRIOR_THRUST.moveId, at },
        { moveId: "warrior.basic", at, kind: "basic" as const },
      ]) {
        const p = new Player(false);
        const { out, firstRun, secondRun } = play(p, { moveId: WARRIOR_BASH.moveId }, second, line);
        assert.equal(firstRun?.def, STRIKES.get(WARRIOR_BASH.moveId));
        for (const h of out) {
          const look = hitLook(h.cast, false, false);
          const what = label(h, line, at);
          if (h.moveId === WARRIOR_BASH.moveId) {
            // แทงเริ่มแล้ว = การร่ายใน rig เป็นของแทง: ผลกระแทกโล่ที่มาช้าไม่เข้าภาพแทง (จุดโดนเดิมหายไปพร้อมภาพเก่า)
            const replaced = !!secondRun && h.at >= T0 + at;
            assert.equal(h.cast.run, replaced ? undefined : firstRun, `${what}: จุดโดนของกระแทกโล่เท่านั้น`);
            assert.deepEqual(look, { effect: "basic", reaction: 0.53, shake: 1.55, sound: "basicHit" }, what);
          } else if (second.moveId === WARRIOR_SKILL1.moveId) {
            assert.equal(h.cast.run, undefined, what);
            assert.deepEqual(look, { effect: "sweep", reaction: 1, shake: 3.2, sound: "sweepHit" }, what);
          } else if (second.moveId === WARRIOR_THRUST.moveId) {
            assert.equal(h.cast.run, secondRun, `${what}: จุดโดนของแทง`);
            assert.deepEqual(look, { effect: "basic", reaction: 0.53, shake: 1.55, sound: "basicHit" }, what);
          } else {
            assert.equal(h.cast.run, undefined, `${what}: ตีปกติไม่เติมจุดโดนให้กระแทกโล่`);
            assert.equal(h.cast.skill, false, what);
            assert.deepEqual(look, { effect: "basic", reaction: 0.53, shake: 1.55, sound: "basicHit" }, what);
          }
        }
      }
    }
  }
});

test("G5.89 late hits on a slow line still find their cast, but never the next cast of the same skill (LATE_HIT_S under every cooldown)", () => {
  for (const def of [...STRIKES.values(), ...NOVICE_STRIKES.values()]) {
    const cooldownS = getMove(def.moveId, 0)!.cooldownMs! / 1000;
    assert.ok(def.durationS + LATE_HIT_S < cooldownS, `${def.moveId}: ${def.durationS}+${LATE_HIT_S} < ${cooldownS}`);
  }
  const p = new Player(true);
  const run = p.start(WARRIOR_BASH.moveId, T0)!;
  p.start(WARRIOR_SKILL1.moveId, T0 + 0.9);
  // 2.5 วินาทีหลังโล่ผลัก (สายช้ามาก): ยังเป็นของโล่ผลัก · หลังเกินขอบ: ไม่เติมจุดโดนให้ภาพที่จบไปแล้ว แต่ยังเป็นผลของสกิลนั้น
  assert.equal(hitCast(p, WARRIOR_BASH.moveId, T0 + 2.5).run, run);
  const old = hitCast(p, WARRIOR_BASH.moveId, T0 + run.def.durationS + LATE_HIT_S + 0.01);
  assert.equal(old.run, undefined);
  assert.deepEqual(hitLook(old, true, false), { effect: "leaf", reaction: 0.53, shake: 1.55, sound: "basicHit" });
});

test("G5.89 the hit-freeze only touches the move being played; without a move id the hit falls back to what the attacker is doing", () => {
  const p = new Player(true);
  p.start(WARRIOR_BASH.moveId, T0);
  assert.equal(hitCast(p, WARRIOR_BASH.moveId, T0 + 0.4).current, true, "โล่ผลักยังเล่นอยู่");
  p.start(WARRIOR_SKILL1.moveId, T0 + 0.8);
  assert.equal(hitCast(p, WARRIOR_BASH.moveId, T0 + 0.9).current, false, "ผลโล่ผลักมาช้า: ไม่ค้างท่าฟันฉับ");
  assert.equal(hitCast(p, WARRIOR_SKILL1.moveId, T0 + 1.1).current, true);
  // ไม่มี moveId (ข้อความท่าหลุดจากที่จำไว้): ท่าที่ทำอยู่
  assert.equal(hitCast(p, undefined, T0 + 1.1).kind, "sweep");
  const idle = new Player(false);
  const run = idle.start(WARRIOR_BASH.moveId, T0)!;
  idle.action = undefined;
  assert.equal(hitCast(idle, undefined, T0 + 1).run, run, "ท่าจบแล้ว: การร่ายใน rig");
  assert.deepEqual(hitCast(new Player(false), undefined, T0), { moveId: undefined, kind: "basic", skill: false, run: undefined, current: false });
  // อาชีพอื่น (ยิงธนู ร่ายเวท): ตีปกติ
  assert.deepEqual(hitLook(hitCast(new Player(false), "archer.basic", T0), false, true), { effect: "basic", reaction: 0.75, shake: 2.4, sound: "basicHit" });
});

test("G5.89 wiring: FieldScene sends each hit's own move and action; the world draws, freezes, shakes and sounds by it (display only)", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  assert.match(scene, /this\.actionMoves\.set\(e\.actionId, e\.moveId\);/);
  assert.match(scene, /const moveId = e\.moveId \?\? this\.actionMoves\.get\(e\.actionId\);\s*this\.world\.showDamage\(\{/);
  assert.match(scene, /\.\.\.\(moveId \? \{ moveId \} : \{\}\),\s*actionId: e\.actionId,/);
  const world = readFileSync(new URL("../src/art/world/world.ts", import.meta.url), "utf8");
  assert.match(world, /const cast = attacker \? hitCast\(attacker, spec\.moveId, now\) : undefined;/);
  assert.match(world, /const run = cast\?\.run;\s*if \(run && spec\.targetId\) this\.strikeHit\(attacker!, run, spec, now\);/);
  assert.doesNotMatch(world, /liveStrike|attacker\?\.action\?\.kind === "skill" && !run/, "ไม่ดูท่าที่ทำอยู่ตอนนี้อีก");
  assert.match(world, /const leaf = look\?\.effect === "leaf";/);
  assert.match(world, /m\?\.hit\(now, look\?\.reaction \?\? /);
  assert.match(world, /if \(a && !a\.hitStopped && cast\?\.current\) \{/);
  assert.match(world, /this\.cue\(look!\.sound, /);
  assert.match(world, /this\.shakeStrength = look!\.shake;/);
});
