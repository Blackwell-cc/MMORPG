// (G5.116 · แชมป์ 28 ธ.ค. 2026) ตัวเลขในข้อความสกิลทั้งสี่สายต้องตรงกับตารางที่เซิร์ฟเวอร์ใช้คิดผล ทุกระดับ
import "./fake-page.ts";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as A from "@upclass/shared/data/archer.ts";
import { CHAIN_LIMIT, mageBonus, PILLAR_BURN_BONUS, trialMageAttack } from "@upclass/shared/data/mage-541.ts";
import { MAGE_SKILLS } from "@upclass/shared/data/mage-skills.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { NOVICE_SKILLS, noviceSkillDamage, noviceSkillEffect } from "@upclass/shared/data/novice-skills.ts";
import { SKILLS } from "@upclass/shared/data/growth.ts";
import { traitValue, TRAITS, warriorSkillDamage, type Trait } from "@upclass/shared/data/warrior.ts";
import { bonusMove, bonusTier, WARRIOR_BONUS_RULES as B } from "@upclass/shared/data/warrior-bonuses.ts";
import { ARCHER_SKILLS } from "../src/logic/archer-skills.ts";
import { skillDetails } from "../src/logic/skill-details.ts";
const { effectAtRank } = await import("../src/ui/skill-window.ts");

const numbers = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
const warrior = SKILLS.filter((s) => s.id.startsWith("warrior."));

test("Warrior ผ่าหนัก: side targets take 70% below rank 5 and 90% from rank 5, the same as the hit", () => {
  for (let rank = 1; rank <= 10; rank++) {
    const side = Math.round(bonusMove(getMove("warrior.cleave")!, rank).beats[0]!.sideFactor! * 100);
    assert.equal(side, rank < 5 ? 70 : 90);
    assert.deepEqual(numbers(effectAtRank("warrior.cleave", rank)), [side], `ระดับ ${rank}`);
  }
});

test("Warrior: numbers in the short texts equal the rule tables at every rank", () => {
  const rule: Record<string, (rank: number, tier: number) => number[]> = {
    "warrior.cleave": (r) => [Math.round(bonusMove(getMove("warrior.cleave")!, r).beats[0]!.sideFactor! * 100)],
    "warrior.riposte": (_r, t) => (t ? [t === 2 ? B.riposte.attacks : 1, B.riposte.seconds] : [5]),
    "warrior.breather": (_r, t) => (t ? [B.breather.delaySec, 5] : [5]),
    "warrior.storm": (r) => [bonusMove(getMove("warrior.storm")!, r).beats.length],
    "warrior.edge": (_r, t) => (t ? [t === 2 ? B.edge.interval : 3, 1 + B.edge.extra] : [3]),
    // ลดเกราะ 10% (FieldRoom) · เวลา 4 วินาที หรือตามโบนัส
    "warrior.quake": (_r, t) => [10, t ? B.quake.seconds : 4],
    "warrior.valor": (_r, t) => [t === 2 ? B.valor.seconds : 10],
  };
  for (const s of warrior) for (let rank = 1; rank <= s.maxRank; rank++) {
    assert.deepEqual(numbers(effectAtRank(s.id, rank)), rule[s.id]?.(rank, bonusTier(rank)) ?? [], `${s.id} ระดับ ${rank}`);
  }
});

test("Warrior and Novice: the value columns equal the damage and effect tables", () => {
  for (const s of warrior) for (let rank = 1; rank <= s.maxRank; rank++) {
    const shown = skillDetails(s.id, rank, rank)!.columns[0]!.value;
    const move = getMove(s.id);
    if (TRAITS[s.codexId as Trait]) assert.equal(numbers(shown)[0], traitValue(s.codexId as Trait, rank), s.id);
    else if (move && !move.guard && !move.taunt) assert.equal(Number(shown), warriorSkillDamage(s.id, rank, move.beats[0]!.damage), s.id);
  }
  for (const s of NOVICE_SKILLS) for (let rank = 1; rank <= s.maxRank; rank++) {
    const damage = noviceSkillDamage(s.id, rank);
    assert.deepEqual(numbers(skillDetails(s.id, rank, rank)!.columns[0]!.value), [damage ?? noviceSkillEffect(s.id, rank)], s.id);
    assert.deepEqual(numbers(effectAtRank(s.id, rank)), damage === undefined ? [noviceSkillEffect(s.id, rank)] : [], s.id);
  }
});

test("Archer: every value text equals the shared curves at every rank", () => {
  const rule: Partial<Record<keyof typeof ARCHER_SKILLS, (r: number) => number[]>> = {
    sight: (r) => [r, r],
    mark: (r) => [4, A.markPercent(r)],
    quiver: (r) => [A.pulseMp(r), A.pulseInterval(r)],
    pierce: (r) => [A.piercePercent(r)],
    wing: (r) => [A.wingPercent(r)],
    tempest: (r) => [A.tempestPercent(r, 0), A.STORM.pulses, A.tempestPercent(r, A.STORM.pulses)],
    brand: (r) => [A.brandPercent(r), +(A.brandPercent(r) * A.FIRE_BRAND.splashPct / 100).toFixed(1)],
    rain: (r) => [A.FIRE_RAIN.waves, A.rainPercent(r), A.FIRE_RAIN.waves * A.rainPercent(r)],
    ember: (r) => [A.emberPercent(r)],
    burst: (r) => [A.burstDurationMs(r) / 1000, A.burstPercent(r)],
    seed: (r) => [A.seedPercent(r), A.seedPercent(r) * A.SEED_POD.splashPct / 100],
    thorns: (r) => [A.thornPercent(r, false), A.thornPercent(r, true)],
    dew: (r) => [A.dewInterval(r)],
    roots: (r) => [A.rootShieldPct(r)],
    volley: (r) => [A.volleyPercent(r), A.volleyPercent(r) * 3, Math.round(A.volleyPercent(r) * 3 * A.volleyEchoPct(r) / 100)],
  };
  for (const [id, s] of Object.entries(ARCHER_SKILLS)) for (let rank = 1; rank <= s.max; rank++) {
    assert.deepEqual(numbers(s.value(rank)), rule[id as keyof typeof ARCHER_SKILLS]!(rank), `${id} ระดับ ${rank}`);
  }
});

test("Mage: numbers in the skill descriptions equal the spells the server casts", () => {
  const text = (id: string) => MAGE_SKILLS.find((s) => s.id === `mage541.${id}`)!.detail;
  const spell = (id: string, rank: number) => trialMageAttack(`mage541.${id}`, rank)!;
  // "Lv. 5 ขึ้นไป": สถานะเริ่มที่ระดับ 5 พอดี
  for (const id of ["fire.1", "ice.1", "earth.1"]) {
    assert.match(text(id), /Lv\. 5 ขึ้นไป/);
    assert.equal(spell(id, 4).status, undefined, id);
    assert.ok(spell(id, 5).status, id);
  }
  assert.deepEqual(numbers(text("fire.2")), [spell("fire.2", 1).move.beats.length, PILLAR_BURN_BONUS * 100]);
  assert.deepEqual(numbers(text("lightning.1")), [CHAIN_LIMIT, 90]);
  for (const id of ["fire", "ice", "lightning", "earth"]) assert.deepEqual(numbers(text(`${id}.advanced`)), [spell(`${id}.advanced`, 1).move.beats.length], id);
  for (const s of MAGE_SKILLS.filter((s) => s.kind === "passive")) for (let r = 1; r <= s.maxRank; r++) assert.ok(mageBonus(s.id, r) > 0, s.id);
});
