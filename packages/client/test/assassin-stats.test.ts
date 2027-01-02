// (G4.40 เจ้าของสั่ง 30 ธ.ค. 2026) แต่ละอาชีพมีค่าหลักของตัวเองที่เพิ่มดาเมจ: Warrior STR · Archer DEX · Mage INT · Assassin AGI
// รวมถึงค่าคลาส 2 และ 3 ของ Assassin ที่เตรียมไว้ (ยังไม่เปิดให้เล่น)
import { test } from "node:test";
import assert from "node:assert/strict";
import type { StatId } from "@upclass/shared";
import { STAT_IDS } from "@upclass/shared/data/growth.ts";
import { KNIFE_BASIC_DAMAGE, KNIFE_BASIC_TOTAL, splitCut } from "@upclass/shared/data/assassin.ts";
import { ASSASSIN_LINE, type AssassinNext } from "@upclass/shared/data/assassin-line.ts";
import { ASSASSIN_BASIC } from "@upclass/shared/data/moves.ts";
import { CLASS_PROFILES, NOVICE, type NoviceClass } from "@upclass/shared/data/novice.ts";
import { noviceCombat } from "@upclass/shared/rules/novice.ts";
import { atkHint, combatRows } from "../src/logic/combat-stats-view.ts";
import { classIsOpen } from "../src/logic/class-path.ts";
import { readFileSync } from "node:fs";

/** หน้าเส้นทางนักฆ่านำเข้าไฟล์ .css จึงอ่านเป็นข้อความ: id · from · tier ของการ์ดแต่ละใบ */
const PATH = [...readFileSync(new URL("../src/ui/assassin-career.ts", import.meta.url), "utf8")
  .matchAll(/id: "([a-z-]+)",(?: from: "([a-z-]+)",)? tier: (\d)/g)].map(([, id, from, tier]) => ({ id: id!, from, tier: Number(tier) }));

const power = (job: NoviceClass, add: Partial<Record<StatId, number>>, level = 20) => {
  const c = noviceCombat(level, job, add);
  return job === "mage" || job === "cleric" || job === "soul-binder" ? c.matk : c.atk;
};

test("every class has one stat that gives a whole point of attack, and no other stat gives as much", () => {
  const MAIN: Record<NoviceClass, StatId> = { novice: "str", warrior: "str", archer: "dex", mage: "int", "soul-binder": "int", cleric: "int", assassin: "agi" };
  for (const job of Object.keys(MAIN) as NoviceClass[]) {
    assert.equal(CLASS_PROFILES[job].main, MAIN[job]);
    for (const id of STAT_IDS) {
      const gain = Math.round((power(job, { [id]: 10 }) - power(job, {})) * 10) / 100;
      if (id === MAIN[job]) assert.equal(gain, 1, `${job} ${id}`);
      else assert.ok(gain <= .5, `${job} ${id} ${gain}`);
    }
    if (job !== "novice") assert.ok((CLASS_PROFILES[job].bonus[MAIN[job]] ?? 0) >= 5, `${job} starts with its own stat`);
  }
});

test("a new Assassin: more crit, speed and dodge than a Warrior, less HP and defence", () => {
  const a = noviceCombat(10, "assassin", {}), w = noviceCombat(10, "warrior", {});
  assert.equal(a.critPct, 16.2);
  assert.ok(a.critPct >= w.critPct + 10 && a.attackSpeedPct > w.attackSpeedPct && a.dodgePct > w.dodgePct + 5);
  assert.ok(a.maxHp < w.maxHp && a.def < w.def);
  // G7.138 Higher-level blades now supply the former class allowance once.
  const up = noviceCombat(40, "assassin", {}), level = noviceCombat(40, "novice", {}).atk - noviceCombat(10, "novice", {}).atk;
  assert.equal(Math.round((up.atk - a.atk - level) * 10) / 10, 0);
  assert.equal(up.def - a.def, 0);
  const equipped=noviceCombat(40,"assassin",{},{atk:24,def:15,stats:{agi:7,luk:4}});
  assert.equal(equipped.atk-up.atk,31);
  assert.equal(equipped.def-up.def,15);
  assert.equal(noviceCombat(50, "assassin", { agi: 99 }).dodgePct, 30, "the Assassin's own dodge cap");
  assert.equal(noviceCombat(50, "warrior", { agi: 99 }).dodgePct, NOVICE.dodgeCap);
});

test("the knife basic is one table, and 100% in the skill tree is that whole combo", () => {
  assert.deepEqual(ASSASSIN_BASIC.beats.map((b) => b.damage), [...KNIFE_BASIC_DAMAGE]);
  assert.equal(KNIFE_BASIC_TOTAL, 54);
  for (const [percent, count] of [[100, 1], [160, 3], [235, 4]] as const) {
    let sum = 0;
    for (let i = 0; i < count; i++) sum += splitCut(percent, i, count);
    assert.equal(sum, Math.round(KNIFE_BASIC_TOTAL * percent / 100));
  }
});

test("the stat window names the stat that raises attack for each class", () => {
  assert.match(atkHint("assassin"), /^AGI \+1 → \+1 · STR \+1 → \+0\.5/);
  assert.match(atkHint("archer"), /^DEX \+1 → \+1/);
  assert.equal(atkHint("warrior"), "STR +1 → +1");
  const combat = { ...noviceCombat(15, "assassin", {}), profile: "novice" } as never;
  assert.match(combatRows(combat, 200, "assassin").find((r) => r.id === "stat-atk")!.hint, /AGI/);
});

test("class 2 and 3 are prepared for both lines, stronger step by step, and still closed", () => {
  const ids = Object.keys(ASSASSIN_LINE) as AssassinNext[];
  assert.equal(PATH.length, 5);
  assert.deepEqual([...ids].sort(), PATH.filter((j) => j.tier > 1).map((j) => j.id).sort(), "the same names as the career page");
  const at = (id: string) => noviceCombat(50, "assassin", { agi: 30, vit: 15 }, {}, id === "assassin" ? undefined : ASSASSIN_LINE[id as AssassinNext]);
  for (const id of ids) {
    const p = ASSASSIN_LINE[id], job = PATH.find((j) => j.id === id)!;
    assert.equal(p.from, job.from); assert.equal(p.tier, job.tier); assert.equal(p.main, "agi");
    assert.equal(p.open, false); assert.equal(classIsOpen(p.tier), false);
    const now = at(id), before = at(p.from);
    for (const key of ["atk", "maxHp", "maxMp", "critPct", "attackSpeedPct", "dodgePct"] as const) assert.ok(now[key] > before[key], `${id} ${key}`);
    assert.ok(now.atk <= before.atk * 1.15 && now.maxHp <= before.maxHp * 1.35, `${id} no jump`);
  }
  const wind = at("tempest-reaper"), venom = at("venom-sovereign");
  assert.ok(wind.critPct > venom.critPct && wind.attackSpeedPct > venom.attackSpeedPct, "wind is faster and sharper");
  assert.ok(venom.maxHp > wind.maxHp && venom.penetrationPct > wind.penetrationPct, "venom is tougher and cuts through armour");
});
