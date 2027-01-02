import { ranges as soulRanges, recoveryMs } from "@upclass/shared/data/soul-timing.mjs";
// (G12.36 แชมป์ 31 ธ.ค. 2026) เจ้าของสั่ง: AUTO ใช้ทุกสกิลที่ติ๊กอยู่ ไม่ใช่ท่าเดิมที่คูลดาวน์หมดก่อนทุกครั้ง
// อ่านอาชีพและสกิลจากทะเบียนกลาง (class-books.ts): อาชีพหรือสกิลใหม่ถูกตรวจเองโดยไม่ต้องแก้ไฟล์นี้
// เดินรอบตัดสินใจของ AUTO จริงทีละ 140 ms ด้วยคูลดาวน์ เวลาออกท่า และมานาจริงของแต่ละอาชีพ
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CLASS_SKILLS, SKILL_CLASSES, castableSkills, HEAL_SKILLS, skillCooldownMs, skillOf } from "@upclass/shared/data/class-books.ts";
import { ARCHER_BASIC } from "@upclass/shared/data/archer.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { trialMageAttack, trialMageCooldownId } from "@upclass/shared/data/mage-541.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { KNIFE_HOLD } from "@upclass/shared/data/assassin.ts";
import { CONSUMABLES } from "@upclass/shared/data/consumables.ts";
import { CLASS_PROFILES, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { HOTBAR_SLOTS } from "@upclass/shared/hotbar.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { noviceCombat, noviceMpRegen } from "@upclass/shared/rules/novice.ts";
import { AUTO_DEFAULT, autoBuffs, autoSkillOk, huntingSkills, huntOrder, huntSupplies, movesCaster, type AutoChoice } from "../src/logic/auto-hunt.ts";
import { NOVICE_BREATH } from "@upclass/shared/rules/novice-skills.ts";
import { BuffClock, dueBuff, dueHeal, instantBuff } from "../src/logic/auto-buff.ts";
import type { HotbarLayout } from "../src/logic/hotbar-items.ts";
import { skillMoveOf, skillMpOf } from "../src/logic/novice-tree.ts";
import { buffsInTurn, saveForAid, skillsInTurn, SkillTurns } from "../src/logic/skill-turns.ts";

const STEP = 140;
const TIME = 90_000;
const RANGED: readonly NoviceClass[] = ["mage", "cleric", "archer"];
const keyOf = (id: string) => trialMageCooldownId(skillMoveOf(id));
const durationOf = (id: string, rank: number) => id.startsWith("soul.") ? recoveryMs(id.slice(5)) : trialMageAttack(id, rank)?.move.durationMs ?? getMove(skillMoveOf(id))?.durationMs ?? ARCHER_BASIC.durationMs;

interface Plan { level: number; rank?: number; config?: Partial<AutoChoice>; potions?: boolean; time?: number; hp?: (now: number) => number; turns?: SkillTurns }

/** AUTO ของอาชีพนี้สู้มอนตัวเดียวที่ไม่ตาย · คืนจำนวนครั้งต่อสกิล และช่วงที่ยืนเฉยนานสุด */
function fight(job: NoviceClass, plan: Plan) {
  const book = castableSkills(job);
  const ranks = Object.fromEntries([...CLASS_SKILLS[job].book.values()].map((s) => [s.id, Math.min(plan.rank ?? 1, s.maxRank)]));
  // ครึ่งแรกของสกิลอยู่แถบหน้า 2 ครึ่งหลังอยู่หน้า 1
  const keys = [...HOTBAR_SLOTS.slice(10), ...HOTBAR_SLOTS.slice(0, 10)];
  const half = Math.ceil(book.length / 2);
  const slots: HotbarLayout = Object.fromEntries(book.map((s, i) => [i < half ? keys[i]! : keys[10 + i - half]!, { kind: "skill", id: s.id }]));
  const config: AutoChoice = { ...AUTO_DEFAULT, skills: book.map((s) => s.id).filter(autoSkillOk), targets: ["slime.leaf"], ...plan.config };
  const { maxHp, maxMp } = noviceCombat(plan.level, job, {});
  const mob = { id: "m", typeId: "slime.leaf", hp: 90, maxHp: 100, x: 100, y: 0 };
  const turns = plan.turns ?? new SkillTurns(), clock = new BuffClock();
  const casts: Record<string, number> = Object.fromEntries(config.skills.map((id) => [id, 0]));
  const readyAt = new Map<string, number>();
  let mp = maxMp, busy = 0, potionAt = 0, basics = 0, idleFrom = 0, idle = 0;
  const cooled = (now: number) => (id: string) => now >= (readyAt.get(keyOf(id)) ?? 0);
  const cast = (id: string, now: number) => {
    assert.ok(config.skills.includes(id), `${id} ไม่ได้ติ๊กแต่ถูกใช้`);
    assert.ok(mp >= skillMpOf(id, ranks) && cooled(now)(id), `${id} มานาหรือคูลดาวน์ยังไม่พอ`);
    mp -= skillMpOf(id, ranks);
    readyAt.set(keyOf(id), now + skillCooldownMs(id, ranks));
    if (!instantBuff(id)) busy = now + durationOf(id, ranks[id]!);
    casts[id]! += 1;
    // บัฟทันทีของ Archer ห้องส่งเป็นสถานะ ไม่มีข้อความท่า (FieldRoom): คิวไม่รู้ว่าใช้ไปแล้ว
    if (!instantBuff(id) || id === NOVICE_BREATH) turns.acted(skillMoveOf(id));
    clock.acted({ moveId: id, resolvesAt: now }, ranks[id]);
  };
  for (let now = 1000; now < 1000 + (plan.time ?? TIME); now += STEP) {
    mp = Math.min(maxMp, mp + noviceMpRegen(job, maxMp, false) * STEP / 1000);
    const hp = Math.round(maxHp * (plan.hp?.(now - 1000) ?? 1));
    const me = { x: 0, y: 0, hp, maxHp };
    if (plan.potions && now >= potionAt) {
      const use = huntSupplies(config, me, mp, maxMp, [{ itemTypeId: ITEM.mpPotionS, qty: 99 }]).use;
      if (use) { mp = Math.min(maxMp, mp + CONSUMABLES[use]!.mp!); potionAt = now + CONSUMABLES[use]!.cooldownMs; }
    }
    if (now < busy) { idleFrom = now; continue; }
    const scene = { turns, now, mp, maxMp, basic: config.basic, cost: (id: string) => skillMpOf(id, ranks), cooled: cooled(now) };
    const reach = (id: string) => job === "soul-binder" ? (soulRanges[id.slice(5)] ?? 500) : RANGED.includes(job) ? Infinity : skillReach(getMove(skillMoveOf(id))!);
    let ready = skillsInTurn(huntingSkills(config, slots, ranks), scene).map((id) => ({ id, reach: reach(id) }));
    const decide = () => huntOrder({ me, anchor: me, config, mage: job === "mage" || job === "cleric", archer: job === "archer", ...(job === "assassin" ? { melee: KNIFE_HOLD.auto } : {}),
      mobs: [mob], drops: [], ready, focus: "m", avoid: () => false, clear: () => true });
    let order = decide();
    const buffs = buffsInTurn(autoBuffs(config, slots, ranks), huntingSkills(config, slots, ranks), scene);
    const care = { now, serverNow: now, me, mp, rank: (id: string) => ranks[id]!, ready: cooled(now), clock, foe: 100 };
    if (order.kind === "attack" && order.skill) {
      const rich = { ...care, mp: Infinity }, heal = dueHeal(buffs, rich, config.hp)?.skill;
      if (saveForAid(heal ?? dueBuff(buffs, rich), order.skill, !!heal, scene)) { ready = []; order = decide(); }
    }
    const aid = dueHeal(buffs, care, config.hp)?.skill ?? dueBuff(buffs, care);
    if (aid) { cast(aid, now); clock.asked(aid, now); idleFrom = now; if (!instantBuff(aid)) continue; }
    if (order.kind === "attack") {
      idleFrom = now;
      // บัฟทันทีรอบเดียวกันอาจใช้มานาไปแล้ว: ห้องไม่รับ ตีธรรมดาแทน
      if (order.skill && mp >= skillMpOf(order.skill, ranks)) cast(order.skill, now);
      else { basics++; busy = now + 640; }
    }
    idle = Math.max(idle, now - idleFrom);
  }
  return { casts, basics, idle, never: Object.keys(casts).filter((id) => !casts[id]) };
}
/** เลือดลงถึง 40% ช่วงกลาง (ฮีลและพักหายใจลึกออกเมื่อเจ็บเท่านั้น) */
const hurt = (t: number) => t > 20_000 && t < 70_000 ? 0.4 : 1;

for (const job of SKILL_CLASSES) for (const level of job === "novice" ? [10] : [10, 30, 50]) {
  test(`${job} Lv ${level}: every ticked skill is cast within 90 s`, () => {
    for (const rank of [1, 5, 10]) {
      const r = fight(job, { level, rank, potions: true, hp: hurt });
      assert.deepEqual(r.never, [], `rank ${rank} ${JSON.stringify(r.casts)}`);
      assert.ok(r.idle < 1500, `ยืนเฉย ${r.idle} ms`);
    }
  });
  test(`${job} Lv ${level}: without MP potions cheap skills and buffs do not starve an expensive one`, () => {
    // นานพอให้มานาเต็มถังบวกที่ฟื้นเองจ่ายได้ทุกท่า 2 รอบ (Lv 10 มานาไม่พอทุกท่าใน 90 วินาทีไม่ว่าเรียงแบบไหน)
    const { maxMp } = noviceCombat(level, job, {});
    const all = castableSkills(job).reduce((sum, s) => sum + skillMpOf(s.id, undefined), 0);
    const time = Math.max(TIME, ((2 * all - maxMp) / noviceMpRegen(job, maxMp, false)) * 1000);
    const r = fight(job, { level, time });
    assert.deepEqual(r.never.filter((id) => !HEAL_SKILLS.has(id)), [], JSON.stringify(r.casts));
    assert.ok(r.idle < 1500, `ยืนเฉย ${r.idle} ms`);
  });
}

test("full HP: only heals stay unused", () => {
  for (const job of SKILL_CLASSES) assert.deepEqual(fight(job, { level: 30, potions: true }).never.filter((id) => !HEAL_SKILLS.has(id)), [], job);
});

test("stand still: every skill that does not move the caster is still cast, the others never", () => {
  for (const job of SKILL_CLASSES) assert.deepEqual(fight(job, { level: 30, potions: true, hp: hurt, config: { hold: true } }).never.sort(),
    castableSkills(job).map((s) => s.id).filter(movesCaster).sort(), job);
});

test("an unticked skill is never cast and the rest still take turns", () => {
  for (const job of SKILL_CLASSES) {
    const [off, ...on] = castableSkills(job).map((s) => s.id).filter(autoSkillOk);
    const r = fight(job, { level: 30, potions: true, hp: hurt, config: { skills: on } });
    assert.equal(r.casts[off!], undefined, off);
    assert.deepEqual(r.never, [], job);
  }
});

test("the MP the turn rule reads is the MP the server charges", () => {
  for (const job of SKILL_CLASSES) for (const s of castableSkills(job)) for (const rank of [1, s.maxRank]) {
    assert.equal(skillMpOf(s.id, { [s.id]: rank }), skillMpCost(s.id, rank), s.id);
  }
});

const scene = (over: object = {}) => ({ turns: new SkillTurns(), now: 0, mp: 100, maxMp: 100, basic: true, cost: (id: string) => ({ a: 5, b: 5, big: 40, huge: 200 })[id]!, cooled: () => true, ...over });

test("an expensive skill whose turn has come keeps the MP; nothing is held without basic attacks or for a skill the pool can never pay", () => {
  assert.deepEqual(skillsInTurn(["a", "big"], scene()), ["a", "big"], "never used: bar order");
  const turns = new SkillTurns();
  turns.acted("a");
  assert.deepEqual(skillsInTurn(["a", "big"], scene({ turns })), ["big", "a"]);
  assert.deepEqual(skillsInTurn(["a", "big"], scene({ turns, mp: 20 })), [], "basic attacks until 40 MP");
  assert.deepEqual(skillsInTurn(["a", "big"], scene({ turns, mp: 20, basic: false })), ["a"], "no basic attack: do not stand idle");
  assert.deepEqual(skillsInTurn(["a", "huge"], scene({ turns, mp: 20 })), ["a"], "costs more than the whole pool");
  assert.deepEqual(skillsInTurn(["a", "big"], scene({ turns, mp: 20, cooled: (id: string) => id === "a" })), ["a"], "still on cooldown: nothing to save for");
  for (let i = 0; i < 3; i++) turns.refused("big", 0);
  assert.deepEqual(skillsInTurn(["a", "big"], scene({ turns, mp: 20 })), ["a"], "a refused skill rests and holds nothing");
});

test("MP is kept for a due buff before an attack used later, and always for a heal", () => {
  const turns = new SkillTurns();
  turns.acted("big");
  turns.acted("a");
  assert.equal(saveForAid("big", "a", false, scene({ turns, mp: 20 })), true);
  assert.equal(saveForAid("big", "b", false, scene({ turns, mp: 20 })), false, "b waited longer");
  assert.equal(saveForAid("big", "b", true, scene({ turns, mp: 20 })), true, "heal first");
  assert.equal(saveForAid("big", "a", false, scene({ turns, mp: 60 })), false, "can pay already");
  assert.equal(saveForAid(undefined, "a", false, scene({ turns, mp: 20 })), false);
});

test("a buff used later than the attack whose turn it is waits until the MP pays for both; heals never wait", () => {
  const turns = new SkillTurns();
  turns.acted("a");
  turns.acted("warrior.guard");
  const buffs = ["warrior.guard", "warrior.valor", "cleric.blessing"];
  const cost = (id: string) => (id === "big" ? 40 : 10);
  assert.deepEqual(buffsInTurn(buffs, ["a", "big"], scene({ turns, mp: 45, cost })), ["warrior.valor", "cleric.blessing"]);
  assert.deepEqual(buffsInTurn(buffs, ["a", "big"], scene({ turns, mp: 50, cost })), buffs, "enough MP for both");
  assert.deepEqual(buffsInTurn(buffs, ["a", "big"], scene({ turns, mp: 45, cost, basic: false })), buffs);
});

test("bar order is 1–9, 0, then page 2", () => {
  const slots: HotbarLayout = Object.fromEntries([["0", "warrior.storm"], ["1", "warrior.skill1"], [HOTBAR_SLOTS[10], "warrior.cleave"]].map(([k, id]) => [k, { kind: "skill", id }]));
  const ranks = { "warrior.storm": 1, "warrior.skill1": 1, "warrior.cleave": 1 };
  assert.deepEqual(huntingSkills(AUTO_DEFAULT, slots, ranks), ["warrior.skill1", "warrior.storm", "warrior.cleave"]);
});

test("the scene feeds every confirmed cast and every refusal to the turns, and starts over in a new room or class", () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const control = read("../src/scenes/auto-control.ts"), field = read("../src/scenes/FieldScene.ts");
  assert.match(control, /this\.turnsOwner\(\);\n    this\.turns\.acted\(e\.moveId\);/, "by hand too: no check for a running AUTO");
  assert.match(control, /this\.turns\.own\(\[this\.host\.sessionId\?\.\(\), me\?\.novice, me\?\.mageTrial, me\?\.clericTrial, me\?\.archerTrial, me\?\.assassinTrial, me\?\.soulBinder\]/);
  assert.match(field, /if \(own\) this\.auto\.acted\(/);
  assert.match(field, /this\.auto\.refused\(e\.requestId && this\.link\.skillOfRequest\?\.\(e\.requestId\), e\.reason\);/);
});
