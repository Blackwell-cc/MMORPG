// (G6.165 31 ธ.ค. 2026) กดสกิลเองโดยไม่ได้เลือกเป้า: มอนทั่วไปก่อนบอส ทุกอาชีพ ทุกบอสในทะเบียน
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DAGGERS, SHADOW_REACH } from "@upclass/shared/data/assassin.ts";
import { CLASS_SKILLS, SKILL_CLASSES } from "@upclass/shared/data/class-books.ts";
import { BOSS_ARENA, FIELD_BOSSES, isFieldBoss } from "@upclass/shared/data/field-bosses.ts";
import { GAME_RULES } from "../src/config/tuning.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { moveForClass } from "@upclass/shared/data/novice-skills.ts";
import { MAGE_RANGE } from "@upclass/shared/data/mage.ts";
import { SHIELD_ADVANCE, WARRIOR_BASH } from "@upclass/shared/data/warrior.ts";
import { skillReach } from "@upclass/shared/rules/combat.ts";
import { BossFight, nearestFirst, ordinaryFirst, shotTarget, swordTarget, type SwordPick } from "../src/logic/soft-target.ts";
import { facesNearest } from "../src/logic/warrior-skills.ts";

const me = { x: 0, y: 0 };
const at = (id: string, x: number, alive = true) => ({ id, x, y: 0, alive });
const apart = (id: string) => isFieldBoss(id);
const SWORDS = ["novice", "warrior", "assassin"] as const;

/** ท่าที่หน้าจอเลือกเป้าให้เอง และระยะของท่า · Novice ส่งฟันฉับกับโล่ผลักเป็นท่าของ Warrior */
const picking = SWORDS.flatMap((job) => (job === "novice" ? [GAME_RULES.skillMoveId, WARRIOR_BASH.moveId] : [...CLASS_SKILLS[job].book.values()].filter((d) => d.kind !== "passive").map((d) => d.id)).flatMap((id) => {
  const move = moveForClass(getMove(id), job === "novice");
  if (!move) return [];
  if (id === DAGGERS.lunge.id) return [{ job, id, reach: SHADOW_REACH }];
  if (id === DAGGERS.maze.id) return [{ job, id, reach: skillReach(move) }];
  return id !== DAGGERS.mist.id && facesNearest(move) ? [{ job, id, reach: skillReach(move) + (id === WARRIOR_BASH.moveId ? SHIELD_ADVANCE.distance : 0) }] : [];
}));
const sword = (o: Partial<SwordPick> & Pick<SwordPick, "skillId" | "all">) =>
  swordTarget({ me, novice: false, pointed: undefined, lock: undefined, current: undefined, sight: () => true, apart, lockedBoss: undefined, ...o });

test("the sword classes all have skills that pick a target by themselves", () => {
  for (const job of SWORDS) assert.ok(picking.some((p) => p.job === job), job);
  for (const job of SKILL_CLASSES) assert.ok([...SWORDS, "mage", "archer", "cleric", "soul-binder"].includes(job), `${job}: add the new class here`);
  // (G7.214) Soul Binder skills: the room picks the target, and server/test/rooms/boss-stray.test.ts runs every class and every skill beside every boss.
  // The page may only name the monster under the mouse or the one the player clicked, never one it chose by itself.
  const field = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8");
  const named = [...field.matchAll(/this\.castSoul\((.+)\);/g)].map((m) => m[1]);
  const pressed = "id, monsterUnder(this.aimPoint(), this.targetCandidates()) ?? this.clickAttack.target"; // the key, and the key kept for a moment
  // AUTO: a buff names nobody · a skill names the monster AUTO is already fighting
  assert.deepEqual(named.sort(), [pressed, pressed, "id, undefined, true", "order.skill, target.id, true"].sort());
});

for (const { type: { typeId: boss } } of FIELD_BOSSES) {
  test(`${boss}: a sword skill takes the ordinary monster, though the boss is nearer`, () => {
    for (const { job, id, reach } of picking) {
      const all = [at(boss, reach * .3), at("mob", reach * .8)], o = { skillId: id, all, novice: job === "novice" };
      assert.equal(sword(o), "mob", `${job} ${id}`);
      assert.equal(sword({ ...o, all: [at(boss, reach * .3), at("mob", reach + 5)] }), boss, `${job} ${id}: no other monster in reach`);
      assert.equal(sword({ ...o, all: [at(boss, reach * .3), at("mob", reach * .8, false)] }), boss, `${job} ${id}: the other one is dead`);
      assert.equal(sword({ ...o, lock: boss, lockedBoss: boss, apart: () => false }), boss, `${job} ${id}: clicked boss`);
      assert.equal(sword({ ...o, all: [at("mob", reach * .3), at(boss, reach * .8)], lock: boss, lockedBoss: boss, apart: () => false }), boss, `${job} ${id}: clicked boss, farther`);
      assert.equal(sword({ ...o, apart: () => false }), boss, `${job} ${id}: already fighting it`);
      assert.equal(sword({ ...o, sight: (t) => t.x < reach * .5 }), job === "assassin" ? undefined : "mob", `${job} ${id}: a blocked monster does not hand the skill to the boss`);
    }
    for (const id of [DAGGERS.maze.id, DAGGERS.lunge.id]) assert.equal(sword({ skillId: id, all: [at(boss, 40), at("mob", 60)], pointed: boss }), boss, `${id}: mouse on the boss`);
  });

  test(`${boss}: spells and arrows take the ordinary monster first`, () => {
    const all = [at(boss, 60), at("mob", MAGE_RANGE - 5)], open = () => true;
    const cast = (list = all, mine = apart, wanted?: string, clear: (t: { id: string }) => boolean = open) => shotTarget(me, list, MAGE_RANGE, clear, mine, wanted).target?.id;
    assert.equal(cast(), "mob");
    assert.equal(cast([at(boss, 60), at("mob", MAGE_RANGE + 5)]), boss, "no other monster in range");
    assert.equal(cast(all, () => false, boss), boss, "locked boss");
    assert.equal(cast(all, () => false), boss, "already fighting it");
    assert.equal(cast(all, apart, undefined, (t) => t.id === boss), undefined, "a blocked monster does not hand the spell to the boss");
  });

  test(`${boss}: finger aim and the attack button take the ordinary monster first`, () => {
    const all = [at(boss, 60), at("mob", 300)];
    assert.equal(nearestFirst(me, all, 360, apart)?.id, "mob");
    assert.equal(nearestFirst(me, all, 360, apart, 200)?.id, boss, "the other one is out of the skill's reach");
    assert.equal(nearestFirst(me, all, 360, () => false)?.id, boss);
    assert.equal(nearestFirst(me, [at(boss, 60)], 360, apart)?.id, boss);
    assert.equal(nearestFirst(me, [at(boss, 400)], 360, apart), undefined);
  });

  test(`${boss}: a fight lasts from our first hit until it falls, resets or we leave`, () => {
    const home = FIELD_BOSSES.find((b) => b.type.typeId === boss)!.homes[0]!;
    const m = { ...home, typeId: boss, hp: 100, maxHp: 100 }, view = () => m, fight = new BossFight();
    const start = () => { m.hp = 100; fight.hit(boss, m); fight.update(home, view); assert.ok(fight.has(boss), "the hit can arrive before the health does"); m.hp = 60; fight.update(home, view); assert.ok(fight.has(boss)); };
    start(); m.hp = 100; fight.update(home, view); assert.ok(!fight.has(boss), "reset");
    start(); m.hp = 0; fight.update(home, view); assert.ok(!fight.has(boss), "down");
    start(); fight.update({ x: home.x + BOSS_ARENA + 1, y: home.y }, view); assert.ok(!fight.has(boss), "left");
    start(); fight.update(home, () => undefined); assert.ok(!fight.has(boss), "gone from the map");
  });
}

test("without a boss nothing changes, and ordinary monsters are never remembered as a fight", () => {
  const all = [at("a", 30), at("b", 20)];
  assert.deepEqual(ordinaryFirst(all, apart), all);
  assert.equal(nearestFirst(me, all, 100, apart)?.id, "b");
  const fight = new BossFight();
  fight.hit("a", { x: 0, y: 0, typeId: "slime.leaf", hp: 5, maxHp: 9 });
  assert.ok(!fight.has("a"));
});

test("the scene uses the rule for every pick by hand and never while AUTO runs", () => {
  const scene = readFileSync(new URL("../src/scenes/FieldScene.ts", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(scene.match(/shotTarget\(me, ?[^;]*this\.bossApart/g)?.length, 3, "Cleric, Mage, Archer");
  assert.match(scene, /apart: this\.bossApart/);
  assert.match(scene, /nearestFirst\(me, this\.targetCandidates\(\), within, this\.bossApart, reach\)/);
  assert.doesNotMatch(scene, /clearTarget\(|pickNearestInReach\(|gustTarget\(/);
  assert.match(scene, /bossApart = \(id: string\): boolean => !this\.auto\.active && id !== this\.clickAttack\.target && id !== this\.rangedLock\n\s+&& !this\.bossFight\.has\(id\)/);
  const hunt = /private huntInput\([\s\S]*?\n  }\n/.exec(scene)![0];
  assert.doesNotMatch(hunt, /bossApart|skillTargetFrom|aimPoint/);
});
